// node tools/test-ovulation.cjs
const assert = require('assert');
const o = require('../ovulation/app.js');

const lmp = o.toDay('2026-12-01');
const c = o.cycleFrom(lmp, 28);
assert.strictEqual(o.iso(c.next), '2026-12-29');
assert.strictEqual(o.iso(c.ovulation), '2026-12-15');
assert.strictEqual(o.iso(c.fertileStart), '2026-12-10');
assert.strictEqual(o.iso(c.fertileEnd), '2026-12-15');
const c32 = o.cycleFrom(lmp, 32);
assert.strictEqual(o.iso(c32.next), '2027-01-02');
assert.strictEqual(o.iso(c32.ovulation), '2026-12-19');
// 출산 예정일 280일
assert.strictEqual(o.iso(o.dueDate(lmp)), '2027-09-07');
assert.strictEqual(o.iso(o.dueDate(o.toDay('2024-02-29'))), '2024-12-05');
// 임신 주수
assert.deepStrictEqual(o.gestAge(lmp, o.toDay('2026-12-12')), { weeks: 1, days: 4, total: 11 });
assert.strictEqual(o.gestAge(lmp, o.toDay('2026-11-30')), null);
// 오래된 날짜면 오늘이 든 주기부터
const r = o.cycles(o.toDay('2026-10-01'), 28, o.toDay('2026-12-12'), 3);
assert.strictEqual(r.skipped, 2);
assert.strictEqual(o.iso(r.list[0].start), '2026-11-26');
assert.strictEqual(o.iso(r.list[0].next), '2026-12-24');
assert.strictEqual(r.list.length, 3);
assert.strictEqual(o.iso(r.list[2].next), '2027-02-18');
// 오늘 = 시작일
assert.strictEqual(o.cycles(lmp, 28, lmp, 3).skipped, 0);
// 날짜 검사
assert.ok(Number.isNaN(o.toDay('2026-02-30')));
assert.ok(Number.isNaN(o.toDay('abc')));
assert.ok(o.validCycle(21) && o.validCycle(35) && !o.validCycle(20) && !o.validCycle(36) && !o.validCycle(28.5));
// 달력 표시
assert.strictEqual(o.dayKind(c.ovulation, [c]), 'ov');
assert.strictEqual(o.dayKind(c.fertileStart, [c]), 'fert');
assert.strictEqual(o.dayKind(c.next, [c]), 'period');
assert.strictEqual(o.dayKind(c.next - 3, [c]), '');
assert.strictEqual(o.label(lmp, true), '2026년 12월 1일 (화)');
console.log('ovulation OK');
