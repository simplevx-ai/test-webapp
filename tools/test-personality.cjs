// 성격 유형 테스트 시험: node tools/test-personality.cjs
const assert = require('assert');
const fs = require('fs'), path = require('path');
const P = require('../personality/app.js');
assert.strictEqual(P.QUESTIONS.length, 20);
// 축마다 5문항, 양쪽 글자가 같은 축
const per = {};
P.QUESTIONS.forEach((q) => { const ax = P.AXES.find((a) => a.includes(q.a[1])); assert.ok(ax && ax.includes(q.b[1]) && q.a[1] !== q.b[1]); per[ax.join('')] = (per[ax.join('')] || 0) + 1; });
assert.deepStrictEqual(per, { EI: 5, SN: 5, TF: 5, JP: 5 });
// a 쪽이 한 글자로 쏠리지 않게 (축마다 a 쪽 글자가 섞여 있음)
P.AXES.forEach((ax) => { const aSide = P.QUESTIONS.filter((q) => ax.includes(q.a[1])).map((q) => q.a[1]); assert.ok(new Set(aSide).size === 2, 'balanced ' + ax); });
// 16가지 모두 나올 수 있고, 결과 카드가 html 에 모두 있음
const html = fs.readFileSync(path.join(__dirname, '../personality/index.html'), 'utf8');
const seen = new Set();
for (let mask = 0; mask < 16; mask++) {
  const want = P.AXES.map((ax, i) => ax[(mask >> i) & 1]).join('');
  const ans = P.QUESTIONS.map((q) => (want.includes(q.a[1]) ? 'a' : 'b'));
  const r = P.score(ans);
  assert.strictEqual(r.code, want);
  Object.values(r.pct).forEach((v) => assert.ok(v === 0 || v === 100));
  seen.add(r.code);
  assert.ok(html.includes(`data-code="${want}"`), 'card ' + want);
}
assert.strictEqual(seen.size, 16);
// 비율 계산
const mixed = P.score(P.QUESTIONS.map((q, i) => (i % 2 ? 'a' : 'b')));
P.AXES.forEach(([x, y]) => assert.strictEqual(mixed.pct[x] + mixed.pct[y], 100));
assert.ok(P.isCode('ENFP') && !P.isCode('ABCD') && !P.isCode('enfp'));
// 공식 문구 금지 확인
const title = html.match(/<title>([^<]*)<\/title>/)[1], h1 = html.match(/<h1>([\s\S]*?)<\/h1>/)[1];
[title, h1].forEach((t) => assert.ok(!/MBTI ?검사/.test(t) && /재미/.test(t), 'title/h1 must not claim MBTI test: ' + t));
assert.ok(/공식 MBTI® 검사가 아니에요/.test(html), 'disclaimer present');
console.log('personality OK');
