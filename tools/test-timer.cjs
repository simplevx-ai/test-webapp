// node tools/test-timer.cjs
const assert = require('assert');
const t = require('../timer/app.js');

assert.strictEqual(t.fmtTime(180000), '03:00');
assert.strictEqual(t.fmtTime(179001), '03:00'); // 남은 시간은 올림
assert.strictEqual(t.fmtTime(178999), '02:59');
assert.strictEqual(t.fmtTime(0), '00:00');
assert.strictEqual(t.fmtTime(-5), '00:00');
assert.strictEqual(t.fmtTime(3723000), '1:02:03');
assert.strictEqual(t.fmtTime(12345, true), '00:12.34');
assert.strictEqual(t.fmtTime(3723456, true), '1:02:03.45');

// 카운트다운: 시작 → 90초 뒤 남은 시간 → 멈춤 → 다시 시작
let s = t.cdNew(180000);
s = t.cdStart(s, 1000);
assert.strictEqual(t.cdLeft(s, 91000), 90000);
s = t.cdPause(s, 91000);
assert.strictEqual(t.cdLeft(s, 999999), 90000);
s = t.cdStart(s, 200000);
assert.strictEqual(t.cdLeft(s, 290000), 0);
assert.strictEqual(t.cdLeft(s, 500000), 0);
s = t.cdAdd(s, 60000, 290000);
assert.strictEqual(t.cdLeft(s, 290000), 60000);
// 멈춘 상태에서 +1분
let p = t.cdAdd(t.cdNew(60000), 60000, 0);
assert.strictEqual(p.left, 120000);
assert.strictEqual(p.dur, 120000);

// 스톱워치와 랩
let w = t.swNew();
w = t.swStart(w, 0);
w = t.swLap(w, 12340);
w = t.swLap(w, 30000);
w = t.swStop(w, 40000);
assert.strictEqual(t.swElapsed(w, 99999), 40000);
w = t.swStart(w, 100000);
assert.strictEqual(t.swElapsed(w, 105000), 45000);
const rows = t.lapRows(w.laps);
assert.deepStrictEqual(rows[0], { n: 2, lap: 17660, total: 30000 });
assert.deepStrictEqual(rows[1], { n: 1, lap: 12340, total: 12340 });

// 뽀모도로
assert.deepStrictEqual(t.pomoNext('work', 0), { phase: 'rest', done: 1, dur: 300000 });
assert.deepStrictEqual(t.pomoNext('rest', 1), { phase: 'work', done: 1, dur: 1500000 });
console.log('timer OK');
