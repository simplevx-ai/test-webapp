// 반응속도 시험: node tools/test-reaction.cjs
const assert = require('assert');
const R = require('../reaction/app.js');
let lo = Infinity, hi = -Infinity;
for (let i = 0; i < 100000; i++) { const d = R.randomDelay(); assert.ok(d >= 1500 && d < 5000); lo = Math.min(lo, d); hi = Math.max(hi, d); }
assert.ok(lo < 1520 && hi > 4980, 'covers range');
assert.deepStrictEqual(R.summarize([200, 250, 300, 220, 230]), { avg: 240, best: 200, worst: 300 });
assert.strictEqual(R.summarize([]), null);
assert.ok(R.judge(null, 100).early); assert.ok(R.judge(1000, 999).early);
assert.deepStrictEqual(R.judge(1000, 1234.5), { early: false, ms: 234.5 });
assert.deepStrictEqual(R.compare(250), { diff: 30, faster: true, same: false });
assert.deepStrictEqual(R.compare(300), { diff: 20, faster: false, same: false });
assert.ok(R.compare(280).same);
console.log('reaction OK');
