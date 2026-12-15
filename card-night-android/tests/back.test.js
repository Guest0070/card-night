const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../src-tauri/src/back.js'), 'utf8');

function page(view, { dialogs = [], setupWhenEmpty = false, noShell = false } = {}) {
  const log = [];
  const make = ({ id, onCancel }) => ({
    id, open: true,
    dispatchEvent() { onCancel?.(K); return true; },
    close() { this.open = false; log.push('close ' + id); },
  });
  const K = { view, games: {}, show(v) { K.view = v; log.push('show ' + v); } };
  const list = dialogs.map(make);
  K.games[view] = { show() { if (setupWhenEmpty) list.find((d) => d.id === 'gd').open = true; } };
  const window = noShell ? {} : { K };
  const document = { querySelectorAll: () => list.filter((d) => d.open) };
  class Event { constructor(type) { this.type = type; } }
  new Function('window', 'document', 'Event', src)(window, document, Event);
  return { back: () => window.__cardNightBack(), K, list, log };
}

test('home screen leaves the app', () => assert.equal(page('home').back(), false));
test('page not ready leaves the app', () => assert.equal(page('', { noShell: true }).back(), false));
test('a game goes home, then the app is left', () => {
  const p = page('roulette');
  assert.equal(p.back(), true);
  assert.equal(p.K.view, 'home');
  assert.equal(p.back(), false);
});
test('a dialog over a running game only closes', () => {
  const p = page('poker', { dialogs: [{ id: 'gd' }] });
  assert.equal(p.back(), true);
  assert.equal(p.list[0].open, false);
  assert.equal(p.K.view, 'poker');
});
test('a first-run setup dialog goes home', () => {
  const p = page('rummy', { dialogs: [{ id: 'gd' }], setupWhenEmpty: true });
  assert.equal(p.back(), true);
  assert.equal(p.list[0].open, false);
  assert.equal(p.K.view, 'home');
});
test('the lobby gets a cancel event', () => {
  const p = page('teen-patti', { dialogs: [{ id: 'lobby', onCancel: (K) => K.show('home') }] });
  assert.equal(p.back(), true);
  assert.deepEqual(p.log, ['show home', 'close lobby']);
});
