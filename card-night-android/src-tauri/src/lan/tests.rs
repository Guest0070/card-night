//! Every test talks to a real server over real sockets.

use super::*;
use std::{
    io::{Read, Write},
    net::{Ipv4Addr, TcpStream as StdStream},
    sync::atomic::{AtomicU16, Ordering},
    time::Instant as StdInstant,
};
use tokio_tungstenite::tungstenite::{client::IntoClientRequest, stream::MaybeTlsStream, WebSocket};

type Client = WebSocket<MaybeTlsStream<StdStream>>;

static PORT: AtomicU16 = AtomicU16::new(41000);

fn quick() -> Settings {
    Settings { port: PORT.fetch_add(30, Ordering::Relaxed), ..Settings::default() }
}

fn files() -> Files {
    Arc::new(|path| match path {
        "/index.html" => Some(File { bytes: b"<h1>Card night</h1>".to_vec(), csp: Some("default-src 'self'".into()) }),
        "/mp.js" => Some(File { bytes: b"window.MP={}".to_vec(), csp: None }),
        _ => None,
    })
}

struct Host {
    server: Server,
    events: std_mpsc::Receiver<String>,
}

impl Host {
    fn new(settings: Settings) -> Self {
        let (tx, events) = std_mpsc::channel();
        let tx = Mutex::new(tx);
        let sink: Events = Box::new(move |e| {
            let _ = tx.lock().unwrap().send(e.to_string());
        });
        Self { server: Server::start(settings, files(), sink).unwrap(), events }
    }
    fn port(&self) -> u16 {
        self.server.port
    }
    fn code(&self) -> String {
        self.server.room.code.clone()
    }
    fn wrong_code(&self) -> String {
        format!("{:04}", (self.code().parse::<u32>().unwrap() + 1) % 10_000)
    }
    #[track_caller]
    fn event(&self) -> serde_json::Value {
        let text = self.events.recv_timeout(Duration::from_secs(8)).expect("no event");
        serde_json::from_str(&text).unwrap()
    }
    fn quiet(&self) -> bool {
        self.events.recv_timeout(Duration::from_millis(150)).is_err()
    }
    fn dial(&self, query: &str, origin: Option<&str>) -> Result<Client, WsError> {
        let mut request = format!("ws://127.0.0.1:{}/ws?{query}", self.port()).into_client_request().unwrap();
        if let Some(origin) = origin {
            request.headers_mut().insert("origin", origin.parse().unwrap());
        }
        let stream = StdStream::connect(("127.0.0.1", self.port())).unwrap();
        stream.set_read_timeout(Some(Duration::from_secs(8))).unwrap();
        tokio_tungstenite::tungstenite::client(request, MaybeTlsStream::Plain(stream)).map(|(ws, _)| ws).map_err(|e| match e {
            tokio_tungstenite::tungstenite::HandshakeError::Failure(e) => e,
            _ => panic!("handshake interrupted"),
        })
    }
    /// Joins and returns the client, its id and its token. Takes the join event.
    #[track_caller]
    fn join(&self, name: &str) -> (Client, String, String) {
        let mut ws = self.dial(&format!("code={}&name={name}", self.code()), None).unwrap();
        let hello = read(&mut ws);
        assert_eq!(hello["t"], "hello");
        let event = self.event();
        assert_eq!((&event["e"], &event["id"], &event["again"]), (&"join".into(), &hello["id"], &serde_json::Value::Null));
        (ws, hello["id"].as_str().unwrap().into(), hello["token"].as_str().unwrap().into())
    }
    fn resume(&self, token: &str) -> (Client, serde_json::Value) {
        let mut ws = self.dial(&format!("code={}&name=&token={token}", self.code()), None).unwrap();
        let hello = read(&mut ws);
        (ws, hello)
    }
}

#[track_caller]
fn read(ws: &mut Client) -> serde_json::Value {
    loop {
        match ws.read().expect("connection ended") {
            Message::Text(text) => return serde_json::from_str(&text).unwrap(),
            Message::Ping(_) | Message::Pong(_) => {}
            other => panic!("unexpected {other:?}"),
        }
    }
}

/// Reads until the server closes; returns the close code.
#[track_caller]
fn closed(ws: &mut Client) -> Option<u16> {
    let mut code = None;
    loop {
        match ws.read() {
            Ok(Message::Close(frame)) => code = frame.map(|f| f.code.into()),
            Ok(_) => {}
            Err(WsError::Io(e)) if e.kind() == std::io::ErrorKind::WouldBlock => panic!("still open"),
            Err(_) => return code,
        }
    }
}

fn say(ws: &mut Client, text: &str) {
    ws.send(Message::text(text.to_string())).unwrap();
}

fn raw(port: u16, request: &str) -> String {
    let mut s = StdStream::connect(("127.0.0.1", port)).unwrap();
    s.set_read_timeout(Some(Duration::from_secs(8))).unwrap();
    s.write_all(request.as_bytes()).unwrap();
    let mut out = Vec::new();
    let _ = s.read_to_end(&mut out);
    String::from_utf8(out).unwrap()
}

fn get(port: u16, path: &str) -> String {
    raw(port, &format!("GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\n\r\n"))
}

#[test]
fn serves_only_embedded_files() {
    let host = Host::new(quick());
    let p = host.port();
    for path in ["/", "/index.html", "/?code=1234", "/index.html?x=/../y"] {
        let page = get(p, path);
        assert!(page.starts_with("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: 19\r\n"), "{page}");
        assert!(page.contains("Content-Security-Policy: default-src 'self'\r\n"));
        assert!(page.ends_with("\r\n\r\n<h1>Card night</h1>"));
    }
    assert!(get(p, "/mp.js").contains("Content-Type: text/javascript"));
    let head = raw(p, &format!("HEAD /mp.js HTTP/1.1\r\nHost: localhost:{p}\r\n\r\n"));
    assert!(head.contains("Content-Length: 12\r\n") && head.ends_with("\r\n\r\n"));
    for path in [
        "/../index.html", "/..%2findex.html", "/%2e%2e/%2e%2e/etc/passwd", "/../../etc/passwd", "//index.html", "/./mp.js",
        "/mp.js/", "/mp.js%00.html", "/INDEX.HTML", "/..\\index.html", "/save.json", "/wsx", "/%69ndex.html",
    ] {
        assert!(get(p, path).starts_with("HTTP/1.1 404"), "{path}");
    }
    assert!(raw(p, &format!("POST / HTTP/1.1\r\nHost: localhost:{p}\r\n\r\n")).starts_with("HTTP/1.1 405"));
    assert!(raw(p, "GET / HTTP/1.1\r\nHost: evil.example\r\n\r\n").starts_with("HTTP/1.1 403"));
    assert!(raw(p, "GET / HTTP/1.1\r\n\r\n").starts_with("HTTP/1.1 403"));
    assert_eq!(raw(p, "GET http://x/ HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n"), "");
    assert_eq!(raw(p, "nonsense\r\n\r\n"), "");
    assert_eq!(raw(p, &format!("GET / HTTP/1.1\r\nX: {}", "a".repeat(9000))), "");
    assert!(get(p, "/ws").starts_with("HTTP/1.1 426"));
    assert!(get(p, "/").starts_with("HTTP/1.1 200"), "still alive");
}

#[test]
fn joins_and_relays_both_ways() {
    let host = Host::new(quick());
    let mut a = host.dial(&format!("code={}&name=%20As%0Aha+%E2%80%AE%3Cb%3E%22", host.code()), None).unwrap();
    let hello = read(&mut a);
    assert_eq!(hello["id"], "p2");
    assert_eq!(hello["token"].as_str().unwrap().len(), 32);
    assert_eq!(host.event(), serde_json::json!({"e": "join", "id": "p2", "name": "Asha <b>\""}));
    let (mut b, id, _) = host.join("Ravi");
    assert_eq!(id, "p3");

    say(&mut a, r#"{"t":"m","d":{"bet":20,"note":"\"</script>  é","list":[1,null]}}"#);
    assert_eq!(
        host.event(),
        serde_json::json!({"e": "msg", "id": "p2", "d": {"bet": 20, "note": "\"</script>\u{2028} é", "list": [1, null]}})
    );
    for junk in ["hello", "{}", r#"{"t":"m"}"#, r#"{"t":"x","d":1}"#, r#"{"t":"m","d":1},{"e":"leave"}"#, r#"{"t":"m","d":}"#, "[]"] {
        say(&mut a, junk);
    }
    say(&mut a, r#"{"t":"ping"}"#);
    assert_eq!(read(&mut a), serde_json::json!({"t": "pong"}));
    assert!(host.quiet());

    host.server.send(Some("p3"), r#"{"only":"p3"}"#).unwrap();
    host.server.send(None, "[\"all\"]").unwrap();
    assert_eq!(read(&mut b), serde_json::json!({"t": "m", "d": {"only": "p3"}}));
    assert_eq!(read(&mut b), serde_json::json!({"t": "m", "d": ["all"]}));
    assert_eq!(read(&mut a), serde_json::json!({"t": "m", "d": ["all"]}));
    assert!(host.server.send(None, "{bad").is_err());
    assert!(host.server.send(None, r#"1},{"t":"bye""#).is_err());
    assert!(host.server.send(None, &format!("\"{}\"", "a".repeat(MAX_FRAME))).is_err());
    host.server.send(Some("p99"), "1").unwrap();
}

#[test]
fn messages_keep_their_order() {
    let host = Host::new(quick());
    let (mut a, ..) = host.join("A");
    for i in 0..30 {
        say(&mut a, &format!(r#"{{"t":"m","d":{i}}}"#));
        host.server.send(None, &i.to_string()).unwrap();
    }
    for i in 0..30 {
        assert_eq!(host.event()["d"], i);
        assert_eq!(read(&mut a)["d"], i);
    }
}

#[test]
fn wrong_codes_lock_the_address() {
    let host = Host::new(Settings { lock: Duration::from_millis(400), ..quick() });
    let refused = |code: &str| {
        let mut ws = host.dial(&format!("code={code}&name=x"), None).unwrap();
        let answer = read(&mut ws);
        assert_eq!(answer["t"], "refused");
        assert_eq!(closed(&mut ws), Some(1000));
        answer["why"].as_str().unwrap().to_string()
    };
    for code in ["", "12", "abcd", &host.wrong_code(), &format!("{}0", host.code())] {
        assert_eq!(refused(code), "code");
    }
    assert_eq!(refused(&host.code()), "busy");
    assert!(host.quiet());
    std::thread::sleep(Duration::from_millis(450));
    host.join("A");
    for _ in 0..5 {
        assert_eq!(refused(&host.wrong_code()), "code");
    }
    assert_eq!(refused(&host.wrong_code()), "busy");
}

#[test]
fn a_ninth_guest_does_not_fit() {
    let host = Host::new(Settings { keep_place: Duration::from_millis(500), ..quick() });
    let mut all: Vec<_> = (0..8).map(|i| host.join(&format!("g{i}"))).collect();
    assert_eq!(all[7].1, "p9");
    let mut extra = host.dial(&format!("code={}&name=x", host.code()), None).unwrap();
    assert_eq!(read(&mut extra), serde_json::json!({"t": "refused", "why": "full"}));
    // A lost guest's place is kept for a while, then given away under a new id.
    drop(all.remove(0));
    assert_eq!(host.event(), serde_json::json!({"e": "leave", "id": "p2"}));
    let mut extra = host.dial(&format!("code={}&name=x", host.code()), None).unwrap();
    assert_eq!(read(&mut extra)["why"], "full");
    std::thread::sleep(Duration::from_millis(600));
    assert_eq!(host.join("late").1, "p10");
}

#[test]
fn a_lost_guest_gets_its_seat_back() {
    let host = Host::new(quick());
    let (a, id, token) = host.join("Asha");
    host.join("Ravi");
    drop(a);
    // Ravi's client was dropped too.
    let mut gone = [host.event()["id"].clone(), host.event()["id"].clone()];
    gone.sort_by_key(|v| v.to_string());
    assert_eq!(gone, ["p2", "p3"]);
    host.server.send(Some(&id), "\"missed\"").unwrap();
    let (mut a, hello) = host.resume(&token);
    assert_eq!((&hello["id"], &hello["token"]), (&id.as_str().into(), &token.as_str().into()));
    assert_eq!(host.event(), serde_json::json!({"e": "join", "id": id, "name": "Asha", "again": true}));
    host.server.send(Some(&id), "\"now\"").unwrap();
    assert_eq!(read(&mut a)["d"], "now");

    // Back again while the old connection still looks alive.
    let (mut a2, hello) = host.resume(&token);
    assert_eq!(hello["id"], "p2");
    assert_eq!(read(&mut a), serde_json::json!({"t": "bye", "why": "replaced"}));
    closed(&mut a);
    assert_eq!(host.event()["again"], true);
    assert!(host.quiet(), "the old connection must not report a leave");
    host.server.send(None, "2").unwrap();
    assert_eq!(read(&mut a2)["d"], 2);

    let (_x, hello) = host.resume("0123456789abcdef0123456789abcdef");
    assert_eq!(hello["id"], "p4", "an unknown token is a new guest");
    let mut y = host.dial(&format!("code={}&token={token}", host.wrong_code()), None).unwrap();
    assert_eq!(read(&mut y)["why"], "code", "a token does not replace the code");
}

#[test]
fn a_place_is_not_kept_for_ever() {
    let host = Host::new(Settings { keep_place: Duration::from_millis(200), ..quick() });
    let (a, _, token) = host.join("A");
    drop(a);
    assert_eq!(host.event()["e"], "leave");
    std::thread::sleep(Duration::from_millis(300));
    let (_a, hello) = host.resume(&token);
    assert_eq!(hello["id"], "p3");
    assert_eq!(host.event(), serde_json::json!({"e": "join", "id": "p3", "name": "Guest"}));
}

#[test]
fn kicked_guests_lose_their_token() {
    let host = Host::new(quick());
    let (mut a, id, token) = host.join("A");
    host.server.kick(&id);
    assert_eq!(read(&mut a), serde_json::json!({"t": "bye", "why": "kicked"}));
    assert_eq!(closed(&mut a), Some(1000));
    assert_eq!(host.event(), serde_json::json!({"e": "leave", "id": id}));
    assert!(host.quiet());
    let (_a, hello) = host.resume(&token);
    assert_ne!(hello["id"], "p2");
    host.server.kick("p99");
}

#[test]
fn oversize_and_binary_frames_end_the_link() {
    let host = Host::new(quick());
    let (mut a, _, token) = host.join("A");
    let frame = |size: usize| format!(r#"{{"t":"m","d":"{}"}}"#, "a".repeat(size - 16));
    say(&mut a, &frame(MAX_FRAME));
    assert_eq!(host.event()["d"].as_str().unwrap().len(), MAX_FRAME - 16);
    let _ = a.send(Message::text(frame(MAX_FRAME + 1)));
    assert_eq!(closed(&mut a), Some(1009));
    assert_eq!(host.event()["e"], "leave");
    let (mut a, _) = host.resume(&token);
    assert_eq!(host.event()["again"], true);
    a.send(Message::binary(vec![1, 2, 3])).unwrap();
    assert_eq!(closed(&mut a), Some(1003));
    assert_eq!(host.event()["e"], "leave");
    host.join("B");
}

#[test]
fn too_many_messages_end_the_link() {
    let host = Host::new(quick());
    let (mut a, ..) = host.join("A");
    for _ in 0..40 {
        say(&mut a, r#"{"t":"m","d":0}"#);
    }
    std::thread::sleep(Duration::from_millis(1100));
    for _ in 0..200 {
        if a.send(Message::text(r#"{"t":"m","d":1}"#)).is_err() {
            break;
        }
    }
    assert_eq!(closed(&mut a), Some(1008));
    let events: Vec<_> = std::iter::from_fn(|| Some(host.event())).take_while(|e| e["e"] == "msg").collect();
    assert_eq!(events.iter().filter(|e| e["d"] == 0).count(), 40, "a full second's worth is fine");
    assert!(events.len() < 100, "{}", events.len());
    assert!(host.quiet());
}

#[test]
fn too_many_bytes_end_the_link() {
    let host = Host::new(quick());
    let (mut a, ..) = host.join("A");
    let big = format!(r#"{{"t":"m","d":"{}"}}"#, "a".repeat(MAX_FRAME - 16));
    for _ in 0..20 {
        if a.send(Message::text(big.as_str())).is_err() {
            break;
        }
    }
    assert_eq!(closed(&mut a), Some(1008));
    let passed = std::iter::from_fn(|| Some(host.event())).take_while(|e| e["e"] == "msg").count();
    assert!((3..9).contains(&passed), "{passed}");
}

#[test]
fn foreign_pages_can_not_connect() {
    let host = Host::new(quick());
    let query = format!("code={}&name=x", host.code());
    let own = format!("http://127.0.0.1:{}", host.port());
    for origin in [&*own, "http://tauri.localhost"] {
        assert_eq!(read(&mut host.dial(&query, Some(origin)).unwrap())["t"], "hello");
        host.event();
        host.event(); // the client is gone again
    }
    for origin in ["https://evil.example", "null", "", "http://127.0.0.1", "https://tauri.localhost", "http://tauri.localhost:1", "http://localhost:47800"] {
        match host.dial(&query, Some(origin)) {
            Err(WsError::Http(answer)) => assert_eq!(answer.status(), 403, "{origin}"),
            other => panic!("{origin}: {:?}", other.map(|_| ())),
        }
    }
    // A name that points here, as in DNS rebinding.
    let upgrade = "GET /ws HTTP/1.1\r\nHost: evil.example\r\nOrigin: http://evil.example\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n";
    assert!(raw(host.port(), upgrade).starts_with("HTTP/1.1 403"));
    assert!(host.quiet());
}

#[test]
fn silent_guests_are_dropped() {
    let host = Host::new(Settings {
        ping_every: Duration::from_millis(100),
        lost_after: Duration::from_millis(400),
        ..quick()
    });
    let (silent, ..) = host.join("A");
    let (mut lively, ..) = host.join("B");
    // Reading answers the pings.
    if let MaybeTlsStream::Plain(s) = lively.get_mut() {
        s.set_read_timeout(Some(Duration::from_millis(50))).unwrap();
    }
    let start = StdInstant::now();
    while start.elapsed() < Duration::from_millis(1200) {
        let _ = lively.read();
    }
    assert_eq!(host.event(), serde_json::json!({"e": "leave", "id": "p2"}));
    assert!(host.quiet());
    drop(silent);
}

#[test]
fn a_slow_guest_holds_up_nobody() {
    let host = Host::new(quick());
    let (slow, slow_id, token) = host.join("Slow");
    let (mut quick, ..) = host.join("Quick");
    let big = format!("\"{}\"", "a".repeat(60_000));
    let start = StdInstant::now();
    for _ in 0..400 {
        host.server.send(None, &big).unwrap();
        assert_eq!(read(&mut quick)["d"].as_str().unwrap().len(), 60_000);
    }
    assert!(start.elapsed() < Duration::from_secs(8), "{:?}", start.elapsed());
    assert_eq!(host.event(), serde_json::json!({"e": "leave", "id": slow_id}));
    let (_back, hello) = host.resume(&token);
    assert_eq!(hello["id"], slow_id.as_str());
    drop(slow);
}

#[test]
fn stops_cleanly_and_starts_again_on_the_same_port() {
    let settings = quick();
    let host = Host::new(settings.clone());
    let (port, code) = (host.port(), host.code());
    let (mut a, _, token) = host.join("A");
    let idle = StdStream::connect(("127.0.0.1", port)).unwrap();
    host.server.send(None, "\"last\"").unwrap();
    let start = StdInstant::now();
    let Host { server, events } = host;
    drop(server);
    assert!(start.elapsed() < Duration::from_millis(500), "{:?}", start.elapsed());
    assert!(StdStream::connect(("127.0.0.1", port)).is_err(), "the port must be closed");
    let first = read(&mut a);
    let last = if first["t"] == "m" { read(&mut a) } else { first };
    assert_eq!(last, serde_json::json!({"t": "bye"}));
    assert_eq!(closed(&mut a), Some(1000));
    assert!(events.recv_timeout(Duration::from_millis(200)).is_err(), "no events after the end");
    drop(idle);

    for _ in 0..10 {
        let again = Host::new(settings.clone());
        assert_eq!(again.port(), port);
        let (_b, hello) = again.resume(&token);
        // One chance in 10,000 that the codes are equal.
        if again.code() == code || hello["t"] == "hello" {
            assert_eq!(hello["id"], "p2");
        }
    }
}

#[test]
fn takes_a_nearby_port_and_frees_it() {
    let settings = quick();
    let one = Host::new(settings.clone());
    let two = Host::new(settings.clone());
    assert_eq!((one.port(), two.port()), (settings.port, settings.port + 1));
    let info = two.server.info();
    assert_eq!((info.port, info.code), (two.port(), two.code()));
    assert!(info.urls.iter().all(|u| u.starts_with("http://") && u.ends_with(&format!(":{}", two.port())) && !u.contains("127.0.0.1")));
}

#[test]
fn one_address_can_not_take_every_connection() {
    let host = Host::new(quick());
    let idle: Vec<_> = (0..MAX_CONNECTIONS_EACH).map(|_| StdStream::connect(("127.0.0.1", host.port())).unwrap()).collect();
    std::thread::sleep(Duration::from_millis(200));
    assert_eq!(get_or_nothing(host.port()), "");
    drop(idle);
    std::thread::sleep(Duration::from_millis(200));
    assert!(get_or_nothing(host.port()).starts_with("HTTP/1.1 200"));
}

fn get_or_nothing(port: u16) -> String {
    let mut s = StdStream::connect(("127.0.0.1", port)).unwrap();
    let _ = s.write_all(format!("GET / HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\n\r\n").as_bytes());
    let mut out = String::new();
    let _ = s.read_to_string(&mut out);
    out
}

#[test]
fn names_are_cleaned() {
    assert_eq!(clean_name("  Asha  "), "Asha");
    assert_eq!(clean_name("a\u{0}b\u{7f}\u{202e}c\r\n"), "abc");
    assert_eq!(clean_name(&"é".repeat(50)), "é".repeat(20));
    assert_eq!(clean_name("क्ष\u{200d}"), "क्ष\u{200d}");
    for empty in ["", " \t ", "\u{200b}\u{feff}", "\u{200d} \u{200d}"] {
        assert_eq!(clean_name(empty), "Guest");
    }
}

#[test]
fn codes_have_four_digits() {
    for _ in 0..500 {
        let code = room_code().unwrap();
        assert!(code.len() == 4 && code.bytes().all(|b| b.is_ascii_digit()), "{code}");
    }
}

#[test]
fn events_reach_the_page_as_one_string() {
    let event = "{\"d\":\"\\\"</script>');alert(1)//\u{2028}\"}";
    let call = page_call(event);
    assert!(!call.contains('<') && !call.contains('\u{2028}'));
    let literal = call.strip_prefix("window.__lan&&window.__lan(").unwrap().strip_suffix(')').unwrap();
    assert_eq!(serde_json::from_str::<String>(literal).unwrap(), event);
}

#[test]
fn picks_the_right_address() {
    let ip = |s: &str| s.parse::<Ipv4Addr>().unwrap();
    let pick = |list: &[(&str, &str)], route: Option<&str>| {
        let list: Vec<_> = list.iter().map(|(n, a)| (n.to_string(), ip(a))).collect();
        net::best_first(&list, route.map(ip)).iter().map(|a| a.to_string()).collect::<Vec<_>>()
    };
    let lo = ("lo", "127.0.0.1");
    // Wi-Fi with mobile data and a VPN beside it.
    assert_eq!(
        pick(&[lo, ("rmnet_data0", "10.20.30.40"), ("tun0", "10.8.0.2"), ("wlan0", "192.168.1.5")], Some("10.8.0.2")),
        ["192.168.1.5"]
    );
    // Hotspot on mobile data, on newer and older phones.
    assert_eq!(pick(&[lo, ("ccmni1", "10.1.2.3"), ("ap0", "192.168.43.1")], Some("10.1.2.3")), ["192.168.43.1"]);
    assert_eq!(pick(&[("rmnet0", "10.1.2.3"), ("wlan0", "192.168.43.1")], Some("10.1.2.3")), ["192.168.43.1"]);
    // Hotspot that shares the Wi-Fi.
    assert_eq!(pick(&[("wlan0", "192.168.1.5"), ("wlan1", "10.77.1.1")], Some("192.168.1.5")), ["10.77.1.1", "192.168.1.5"]);
    assert_eq!(pick(&[("wlan0", "192.168.1.5"), ("swlan0", "10.77.1.9")], Some("192.168.1.5")), ["10.77.1.9", "192.168.1.5"]);
    // A router that hands out public addresses is no use: guests are refused there.
    assert_eq!(pick(&[lo, ("wlan0", "8.8.4.4")], Some("8.8.4.4")), [""; 0]);
    assert_eq!(pick(&[("wlan0", "169.254.3.4"), ("eth0", "172.16.0.9")], None), ["172.16.0.9", "169.254.3.4"]);
}

#[test]
fn only_nearby_peers() {
    for (ip, ok) in [
        ("192.168.1.9", true), ("10.0.0.1", true), ("172.31.1.1", true), ("169.254.1.1", true), ("127.0.0.1", true),
        ("8.8.8.8", false), ("172.32.0.1", false), ("100.64.0.1", false), ("192.169.0.1", false), ("::1", false),
    ] {
        assert_eq!(net::is_local(ip.parse().unwrap()), ok, "{ip}");
    }
}

/// The real web files, looked up the way guests get them.
#[test]
fn embedded_files_are_exact() {
    let app = tauri::test::mock_builder().build(tauri::generate_context!()).unwrap();
    let files = embedded_files(app.handle());
    let index = files("/index.html").unwrap();
    assert!(String::from_utf8(index.bytes).unwrap().contains("<script"));
    let csp = index.csp.unwrap();
    for part in ["ws:", "https://0.peerjs.com", "wss://0.peerjs.com", "frame-ancestors 'none'"] {
        assert!(csp.contains(part), "{csp}");
    }
    assert!(files("/mp.js").is_some() || !std::path::Path::new("../frontend/mp.js").exists());
    for path in ["", "/", "index.html", "/index", "/nope", "/fonts", "/../Cargo.toml"] {
        assert!(files(path).is_none(), "{path}");
    }
}
