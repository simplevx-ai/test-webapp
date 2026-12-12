// 평수 계산기 시험: node tools/test-pyeong.cjs
const assert = require('assert');
const P = require('../pyeong/app.js');
let ok = 0;
const t = (name, fn) => { fn(); ok++; console.log('통과:', name); };
const near = (a, b, e = 0.005) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

t('1평 = 400/121㎡ ≈ 3.305785', () => near(P.pyeongToSqm(1), 3.305785, 1e-6));
t('121㎡ → 121 × 121 ÷ 400 = 36.6025평', () => near(P.sqmToPyeong(121), 36.6025, 1e-9));
t('400㎡ = 121평', () => near(P.sqmToPyeong(400), 121, 1e-9));
t('84㎡ → 25.41평 (손계산 84 × 0.3025 = 25.41)', () => near(P.sqmToPyeong(84), 25.41));
t('33평 → 109.09㎡ (33 × 400 / 121)', () => near(P.pyeongToSqm(33), 109.0909, 1e-3));
t('왕복 변환이 제자리', () => near(P.pyeongToSqm(P.sqmToPyeong(59)), 59, 1e-9));
t('방 3.6 × 3.0, 천장 2.3: 바닥 10.8㎡·벽 30.36㎡·도배 41.16㎡', () => {
  const r = P.room({ w: 3.6, d: 3.0, h: 2.3 });
  near(r.floorSqm, 10.8, 1e-9); near(r.wallSqm, 30.36, 1e-9); near(r.paperSqm, 41.16, 1e-9);
  near(r.floorPyeong, 3.267, 1e-6);
});
t('천장 높이 없으면 벽 0', () => assert.strictEqual(P.room({ w: 2, d: 2 }).wallSqm, 0));
t('잘못된 값은 null', () => assert.strictEqual(P.room({ w: 0, d: 3 }), null));
t('전용 84㎡, 전용률 80% → 공급 105㎡', () => near(P.supplyFromExclusive(84, 0.8).sqm, 105, 1e-9));

console.log(`\n모두 ${ok}개 통과`);
