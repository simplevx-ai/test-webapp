// node tools/test-charcount.cjs
const assert = require('assert');
const c = require('../charcount/app.js');

assert.strictEqual(c.charsWithSpace('안녕하세요 반갑습니다'), 11);
assert.strictEqual(c.charsNoSpace('안녕하세요 반갑습니다'), 10);
assert.strictEqual(c.bytesUtf8('안녕하세요 반갑습니다'), 31);
assert.strictEqual(c.bytesKr2('안녕하세요 반갑습니다'), 21);
assert.strictEqual(c.charsWithSpace('Hello 123'), 9);
assert.strictEqual(c.bytesUtf8('Hello 123'), 9);
assert.strictEqual(c.bytesKr2('Hello 123'), 9);
// 이모지 1글자, UTF-8 4바이트
assert.strictEqual(c.charsWithSpace('😀'), 1);
assert.strictEqual(c.bytesUtf8('😀'), 4);
// 줄바꿈
assert.strictEqual(c.charsWithSpace('가\r\n나'), 3);
assert.strictEqual(c.charsWithSpace('가\n나', false), 2);
assert.strictEqual(c.charsNoSpace('가 \n\t나'), 2);
assert.strictEqual(c.words('  하나  둘\n셋 '), 3);
assert.strictEqual(c.words('   '), 0);
assert.strictEqual(c.lines(''), 0);
assert.strictEqual(c.lines('a\nb\n'), 3);
assert.strictEqual(c.paragraphs('첫 문단\n이어짐\n\n둘째 문단\n\n\n셋째'), 3);
assert.strictEqual(c.paragraphs(''), 0);
// 원고지: 19자 문단 = 들여쓰기 1칸 + 19칸 = 1줄
assert.deepStrictEqual(c.manuscript('가'.repeat(19)), { lines: 1, pages: 1 });
// 20자 문단 = 2줄
assert.strictEqual(c.manuscript('가'.repeat(20)).lines, 2);
// 줄 맨 앞 띄어쓰기는 칸을 안 씀: 19자 + 공백 + 20자 → 1줄(20칸 꽉) + 공백 생략 + 20칸 = 2줄
assert.strictEqual(c.manuscript('가'.repeat(19) + ' ' + '나'.repeat(20)).lines, 2);
// 200자 원고지 10줄 넘으면 2장
assert.strictEqual(c.manuscript(('가'.repeat(19) + '\n').repeat(11)).pages, 2);
assert.deepStrictEqual(c.manuscript(''), { lines: 0, pages: 0 });
const s = c.limitState(1100, 1000);
assert.ok(s.over && s.left === -100);
assert.strictEqual(c.limitState(5, 0), null);
console.log('charcount OK');
