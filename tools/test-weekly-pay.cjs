// 주휴수당 계산기 시험: node tools/test-weekly-pay.cjs
const assert = require('assert');
const W = require('../weekly-pay/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('고용노동부 상담 예: 시급 10,000원, 주 20시간 → 주휴 4시간, 40,000원', () => {
  const r = W.weekly(10000, 20);
  assert.strictEqual(r.holidayHours, 4); assert.strictEqual(r.holidayPay, 40000);
});
t('2026 최저시급 주 40시간 → 주휴 82,560원, 월 209시간 2,156,880원 (최저임금 고시 월 환산액과 같음)', () => {
  const r = W.weekly(10320, 40);
  assert.strictEqual(r.holidayPay, 82560); assert.strictEqual(r.monthHours, 209); assert.strictEqual(r.monthPay, 2156880);
});
t('2027 최저시급 10,700원 주 40시간 → 월 2,236,300원 (고시 월 환산액과 같음)', () => {
  assert.strictEqual(W.weekly(10700, 40).monthPay, 2236300);
});
t('주 15시간은 받고(3시간), 14시간은 못 받음', () => {
  assert.strictEqual(W.weekly(10320, 15).holidayPay, 30960);
  const r = W.weekly(10320, 14); assert.strictEqual(r.eligible, false); assert.strictEqual(r.holidayPay, 0);
});
t('주 45시간이어도 주휴는 8시간까지', () => {
  const r = W.weekly(10320, 45); assert.strictEqual(r.holidayHours, 8); assert.strictEqual(r.over40, true);
});
t('최저임금 확인: 10,000원은 2026년 기준 320원 모자람', () => {
  assert.deepStrictEqual(W.minWageCheck(10000, 2026), { min: 10320, ok: false, short: 320 });
  assert.strictEqual(W.minWageCheck(10700, 2027).ok, true);
});
console.log(`\n모두 ${ok}개 통과`);
