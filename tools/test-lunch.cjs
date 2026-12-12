// 점심 메뉴 시험: node tools/test-lunch.cjs
const assert = require('assert');
const MENUS = require('../lunch/data.js');
const L = require('../lunch/app.js');
assert.ok(MENUS.length >= 115, 'menus ' + MENUS.length);
assert.strictEqual(new Set(MENUS.map((m) => m.n)).size, MENUS.length, 'no duplicates');
MENUS.forEach((m) => { m.c.forEach((c) => assert.ok(L.CATS.includes(c), m.n + ' bad cat ' + c)); assert.ok([1, 2, 3].includes(m.p)); assert.ok(m.e); });
L.CATS.forEach((c) => assert.ok(MENUS.filter((m) => m.c.includes(c)).length >= 8, 'cat size ' + c));
const f = L.filterMenus(MENUS, { cats: ['중식'], noHot: true, solo: true, maxP: 1 });
assert.ok(f.length > 0); f.forEach((m) => assert.ok(m.c.includes('중식') && !m.hot && m.solo && m.p <= 1));
assert.strictEqual(L.filterMenus(MENUS, {}).length, MENUS.length);
// 제외·직전 메뉴는 안 나옴, 고르게 나옴
const pool = MENUS.slice(0, 5); const cnt = {};
for (let i = 0; i < 40000; i++) { const m = L.pickMenu(pool, [pool[0].n], pool[1].n); assert.ok(m.n !== pool[0].n && m.n !== pool[1].n); cnt[m.n] = (cnt[m.n] || 0) + 1; }
Object.values(cnt).forEach((c) => assert.ok(Math.abs(c / 40000 - 1 / 3) < 0.015, 'uniform ' + JSON.stringify(cnt)));
assert.strictEqual(L.pickMenu(pool, pool.map((m) => m.n)), null);
assert.strictEqual(L.pickMenu([pool[0]], [], pool[0].n).n, pool[0].n, 'single option stays');
console.log('lunch OK', MENUS.length, 'menus');
