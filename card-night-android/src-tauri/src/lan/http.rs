//! Just enough HTTP: read one request, send one embedded file, close.

use super::Files;
use std::{net::Ipv4Addr, time::Duration};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::TcpStream,
    time::timeout,
};

const HEAD_LIMIT: usize = 8 * 1024;

pub struct Request {
    pub method: String,
    /// Path and query, as sent.
    pub target: String,
    pub headers: Vec<(String, String)>,
    /// Bytes that arrived after the headers.
    pub rest: Vec<u8>,
}

impl Request {
    /// The header's value, or None if it is missing or sent twice.
    pub fn header(&self, name: &str) -> Option<&str> {
        let mut found = self.headers.iter().filter(|(n, _)| n.eq_ignore_ascii_case(name));
        match (found.next(), found.next()) {
            (Some((_, value)), None) => Some(value.trim()),
            _ => None,
        }
    }

    pub fn has(&self, name: &str) -> bool {
        self.headers.iter().any(|(n, _)| n.eq_ignore_ascii_case(name))
    }

    fn lists(&self, name: &str, word: &str) -> bool {
        self.header(name).is_some_and(|v| v.split(',').any(|w| w.trim().eq_ignore_ascii_case(word)))
    }

    /// The key to answer, if this is a proper WebSocket request.
    pub fn websocket_key(&self) -> Option<&str> {
        let ok = self.method == "GET"
            && self.lists("upgrade", "websocket")
            && self.lists("connection", "upgrade")
            && self.header("sec-websocket-version") == Some("13");
        self.header("sec-websocket-key").filter(|key| ok && key.len() == 24)
    }

    /// Guests open a plain IP address. Refusing names stops a website from
    /// pointing its own domain at this phone (DNS rebinding).
    pub fn host_is_address(&self) -> bool {
        let Some(host) = self.header("host") else { return false };
        let (name, port) = host.rsplit_once(':').unwrap_or((host, "80"));
        port.parse::<u16>().is_ok() && (name.eq_ignore_ascii_case("localhost") || name.parse::<Ipv4Addr>().is_ok())
    }

    /// Browsers always send Origin with a WebSocket request. It must be a page
    /// from this server or the Card night app.
    pub fn origin_is_ours(&self) -> bool {
        if !self.has("origin") {
            return true;
        }
        let (Some(origin), Some(host)) = (self.header("origin"), self.header("host")) else { return false };
        origin == "http://tauri.localhost" || origin.eq_ignore_ascii_case(&format!("http://{host}"))
    }
}

/// None when the peer sent something that is not HTTP, too much, or too slowly.
pub async fn read(stream: &mut TcpStream) -> Option<Request> {
    timeout(Duration::from_secs(10), async {
        let mut buf = Vec::with_capacity(1024);
        loop {
            if let Some(end) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                return parse(&buf, end + 4);
            }
            if buf.len() > HEAD_LIMIT || stream.read_buf(&mut buf).await.ok()? == 0 {
                return None;
            }
        }
    })
    .await
    .ok()?
}

fn parse(buf: &[u8], end: usize) -> Option<Request> {
    let text = std::str::from_utf8(&buf[..end]).ok()?;
    let mut lines = text.split("\r\n");
    let mut first = lines.next()?.split(' ');
    let (method, target, version) = (first.next()?, first.next()?, first.next()?);
    if first.next().is_some() || !target.starts_with('/') || !version.starts_with("HTTP/1.") {
        return None;
    }
    let mut headers = Vec::new();
    for line in lines.take_while(|l| !l.is_empty()) {
        let (name, value) = line.split_once(':')?;
        headers.push((name.to_string(), value.to_string()));
    }
    Some(Request { method: method.into(), target: target.into(), headers, rest: buf[end..].to_vec() })
}

fn mime(path: &str) -> &'static str {
    match path.rsplit('.').next().unwrap_or_default() {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "txt" => "text/plain; charset=utf-8",
        "json" => "application/json",
        "webmanifest" => "application/manifest+json",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "ico" => "image/x-icon",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "mp3" => "audio/mpeg",
        "ogg" => "audio/ogg",
        "wav" => "audio/wav",
        "wasm" => "application/wasm",
        _ => "application/octet-stream",
    }
}

/// Answers with an embedded file. The path is only ever looked up by its exact
/// name, never opened on disk, so "../" and the like simply don't exist.
pub async fn serve(stream: &mut TcpStream, request: &Request, files: &Files) {
    if request.method != "GET" && request.method != "HEAD" {
        return refuse(stream, "405 Method Not Allowed").await;
    }
    let path = request.target.split(['?', '#']).next().unwrap_or("/");
    let path = if path == "/" { "/index.html" } else { path };
    let Some(file) = files(path) else {
        return refuse(stream, "404 Not Found").await;
    };
    let csp = file.csp.map(|csp| format!("Content-Security-Policy: {csp}\r\n")).unwrap_or_default();
    let head = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: {}\r\nContent-Length: {}\r\n{csp}Cache-Control: no-cache\r\n\
         X-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n",
        mime(path),
        file.bytes.len()
    );
    let body: &[u8] = if request.method == "HEAD" { &[] } else { &file.bytes };
    let _ = timeout(Duration::from_secs(60), async {
        stream.write_all(head.as_bytes()).await?;
        stream.write_all(body).await
    })
    .await;
    close(stream).await;
}

pub async fn refuse(stream: &mut TcpStream, status: &str) {
    let text = format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/plain\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{status}",
        status.len()
    );
    let _ = timeout(Duration::from_secs(5), stream.write_all(text.as_bytes())).await;
    close(stream).await;
}

/// Closes our side and reads what is left, so the last bytes are not lost to a
/// connection reset.
pub async fn close(stream: &mut TcpStream) {
    let _ = timeout(Duration::from_secs(1), async {
        let _ = stream.shutdown().await;
        let mut junk = [0; 4096];
        while matches!(stream.read(&mut junk).await, Ok(n) if n > 0) {}
    })
    .await;
}
