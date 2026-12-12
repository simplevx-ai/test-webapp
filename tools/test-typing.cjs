// node tools/test-typing.cjs
const assert = require('assert');
const t = require('../typing/app.js');

assert.strictEqual(t.keyCount('가'), 2);
assert.strictEqual(t.keyCount('닭'), 4);
assert.strictEqual(t.keyCount('과'), 3);
assert.strictEqual(t.keyCount('까'), 2);
assert.strictEqual(t.keyCount('얘'), 2);
assert.strictEqual(t.keyCount('읽'), 4);
assert.strictEqual(t.keyCount('있'), 3);
assert.strictEqual(t.keyCount('왠'), 4);
assert.strictEqual(t.keyCount('의'), 3);
assert.strictEqual(t.keyCount(' '), 1);
assert.strictEqual(t.keyCount('A'), 1);
assert.strictEqual(t.strokes('안녕하세요'), 12);

const r = t.compare('가나다', '가너');
assert.deepStrictEqual(r.marks, ['ok', 'bad', 'todo']);
assert.strictEqual(r.okChars, 1);
assert.strictEqual(r.okStrokes, 2);
const r2 = t.compare('ab', 'abcd');
assert.strictEqual(r2.extra, 2);
assert.strictEqual(r2.typedChars, 4);

assert.strictEqual(Math.round(t.speed(12, 3000)), 240);
assert.strictEqual(t.speed(10, 0), 0);
assert.strictEqual(t.accuracy(9, 10), 90);
assert.ok(t.isNewBest(null, { speed: 100, acc: 95 }));
assert.ok(!t.isNewBest(null, { speed: 100, acc: 80 }));
assert.ok(!t.isNewBest({ speed: 200 }, { speed: 150, acc: 99 }));

// 연습 문장 개수·빈 문장 없음
for (const lang of ['ko', 'en']) {
  assert.ok(t.TEXTS[lang].short.length >= 10);
  t.TEXTS[lang].short.forEach((s) => assert.ok(s.trim() === s && s.length > 0));
  t.TEXTS[lang].long.forEach((p) => assert.strictEqual(p.length, 5));
}
console.log('typing OK');
