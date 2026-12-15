//! Keeps a copy of the player's saves in the app's own folder.
//!
//! The page saves to the WebView's localStorage, which Android can clear on its
//! own. Every save is also written here, and put back if localStorage is empty.

use std::{fs, io::Write, path::{Path, PathBuf}, sync::Mutex};

const FILE: &str = "save.json";
const LIMIT: usize = 2 * 1024 * 1024;

pub struct Store {
    dir: PathBuf,
    lock: Mutex<()>,
}

impl Store {
    pub fn new(dir: PathBuf) -> Self {
        Self { dir, lock: Mutex::new(()) }
    }

    /// The last good save, or the one before it if the file was damaged.
    pub fn read(&self) -> Option<String> {
        [FILE, "save.old.json"].iter().find_map(|name| valid(&self.dir.join(name)))
    }

    /// Writes to a second file first, so a crash never leaves half a save.
    pub fn write(&self, data: &str) -> Result<(), String> {
        if data.len() > LIMIT {
            return Err("save is too large".into());
        }
        if !is_profile(data) {
            return Err("save is not valid".into());
        }
        let _guard = self.lock.lock().map_err(|e| e.to_string())?;
        self.replace(data).map_err(|e| e.to_string())
    }

    fn replace(&self, data: &str) -> std::io::Result<()> {
        fs::create_dir_all(&self.dir)?;
        let (now, next) = (self.dir.join(FILE), self.dir.join("save.new.json"));
        let mut file = fs::File::create(&next)?;
        file.write_all(data.as_bytes())?;
        file.sync_all()?;
        if valid(&now).is_some() {
            fs::rename(&now, self.dir.join("save.old.json"))?;
        }
        fs::rename(next, now)
    }
}

fn is_profile(data: &str) -> bool {
    matches!(serde_json::from_str::<serde_json::Value>(data), Ok(v) if v["chips"].is_number())
}

fn valid(path: &Path) -> Option<String> {
    fs::read_to_string(path).ok().filter(|text| is_profile(text))
}

#[tauri::command]
pub async fn save_profile(data: String, store: tauri::State<'_, Store>) -> Result<(), String> {
    store.write(&data)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saves_survive_damage_and_bad_input() {
        let dir = std::env::temp_dir().join(format!("cardnight-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let store = Store::new(dir.clone());
        assert_eq!(store.read(), None);
        store.write(r#"{"chips":100}"#).unwrap();
        store.write(r#"{"chips":200}"#).unwrap();
        assert_eq!(store.read().unwrap(), r#"{"chips":200}"#);
        assert!(store.write("not json").is_err());
        assert!(store.write("{}").is_err());
        assert!(store.write(&format!(r#"{{"chips":1,"x":"{}"}}"#, "a".repeat(LIMIT))).is_err());
        fs::write(dir.join(FILE), r#"{"chips":2"#).unwrap();
        assert_eq!(store.read().unwrap(), r#"{"chips":100}"#);
        store.write(r#"{"chips":300}"#).unwrap();
        assert_eq!(store.read().unwrap(), r#"{"chips":300}"#);
        fs::remove_dir_all(dir).unwrap();
    }
}
