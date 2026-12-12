// 실업급여 계산기 시험: node tools/test-unemployment.cjs
const assert = require('assert');
const U = require('../unemployment/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('소정급여일수 표 (고용보험법 별표 1, 고용노동부 안내와 같음)', () => {
  assert.deepStrictEqual(U.DAYS.under50, [120, 150, 180, 210, 240]);
  assert.deepStrictEqual(U.DAYS.over50, [120, 180, 210, 240, 270]);
});
t('2026 하한: 10,320원 × 8시간 × 80% = 66,048원 (월 300만원도 60%가 58,695원이라 하한 적용)', () => {
  const r = U.benefit({ wage3: 9000000, days3: 92, period: 1 });
  assert.strictEqual(r.daily, 66048); assert.strictEqual(r.rule, 'min');
  assert.strictEqual(r.days, 150); assert.strictEqual(r.total, 9907200);
});
t('상한: 평균임금이 113,500원을 넘으면 하루 68,100원 (50세 이상·10년 이상 270일 → 18,387,000원)', () => {
  const r = U.benefit({ wage3: 15000000, days3: 92, period: 4, over50: true });
  assert.strictEqual(r.daily, 68100); assert.strictEqual(r.total, 18387000);
});
t('보통: 평균임금 11만원 × 60% = 66,000원 < 하한 → 66,048원 / 하루 4시간 근로자는 하한 33,024원이라 60%인 66,000원', () => {
  assert.strictEqual(U.benefit({ wage3: 110000 * 92, days3: 92 }).daily, 66048);
  const r = U.benefit({ wage3: 110000 * 92, days3: 92, dayHours: 4 });
  assert.strictEqual(r.daily, 66000); assert.strictEqual(r.rule, 'normal');
});
t('평균임금 기간: 12월 31일 퇴사 → 10.1~12.31 92일, 5월 30일 퇴사 → 3.1~5.30 91일', () => {
  assert.deepStrictEqual(U.threeMonths('2026-12-31'), { start: '2026-10-01', end: '2026-12-31', days: 92 });
  assert.deepStrictEqual(U.threeMonths('2026-05-30'), { start: '2026-03-01', end: '2026-05-30', days: 91 });
});
console.log(`\n모두 ${ok}개 통과`);
