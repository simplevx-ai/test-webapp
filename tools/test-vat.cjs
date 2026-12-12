// 부가세 계산기 시험: node tools/test-vat.cjs
const assert = require('assert');
const X = require('../vat/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('공급가액 100만원 → 부가세 10만원, 합계 110만원', () => {
  assert.deepStrictEqual(X.fromSupply(1000000), { supply: 1000000, vat: 100000, total: 1100000 });
});
t('합계 110만원 → 공급가액 100만원, 부가세 10만원 / 합계 5만5천원 → 5만원 + 5천원', () => {
  assert.deepStrictEqual(X.fromTotal(1100000), { supply: 1000000, vat: 100000, total: 1100000 });
  assert.deepStrictEqual(X.fromTotal(55000), { supply: 50000, vat: 5000, total: 55000 });
});
t('합계 10,000원 → 부가세 909원(909.09), 공급가액 9,091원 — 더하면 항상 합계와 같음', () => {
  const r = X.fromTotal(10000);
  assert.deepStrictEqual(r, { supply: 9091, vat: 909, total: 10000 });
  for (let n = 1; n < 5000; n += 7) { const q = X.fromTotal(n); assert.strictEqual(q.supply + q.vat, n); }
});
t('1원 미만 끝수: 공급가액 12,345원 → 버림 1,234원 / 반올림 1,235원', () => {
  assert.strictEqual(X.fromSupply(12345).vat, 1234);
  assert.strictEqual(X.fromSupply(12345, 'round').vat, 1235);
});
console.log(`\n모두 ${ok}개 통과`);
