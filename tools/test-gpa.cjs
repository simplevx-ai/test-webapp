// 학점 계산기 시험: node tools/test-gpa.cjs
const G = require('../gpa/app.js');
let pass = 0, fail = 0;
function eq(a, b, msg) { const X = JSON.stringify(a), Y = JSON.stringify(b); if (X === Y) pass++; else { fail++; console.log('FAIL', msg, X, '!==', Y); } }
// 4.5: A+ 3학점, B0 3학점, C+ 2학점 → (13.5+9+5)/8 = 27.5/8 = 3.4375 → 3.44
let r = G.calcGpa([{ credit: 3, grade: 'A+' }, { credit: 3, grade: 'B0' }, { credit: 2, grade: 'C+' }], '4.5');
eq([r.gpaRounded, r.gpaCredits, r.points], [3.44, 8, 27.5], '4.5 기본');
// F 포함(분모에 들어감), P/NP 제외
r = G.calcGpa([{ credit: 3, grade: 'A+' }, { credit: 3, grade: 'F' }, { credit: 1, grade: 'P' }, { credit: 2, grade: 'NP' }], '4.5');
eq([r.gpaRounded, r.gpaCredits, r.applied, r.earned, r.fCredits], [2.25, 6, 9, 4, 3], 'F·P·NP');
// 4.3: A- 3, B+ 3, B- 2, D- 1 → (11.1+9.9+5.4+0.7)/9 = 27.1/9 = 3.0111 → 3.01
r = G.calcGpa([{ credit: 3, grade: 'A-' }, { credit: 3, grade: 'B+' }, { credit: 2, grade: 'B-' }, { credit: 1, grade: 'D-' }], '4.3');
eq([r.gpaRounded, r.points], [3.01, 27.1], '4.3 기본');
// 4.5에 없는 등급(A-)은 빠짐
r = G.calcGpa([{ credit: 3, grade: 'A-' }, { credit: 3, grade: 'A0' }], '4.5');
eq([r.gpaRounded, r.gpaCredits, r.skipped], [4, 3, 1], '없는 등급 제외');
// 빈 줄, 성적 없음
r = G.calcGpa([{ credit: 3, grade: '' }, { name: 'x', credit: '', grade: 'A+' }], '4.5');
eq([Number.isNaN(r.gpa), r.gpaCredits], [true, 0], '빈 입력');
r = G.calcGpa([], '4.3'); eq(Number.isNaN(r.gpa), true, '과목 없음');
// 반올림 경계: 3.125 → 3.13 (소수 셋째 자리 반올림)
r = G.calcGpa([{ credit: 1, grade: 'A0' }, { credit: 1, grade: 'B+' }, { credit: 1, grade: 'C+' }, { credit: 5, grade: 'B0' }], '4.5');
eq(r.gpaRounded, 3.13, '반올림 25/8=3.125');
// 0.5학점
r = G.calcGpa([{ credit: 0.5, grade: 'A+' }, { credit: 3, grade: 'B0' }], '4.5');
eq(r.gpaRounded, G.round2((0.5 * 4.5 + 9) / 3.5), '0.5학점');
// 만점·최저
eq(G.calcGpa([{ credit: 3, grade: 'A+' }], '4.3').gpaRounded, 4.3, '4.3 만점');
eq(G.calcGpa([{ credit: 3, grade: 'F' }], '4.5').gpaRounded, 0, '모두 F');
// 예시 환산
eq(G.ratioPercent(3.6, 4.5), 80, '3.6/4.5 = 80%');
eq(G.proportional(4.5, 4.5, 4.3), 4.3, '비례 만점');
eq(G.proportional(3.6, 4.5, 4.3), 3.44, '3.6/4.5*4.3 = 3.44');
eq(Object.keys(G.SCALES['4.3'].grades).length, 13, '4.3 등급 13개');
console.log(`pass ${pass}, fail ${fail}`); process.exit(fail ? 1 : 0);
