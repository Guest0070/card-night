// The message for phones whose WebView is too old for the game's scripts.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../src-tauri/src/old.js'), 'utf8');

function open({ chrome, syntaxError, K }) {
  const on = {}, shown = [];
  const body = { style: {}, innerHTML: 'game', appendChild: p => shown.push(p.text) };
  const window = { K, addEventListener: (name, f) => { on[name] = f; } };
  const document = {
    body,
    createElement: () => ({ style: {}, setAttribute() {}, appendChild(t) { this.text = t; } }),
    createTextNode: t => t,
  };
  vm.runInNewContext(code, { window, document, navigator: { userAgent: `Mozilla/5.0 Chrome/${chrome}.0.0.0 Mobile` } });
  if (syntaxError) on.error({ message: 'Uncaught SyntaxError: Unexpected token' });
  on.load();
  return shown.join();
}

test('an old WebView gets the message', () => {
  assert.match(open({ chrome: 74, syntaxError: true }), /^Please update Android System WebView/);
  assert.match(open({ chrome: 100 }), /^Please update/);
  assert.match(open({ chrome: 100, K: {} }), /^Please update/);
});

test('a page that works is left alone', () => {
  assert.equal(open({ chrome: 100, K: { loaded: 1 } }), '');
  assert.equal(open({ chrome: 140, K: { loaded: 1 } }), '');
  assert.equal(open({ chrome: 140 }), '');
});

test('old WebViews can read it', () => {
  const plain = code.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(plain, /=>|`|\b(let|const|class|async)\b|\?\.|\?\?/);
});
