// 퇴직금 계산기 시험: node tools/test-severance.cjs
const assert = require('assert');
const V = require('../severance/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('고용노동부 퇴직금 계산기 예제: 2014.10.2 입사, 퇴직일자 2017.9.16 → 재직 1,080일, 3개월 92일, 1일 평균임금 88,641원 31전', () => {
  const p = V.period('2014-10-02', '2017-09-15'); // 마지막 근무일 = 퇴직일자 하루 전
  assert.strictEqual(p.workDays, 1080); assert.strictEqual(p.avgDays, 92);
  assert.strictEqual(p.avgStart, '2017-06-16'); assert.strictEqual(p.retireDate, '2017-09-16');
  const r = V.severance({ wage3: 7080000, avgDays: p.avgDays, workDays: p.workDays, bonusYear: 4000000, leavePay: 300000 });
  assert.strictEqual(r.bonusAdd, 1000000); assert.strictEqual(r.leaveAdd, 75000);
  assert.strictEqual(Math.floor(r.daily * 100) / 100, 88641.30);
  assert.strictEqual(r.pay, 7868433); // 88,641.304 × 30 × 1,080 ÷ 365
});
t('월 300만원, 2023.1.2~2026.12.31 (1,460일): 97,826.09 × 30 × 1,460 ÷ 365 = 11,739,130원', () => {
  const p = V.period('2023-01-02', '2026-12-31');
  assert.strictEqual(p.workDays, 1460); assert.strictEqual(p.avgDays, 92);
  assert.strictEqual(V.severance({ wage3: 9000000, avgDays: p.avgDays, workDays: p.workDays }).pay, 11739130);
});
t('1년 미만(364일)은 퇴직금 대상 아님', () => {
  const p = V.period('2026-01-01', '2026-12-30');
  assert.strictEqual(p.workDays, 364);
  assert.strictEqual(V.severance({ wage3: 9000000, avgDays: p.avgDays, workDays: p.workDays }).eligible, false);
});
t('통상임금이 더 크면 통상임금으로', () => {
  const r = V.severance({ wage3: 6000000, avgDays: 92, workDays: 730, ordinaryDaily: 80000 });
  assert.strictEqual(r.usedOrdinary, true); assert.strictEqual(r.pay, 4800000);
});
console.log(`\n모두 ${ok}개 통과`);
