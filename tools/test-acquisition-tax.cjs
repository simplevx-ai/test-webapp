// 취득세 계산기 시험: node tools/test-acquisition-tax.cjs
const assert = require('assert');
const A = require('../acquisition-tax/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('6~9억 세율: 여수시 2026 안내 예시 (6억 1%, 7억 1.6667%, 8억 2.3333%, 9억 3%)', () => {
  assert.strictEqual(A.baseRatePct(6e8), 1);
  assert.strictEqual(A.baseRatePct(7e8), 1.6667);
  assert.strictEqual(A.baseRatePct(8e8), 2.3333);
  assert.strictEqual(A.baseRatePct(9e8), 3);
  assert.strictEqual(A.baseRatePct(9e8 + 1), 3);
});

t('1주택 5억, 85㎡ 이하: 취득세 500만 + 교육세 50만 + 농특세 0 = 550만', () => {
  const r = A.calc({ price: 5e8, homes: 1 });
  assert.deepStrictEqual([r.acqTax, r.eduTax, r.ruralTax, r.total], [5000000, 500000, 0, 5500000]);
});

t('1주택 7억, 85㎡ 초과: 1.6667% → 11,666,900 + 1,166,690 + 1,400,000 = 14,233,590', () => {
  const r = A.calc({ price: 7e8, homes: 1, over85: true });
  assert.deepStrictEqual([r.acqTax, r.eduTax, r.ruralTax, r.total], [11666900, 1166690, 1400000, 14233590]);
});

t('조정지역 2주택 10억, 85㎡ 초과: 8% 8천만 + 0.4% 400만 + 0.6% 600만 = 9천만', () => {
  const r = A.calc({ price: 1e9, homes: 2, adjusted: true, over85: true });
  assert.deepStrictEqual([r.acq, r.acqTax, r.eduTax, r.ruralTax, r.total], [8, 80000000, 4000000, 6000000, 90000000]);
});

t('비조정 2주택 10억은 1주택과 같은 3% (교육세 0.3%, 농특 0.2%)', () => {
  const r = A.calc({ price: 1e9, homes: 2, adjusted: false, over85: true });
  assert.deepStrictEqual([r.acqTax, r.eduTax, r.ruralTax], [30000000, 3000000, 2000000]);
});

t('일시적 2주택(조정지역)은 1주택 세율', () => assert.strictEqual(A.rates({ price: 5e8, homes: 2, adjusted: true, temp2: true }).acq, 1));

t('3주택: 조정 12%, 비조정 8% / 4주택 이상: 12% (교육세 0.4%)', () => {
  assert.strictEqual(A.rates({ price: 5e8, homes: 3, adjusted: true }).acq, 12);
  assert.strictEqual(A.rates({ price: 5e8, homes: 3, adjusted: false }).acq, 8);
  const r = A.calc({ price: 3e8, homes: 4 });
  assert.deepStrictEqual([r.acq, r.acqTax, r.eduTax, r.ruralTax], [12, 36000000, 1200000, 0]);
});

t('12% 중과 + 85㎡ 초과면 농특세 1.0%', () => assert.strictEqual(A.calc({ price: 5e8, homes: 4, over85: true }).ruralTax, 5000000));

t('10원 미만 버림: 6.5억 → 1.3333% → 8,666,450원', () => assert.strictEqual(A.calc({ price: 6.5e8, homes: 1 }).acqTax, 8666450));

console.log(`\n모두 ${ok}개 통과`);
