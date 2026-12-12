// 자동차세 계산기 시험: node tools/test-car-tax.cjs
const assert = require('assert');
const C = require('../car-tax/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('cc당 세액: 1,000cc 이하 80원, 1,600cc 이하 140원, 초과 200원', () => {
  assert.deepStrictEqual([1000, 1001, 1600, 1601].map(C.CC_RATE), [80, 140, 140, 200]);
});

t('차령: 3월 등록은 과세연도 − 등록연도 + 1, 9월 등록은 1기분만 1년 적음 (여수시 2026 안내)', () => {
  assert.deepStrictEqual(C.carAge(2026, 2024, 3), { h1: 3, h2: 3 });
  assert.deepStrictEqual(C.carAge(2026, 2024, 9), { h1: 2, h2: 3 });
});

t('차령 경감: 2년 0%, 3년 5%, 7년 25%, 12년 50%, 20년도 50%', () => {
  assert.deepStrictEqual([2, 3, 7, 12, 20].map((a) => Math.round(C.reduceRate(a) * 100)), [0, 5, 25, 50, 50]);
});

t('1,998cc 2025년 3월 등록 (2026년 차령 2년, 경감 없음): 1년 519,480원', () => {
  // 1,998 × 200 = 399,600 / 반씩 199,800 + 교육세 59,940 = 259,740 × 2
  const r = C.carTax({ cc: 1998, regYear: 2025, regMonth: 3, taxYear: 2026 });
  assert.strictEqual(r.annualBase, 399600);
  assert.deepStrictEqual([r.june.tax, r.june.edu, r.june.sum, r.yearSum], [199800, 59940, 259740, 519480]);
});

t('1,598cc 2020년 5월 등록 (차령 7년, 25% 경감): 기분마다 83,890 + 25,160', () => {
  // 1,598 × 140 = 223,720 / 반 111,860 × 0.75 = 83,895 → 10원 미만 버림 83,890 / 교육세 25,167 → 25,160
  const r = C.carTax({ cc: 1598, regYear: 2020, regMonth: 5, taxYear: 2026 });
  assert.deepStrictEqual([r.june.tax, r.june.edu, r.yearSum], [83890, 25160, 218100]);
});

t('999cc 2010년 등록 (50% 경감, 연세액 39,960원 ≤ 10만): 6월에 한 번에', () => {
  const r = C.carTax({ cc: 999, regYear: 2010, regMonth: 1, taxYear: 2026 });
  assert.ok(r.oneShot);
  assert.deepStrictEqual([r.june.tax, r.june.edu, r.dec.sum], [39960, 11980, 0]);
});

t('전기차: 10만 원 + 교육세 3만 원 = 13만 원, 6월에 한 번에', () => {
  const r = C.carTax({ type: 'ev', taxYear: 2026 });
  assert.deepStrictEqual([r.june.tax, r.june.edu, r.yearSum, r.oneShot], [100000, 30000, 130000, true]);
});

t('1월 연납(5%): 2/1~12/31 몫만 공제 → 실제 약 4.57%', () => {
  // 공제 = 199,800 × 150/181 × 5% + 199,800 × 5% = 8,279.0 + 9,990 = 18,269
  const r = C.carTax({ cc: 1998, regYear: 2025, regMonth: 3, taxYear: 2026, prepay: 'jan' });
  assert.strictEqual(Math.round(r.pre.deduct), 18269);
  assert.deepStrictEqual([r.pre.tax, r.pre.edu, r.pre.sum], [381330, 114390, 495720]);
  assert.ok(r.pre.pct > 4.5 && r.pre.pct < 4.6);
});

t('6월 연납은 2기분의 5% (연세액의 2.5%), 9월은 1.25%', () => {
  const j = C.carTax({ cc: 2000, regYear: 2020, regMonth: 1, taxYear: 2026, prepay: 'jun' });
  const s = C.carTax({ cc: 2000, regYear: 2020, regMonth: 1, taxYear: 2026, prepay: 'sep' });
  assert.strictEqual(Math.round(j.pre.pct * 1000) / 1000, 2.5);
  assert.strictEqual(Math.round(s.pre.pct * 1000) / 1000, 1.25);
});

console.log(`\n모두 ${ok}개 통과`);
