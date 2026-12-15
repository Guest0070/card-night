// Injected by lib.rs before the page loads. Written in old-fashioned JavaScript
// on purpose: a WebView from before about Chrome 108 can't read the game's own
// scripts, and would show an empty screen.
(function () {
  var unreadable = false;
  window.addEventListener('error', function (e) {
    if (/SyntaxError/.test(String(e && e.message))) unreadable = true;
  });
  // "load" comes even when every script of the page failed.
  window.addEventListener('load', function () {
    if (window.K && window.K.loaded) return; // the page's last script sets this
    var version = /Chrome\/(\d+)/.exec(navigator.userAgent);
    if (!unreadable && !(version && Number(version[1]) < 108)) return;
    var text = document.createElement('p');
    text.setAttribute('role', 'alert');
    text.style.cssText = 'margin:0;padding:30vh 24px 0;font:20px/1.5 sans-serif;text-align:center;color:#fff';
    text.appendChild(document.createTextNode(
      'Please update Android System WebView from the Play Store, then open Card night again.'));
    document.body.innerHTML = '';
    document.body.style.cssText = 'display:block;margin:0;background:#073c46';
    document.body.appendChild(text);
  });
})();
