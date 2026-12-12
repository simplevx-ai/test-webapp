// 배경 지우기 시험(순수 계산만): node tools/test-bg-remove.cjs
const assert = require('assert');
const B = require('../bg-remove/app.js');
assert.deepStrictEqual(B.fitSize(4000, 3000, 1600), { w: 1600, h: 1200, scaled: true });
assert.deepStrictEqual(B.fitSize(800, 600, 1600), { w: 800, h: 600, scaled: false });
assert.deepStrictEqual(B.fitSize(1000, 5000, 1280), { w: 256, h: 1280, scaled: true });
assert.strictEqual(B.fitSize(0, 10, 100).w, 0);
const px = new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 0, 0, 0, 255, 128]);
const out = B.flatten(px, [255, 255, 255]);
assert.deepStrictEqual([...out.slice(0, 4)], [255, 0, 0, 255]);
assert.deepStrictEqual([...out.slice(4, 8)], [255, 255, 255, 255]);
assert.ok(Math.abs(out[8] - 127) <= 1 && out[10] === 255 && out[11] === 255);
assert.deepStrictEqual(B.hexToRgb('#1d4ed8'), [29, 78, 216]);
assert.deepStrictEqual(B.hexToRgb('bad'), [255, 255, 255]);
assert.ok(/@huggingface\/transformers@3\.8\.1/.test(B.LIB) && B.MODEL === 'onnx-community/ormbg-ONNX');
console.log('bg-remove OK');
