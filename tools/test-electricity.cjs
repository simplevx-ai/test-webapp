// 전기요금 계산기 시험: node tools/test-electricity.cjs
const assert = require('assert');
const E = require('../electricity/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };

t('봄·가을 250kWh: 기본 1,600 + 전력량 34,730 + 기후 2,250 + 연료 1,250 = 39,830 → 청구 44,880', () => {
  // 200×120 = 24,000, 50×214.6 = 10,730 / 부가세 3,983 / 기금 39,830×2.7% = 1,075.4 → 1,070 / 합 44,883 → 44,880
  const b = E.bill(250, 'other');
  assert.deepStrictEqual([b.base, b.energy, b.climate, b.fuel, b.subtotal, b.vat, b.fund, b.total], [1600, 34730, 2250, 1250, 39830, 3983, 1070, 44880]);
});

t('봄·가을 500kWh: 3단계, 기본 7,300, 청구 126,160', () => {
  // 24,000 + 42,920 + 100×307.3 = 97,650 / 계 111,950 / 부가세 11,195 / 기금 3,022.6 → 3,020 / 126,165 → 126,160
  const b = E.bill(500, 'other');
  assert.deepStrictEqual([b.tier, b.base, b.energy, b.subtotal, b.total], [3, 7300, 97650, 111950, 126160]);
});

t('여름 300kWh는 아직 1단계: 기본 910, 청구 46,320', () => {
  // 300×120 = 36,000 + 2,700 + 1,500 + 910 = 41,110 / 부가세 4,111 / 기금 1,109.9 → 1,100 / 46,321 → 46,320
  const b = E.bill(300, 'summer');
  assert.deepStrictEqual([b.tier, b.base, b.subtotal, b.vat, b.fund, b.total], [1, 910, 41110, 4111, 1100, 46320]);
});

t('봄·가을 300kWh: 1,600 + 45,460 + 2,700 + 1,500 = 51,260 → 청구 57,760 (같은 300kWh 여름보다 비쌈)', () => {
  // 200×120 + 100×214.6 = 45,460 / 부가세 5,126 / 기금 1,384.0 → 1,380 / 57,766 → 57,760
  const b = E.bill(300, 'other');
  assert.deepStrictEqual([b.subtotal, b.vat, b.fund, b.total], [51260, 5126, 1380, 57760]);
  assert.ok(b.total > E.bill(300, 'summer').total);
});

t('여름 1,200kWh: 1,000kWh 넘는 200kWh는 736.2원 (슈퍼유저)', () => {
  // 300×120 + 150×214.6 + 550×307.3 + 200×736.2 = 36,000 + 32,190 + 169,015 + 147,240 = 384,445
  assert.strictEqual(E.bill(1200, 'summer').energy, 384445);
});

t('봄·가을은 1,000kWh 넘어도 슈퍼유저 단가 없음', () => {
  // 24,000 + 42,920 + 800×307.3 = 312,760
  assert.strictEqual(E.bill(1200, 'other').energy, 312760);
});

t('계절: 7·8월 여름, 12·1·2월 겨울, 나머지 그 밖', () => {
  assert.deepStrictEqual([7, 8, 12, 1, 2, 3, 6, 9, 11].map(E.seasonOfMonth), ['summer', 'summer', 'winter', 'winter', 'winter', 'other', 'other', 'other', 'other']);
});

console.log(`\n모두 ${ok}개 통과`);
