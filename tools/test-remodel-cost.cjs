// node tools/test-remodel-cost.cjs
const assert = require('assert');
const r = require('../remodel-cost/app.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);

assert.strictEqual(r.CONTACT_URL, '');
near(r.toPyeong(3.305785), 1, 1e-5);

// 예시: 4m × 3m × 2.3m, 실크, 여유 10cm, 천장 포함 → 벽 14폭·3롤, 천장 1롤, 합계 4롤
const x = r.roomPaper({ w: 4, d: 3, h: 2.3 }, r.ROLLS.silk, 0.1, true);
assert.strictEqual(x.wallStrips, 14);
assert.strictEqual(x.wallRolls, 3);
assert.strictEqual(x.ceilRolls, 1);
assert.strictEqual(x.ceilStrips, 3);
assert.strictEqual(x.rolls, 4);
near(x.wallArea, 32.2);
near(x.ceilArea, 12);
near(r.toPyeong(x.area), 13.3706, 1e-3);
// 천장 빼면 3롤
assert.strictEqual(r.roomPaper({ w: 4, d: 3, h: 2.3 }, r.ROLLS.silk, 0.1, false).rolls, 3);
// 문·창 빼기는 면적만
const y = r.roomPaper({ w: 4, d: 3, h: 2.3, minus: 3.8 }, r.ROLLS.silk, 0.1, false);
near(y.wallArea, 28.4);
assert.strictEqual(y.rolls, 3);
// 소폭 합지: 둘레 14 ÷ 0.53 = 26.4 → 27폭, 한 롤 12.5 ÷ 2.4 = 5폭 → 6롤
assert.strictEqual(r.roomPaper({ w: 4, d: 3, h: 2.3 }, r.ROLLS.narrow, 0.1, false).rolls, 6);
// 딱 나눠떨어지는 경우 부동소수 오차로 1 더 세지 않기: 폭 1m, 둘레 14 → 14폭
assert.strictEqual(r.roomPaper({ w: 4, d: 3, h: 2.4 }, { w: 1, l: 12.5 }, 0.1, false).wallStrips, 14);
// 높이가 롤보다 길면 오류
assert.ok(r.roomPaper({ w: 4, d: 3, h: 20 }, r.ROLLS.silk, 0.1, false).error);
assert.strictEqual(r.roomPaper({ w: 0, d: 3, h: 2.3 }, r.ROLLS.silk, 0.1, false), null);
// 여러 방 합계
const h = r.housePaper([{ w: 4, d: 3, h: 2.3 }, { w: 4, d: 3, h: 2.3 }], r.ROLLS.silk, 0.1, true);
assert.strictEqual(h.rolls, 8);
near(h.area, 88.4);
// 이사 자료: 평균은 가격대 안에
for (const [k, m] of Object.entries(r.MOVE)) {
  for (const t of ['pack', 'half']) if (m[t]) assert.ok(m[t][1] <= m[t][0] && m[t][0] <= m[t][2], k + t);
}
assert.strictEqual(r.moveInfo('p20').pack[0], 1260000);
assert.strictEqual(r.moveInfo('nope'), null);
console.log('remodel-cost OK');
