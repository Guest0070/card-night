// Injected by lib.rs before the page loads, after `const SAVED = "..."`.
// Puts the app's own copy back if the WebView lost its data, then sends every
// later save to Rust.
// Only the app's own page has these saves. Guests play on a page served over the
// network, where this script is never added.
if (location.hostname !== 'tauri.localhost' && location.protocol !== 'tauri:') return;
const KEY = 'teenpatti-v1';
if (SAVED && !localStorage.getItem(KEY)) localStorage.setItem(KEY, SAVED);
let last = localStorage.getItem(KEY), timer = 0;
const send = () => {
  clearTimeout(timer);
  timer = 0;
  const data = localStorage.getItem(KEY);
  if (!data || data === last) return;
  last = data;
  window.__TAURI_INTERNALS__.invoke('save_profile', { data }).catch(() => { last = null; });
};
const setItem = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
  setItem.call(this, key, value);
  if (this === localStorage && key === KEY && !timer) timer = setTimeout(send, 700);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) send(); });
addEventListener('pagehide', send);
if (last && last !== SAVED) { last = null; timer = setTimeout(send, 1500); }
