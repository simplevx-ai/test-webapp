// 대출 이자 계산기 시험: node tools/test-loan.cjs
const assert = require('assert');
const L = require('../loan/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('원금균등 1.2억 6% 12개월: 총이자 = 50,000 × 78 = 3,900,000', () => {
  const s = L.schedule({ principal: 120000000, annualRate: 6, months: 12, method: 'principal' });
  assert.strictEqual(s.totalInterest, 3900000);
  assert.strictEqual(s.firstPay, 10600000); // 원금 1천만 + 이자 60만
  assert.strictEqual(s.lastPay, 10050000); // 원금 1천만 + 이자 5만
  assert.strictEqual(s.rows[11].balance, 0);
});

t('만기일시 1억 4.8% 24개월: 매달 40만, 총이자 960만', () => {
  const s = L.schedule({ principal: 100000000, annualRate: 4.8, months: 24, method: 'bullet' });
  assert.strictEqual(s.rows[0].pay, 400000);
  assert.strictEqual(s.totalInterest, 9600000);
  assert.strictEqual(s.lastPay, 100400000);
});

t('원리금균등 1억 4.5% 360개월: 월 506,685원 (널리 알려진 값)', () => {
  const s = L.schedule({ principal: 100000000, annualRate: 4.5, months: 360, method: 'equal' });
  assert.strictEqual(s.firstPay, 506685);
  assert.strictEqual(s.rows[359].balance, 0);
  // 총이자 ≈ 506,685 × 360 − 1억 (마지막 달 끝수만 다름)
  assert.ok(Math.abs(s.totalInterest - (506685 * 360 - 100000000)) < 1000);
});

t('원리금균등 1억 5% 12개월: 손계산 월 8,560,748원', () => {
  // r=0.05/12, (1+r)^12=1.0511619, 1e8×r×1.0511619/0.0511619 = 8,560,748
  const s = L.schedule({ principal: 100000000, annualRate: 5, months: 12, method: 'equal' });
  assert.strictEqual(s.firstPay, 8560748);
});

t('거치 12개월 + 원금균등 12개월: 이자 720만 + 390만 = 1,110만', () => {
  const s = L.schedule({ principal: 120000000, annualRate: 6, months: 24, grace: 12, method: 'principal' });
  assert.strictEqual(s.gracePay, 600000);
  assert.strictEqual(s.totalInterest, 11100000);
  assert.strictEqual(s.rows[11].balance, 120000000);
});

t('금리 0%: 원리금균등은 원금 ÷ 개월', () => {
  const s = L.schedule({ principal: 1200000, annualRate: 0, months: 12, method: 'equal' });
  assert.strictEqual(s.firstPay, 100000);
  assert.strictEqual(s.totalInterest, 0);
});

t('잘못된 입력은 null', () => {
  assert.strictEqual(L.schedule({ principal: 0, annualRate: 5, months: 12 }), null);
  assert.strictEqual(L.schedule({ principal: 1e6, annualRate: 5, months: 12, grace: 12, method: 'equal' }), null);
});

t('비교: 원금균등 총이자 < 원리금균등 < 만기일시', () => {
  const [eq, pr, bu] = L.compare({ principal: 50000000, annualRate: 4, months: 60 });
  assert.ok(pr.totalInterest < eq.totalInterest && eq.totalInterest < bu.totalInterest);
});

console.log(`\n모두 ${ok}개 통과`);
