// 만 나이 계산기 시험: node tools/test-age.cjs
const A = require('../age/app.js');
const L = require('../lunar/app.js');
let pass = 0, fail = 0;
function eq(a, b, msg) { const X = JSON.stringify(a), Y = JSON.stringify(b); if (X === Y) pass++; else { fail++; console.log('FAIL', msg, X, '!==', Y); } }
const C = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
const ref = C('2026-12-12');
// 만 나이
eq(A.manAge(C('1966-12-12'), ref), 60, '생일 당일 만 60');
eq(A.manAge(C('1966-12-13'), ref), 59, '생일 하루 전 만 59');
eq(A.manAge(C('1966-01-01'), ref), 60, '1월생');
eq(A.manAge(C('2000-02-29'), C('2025-02-28')), 24, '2/29생 평년 2/28 아직');
eq(A.manAge(C('2000-02-29'), C('2025-03-01')), 25, '2/29생 평년 3/1 한 살');
eq(A.manAge(C('2000-02-29'), C('2028-02-29')), 28, '2/29생 윤년 당일');
eq(A.manAge(C('2026-12-12'), ref), 0, '오늘 태어남');
// 연 나이·세는 나이
eq([A.yeonAge(C('1966-12-13'), ref), A.countAge(C('1966-12-13'), ref)], [60, 61], '연 60 세는 61');
eq([A.yeonAge(C('2026-01-01'), ref), A.countAge(C('2026-01-01'), ref)], [0, 1], '올해생');
// 다음 생일
let n = A.nextBirthday(C('1966-12-25'), ref); eq([n.date, n.n, n.turns], [C('2026-12-25'), 13, 60], '다음 생일 13일 뒤');
n = A.nextBirthday(C('1966-12-12'), ref); eq([n.n, n.turns], [0, 60], '오늘 생일');
n = A.nextBirthday(C('1966-03-01'), ref); eq([n.date, n.turns], [C('2027-03-01'), 61], '내년 생일');
n = A.nextBirthday(C('2000-02-29'), ref); eq(n.date, C('2027-02-28'), '2/29생 평년엔 2/28');
n = A.nextBirthday(C('2000-02-29'), C('2027-12-01')); eq(n.date, C('2028-02-29'), '2/29생 윤년');
// 학년 (2026-12-12는 2026학년도)
eq(A.schoolGrade(C('2019-05-05'), ref).text, '초등학교 1학년', '2019년생 2026 초1');
eq(A.schoolGrade(C('2019-12-31'), ref).text, '초등학교 1학년', '2019년 12월생도 초1');
eq(A.schoolGrade(C('2020-01-01'), ref).text, '초등학교 입학 전 (2027년 3월 입학 대상)', '2020년생 입학 전');
eq(A.schoolGrade(C('2013-03-01'), ref).text, '중학교 1학년', '2013년생 중1');
eq(A.schoolGrade(C('2011-06-01'), ref).text, '중학교 3학년', '2011년생 중3');
eq(A.schoolGrade(C('2010-06-01'), ref).text, '고등학교 1학년', '2010년생 고1');
eq(A.schoolGrade(C('2008-06-01'), ref).text, '고등학교 3학년', '2008년생 고3');
eq(A.schoolGrade(C('2007-06-01'), ref).text, '고등학교 졸업 나이 (2026년 2월 졸업 대상)', '2007년생 2026년 2월 졸업');
eq(A.schoolGrade(C('2008-06-01'), C('2027-02-27')).text, '고등학교 3학년', '2월은 아직 전 학년도');
eq(A.schoolGrade(C('2008-06-01'), C('2027-03-01')).stage, 'after', '3월 1일 학년도 바뀜');
// 띠 (양력 해 / 음력 설 기준)
eq(A.zodiac(C('1966-12-12'), L).solar, '말', '1966 말띠');
eq(A.zodiac(C('2026-02-10'), L), { solar: '말', lunar: '뱀', lunarYear: 2025 }, '2026-02-10은 설(2/17) 전 → 음력 뱀띠');
eq(A.zodiac(C('2026-02-17'), L).lunar, '말', '설날 당일 말띠');
eq(A.animalOf(1984), '쥐', '1984 쥐'); eq(A.animalOf(2027), '양', '2027 양');
// 표
const t = A.ageTable(2026, 100); eq([t.length, t[0].birthYear, t[99].birthYear, t[40].yeon, t[40].manBefore, t[40].count], [100, 2026, 1927, 40, 39, 41], '나이 표');
eq(A.calc(C('2027-01-01'), ref).error, '기준일이 생일보다 앞이에요.', '미래 생일');
eq(A.calc(C('2026-02-30'), ref).error, '날짜를 다시 확인해 주세요.', '없는 날짜');
console.log(`pass ${pass}, fail ${fail}`); process.exit(fail ? 1 : 0);
