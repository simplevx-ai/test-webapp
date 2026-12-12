// 기초대사량·BMI 계산기 시험: node tools/test-bmr.cjs
const B = require('../bmr/app.js');
let pass = 0, fail = 0;
function eq(a, b, msg) { const X = JSON.stringify(a), Y = JSON.stringify(b); if (X === Y) pass++; else { fail++; console.log('FAIL', msg, X, '!==', Y); } }
const near = (a, b, msg, t = 0.01) => { if (Math.abs(a - b) <= t) pass++; else { fail++; console.log('FAIL', msg, a, b); } };
// BMI: 70kg, 170cm → 70/2.89 = 24.22
near(B.bmi(70, 170), 24.2215, 'BMI 70/170', 0.001);
eq(B.bmiBand(B.bmi(70, 170)).name, '비만 전단계', '24.2 → 비만 전단계');
// 구간 경계 (대한비만학회: 18.5 미만 / 18.5~22.9 / 23~24.9 / 25~29.9 / 30~34.9 / 35 이상)
eq(['18.4', '18.5', '22.9', '22.95', '23', '24.9', '25', '29.9', '30', '34.9', '35', '50'].map((v) => B.bmiBand(+v).name),
  ['저체중', '정상', '정상', '비만 전단계', '비만 전단계', '비만 전단계', '1단계 비만', '1단계 비만', '2단계 비만', '2단계 비만', '3단계 비만', '3단계 비만'], '구간 경계');
// 미플린: 남 30세 70kg 175cm → 700 + 1093.75 - 150 + 5 = 1648.75
near(B.mifflin('m', 70, 175, 30), 1648.75, '미플린 남');
// 여 40세 55kg 160cm → 550 + 1000 - 200 - 161 = 1189
near(B.mifflin('f', 55, 160, 40), 1189, '미플린 여');
// 해리스-베네딕트 수정: 남 30세 70kg 175cm → 88.362 + 937.79 + 839.825 - 170.31 = 1695.667
near(B.harrisRevised('m', 70, 175, 30), 1695.667, '해리스 남', 0.001);
// 여 40세 55kg 160cm → 447.593 + 508.585 + 495.68 - 173.2 = 1278.658
near(B.harrisRevised('f', 55, 160, 40), 1278.658, '해리스 여', 0.001);
// 활동대사량
const r = B.calc({ sex: 'm', age: 30, h: 175, w: 70 });
eq([r.mifflin, r.harris, r.tdee.map((x) => x.kcal)], [1649, 1696, [1979, 2267, 2556, 2844, 3133]], '활동 계수');
// 정상 체중 범위, 표준체중 (170cm: 1.7² = 2.89)
eq(B.normalRange(170), { lo: 53.5, hi: 66.2 }, '정상 범위 170cm');   // 18.5*2.89=53.465, 22.9*2.89=66.181
eq([B.standardWeight('m', 170), B.standardWeight('f', 160)], [63.6, 53.8], '표준체중');  // 2.89*22=63.58, 2.56*21=53.76
// 허리둘레
eq([B.waistOver('m', 89.9), B.waistOver('m', 90), B.waistOver('f', 85), B.waistOver('f', 84)], [false, true, true, false], '허리둘레 기준');
// 잘못된 입력
eq(B.calc({ sex: '', age: 30, h: 170, w: 70 }).error, '성별을 골라 주세요.', '성별 없음');
eq(B.calc({ sex: 'f', age: 30, h: 17, w: 70 }).error, '키는 100~250cm로 넣어 주세요.', '키 m로 넣음');
eq(B.calc({ sex: 'f', age: 15, h: 160, w: 50 }).adult, false, '청소년 표시');
console.log(`pass ${pass}, fail ${fail}`); process.exit(fail ? 1 : 0);
