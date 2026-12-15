//! Card night for Android.
//!
//! The web game is compiled into this library. Rust serves it to the system
//! WebView with a content security policy, keeps the WebView on the app's own
//! pages, supplies the script behind the back button and keeps the saves safe.
//! While the player hosts a room it also serves the game to the local network.

mod lan;
mod storage;

use tauri::{
    webview::{Color, PageLoadEvent},
    App, Manager, Url, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};

/// The page's dark teal, shown until the first paint.
const BACKGROUND: Color = Color(0x07, 0x3c, 0x46, 0xff);

/// Defines `window.__cardNightBack()`, called by MainActivity.
const BACK_BUTTON: &str = include_str!("back.js");

/// Asks for an update when the WebView is too old for the game's scripts.
const OLD_WEBVIEW: &str = include_str!("old.js");

/// Runs `storage.js` with the last save in scope.
fn storage_script(saved: Option<String>) -> String {
    let saved = serde_json::to_string(&saved.unwrap_or_default()).unwrap_or_else(|_| "''".into());
    format!("(()=>{{const SAVED={saved};{}}})()", include_str!("storage.js"))
}

/// True for pages embedded in the app. Tauri serves them from
/// `http://tauri.localhost` on Android and from `tauri://localhost` on a
/// desktop build. Saves are tied to this origin, so it must not change
/// between releases.
fn is_own_page(url: &Url) -> bool {
    matches!(
        (url.scheme(), url.host_str(), url.port()),
        ("http", Some("tauri.localhost"), None) | ("tauri", Some("localhost"), None)
    )
}

fn open_window(app: &mut App) -> Result<(), Box<dyn std::error::Error>> {
    let store = storage::Store::new(app.path().app_data_dir()?);
    let restore = storage_script(store.read());
    app.manage(store);
    WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .background_color(BACKGROUND)
        .initialization_script(OLD_WEBVIEW)
        .initialization_script(restore)
        .initialization_script(BACK_BUTTON)
        .on_navigation(is_own_page)
        .on_page_load(|window, page| {
            // A page that starts over knows nothing of the room it had open.
            if page.event() == PageLoadEvent::Started {
                window.state::<lan::Lan>().stop();
            }
        })
        .build()?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            storage::save_profile,
            lan::lan_start,
            lan::lan_stop,
            lan::lan_info,
            lan::lan_send,
            lan::lan_kick
        ])
        .manage(lan::Lan::default())
        .on_window_event(|window, event| {
            if let WindowEvent::Destroyed = event {
                window.state::<lan::Lan>().stop();
            }
        })
        .setup(open_window)
        .run(tauri::generate_context!())
        .expect("Card night could not start");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn own(url: &str) -> bool {
        is_own_page(&url.parse().unwrap())
    }

    #[test]
    fn only_embedded_pages_may_load() {
        assert!(own("http://tauri.localhost/#poker"));
        assert!(own("tauri://localhost/index.html"));
        assert!(!own("https://example.com/"));
        assert!(!own("http://tauri.localhost.example.com/"));
        assert!(!own("http://tauri.localhost:8080/"));
        assert!(!own("file:///sdcard/index.html"));
        assert!(!own("javascript:alert(1)"));
    }

    /// Every file in frontend/ must come back out of the binary unchanged.
    #[test]
    fn frontend_is_embedded() {
        fn walk(dir: &std::path::Path, out: &mut Vec<std::path::PathBuf>) {
            for entry in std::fs::read_dir(dir).unwrap() {
                let path = entry.unwrap().path();
                if path.is_dir() {
                    walk(&path, out)
                } else {
                    out.push(path)
                }
            }
        }
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../frontend");
        let mut files = Vec::new();
        walk(&root, &mut files);
        assert!(files.iter().any(|f| f.ends_with("index.html")));

        let context: tauri::Context<tauri::Wry> = tauri::generate_context!();
        for file in files {
            let key = format!("/{}", file.strip_prefix(&root).unwrap().display());
            let bytes = context
                .assets()
                .get(&key.as_str().into())
                .unwrap_or_else(|| panic!("{key} is missing"));
            if !key.ends_with(".html") {
                assert_eq!(bytes.as_ref(), std::fs::read(&file).unwrap(), "{key} differs");
            }
        }
    }
}
