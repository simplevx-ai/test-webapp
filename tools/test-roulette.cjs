// 룰렛 시험: node tools/test-roulette.cjs
const assert = require('assert');
const R = require('../roulette/app.js');
// 비율대로 뽑히는지 (100,000번)
const w = [1, 2, 3, 4], T = 100000, cnt = [0, 0, 0, 0];
for (let i = 0; i < T; i++) cnt[R.pickIndex(w)]++;
cnt.forEach((c, i) => assert.ok(Math.abs(c / T - w[i] / 10) < 0.01, 'weighted ' + cnt));
const eq = new Array(6).fill(0); for (let i = 0; i < T; i++) eq[R.pickIndex([1, 1, 1, 1, 1, 1])]++;
eq.forEach((c) => assert.ok(Math.abs(c / T - 1 / 6) < 0.01, 'equal ' + eq));
// 0 비율 항목은 안 뽑힘
for (let i = 0; i < 5000; i++) assert.notStrictEqual(R.pickIndex([1, 0, 1]), 1);
assert.throws(() => R.pickIndex([0, 0]));
// 칸 합 = 360
const segs = R.segments([1, 2, 3]); assert.ok(Math.abs(segs[2].end - 360) < 1e-9);
// 멈춘 각도에서 바늘 아래 칸 = 뽑은 칸 (무작위 2만 번)
for (let k = 0; k < 20000; k++) {
  const n = 2 + Math.floor(Math.random() * 19);
  const ws = Array.from({ length: n }, () => 0.1 + Math.random() * 5);
  const sg = R.segments(ws); const idx = R.pickIndex(ws);
  const cur = Math.random() * 720;
  const to = R.targetRotation(cur, sg, idx, 6);
  assert.ok(to >= cur + 6 * 360 - 1e-9 && to < cur + 7 * 360, 'turns');
  assert.strictEqual(R.indexAt(to, sg), idx, 'lands on pick');
  assert.strictEqual(R.indexAt(to % 360, sg), idx, 'lands on pick after normalize');
}
assert.strictEqual(R.easeOut(0), 0); assert.strictEqual(R.easeOut(1), 1);
console.log('roulette OK', cnt, eq);
