// Rules checked without a browser: node --test tests/*.test.js
// Set SITE to test another copy of the site.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const site = process.env.SITE || path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(site, f), 'utf8');
const engine = (f, names, a = '/*ENGINE*/', b = '/*END*/') => eval(read(f).split(a)[1].split(b)[0] + `;({${names}})`);
const shuffled = d => { d = d.slice(); for (let i = d.length - 1; i; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; };
const deck = []; for (let r = 2; r < 15; r++) for (let s = 0; s < 4; s++) deck.push({ r, s });

test('every script loads without a syntax error', () => {
  for (const m of read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
  for (const f of fs.readdirSync(site)) if (f.endsWith('.js')) new Function(read(f));
});

test('Teen Patti: the best joker completion equals trying all 52 cards', () => {
  const T = engine('index.html', 'raw,base,wilds');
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
  const T = engine('index.html', 'pct,DECK'), t = process.hrtime.bigint();
  T.pct(T.DECK.slice(3, 6), 'lowjoker');
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  assert.ok(ms < 250, `${ms.toFixed(0)} ms`);
});

test('Teen Patti: chips are conserved in every variation', () => {
  const T = engine('index.html', 'VAR,newHand,legal,act,answer,ai,aiAccept'), ai = { look: .2, agg: .6, bluff: .2, tight: 1, stay: .3 };
  for (const v of [...Object.keys(T.VAR), 'mix']) for (let g = 0; g < 60; g++) {
    const P = Array.from({ length: 2 + g % 4 }, (_, i) => ({ ai, chips: g % 3 ? 20000 : 400 + i * 300 })), all = P.reduce((a, p) => a + p.chips, 0), G = T.newHand(P, 0, 100, v);
    for (let n = 0; !G.over; n++) { assert.ok(n < 500); const i = G.turn; if (G.v !== 'blind' && !P[i].seen && P[i].blinds >= 4) T.act(G, i, 'see'); T.act(G, i, T.ai(G, i)); if (G.side) T.answer(G, T.aiAccept(G, G.side.to)); }
    assert.equal(P.reduce((a, p) => a + p.chips, 0), all, v);
  }
});

test('poker: chips are conserved and most friends see a cheap flop', () => {
  const E = engine('poker.js', 'open,can,go,deal,bot'), idx = read('index.html');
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
