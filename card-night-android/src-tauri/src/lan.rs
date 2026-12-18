//! Local multiplayer: while the player hosts a room, this serves the game's web
//! files and a WebSocket relay to phones and browsers on the same Wi-Fi or
//! hotspot. The game itself runs in the host's page; Rust only passes messages.
//!
//! The wire protocol is described in README.md.

mod http;
mod net;
#[cfg(test)]
mod tests;

use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use serde_json::value::RawValue;
use std::{
    collections::HashMap,
    net::{IpAddr, TcpListener as StdListener},
    sync::{mpsc as std_mpsc, Arc, Mutex, MutexGuard},
    time::Duration,
};
use tauri::async_runtime::spawn;
use tokio::{
    io::AsyncWriteExt,
    net::{TcpListener, TcpStream},
    sync::{mpsc, oneshot, watch, Semaphore},
    time::{interval, sleep, timeout, Instant},
};
use tokio_tungstenite::{
    tungstenite::{
        handshake::derive_accept_key,
        protocol::{frame::coding::CloseCode, CloseFrame, Role, WebSocketConfig},
        Error as WsError, Message, Utf8Bytes,
    },
    WebSocketStream,
};

const MAX_GUESTS: usize = 8;
const MAX_FRAME: usize = 64 * 1024;
const MESSAGES_A_SECOND: f64 = 40.0;
const BYTES_A_MESSAGE: f64 = 8192.0;
/// Messages waiting for one guest. A full queue means the guest can't keep up.
const QUEUE: usize = 64;
const MAX_CONNECTIONS: usize = 96;
const MAX_CONNECTIONS_EACH: usize = 24;
const WRONG_CODES: u32 = 5;

/// One embedded web file.
pub struct File {
    pub bytes: Vec<u8>,
    pub csp: Option<String>,
}
/// Finds an embedded file by its exact path, such as "/index.html".
pub type Files = Arc<dyn Fn(&str) -> Option<File> + Send + Sync>;
/// Receives each event for the host's page, as JSON.
pub type Events = Box<dyn Fn(&str) + Send + Sync>;

#[derive(Clone)]
pub struct Settings {
    pub port: u16,
    /// How long a lost guest keeps a place.
    pub keep_place: Duration,
    pub ping_every: Duration,
    /// Silence after which a guest counts as lost.
    pub lost_after: Duration,
    /// How long one message may take to leave.
    pub send_limit: Duration,
    /// First lock after too many wrong codes; doubles each time.
    pub lock: Duration,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            port: 47800,
            keep_place: Duration::from_secs(180),
            ping_every: Duration::from_secs(5),
            lost_after: Duration::from_secs(15),
            send_limit: Duration::from_secs(10),
            lock: Duration::from_secs(60),
        }
    }
}

#[derive(Serialize, Debug, Clone)]
pub struct Info {
    pub urls: Vec<String>,
    pub port: u16,
    pub code: String,
}

/// Why the server ends a guest's connection.
enum End {
    HostLeft,
    Kicked,
    Replaced,
    TooSlow,
}

struct Link {
    out: mpsc::Sender<Utf8Bytes>,
    end: oneshot::Sender<End>,
    /// Tells this connection from an older one of the same guest.
    serial: u64,
}

struct Guest {
    id: String,
    token: String,
    name: String,
    link: Option<Link>,
    lost_at: Instant,
}

#[derive(Default)]
struct Wrong {
    count: u32,
    locks: u32,
    until: Option<Instant>,
}

struct Table {
    open: bool,
    guests: Vec<Guest>,
    next_id: u32,
    next_serial: u64,
    wrong: HashMap<IpAddr, Wrong>,
    connections: HashMap<IpAddr, usize>,
}

/// State shared by every connection of one room.
struct Room {
    code: String,
    settings: Settings,
    files: Files,
    table: Mutex<Table>,
    events: mpsc::UnboundedSender<String>,
}

/// A running server. Dropping it stops it too.
pub struct Server {
    room: Arc<Room>,
    port: u16,
    stop: watch::Sender<bool>,
    /// Disconnects once the port is free again.
    released: std_mpsc::Receiver<()>,
}

fn random<const N: usize>() -> Result<[u8; N], String> {
    let mut bytes = [0; N];
    getrandom::fill(&mut bytes).map_err(|e| e.to_string())?;
    Ok(bytes)
}

fn room_code() -> Result<String, String> {
    Ok(format!("{:04}", u64::from_le_bytes(random()?) % 10_000))
}

/// At most 20 characters, without control, direction or invisible characters.
/// Joiners stay: Hindi and emoji need them.
fn clean_name(name: &str) -> String {
    let hidden = |c: &char| {
        c.is_control()
            || matches!(*c as u32, 0xad | 0x61c | 0x180e | 0x200b | 0x200e | 0x200f | 0x2028..=0x202e
                | 0x2060..=0x206f | 0xfeff | 0xfff9..=0xfffb | 0xe0000..=0xe007f)
    };
    let name: String = name.chars().filter(|c| !hidden(c)).collect();
    let name: String = name.trim().chars().take(20).collect();
    let name = name.trim();
    if name.chars().all(|c| c.is_whitespace() || matches!(c, '\u{200c}' | '\u{200d}')) {
        return "Guest".into();
    }
    name.into()
}

impl Room {
    fn table(&self) -> MutexGuard<'_, Table> {
        self.table.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn emit(&self, event: String) {
        let _ = self.events.send(event);
    }

    /// Takes the connection of a guest away and tells the host's page.
    fn lose(&self, id: &str, serial: u64) {
        let mut table = self.table();
        let open = table.open;
        if let Some(guest) = table.guests.iter_mut().find(|g| g.id == id) {
            if guest.link.as_ref().is_some_and(|l| l.serial == serial) {
                guest.link = None;
                guest.lost_at = Instant::now();
                if open {
                    self.emit(format!(r#"{{"e":"leave","id":"{id}"}}"#));
                }
            }
        }
    }
}

struct Seat {
    id: String,
    serial: u64,
    hello: String,
    out: mpsc::Receiver<Utf8Bytes>,
    end: oneshot::Receiver<End>,
}

impl Room {
    /// Checks the code and gives out a place, or says why not.
    fn admit(&self, peer: IpAddr, code: &str, name: &str, token: &str) -> Result<Seat, &'static str> {
        let fresh = random::<16>().map_err(|_| "busy")?;
        let now = Instant::now();
        let mut guard = self.table();
        let table = &mut *guard;
        if !table.open {
            return Err("busy");
        }
        if table.wrong.len() > 512 {
            table.wrong.retain(|_, w| w.until.is_some_and(|t| t > now));
        }
        let wrong = table.wrong.entry(peer).or_default();
        if wrong.until.is_some_and(|until| until > now) {
            return Err("busy");
        }
        if code != self.code {
            wrong.count += 1;
            if wrong.count >= WRONG_CODES {
                wrong.until = Some(now + self.settings.lock * 2u32.pow(wrong.locks.min(4)));
                wrong.locks += 1;
                wrong.count = 0;
            }
            return Err("code");
        }
        table.wrong.remove(&peer);

        let keep = self.settings.keep_place;
        table.guests.retain(|g| g.link.is_some() || now.duration_since(g.lost_at) < keep);
        let known = table.guests.iter().position(|g| !token.is_empty() && g.token == token);
        let again = known.is_some();
        let place = match known {
            Some(place) => place,
            None if table.guests.len() >= MAX_GUESTS => return Err("full"),
            None => {
                let id = format!("p{}", table.next_id);
                table.next_id += 1;
                let token = fresh.iter().map(|b| format!("{b:02x}")).collect();
                table.guests.push(Guest { id, token, name: clean_name(name), link: None, lost_at: now });
                table.guests.len() - 1
            }
        };
        let guest = &mut table.guests[place];
        if again && !name.is_empty() {
            guest.name = clean_name(name);
        }
        let (out, out_rx) = mpsc::channel(QUEUE);
        let (end, end_rx) = oneshot::channel();
        let serial = table.next_serial;
        table.next_serial += 1;
        if let Some(old) = guest.link.replace(Link { out, end, serial }) {
            let _ = old.end.send(End::Replaced);
        }
        let name = serde_json::to_string(&guest.name).unwrap_or_default();
        let again = if again { r#","again":true"# } else { "" };
        self.emit(format!(r#"{{"e":"join","id":"{}","name":{name}{again}}}"#, guest.id));
        let hello = format!(r#"{{"t":"hello","id":"{}","token":"{}"}}"#, guest.id, guest.token);
        Ok(Seat { id: guest.id.clone(), serial, hello, out: out_rx, end: end_rx })
    }
}

impl Server {
    /// Opens the port, or a nearby one if it is taken, and a new room.
    pub fn start(settings: Settings, files: Files, events: Events) -> Result<Self, String> {
        let code = room_code()?;
        let (first, last) = (settings.port, settings.port.saturating_add(20));
        let listener = (first..=last)
            .find_map(|port| StdListener::bind(("0.0.0.0", port)).ok())
            .or_else(|| StdListener::bind("0.0.0.0:0").ok())
            .ok_or("no free port")?;
        listener.set_nonblocking(true).map_err(|e| e.to_string())?;
        let port = listener.local_addr().map_err(|e| e.to_string())?.port();

        let (event_tx, mut event_rx) = mpsc::unbounded_channel::<String>();
        let room = Arc::new(Room {
            code,
            settings,
            files,
            events: event_tx,
            table: Mutex::new(Table {
                open: true,
                guests: Vec::new(),
                next_id: 2, // p1 is the host
                next_serial: 0,
                wrong: HashMap::new(),
                connections: HashMap::new(),
            }),
        });
        let (stop, stopped) = watch::channel(false);
        let quiet = stop.subscribe();
        // One task passes events on, so the page gets them in order.
        spawn(async move {
            while let Some(event) = event_rx.recv().await {
                if !*quiet.borrow() {
                    events(&event);
                }
            }
        });
        let (held, released) = std_mpsc::channel();
        spawn(accept(listener, held, room.clone(), stopped));
        Ok(Self { room, port, stop, released })
    }

    pub fn info(&self) -> Info {
        let urls = net::addresses().iter().map(|ip| format!("http://{ip}:{}", self.port)).collect();
        Info { urls, port: self.port, code: self.room.code.clone() }
    }

    /// Passes a payload (JSON text) to one guest, or to all of them. Messages
    /// to a guest that is away are dropped; the page sends its state on return.
    pub fn send(&self, to: Option<&str>, data: &str) -> Result<(), String> {
        serde_json::from_str::<&RawValue>(data).map_err(|_| "data is not valid JSON")?;
        let text = format!(r#"{{"t":"m","d":{data}}}"#);
        if text.len() > MAX_FRAME {
            return Err("message is too large".into());
        }
        let text = Utf8Bytes::from(text);
        let mut slow = Vec::new();
        {
            let table = self.room.table();
            for guest in table.guests.iter().filter(|g| to.is_none_or(|id| id == g.id)) {
                if let Some(link) = &guest.link {
                    if link.out.try_send(text.clone()).is_err() {
                        slow.push((guest.id.clone(), link.serial));
                    }
                }
            }
        }
        for (id, serial) in slow {
            self.cut(&id, serial);
        }
        Ok(())
    }

    /// Drops a guest that can't keep up. It may come back with its token.
    fn cut(&self, id: &str, serial: u64) {
        let mut table = self.room.table();
        let guest = table.guests.iter_mut().find(|g| g.id == id);
        if let Some(link) = guest.and_then(|g| g.link.take_if(|l| l.serial == serial)) {
            let _ = link.end.send(End::TooSlow);
            if let Some(guest) = table.guests.iter_mut().find(|g| g.id == id) {
                guest.lost_at = Instant::now();
            }
            self.room.emit(format!(r#"{{"e":"leave","id":"{id}"}}"#));
        }
    }

    /// Sends a guest away for good. Its token stops working.
    pub fn kick(&self, id: &str) {
        let mut table = self.room.table();
        if let Some(place) = table.guests.iter().position(|g| g.id == id) {
            if let Some(link) = table.guests.remove(place).link {
                let _ = link.end.send(End::Kicked);
                self.room.emit(format!(r#"{{"e":"leave","id":"{id}"}}"#));
            }
        }
    }
}

impl Drop for Server {
    /// Says goodbye to the guests and waits until the port is free.
    fn drop(&mut self) {
        {
            let mut table = self.room.table();
            table.open = false;
            for link in table.guests.drain(..).filter_map(|g| g.link) {
                let _ = link.end.send(End::HostLeft);
            }
        }
        let _ = self.stop.send(true);
        let _ = self.released.recv_timeout(Duration::from_secs(1));
    }
}

async fn accept(listener: StdListener, held: std_mpsc::Sender<()>, room: Arc<Room>, mut stopped: watch::Receiver<bool>) {
    // `held` is declared first so that it is dropped after the listener.
    let _held = held;
    let Ok(listener) = TcpListener::from_std(listener) else { return };
    let free = Arc::new(Semaphore::new(MAX_CONNECTIONS));
    loop {
        let (stream, peer) = tokio::select! {
            biased;
            _ = stopped.changed() => return,
            next = listener.accept() => match next {
                Ok(next) => next,
                Err(_) => {
                    sleep(Duration::from_millis(100)).await;
                    continue;
                }
            },
        };
        let Ok(own) = stream.local_addr() else { continue };
        let peer = peer.ip();
        let Ok(permit) = free.clone().try_acquire_owned() else { continue };
        if !net::came_from_nearby(peer, own.ip()) {
            continue;
        }
        {
            let mut table = room.table();
            let count = table.connections.entry(peer).or_default();
            if *count >= MAX_CONNECTIONS_EACH {
                continue;
            }
            *count += 1;
        }
        let (room, stopped) = (room.clone(), stopped.clone());
        spawn(async move {
            let _permit = permit;
            connection(stream, peer, &room, stopped).await;
            let mut table = room.table();
            if let Some(count) = table.connections.get_mut(&peer) {
                *count -= 1;
                if *count == 0 {
                    table.connections.remove(&peer);
                }
            }
        });
    }
}

async fn connection(mut stream: TcpStream, peer: IpAddr, room: &Room, mut stopped: watch::Receiver<bool>) {
    let _ = stream.set_nodelay(true);
    let request = tokio::select! {
        _ = stopped.changed() => return,
        request = http::read(&mut stream) => request,
    };
    let Some(request) = request else { return };
    if !request.host_is_address() {
        return http::refuse(&mut stream, "403 Forbidden").await;
    }
    let path = request.target.split('?').next().unwrap_or_default();
    if path != "/ws" {
        tokio::select! {
            _ = stopped.changed() => {}
            _ = http::serve(&mut stream, &request, &room.files) => {}
        }
        return;
    }
    if !request.origin_is_ours() {
        return http::refuse(&mut stream, "403 Forbidden").await;
    }
    let Some(key) = request.websocket_key() else {
        return http::refuse(&mut stream, "426 Upgrade Required").await;
    };
    let answer = format!(
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {}\r\n\r\n",
        derive_accept_key(key.as_bytes())
    );
    if !matches!(timeout(room.settings.send_limit, stream.write_all(answer.as_bytes())).await, Ok(Ok(()))) {
        return;
    }
    let config = WebSocketConfig::default()
        .read_buffer_size(8 * 1024)
        .write_buffer_size(0)
        .max_message_size(Some(MAX_FRAME))
        .max_frame_size(Some(MAX_FRAME));
    let target = request.target.clone();
    let mut ws = WebSocketStream::from_partially_read(stream, request.rest, Role::Server, Some(config)).await;

    let (mut code, mut name, mut token) = (String::new(), String::new(), String::new());
    if let Ok(url) = tauri::Url::parse(&format!("http://x{target}")) {
        for (key, value) in url.query_pairs() {
            match &*key {
                "code" => code = value.into_owned(),
                "name" => name = value.into_owned(),
                "token" => token = value.into_owned(),
                _ => {}
            }
        }
    }
    match room.admit(peer, &code, &name, &token) {
        Err(why) => finish(&mut ws, Some(format!(r#"{{"t":"refused","why":"{why}"}}"#)), CloseCode::Normal).await,
        Ok(seat) => {
            let (id, serial) = (seat.id.clone(), seat.serial);
            let (last_words, code) = relay(&mut ws, seat, room).await;
            room.lose(&id, serial);
            finish(&mut ws, last_words.map(String::from), code).await;
        }
    }
}

type Goodbye = (Option<&'static str>, CloseCode);

/// Passes messages both ways until either side ends the connection.
async fn relay(ws: &mut WebSocketStream<TcpStream>, mut seat: Seat, room: &Room) -> Goodbye {
    const LOST: Goodbye = (None, CloseCode::Away);
    let settings = &room.settings;
    let mut ticks = interval(settings.ping_every);
    let (mut heard, mut allowed, mut counted) = (Instant::now(), MESSAGES_A_SECOND, Instant::now());
    let mut first = Some(Message::text(std::mem::take(&mut seat.hello)));
    loop {
        // Reading comes first: after Android froze the app for a while, what
        // the guest sent meanwhile must count before the silence does.
        let message = if let Some(hello) = first.take() {
            hello
        } else {
            tokio::select! {
                biased;
                end = &mut seat.end => return goodbye(end.ok()),
                next = ws.next() => {
                    let now = Instant::now();
                    heard = now;
                    allowed = (allowed + (now - counted).as_secs_f64() * MESSAGES_A_SECOND).min(MESSAGES_A_SECOND);
                    counted = now;
                    // A big message counts as several, so one guest can't fill the host's memory.
                    let size = match &next {
                        Some(Ok(message)) => message.len(),
                        _ => 0,
                    };
                    allowed -= (size as f64 / BYTES_A_MESSAGE).max(1.0);
                    if allowed < 0.0 {
                        return (None, CloseCode::Policy);
                    }
                    match next {
                        Some(Ok(Message::Text(text))) => match incoming(&text) {
                            Some(In::Payload(d)) => {
                                room.emit(format!(r#"{{"e":"msg","id":"{}","d":{d}}}"#, seat.id));
                                continue;
                            }
                            Some(In::Ping) => Message::text(r#"{"t":"pong"}"#),
                            None => continue,
                        },
                        Some(Ok(Message::Binary(_))) => return (None, CloseCode::Unsupported),
                        Some(Ok(Message::Close(_))) | None => return LOST,
                        Some(Ok(_)) => continue,
                        Some(Err(WsError::Capacity(_))) => return (None, CloseCode::Size),
                        Some(Err(_)) => return LOST,
                    }
                }
                Some(text) = seat.out.recv() => Message::Text(text),
                _ = ticks.tick() => {
                    if heard.elapsed() > settings.lost_after {
                        return LOST;
                    }
                    Message::Ping(Default::default())
                }
            }
        };
        // Each guest has its own task and queue, so waiting here holds up nobody else.
        tokio::select! {
            biased;
            sent = timeout(settings.send_limit, ws.send(message)) => {
                if !matches!(sent, Ok(Ok(()))) {
                    return LOST;
                }
            }
            end = &mut seat.end => return goodbye(end.ok()),
        }
    }
}

fn goodbye(end: Option<End>) -> Goodbye {
    match end {
        Some(End::HostLeft) => (Some(r#"{"t":"bye"}"#), CloseCode::Normal),
        Some(End::Kicked) => (Some(r#"{"t":"bye","why":"kicked"}"#), CloseCode::Normal),
        Some(End::Replaced) => (Some(r#"{"t":"bye","why":"replaced"}"#), CloseCode::Normal),
        Some(End::TooSlow) | None => (None, CloseCode::Again),
    }
}

enum In<'a> {
    Payload(&'a str),
    Ping,
}

/// Anything that is not a valid message is ignored.
fn incoming(text: &str) -> Option<In<'_>> {
    #[derive(Deserialize)]
    struct Frame<'a> {
        t: &'a str,
        #[serde(borrow)]
        d: Option<&'a RawValue>,
    }
    let frame: Frame = serde_json::from_str(text).ok()?;
    match (frame.t, frame.d) {
        ("m", Some(d)) => Some(In::Payload(d.get())),
        ("ping", _) => Some(In::Ping),
        _ => None,
    }
}

/// Last message, close frame, then the socket. Never takes long.
async fn finish(ws: &mut WebSocketStream<TcpStream>, last_words: Option<String>, code: CloseCode) {
    let _ = timeout(Duration::from_secs(2), async {
        if let Some(text) = last_words {
            let _ = ws.send(Message::text(text)).await;
        }
        let _ = ws.close(Some(CloseFrame { code, reason: Utf8Bytes::default() })).await;
    })
    .await;
    http::close(ws.get_mut()).await;
}

/// The script that hands an event to the page. The event is JSON from other
/// people's devices, so it goes in as a string literal that can't end early.
fn page_call(event: &str) -> String {
    let literal = serde_json::to_string(event)
        .unwrap_or_else(|_| "\"\"".into())
        .replace('<', "\\u003c")
        .replace('\u{2028}', "\\u2028")
        .replace('\u{2029}', "\\u2029");
    format!("window.__lan&&window.__lan({literal})")
}

/// The room this app is hosting, if any.
#[derive(Default)]
pub struct Lan(Mutex<Option<Server>>);

impl Lan {
    fn server(&self) -> MutexGuard<'_, Option<Server>> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn stop(&self) {
        *self.server() = None;
    }
}

// These are plain functions, not async: Tauri then runs them one after the
// other, which keeps messages in the order the page sent them.

/// Opens a new room. A room that is already open is closed first.
#[tauri::command]
pub fn lan_start(app: tauri::AppHandle, webview: tauri::Webview, lan: tauri::State<'_, Lan>) -> Result<Info, String> {
    let mut server = lan.server();
    *server = None;
    let events: Events = Box::new(move |event| {
        let _ = webview.eval(page_call(event));
    });
    let started = Server::start(Settings::default(), embedded_files(&app), events)?;
    let info = started.info();
    *server = Some(started);
    Ok(info)
}

#[tauri::command]
pub fn lan_stop(lan: tauri::State<'_, Lan>) {
    lan.stop();
}

/// The open room with its current addresses, for when the network changed.
#[tauri::command]
pub fn lan_info(lan: tauri::State<'_, Lan>) -> Option<Info> {
    lan.server().as_ref().map(Server::info)
}

#[tauri::command]
pub fn lan_send(to: Option<String>, data: String, lan: tauri::State<'_, Lan>) -> Result<(), String> {
    lan.server().as_ref().ok_or("not hosting")?.send(to.as_deref(), &data)
}

#[tauri::command]
pub fn lan_kick(id: String, lan: tauri::State<'_, Lan>) -> Result<(), String> {
    lan.server().as_ref().ok_or("not hosting")?.kick(&id);
    Ok(())
}

/// The files in frontend/, and nothing else the app could read.
fn embedded_files<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Files {
    let resolver = app.asset_resolver();
    // The resolver answers unknown paths with index.html, so check the name first.
    let names: std::collections::HashSet<String> = resolver.iter().map(|(name, _)| name.into_owned()).collect();
    Arc::new(move |path| {
        if !names.contains(path) {
            return None;
        }
        let asset = resolver.get(path.to_string())?;
        let csp = asset.csp_header.map(|csp| format!("{csp}; frame-ancestors 'none'"));
        Some(File { bytes: asset.bytes, csp })
    })
}
