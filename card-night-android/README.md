# Card night for Android

An Android app around the Card night web game. The app is written in Rust with
[Tauri 2](https://tauri.app). The web files are compiled into the app, so it
works without a connection. One phone can also host a room, and others on the
same Wi-Fi or hotspot join from the app or from any browser.

- `src-tauri/src/lib.rs` (Rust): opens the window, serves the embedded files,
  blocks every page that is not part of the app.
- `src-tauri/src/storage.rs` and `storage.js`: keep a second copy of the saves in
  the app's own folder and put it back if the WebView loses its data.
- `src-tauri/src/lan.rs` and `lan/`: the room server (see "Playing together").
- `src-tauri/src/back.js`: what the back button does inside the page.
- `src-tauri/src/old.js`: asks for an update if the WebView is too old to run the
  games.
- `src-tauri/tauri.conf.json`: name, version, content security policy.
- `src-tauri/gen/android/`: the Android project Tauri generated, with our
  `MainActivity.kt` (system bars, back button, screen stays on in a game).
- `icons/`: icon sources. `python3 icons/make_icons.py` redraws the launcher
  icons (needs Pillow).

The games themselves run as JavaScript in the phone's WebView.

## Playing together

When the player opens a room, the app starts a small server on the phone, on
port 47800 or the next free one. It sends the game's web files to guests and
passes messages between them and the host's page. The host's page runs the game.
The server stops when the room closes, when the page reloads and when the app is
closed. It never runs at other times.

Guests open the host's address, such as `http://192.168.1.5:47800`, and type the
4 digit code. Up to 8 can join.

What the host's page calls:

| Call | Result |
| --- | --- |
| `lan_start {name}` | `{urls, port, code}`, best address first. Closes a room that was open. `urls` is empty without a network. |
| `lan_info` | The same for the open room, with current addresses, or null. |
| `lan_send {to, data}` | Sends JSON text to one guest, or to all if `to` is null. |
| `lan_kick {id}` | Removes a guest for good. |
| `lan_stop` | Closes the room. |

Events arrive at `window.__lan(text)`: `{"e":"join","id","name"}` (with
`"again":true` after a lost connection), `{"e":"leave","id"}` and
`{"e":"msg","id","d"}`. Names and messages come from other people, so the page
must escape them before it shows them.

Guests connect to `ws://<address>/ws?code=&name=&token=`. They get
`{"t":"hello","id","token"}`, or `{"t":"refused","why":"code|full|busy"}`. After
that both sides send `{"t":"m","d":...}`. `{"t":"bye"}` means the host left;
with `"why":"kicked"` or `"why":"replaced"` only this guest is out. A guest may
send `{"t":"ping"}` to check that the host still answers `{"t":"pong"}`.

### Safety

- Only private, link-local and loopback addresses may connect, and not over
  mobile data or a VPN.
- A web page may connect only if it came from this server or is the app itself.
- Five wrong codes lock an address for a minute, then 2, 4, 8 and 16.
- A guest is cut off above 64 KB a message or 40 messages a second, after 15
  seconds of silence, or when it can't keep up. It may return to its seat within
  3 minutes.
- Guests can read the game's web files, nothing else on the phone.
- The connection is not encrypted. Someone on the same network with the right
  tools could read the cards, so play on a network you trust.

### Limits

- The host must keep the app open. The screen stays on in a room, but once the
  host switches to another app, Android slows the page down and after a while
  may freeze the app. Guests then lose the connection. If the host comes back
  soon they rejoin their seats; if Android closed the app, the room is gone.
  There is no background service, because the game runs in the page and would
  stall anyway.
- Some public and college networks keep devices apart. Use a phone's hotspot.
- Guests on mobile data can't join this way.

### Permissions

- `INTERNET`: Android asks this of any app that opens a network connection,
  local ones too. People are not prompted for it.
- Unencrypted connections are allowed (`usesCleartextTraffic`), because phones
  on a home network have no certificates and Android can't limit this to local
  addresses. The app still opens no pages but its own, and the content security
  policy allows scripts from the app only.
- `0.peerjs.com` is in the policy for rooms through a browser link. The app
  contacts it only when the player picks that way.

## Build

You need Linux or macOS, Rust, Node 20 or newer, JDK 17 or newer, and the
Android SDK with `platforms;android-36`, `build-tools;36.0.0` and
`ndk;27.2.12479018`.

    rustup target add aarch64-linux-android armv7-linux-androideabi
    export ANDROID_HOME=/path/to/android-sdk
    export KEY_PROPS=/path/to/key.properties
    bash build.sh

The web files come from the folder above this one, or from `WEB_DIR` if you set
it. They are copied to `frontend/`, which is not committed. The signed APK and a
source zip go to `../out` (or `OUT_DIR`).

## Signing key

The key is not in this repo and must never be. `key.properties` looks like this:

    storeFile=/path/to/cardnight.jks
    keyAlias=cardnight
    storePassword=...
    keyPassword=...

To make your own:

    keytool -genkeypair -keystore cardnight.jks -alias cardnight -keyalg RSA -keysize 4096 -validity 10950

Back up the keystore and its password. Android only installs an update over the
old app if both are signed with the same key. Without it, people have to
uninstall first, and that deletes their chips and stats.

## New version

Raise `version` and `bundle.android.versionCode` in `src-tauri/tauri.conf.json`,
and `version` in `src-tauri/Cargo.toml`.
Keep the identifier and do not turn on `useHttpsScheme`: saves belong to the
address `http://tauri.localhost`, and changing it hides them.

## Tests

    npm test                          # back button, old WebView message
    cd src-tauri && cargo test --lib  # navigation lock, embedded files, saves, rooms

On Linux the Rust tests need `libwebkit2gtk-4.1-dev`. Copy the web files to
`frontend/` first (`build.sh` does it).
