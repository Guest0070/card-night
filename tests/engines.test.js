// Rules checked without a browser: node --test tests/*.test.js
// Set SITE to test another copy of the site.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const site = process.env.SITE || path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(site, f), 'utf8');
const engine = (f, names, a = '/*ENGINE*/', b = '/*END*/') => new Function(read(f).split(a)[1].split(b)[0] + `;return {${names}}`)(); // not eval: that keeps the engines from being optimised
const shuffled = d => { d = d.slice(); for (let i = d.length - 1; i; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; };
const deck = []; for (let r = 2; r < 15; r++) for (let s = 0; s < 4; s++) deck.push({ r, s });

test('every script loads without a syntax error', () => {
  for (const m of read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
  for (const f of fs.readdirSync(site)) if (f.endsWith('.js')) new Function(read(f));
});

test('Teen Patti: the best joker completion equals trying all 52 cards', () => {
  const T = engine('tp-engine.js', 'raw,base,wilds');
  for (const v of ['lowjoker', 'highjoker', 'ak47', 'y1942', 'joker:7', 'joker:14', 'joker:2']) {
    for (let i = 0; i < 52; i++) for (let j = i + 1; j < 52; j++) for (let k = j + 1; k < 52; k++) {
      const c = [deck[i], deck[j], deck[k]], w = T.wilds(c, v), n = c.filter(x => !w(x));
      if (n.length !== 2 || n[0].r === n[1].r) continue;
      let m = 0; for (const x of deck) if (!n.some(y => y.r === x.r && y.s === x.s)) m = Math.max(m, T.base([n[0], n[1], x]));
      if (T.raw(c, v) !== m) assert.fail(`${v} ${JSON.stringify(c)}: ${T.raw(c, v)} instead of ${m}`);
    }
  }
});

test('Teen Patti: the strength table for joker games is quick to build', () => {
  const T = engine('tp-engine.js', 'pct,DECK'), t = process.hrtime.bigint();
  T.pct(T.DECK.slice(3, 6), 'lowjoker');
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  assert.ok(ms < 250, `${ms.toFixed(0)} ms`);
});

test('Teen Patti: chips are conserved in every variation', () => {
  const T = engine('tp-engine.js', 'VAR,newHand,legal,act,answer,ai,aiAccept'), ai = { look: .2, agg: .6, bluff: .2, tight: 1, stay: .3 };
  for (const v of [...Object.keys(T.VAR), 'mix']) for (let g = 0; g < 60; g++) {
    const P = Array.from({ length: 2 + g % 4 }, (_, i) => ({ ai, chips: g % 3 ? 20000 : 400 + i * 300 })), all = P.reduce((a, p) => a + p.chips, 0), G = T.newHand(P, 0, 100, v);
    for (let n = 0; !G.over; n++) { assert.ok(n < 500); const i = G.turn; if (G.v !== 'blind' && !P[i].seen && P[i].blinds >= 4) T.act(G, i, 'see'); T.act(G, i, T.ai(G, i)); if (G.side) T.answer(G, T.aiAccept(G, G.side.to)); }
    assert.equal(P.reduce((a, p) => a + p.chips, 0), all, v);
  }
});

test('poker: chips are conserved and most friends see a cheap flop', () => {
  const E = engine('poker.js', 'open,can,go,deal,bot'), idx = read('core.js');
  const ais = [...idx.matchAll(/name:'(\w+)',note:'[^']*',ai:(\{[^}]*\})/g)].map(m => eval('(' + m[2] + ')')); assert.equal(ais.length, 4);
  let seen = 0; const N = 400;
  for (let g = 0; g < N; g++) {
    const P = [{ chips: 5000 }, ...ais.map(ai => ({ chips: g % 4 ? 5000 : 300 + g, ai }))], all = P.reduce((a, p) => a + p.chips, 0), G = E.open(P, g % 5, 25, 50, shuffled(deck));
    for (let n = 0; !G.over; n++) { assert.ok(n < 400); const i = G.turn; if (i < 0) { if (!G.street) seen += P.slice(1).filter(p => !p.folded).length; E.deal(G); } else if (!i) E.go(G, 0, 'call'); else E.go(G, i, ...E.bot(G, i, deck)); }
    assert.equal(P.reduce((a, p) => a + p.chips, 0), all);
  }
  assert.ok(seen / N > 2.5, `${seen / N} of 4 bots`);
});

test('rummy: a loser pays the fewest points the rules allow', () => {
  const R = engine('rummy.js', 'melds,solve,throwAway,pt,wildc,least'), c = (r, s) => ({ r, s });
  const h = [c(4, 1), c(5, 1), c(6, 1), c(10, 0), c(11, 0), c(12, 0), c(10, 1), c(10, 2), c(12, 1), c(12, 2), c(2, 3), c(7, 2), c(9, 3)], x = R.least(h, 3);
  assert.equal(x.points, 58);
  assert.equal(x.g.reduce((n, g) => n + g.c.length, 0) + x.dead.length + x.spare.length, 13, 'every card is shown once');
  for (let g = 0; g < 150; g++) {
    const d = shuffled([...deck, ...deck].map(x => ({ ...x }))), w = 2 + g % 13, hand = d.splice(0, 13);
    for (let t = 0; t < g % 12; t++) { hand.push(d.pop()); hand.splice(hand.indexOf(R.throwAway(hand, w).out), 1); }
    const s = R.solve(hand, w), l = R.least(hand, w);
    assert.equal(l.valid, s.valid); assert.ok(l.points <= s.points);
    assert.equal(l.g.reduce((n, g) => n + g.c.length, 0) + l.dead.length + l.spare.length, 13);
  }
});

test('gravity blocks: no block is wider than the four drawn ones', () => {
  const B = engine('arcade.js', 'newRow', '/*ENGINE-B*/', '/*END-B*/');
  for (let i = 0; i < 60000; i++) for (const b of B.newRow()) assert.ok(b.w >= 1 && b.w <= 4, `width ${b.w}`);
});

test('spider: the stock is only locked while the columns could be filled', () => {
  const s = read('patience.js'), m = /blocked:(s=>[^']*)'Fill/.exec(s), blocked = eval(m[1] + "'x':''"), p = cols => ({ p: [[], [], ...cols] });
  assert.equal(blocked(p([[1, 2, 3], [4, 5, 6], [7, 8, 9], ...Array(7).fill([])])), '');
  assert.equal(blocked(p([[1, 2, 3, 4], [5, 6, 7], [8, 9, 10], ...Array(7).fill([])])), 'x');
});

test('pictures: every path in the themes is valid', () => {
  const w = {}; new Function('window', read('looks.js'))(w);
  for (const [name, f] of Object.entries(w.LOOKS.SCENE)) if (f) for (const [, d] of f()[0].matchAll(/ d="([^"]+)"/g))
    for (const [, cmd, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const need = { m: 2, l: 2, h: 1, v: 1, q: 4, t: 2, a: 7, c: 6, s: 4, z: 0 }[cmd.toLowerCase()], n = (args.match(/-?(\d+\.?\d*|\.\d+)/g) || []).length;
      assert.ok(need === 0 ? n === 0 : n && n % need === 0, `${name}: ${cmd}${args}`);
    }
});

const M = 'bot4,won4,row4,rank4,bot3,put3,won3,free3,mixT,solved,slide,near,makeM,fairM,thinkM,openM,around,levelD,solveD,plus';
const played = (E, a, b) => { const B = Array(42).fill(0); let p = 1; for (let k = 0; k < 42; k++) { const c = E.bot4(B.slice(), p, p === 1 ? a : b), i = E.row4(B, c); assert.ok(i >= 0); B[i] = p; if (E.won4(B, i)) return p; p = 3 - p; } return 0; };
test('four in a row: takes a win, blocks one, and harder opponents beat easier ones', () => {
  const E = engine('mini.js', M), B = Array(42).fill(0); for (const i of [35, 36, 37]) B[i] = 1;
  for (const l of [1, 2]) { assert.equal(E.bot4(B.slice(), 2, l), 3); assert.equal(E.bot4(B.slice(), 1, l), 3); }
  let w = [0, 0, 0]; for (let i = 0; i < 6; i++) w[0] += played(E, 0, 1) === 2; for (let i = 0; i < 12; i++) { const r = i % 2 ? played(E, 1, 2) : 3 - (played(E, 2, 1) || 3) || 0; if (r === 2) w[1]++; else if (r === 1) w[2]++; }
  assert.ok(w[0] >= 5 && w[1] > w[2], String(w));
});
test('tic tac toe: the hard opponent never loses the classic game, and the vanishing game ends', () => {
  const E = engine('mini.js', M); let wins = 0;
  for (const van of [false, true]) for (let g = 0; g < 60; g++) { let q = [[], []], p = g % 2, k = 0, r = -1; for (; k < 200 && r < 0; k++) { const i = E.bot3(q, p, van, p ? 2 : 0); assert.ok(!q[0].includes(i) && !q[1].includes(i)); q = E.put3(q, p, i, van); if (van) assert.ok(q[p].length <= 3); if (E.won3(q[p])) r = p; else if (!E.free3(q).length) break; p = 1 - p; } if (!van) assert.notEqual(r, 0); else { assert.ok(r >= 0); wins += r; } }
  assert.ok(wins > 45, String(wins));
});
test('sliding tiles: every shuffle can be solved, and a row moves together', () => {
  const E = engine('mini.js', M);
  for (const n of [3, 4, 5]) for (let k = 0; k < 150; k++) { const t = E.mixT(n); assert.ok(!E.solved(t)); let inv = 0; const a = t.filter(Boolean); a.forEach((x, i) => a.slice(i + 1).forEach(y => inv += x > y)); const up = n - (t.indexOf(0) / n | 0); assert.equal(n % 2 ? inv % 2 : (inv + up) % 2, n % 2 ? 0 : 1); }
  assert.deepEqual(E.slide([1, 2, 3, 4, 5, 6, 7, 8, 0], 3, 6), [1, 2, 3, 4, 5, 6, 0, 7, 8]); assert.equal(E.slide([1, 2, 3, 4, 5, 6, 7, 8, 0], 3, 0), null);
});
test('minefield: the first square is open, counts are right and boards need no guessing', () => {
  const E = engine('mini.js', M); let fair = 0;
  for (const [w, h, n] of [[8, 8, 9], [9, 11, 16], [10, 14, 28], [14, 10, 28]]) for (const first of [0, w * h - 1, w * 4 + 3]) for (let k = 0; k < 5; k++) { const r = E.makeM(w, h, n, first); assert.equal(r.m.size, n); assert.ok(![first, ...E.around(first, w, h)].some(i => r.m.has(i))); fair += r.fair; const open = new Set(); E.openM(r.m, open, first, w, h); const [s, b] = E.thinkM(r.m, open, w, h); for (const i of s) assert.ok(!r.m.has(i)); for (const i of b) assert.ok(r.m.has(i)); }
  assert.ok(fair >= 58, `${fair} of 60`);
});
test('diyas: 120 levels can be solved in exactly the number of taps shown', () => {
  const E = engine('mini.js', M);
  for (let l = 1; l <= 120; l++) { const { n, on, par } = E.levelD(l), s = E.solveD(on, n), b = on.slice(); assert.equal(s.length, par); for (const i of s) for (const j of E.plus(i, n)) b[j] ^= 1; assert.ok(b.every(Boolean)); assert.deepEqual(E.levelD(l).on, on); }
});

// how many of the four opponents see the flop when you raise to this many blinds, and how often they fold to a half-pot bet on it
function table(site_, blinds, style) {
  const E = engine('poker.js', 'open,can,go,deal,bot,potOf'), ais = [...read('core.js').matchAll(/name:'(\w+)',note:'[^']*',ai:(\{[^}]*\})/g)].map(m => eval('(' + m[2] + ')')), N = 300;
  let seen = 0, asked = 0, left = 0, empty = 0;
  for (let g = 0; g < N; g++) {
    const P = [{ chips: 5000 }, ...ais.map(ai => ({ chips: 5000, ai }))], G = E.open(P, g % 5, 25, 50, shuffled(deck)); G.level = 'normal'; G.style = style; let raised = !blinds, bet = false, flop = false;
    for (let n = 0; !G.over && n < 400; n++) { const i = G.turn; if (i < 0) { if (!G.street) { flop = true; seen += P.slice(1).filter(p => !p.folded).length; } E.deal(G); continue; }
      if (i) { const m = E.bot(G, i, deck); if (bet && G.street === 1 && m[0] === 'fold') left++; E.go(G, i, ...m); continue; }
      const c = E.can(G, 0); if (!G.street && !raised && c.raise) { raised = true; E.go(G, 0, 'raise', Math.max(c.min, Math.min(c.max, blinds * 50))); }
      else if (G.street === 1 && c.raise && !c.call && P.slice(1).some(p => !p.folded && !p.allin)) { bet = true; asked += P.slice(1).filter(p => !p.folded && !p.allin).length; E.go(G, 0, 'raise', Math.max(c.min, Math.min(c.max, Math.round(E.potOf(G) / 2)))); } else E.go(G, 0, 'call'); }
    empty += !flop;
  }
  return { seen: seen / N, fold: left / asked, empty: empty / N };
}
test('poker: friends stay when you raise, not only when you call', () => {
  for (const [blinds, least] of [[0, 3.3], [3, 2.8], [5, 2.7], [8, 2.4], [15, 1.5]]) { const r = table(site, blinds, 'social'); assert.ok(r.seen > least, `raise to ${blinds}: ${r.seen} of 4 at the flop`); assert.ok(r.fold < .4, `${(r.fold * 100).toFixed(0)}% fold to a flop bet`); assert.ok(r.empty < .09); }
  const f = [table(site, 8, 'sticky').seen, table(site, 8, 'social').seen, table(site, 8, 'classic').seen]; assert.ok(f[0] > f[2] + .8 && f[1] > f[2] + .6, String(f));
});

test('super tic tac toe: moves follow the sending rule, and stronger opponents win more', () => {
  const E = engine('mini.js', 'uNew,uMoves,uDo,uUndo,uWon,uBot'), s = E.uNew();
  E.uDo(s, 4 * 9 + 2, 1); assert.deepEqual(E.uMoves(s), [18, 19, 20, 21, 22, 23, 24, 25, 26]);
  for (const c of [0, 1, 2]) s.b[18 + c] = 2; s.w[2] = 2; s.nx = 2; assert.equal(E.uMoves(s).length, 81 - 1 - 9, 'a decided board sends you anywhere');
  const t = E.uNew(), u = E.uDo(t, 40, 1); E.uUndo(t, u); assert.deepEqual(t, E.uNew());
  const game = (a, b) => { const g = E.uNew(); let p = 1; for (let k = 0; k < 81; k++) { const m = E.uBot(g, p, p === 1 ? a : b); assert.ok(E.uMoves(g).includes(m)); E.uDo(g, m, p); const r = E.uWon(g); if (r) return r; p = 3 - p; } return 3; };
  let w = 0; for (let i = 0; i < 6; i++) w += game(0, 1) === 2; assert.ok(w >= 4, `normal beat easy ${w} of 6`);
  let h = 0; for (let i = 0; i < 2; i++) h += game(1, 2) === 2; assert.ok(h >= 1, 'hard beats normal');
});
