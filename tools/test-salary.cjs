// 연봉 실수령액 계산기 시험: node tools/test-salary.cjs
const assert = require('assert');
const S = require('../salary/app.js');
const T = require('../salary/data.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('간이세액표 줄 수·연속성 (770천원~10,000천원, 646줄)', () => {
  assert.strictEqual(T.rows.length, 646);
  assert.strictEqual(T.rows[0][0], 770);
  for (let i = 1; i < T.rows.length; i++) assert.ok(T.rows[i][0] > T.rows[i - 1][0]);
  assert.deepStrictEqual(T.top, [1507400, 1431570, 1200840, 1170840, 1140840, 1110840, 1080840, 1050840, 1020840, 990840, 960840]);
});

// 별표 2 원문 값 (2026.2.27 개정판) 그대로
t('별표2 원문: 월 3,000~3,020천원, 1명 74,350원 / 10명 3,600원 / 11명 0원', () => {
  assert.strictEqual(S.tableTax(3010000, 1), 74350);
  assert.strictEqual(S.tableTax(3000000, 10), 3600);
  assert.strictEqual(S.tableTax(3000000, 11), 0);
});
t('별표2 원문: 월 2,000~2,010천원, 1명 19,520원 / 2명 14,750원 / 3명 6,600원', () => {
  assert.strictEqual(S.tableTax(2005000, 1), 19520);
  assert.strictEqual(S.tableTax(2005000, 2), 14750);
  assert.strictEqual(S.tableTax(2005000, 3), 6600);
});
t('별표2 원문: 월 5,000~5,020천원 4명 219,100원, 8~20세 자녀 2명이면 45,830원 빼서 173,270원', () => {
  assert.strictEqual(S.tableTax(5010000, 4), 219100);
  assert.strictEqual(S.incomeTax(5010000, 4, 2).tax, 173270);
  assert.strictEqual(S.incomeTax(5010000, 4, 2).local, 17320);
});
t('자녀 공제액: 1명 20,830 / 2명 45,830 / 3명 79,160 (45,830+33,330)', () => {
  assert.strictEqual(S.kidsDeduction(1), 20830);
  assert.strictEqual(S.kidsDeduction(2), 45830);
  assert.strictEqual(S.kidsDeduction(3), 79160);
});
t('770천원 미만은 0원, 1,500~1,510천원 1명 8,920원', () => {
  assert.strictEqual(S.incomeTax(769000, 1).tax, 0);
  assert.strictEqual(S.incomeTax(1505000, 1).tax, 8920);
});
t('1천만원 초과 공식: 월 1,200만원 1명 = 1,507,400 + 200만×98%×35% + 25,000 = 2,218,400원', () => {
  assert.strictEqual(S.incomeTax(12000000, 1).tax, 2218400);
  assert.strictEqual(S.incomeTax(10000000, 1).tax, 1507400);
});
t('1천만원 초과 공식 구간 경계가 이어짐 (14,000·28,000·30,000·45,000·87,000천원)', () => {
  const b = S.tableTax(10000000, 1);
  assert.strictEqual(S.tableTax(14000000, 1) - b, 1397000);
  assert.strictEqual(S.tableTax(28000000, 1) - b, 6610600);
  assert.strictEqual(S.tableTax(30000000, 1) - b, 7394600);
  assert.strictEqual(S.tableTax(45000000, 1) - b, 13394600);
  assert.strictEqual(S.tableTax(87000000, 1) - b, 31034600);
});
t('원천징수 80%·120% 선택 (월 3,010천원 1명: 59,480 / 89,220)', () => {
  assert.strictEqual(S.incomeTax(3010000, 1, 0, 80).tax, 59480);
  assert.strictEqual(S.incomeTax(3010000, 1, 0, 120).tax, 89220);
});

// 4대사회보험 정보연계센터 모의계산(2026년 기준, 2026-12-12 조회) 근로자 부담금과 같은지
const official = [
  [2500000, 118750, 89870, 11800, 22500],
  [3000000, 142500, 107850, 14170, 27000],
  [3456789, 164160, 124270, 16320, 31110],
  [7000000, 313020, 251650, 33060, 63000],
  [300000, 19470, 10780, 1410, 2700],
  [100000, 19470, 10080, 1320, 900],
  [150000000, 313020, 4591730, 603370, 1350000],
];
t('4대보험 근로자 부담 = 공식 모의계산 결과 (7가지 월급)', () => {
  for (const [pay, p, h, l, e] of official) {
    const r = S.insurance(pay, 2026);
    assert.deepStrictEqual([r.pension, r.health, r.ltc, r.emp], [p, h, l, e], '월급 ' + pay);
  }
});
t('연봉 3,000만원·1인·식대 20만: 실수령 2,244,440원 (손계산)', () => {
  // 월 2,500,000 중 과세 2,300,000 → 연금 109,250 / 건강 82,680 / 요양 10,860 / 고용 20,700 / 소득세 29,160 / 지방세 2,910
  const r = S.netPay({ annual: 30000000 });
  assert.deepStrictEqual([r.pension, r.health, r.ltc, r.emp, r.tax, r.local], [109250, 82680, 10860, 20700, 29160, 2910]);
  assert.strictEqual(r.net, 2244440);
});
t('2027년: 국민연금 5%, 장기요양 0.9994% 반영', () => {
  const r = S.netPay({ annual: 30000000, year: 2027 });
  assert.strictEqual(r.pension, 115000);
  assert.strictEqual(r.ltc, 11490); // 82,680 × 0.9994/7.19 = 11,492.6 → 11,490
});
t('연봉표는 연봉이 오를수록 실수령액도 오름', () => {
  const tb = S.salaryTable(2026);
  for (let i = 1; i < tb.length; i++) assert.ok(tb[i].net > tb[i - 1].net);
});
console.log(`\n모두 ${ok}개 통과`);
