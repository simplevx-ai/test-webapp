// 4대보험 계산기 시험: node tools/test-insurance.cjs
const assert = require('assert');
const I = require('../insurance/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };
const pick = (r) => r.rows.flatMap((x) => [x.worker, x.company]);

// 4대사회보험 정보연계센터 모의계산(2026년 기준) 화면 값 — 2026-12-12 조회
t('월 250만원, 150명 미만: 근로자 242,920 / 회사 249,170', () => {
  const r = I.calc(2500000, 2026, 'A');
  assert.deepStrictEqual(pick(r), [118750, 118750, 89870, 89870, 11800, 11800, 22500, 28750]);
  assert.strictEqual(r.worker, 242920); assert.strictEqual(r.company, 249170);
});
t('월 300만원, 150명 미만: 근로자 291,520 / 회사 299,020', () => {
  const r = I.calc(3000000, 2026, 'A');
  assert.strictEqual(r.worker, 291520); assert.strictEqual(r.company, 299020);
});
t('월 3,456,789원: 회사 규모별 고용보험 회사 몫 39,750 / 46,660 / 53,570 / 60,490', () => {
  assert.deepStrictEqual(['A', 'B', 'C', 'D'].map((s) => I.calc(3456789, 2026, s).rows[3].company), [39750, 46660, 53570, 60490]);
  assert.strictEqual(I.calc(3456789, 2026, 'A').rows[0].worker, 164160); // 기준소득월액 3,456,000원
});
t('월 700만원: 국민연금 상한(659만원) 313,020원', () => {
  const r = I.calc(7000000, 2026, 'A');
  assert.strictEqual(r.pBase, 6590000); assert.strictEqual(r.rows[0].worker, 313020);
  assert.strictEqual(r.worker, 660730); assert.strictEqual(r.company, 678230);
});
t('월 10만원: 국민연금 하한(41만원)·건강보험 하한 10,080원', () => {
  const r = I.calc(100000, 2026, 'A');
  assert.deepStrictEqual(pick(r), [19470, 19470, 10080, 10080, 1320, 1320, 900, 1150]);
});
t('월 1억5천만원: 건강보험 상한 4,591,730원, 장기요양 603,370원', () => {
  const r = I.calc(150000000, 2026, 'A');
  assert.strictEqual(r.rows[1].worker, 4591730); assert.strictEqual(r.rows[2].worker, 603370);
  assert.strictEqual(r.worker, 6858120); assert.strictEqual(r.company, 7233120);
});
t('2027년 월 300만원: 국민연금 5% = 150,000원, 장기요양 0.9994% → 14,990원', () => {
  const r = I.calc(3000000, 2027, 'A');
  assert.strictEqual(r.rows[0].worker, 150000);
  assert.strictEqual(r.rows[2].worker, 14990); // 107,850 × 0.9994/7.19 = 14,991.0
});
console.log(`\n모두 ${ok}개 통과`);
