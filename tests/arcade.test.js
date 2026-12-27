// Rules of the arcade and puzzle games, checked without a browser: node --test tests/arcade.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const site = process.env.SITE || path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(site, f), 'utf8');
const engine = (f, names, a = '/*ENGINE*/', b = '/*END*/') => eval(read(f).split(a)[1].split(b)[0] + `;({${names}})`);
const mini = () => engine('mini.js', 'bot4,plan4,row4,won4,seek4,rank4,uNew,uDo,uUndo,uMoves,uWon,uBot,uPlan,bot3,put3,won3,free3,solve3,good3,makeM,fairM');

test('sudoku: each level needs the thinking it promises, has one solution and is quick to make', () => {
  const S = engine('puzzle.js', 'levelS,gradeS,fillS,varyS,STORE,LEVEL');
  for (const [lv, want] of [['easy', 1], ['medium', 1], ['hard', 2], ['expert', 3]]) for (let k = 0; k < 6; k++) {
    const t = Date.now(), { p, sol } = S.levelS(lv); assert.ok(Date.now() - t < 1500);
    assert.equal(S.fillS(p, 2), 1); assert.equal(S.gradeS(p).g, want, lv); assert.ok(p.every((x, i) => !x || x === sol[i]));
    for (let u = 0; u < 9; u++) for (const f of [i => (i / 9 | 0) === u, i => i % 9 === u, i => (i / 27 | 0) * 3 + (i % 9 / 3 | 0) === u]) assert.equal(new Set(sol.filter((_, i) => f(i))).size, 9);
  }
  for (const g of [2, 3]) for (const s of S.STORE[g].split(' ')) { assert.equal(s.length, 81); const p = S.varyS([...s].map(x => +x || 0)); assert.equal(S.gradeS(p).g, g, 'turning a stored puzzle keeps its level'); assert.equal(S.fillS(p, 2), 1); }
});
test('sudoku: hints alone solve every level, always with the right digit', () => {
  const S = engine('puzzle.js', 'levelS,nextS');
  for (const lv of ['easy', 'medium', 'hard', 'expert']) for (let k = 0; k < 4; k++) { const { p, sol } = S.levelS(lv), v = p.slice(); while (v.includes(0)) { const n = S.nextS(v); assert.ok(n, lv); assert.equal(n.d, sol[n.i]); assert.equal(v[n.i], 0); assert.ok(n.why.includes(String(n.d))); v[n.i] = n.d; } }
});
test('mahjong: every pile can be cleared', () => {
  const M = engine('puzzle.js', 'build,pairUp,freeQ,key');
  for (let l = 0; l < 8; l++) for (let k = 0; k < 4; k++) { const { cs } = M.build(l); assert.equal(cs.length % 2, 0); assert.ok(M.pairUp(cs, 8 + l)); const n = {}; cs.forEach(c => n[c.k] = (n[c.k] || 0) + 1); assert.ok(Object.values(n).every(x => x % 2 === 0)); }
});

const four = (E, a, b, ma, mb) => { const B = Array(42).fill(0); let p = 1; for (let k = 0; k < 42; k++) { const c = p === 1 ? E.bot4(B.slice(), 1, a, ma) : E.bot4(B.slice(), 2, b, mb), i = E.row4(B, c); assert.ok(i >= 0); B[i] = p; if (E.won4(B, i)) return p; p = 3 - p; } return 0; };
test('four in a row: the search finds forced wins, looks far ahead, and the levels are apart', () => {
  const E = mini(), B = Array(42).fill(0); for (const i of [37, 38]) B[i] = 1; for (const i of [30, 31]) B[i] = 2; // two in the middle of an open bottom row: a third makes two threats
  const o = E.rank4(B.slice(), 1, 42, 60); assert.ok(o[0][0] > 9e4 && [1, 4, 5, 2].includes(o[0][1]), String(o[0]));
  const b = Array(42).fill(0); b[38] = 1; b[31] = 2; E.rank4(b, 1, 42, 250); assert.ok(E.seek4.depth >= 9, `depth ${E.seek4.depth}`);
  let hard = 0, easy = 0; for (let i = 0; i < 8; i++) { hard += i % 2 ? four(E, 2, 1, 60) === 1 : four(E, 1, 2, undefined, 60) === 2; easy += i % 2 ? four(E, 1, 0) === 1 : four(E, 0, 1) === 2; }
  assert.ok(hard >= 5, `hard won ${hard} of 8`); assert.ok(easy >= 6, `normal beat easy ${easy} of 8`);
});
test('four in a row: easy can be beaten by someone who only looks one move ahead', () => {
  const E = mini(); let w = 0; for (let g = 0; g < 60; g++) { const B = Array(42).fill(0); let p = 1; for (let k = 0; k < 42; k++) { const c = p === 1 ? E.rank4(B.slice(), 1, 2, 50)[0][1] : E.bot4(B.slice(), 2, 0), i = E.row4(B, c); B[i] = p; if (E.won4(B, i)) { w += p === 1; break; } p = 3 - p; } } assert.ok(w > 40, `${w} of 60`);
});
test('searches hand back control within a few milliseconds', () => {
  const E = mini(), s = E.uNew(); E.uDo(s, 40, 1); const B = Array(42).fill(0); B[38] = 1;
  for (const q of [E.plan4(B, 2, 2), E.uPlan(s, 2, 2)]) { let worst = 0, all = 0; q.run.next(); while (all < 400) { const t = performance.now(), n = q.run.next(), d = performance.now() - t; if (n.done) break; all += d; worst = Math.max(worst, d); } assert.ok(worst < 45, `${worst.toFixed(0)} ms in one go`); }
});
test('super tic tac toe: the search leaves the board as it was, plays legal moves and hard beats normal', () => {
  const E = mini(), s = E.uNew(); E.uDo(s, 40, 1); const was = JSON.stringify(s); E.uBot(s, 2, 2, 40); assert.equal(JSON.stringify(s), was);
  let w = 0; for (let g = 0; g < 6; g++) { const t = E.uNew(), me = 1 + g % 2; let p = 1, r = 0; while (!r) { const m = E.uBot(t, p, p === me ? 2 : 1, 50); assert.ok(E.uMoves(t).includes(m)); E.uDo(t, m, p); r = E.uWon(t); p = 3 - p; } w += r === me; } assert.ok(w >= 5, `${w} of 6`);
});
test('vanishing tic tac toe: solved, and the side that starts wins with the right moves', () => {
  const E = mini(), F = E.solve3(); assert.equal(F[0] & 1, 1);
  for (let g = 0; g < 20; g++) { let q = [[], []], p = 0, k = 0; for (; k < 40; k++) { q = E.put3(q, p, p ? E.free3(q)[Math.random() * E.free3(q).length | 0] : E.bot3(q, 0, true, 2), true); if (E.won3(q[p])) break; p = 1 - p; } assert.equal(p, 0); assert.ok(k < 14); }
});
test('minefield: every board, of every shape, can be cleared without a guess', () => {
  const E = mini(); for (const [w, h, n] of [[8, 8, 9], [9, 11, 16], [8, 12, 16], [12, 8, 16], [10, 14, 28], [9, 16, 28], [16, 9, 28]]) for (let k = 0; k < 40; k++) { const first = Math.random() * w * h | 0, r = E.makeM(w, h, n, first); assert.ok(r.fair && E.fairM(r.m, first, w, h)); assert.equal(r.m.size, n); }
});

const J = () => engine('arcade.js', 'runs,anyMove,matchJ,spreadJ,goalJ,extraJ', '/*ENGINE-J*/', '/*END-J*/');
test('jewels: lines leave the right special jewels, one for each, and set each other off', () => {
  const E = J(), grid = () => Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => ({ t: (r * 2 + c) % 6 }))); assert.equal(E.matchJ(grid()), null);
  let b = grid(); for (const c of [1, 2, 3, 4]) b[3][c].t = 6; let m = E.matchJ(b, [[3, 2], [2, 2]]); assert.deepEqual(m.make.map(x => [x[0], x[1], x[2].sp]), [[3, 2, 'row']]);
  b = grid(); for (const c of [0, 1, 2, 3, 4]) b[3][c].t = 6; assert.equal(E.matchJ(b).make[0][2].t, 7);
  b = grid(); for (const [r, c] of [[3, 3], [3, 4], [3, 5], [4, 3], [5, 3]]) b[r][c].t = 6; m = E.matchJ(b); assert.deepEqual(m.make.map(x => [x[0], x[1], x[2].sp]), [[3, 3, 'area']]);
  b = grid(); b[3][3].sp = 'row'; b[3][6].sp = 'col'; const kill = new Map([['3,3', 1]]); assert.equal(E.spreadJ(b, kill).length, 2); assert.equal(kill.size, 15);
  for (let l = 1; l < 30; l++) assert.ok(E.goalJ(l + 1) > E.goalJ(l) && E.goalJ(l + 1) < E.goalJ(l) * 1.6 && E.extraJ(l) >= 12);
});
test('bubble pop: no lone colour is ever brought back, and a wild shot never costs points', () => {
  const E = engine('arcade.js', 'colsU,nearU,groupU,looseU,kindsU,rowU,levelU,scoreU', '/*ENGINE-U*/', '/*END-U*/');
  for (let n = 1; n < 40; n++) assert.ok(E.scoreU(n) > 0); assert.equal(E.scoreU(3), 30); assert.equal(E.scoreU(5), 70);
  for (let l = 1; l < 12; l++) for (let k = 0; k < 20; k++) { const g = E.levelU(l); assert.equal(g.length, Math.min(9, 4 + l)); g.forEach((w, r) => assert.equal(w.length, E.colsU(r, 0))); assert.ok(E.kindsU(g).length <= Math.min(6, 3 + l)); assert.equal(E.looseU(g, 0).length, 0); }
  for (let k = 0; k < 50; k++) { const g = [[0, 0, 1, 1, 2, 2, 0, 1, 2, 0, 1]], row = E.rowU([[], ...g], 0, 1, 6); assert.equal(row.length, 10); assert.ok(row.every(x => x < 3)); }
  assert.equal(E.groupU([[1, 1, 1, 0]], 0, 0, 0).length, 3); assert.equal(E.looseU([[null, 1], [null, null, null, 2]], 0).length, 1);
});
test('gravity blocks: rows fill up with the level and with the rows cleared', () => {
  const B = engine('arcade.js', 'newRow,paceB,full,settle', '/*ENGINE-B*/', '/*END-B*/'), cells = (l, n) => { let s = 0; for (let i = 0; i < 4000; i++) s += B.newRow(B.paceB(l, n)).reduce((a, b) => a + b.w, 0); return s / 4000; };
  const [a, b, c] = [1, 2, 3].map(l => cells(l, 0)); assert.ok(a + .3 < b && b + .3 < c, [a, b, c].join()); for (const l of [1, 2, 3]) assert.ok(cells(l, 80) > cells(l, 0) + .2);
});
