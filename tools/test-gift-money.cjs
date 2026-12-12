// node tools/test-gift-money.cjs
const assert = require('assert');
const g = require('../gift-money/app.js');

const rels = Object.keys(g.REL);
assert.strictEqual(rels.length, 6);
for (const ev of ['wedding', 'funeral']) for (const rel of rels) for (const at of ['meal', 'nomeal', 'absent']) {
  const r = g.suggest(ev, rel, at);
  assert.ok(r.main && r.sub, `${ev}/${rel}/${at} 빈 결과`);
  assert.ok(r.evidence.length >= 1, `${ev}/${rel}/${at} 근거 없음`);
  r.evidence.forEach((e) => assert.ok(g.SRC[e.src], '모르는 출처 ' + e.src));
}
assert.strictEqual(g.suggest('wedding', 'coWork', 'meal').main, '10만 원');
assert.ok(g.suggest('wedding', 'coWork', 'meal').evidence[0].text.includes('60.1%'));
assert.strictEqual(g.suggest('wedding', 'acq', 'absent').main, '5만 원');
assert.strictEqual(g.suggest('funeral', 'friend', 'meal').main, '10만 원');
assert.strictEqual(g.suggest('wedding', 'friend', 'meal').main, '10만~30만 원');
assert.strictEqual(g.suggest('wedding', 'coClose', 'meal').main, '10만~20만 원');
// 관계별 자료가 없는 경우 알림이 붙는다
assert.ok(g.suggest('wedding', 'family', 'meal').notes.some((n) => n.includes('찾지 못했어요')));
assert.ok(g.suggest('wedding', 'client', 'meal').notes.some((n) => n.includes('경조사비 기준')));
assert.ok(g.suggest('wedding', 'acq', 'nomeal').notes.some((n) => n.includes('식사는 안 할 때')));
console.log('gift-money OK');
