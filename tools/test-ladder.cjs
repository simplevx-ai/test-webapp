// 사다리타기 시험: node tools/test-ladder.cjs
const assert = require('assert');
const L = require('../ladder/app.js');
for (let n = 2; n <= 12; n++) {
  for (let k = 0; k < 300; k++) {
    const r = L.makeRungs(n, 14);
    assert.strictEqual(r.length, 14);
    r.forEach((row, s) => row.forEach((on, i) => { if (on) { assert.strictEqual(s % 2, i % 2); if (i > 0) assert.ok(!row[i - 1], 'adjacent rungs'); } }));
    for (let i = 0; i < n - 1; i++) assert.ok(r.reduce((c, row) => c + (row[i] ? 1 : 0), 0) >= 2, 'each gap has >=2 rungs');
    const m = L.mapping(r, n);
    assert.deepStrictEqual([...m].sort((a, b) => a - b), [...Array(n).keys()], 'mapping is a permutation');
  }
}
// 결과 자리 섞기까지 하면 고르게 나오는지: 5명, 사람0 이 받는 결과 분포
const n = 5, T = 50000, cnt = new Array(n).fill(0);
for (let t = 0; t < T; t++) { const r = L.makeRungs(n, 14); const order = L.shuffle([...Array(n).keys()]); cnt[order[L.mapping(r, n)[0]]]++; }
cnt.forEach((c) => assert.ok(Math.abs(c / T - 1 / n) < 0.01, 'uniform-ish ' + cnt));
// randInt 범위
for (let i = 0; i < 10000; i++) { const x = L.randInt(7); assert.ok(x >= 0 && x < 7 && Number.isInteger(x)); }
// 프리셋 길이
Object.values(L.PRESETS).forEach((f) => assert.strictEqual(f(6).length, 6));
console.log('ladder OK', cnt);
