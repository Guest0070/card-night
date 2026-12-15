fn main() {
    // Android 15 phones may use 16 KB memory pages.
    if std::env::var("TARGET").as_deref() == Ok("aarch64-linux-android") {
        println!("cargo:rustc-link-arg-cdylib=-Wl,-z,max-page-size=16384");
    }
    tauri_build::build()
}
