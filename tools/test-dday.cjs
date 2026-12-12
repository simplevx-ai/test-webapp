// 날짜·디데이 계산기 시험: node tools/test-dday.cjs
const D = require('../dday/app.js');
const L = require('../lunar/app.js');
let pass = 0, fail = 0;
function eq(a, b, msg) { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) pass++; else { fail++; console.log('FAIL', msg, A, '!==', B); } }
const P = D.parse, I = (c) => D.iso(c);
const today = P('2026-12-12');
// 디데이
eq(D.dday(P('2026-12-25'), today).label, 'D-13', '크리스마스 D-13');
eq(D.dday(P('2026-12-12'), today).label, 'D-Day', '오늘');
eq(D.dday(P('2026-11-12'), today).label, 'D+30', '30일 전');
eq(D.dday(P('2026-11-12'), today, true).label, 'D+31', '1일부터 세기 → 31일째');
eq(D.dday(P('2027-02-07'), today).label, 'D-57', '설날 2027 D-57');   // 12/12→12/31 19일 + 1월 31 + 2월 7 = 57
eq(D.dday(P('2027-11-18'), today).label, 'D-341', '수능 D-341');        // 2027-11-18 - 2026-12-12
eq(D.dday(P('2028-03-01'), P('2028-02-28')).label, 'D-2', '윤년 2월 29일 포함');
eq(D.dday(P('2027-03-01'), P('2027-02-28')).label, 'D-1', '평년 2월');
// 날짜 더하기
eq(I(D.addPeriod(P('2026-12-12'), 100, 'day')), '2027-03-22', '+100일');
eq(I(D.addPeriod(P('2026-12-12'), 100, 'day', true)), '2027-03-21', '100일째 되는 날');
eq(I(D.addPeriod(P('2026-12-12'), -30, 'day')), '2026-11-12', '-30일');
eq(I(D.addPeriod(P('2026-12-12'), 2, 'week')), '2026-12-26', '+2주');
eq(I(D.addPeriod(P('2026-01-31'), 1, 'month')), '2026-02-28', '1/31+1개월 = 2/28');
eq(I(D.addPeriod(P('2028-01-31'), 1, 'month')), '2028-02-29', '윤년 1/31+1개월 = 2/29');
eq(I(D.addPeriod(P('2026-03-31'), -1, 'month')), '2026-02-28', '3/31-1개월');
eq(I(D.addPeriod(P('2024-02-29'), 1, 'year')), '2025-02-28', '2/29+1년');
eq(I(D.addPeriod(P('2024-02-29'), 4, 'year')), '2028-02-29', '2/29+4년');
eq(I(D.addPeriod(P('2026-12-31'), 1, 'day')), '2027-01-01', '연말 넘김');
eq(I(D.addPeriod(P('2026-10-31'), 4, 'month')), '2027-02-28', '10/31+4개월');
// 두 날짜 사이
let b = D.between(P('2026-01-01'), P('2026-12-31'));
eq([b.days, b.daysInclusive, b.months, b.restDays], [364, 365, 11, 30], '2026년 한 해');
b = D.between(P('2024-01-01'), P('2025-01-01')); eq(b.days, 366, '윤년 366일');
b = D.between(P('2026-01-31'), P('2026-03-01')); eq([b.days, b.months, b.restDays], [29, 1, 1], '1/31~3/1: 1개월(2/28) 1일');
b = D.between(P('2026-12-12'), P('2026-11-12')); eq([b.sign, b.days, b.months, b.restDays], [-1, 30, 1, 0], '거꾸로 입력');
b = D.between(P('2000-01-01'), P('2026-12-12')); eq([b.years, b.yearMonthRest, b.restDays], [26, 11, 11], '26년 11개월 11일');
// 기념일 (시작일 = 1일)
const a = D.anniversaries(P('2026-12-12'), 'love', true, today);
eq(I(a.find((x) => x.name === '100일').date), '2027-03-21', '연애 100일 (시작일 1일)');
eq(I(a.find((x) => x.name === '1주년').date), '2027-12-12', '1주년');
const a0 = D.anniversaries(P('2026-12-12'), 'love', false, today);
eq(I(a0.find((x) => x.name === '100일').date), '2027-03-22', '0일부터 세면 100일');
const bb = D.anniversaries(P('2024-02-29'), 'baby', true, today);
eq(I(bb.find((x) => x.name.startsWith('100일')).date), '2024-06-07', '2/29생 백일');
eq(I(bb.find((x) => x.name.startsWith('첫돌')).date), '2025-02-28', '2/29생 첫돌(평년은 2/28)');
// 바로가기 (설·추석은 음력 표에서)
const q = D.quickDates(today, L);
eq(q.map((x) => x.name + ' ' + I(x.date)), ['크리스마스 2026-12-25', '새해 첫날 2027-01-01', '설날 2027-02-07', '추석 2027-09-15', '2028학년도 수능 2027-11-18'], '바로가기 2026-12-12');
const q2 = D.quickDates(P('2027-12-26'), L);
eq(q2.map((x) => x.name + ' ' + I(x.date)), ['새해 첫날 2028-01-01', '설날 2028-01-27', '추석 2028-10-03', '크리스마스 2028-12-25'], '수능 지나면 빠짐');
eq(D.parse('2026-02-30'), null, '없는 날짜'); eq(D.parse(''), null, '빈 값');
console.log(`pass ${pass}, fail ${fail}`); process.exit(fail ? 1 : 0);
