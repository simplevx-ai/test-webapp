// 중개수수료 계산기 시험: node tools/test-brokerage.cjs
const assert = require('assert');
const B = require('../brokerage/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };
const fee = (x) => B.calc(x).fee;

t('주택 매매 5억: 0.4% → 200만, 부가세 20만, 합 220만', () => {
  const r = B.calc({ deal: 'sale', prop: 'house', price: 5e8 });
  assert.strictEqual(r.fee, 2000000); assert.strictEqual(r.vat, 200000); assert.strictEqual(r.total, 2200000);
});
t('주택 매매 1억: 0.5% → 50만 (한도 80만 안 넘음)', () => assert.strictEqual(fee({ deal: 'sale', prop: 'house', price: 1e8 }), 500000));
t('주택 매매 4,900만: 0.6% = 29.4만 → 한도 25만', () => {
  const r = B.calc({ deal: 'sale', prop: 'house', price: 4.9e7 });
  assert.strictEqual(r.raw, 294000); assert.strictEqual(r.fee, 250000); assert.ok(r.capped);
});
t('구간 경계: 매매 정확히 9억은 9억 이상 구간 0.5% → 450만', () => assert.strictEqual(fee({ deal: 'sale', prop: 'house', price: 9e8 }), 4500000));
t('주택 매매 20억: 0.7% → 1,400만', () => assert.strictEqual(fee({ deal: 'sale', prop: 'house', price: 2e9 }), 14000000));
t('전세 3억: 0.3% → 90만', () => assert.strictEqual(fee({ deal: 'jeonse', prop: 'house', deposit: 3e8 }), 900000));
t('전세 6억: 6억 이상 구간 0.4% → 240만', () => assert.strictEqual(fee({ deal: 'jeonse', prop: 'house', deposit: 6e8 }), 2400000));
t('월세 보증금 1천만 + 월 50만: 1천만 + 5천만 = 6천만 × 0.4% = 24만', () => {
  const r = B.calc({ deal: 'monthly', prop: 'house', deposit: 1e7, rent: 5e5 });
  assert.strictEqual(r.amount, 6e7); assert.strictEqual(r.rule, 'x100'); assert.strictEqual(r.fee, 240000);
});
t('월세 보증금 500만 + 월 30만: ×100 하면 3,500만(5천 미만) → ×70 = 2,600만 × 0.5% = 13만', () => {
  const r = B.calc({ deal: 'monthly', prop: 'house', deposit: 5e6, rent: 3e5 });
  assert.strictEqual(r.amount, 2.6e7); assert.strictEqual(r.rule, 'x70'); assert.strictEqual(r.fee, 130000);
});
t('오피스텔(85㎡ 이하·설비) 매매 3억: 0.5% → 150만, 임대 2억: 0.4% → 80만', () => {
  assert.strictEqual(fee({ deal: 'sale', prop: 'officetel', price: 3e8 }), 1500000);
  assert.strictEqual(fee({ deal: 'jeonse', prop: 'officetel', deposit: 2e8 }), 800000);
});
t('오피스텔 조건 밖·상가: 0.9%', () => {
  assert.strictEqual(fee({ deal: 'sale', prop: 'officetel', price: 3e8, officetelOk: false }), 2700000);
  assert.strictEqual(fee({ deal: 'sale', prop: 'other', price: 1e9 }), 9000000);
});

console.log(`\n모두 ${ok}개 통과`);
