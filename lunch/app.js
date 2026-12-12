// 점심 메뉴 추천 — 조건 거르기·crypto 로 고르기·오늘 제외 목록.
(function () {
  'use strict';

  function randInt(n) {
    const lim = Math.floor(0x100000000 / n) * n; const a = new Uint32Array(1);
    do { crypto.getRandomValues(a); } while (a[0] >= lim);
    return a[0] % n;
  }
  const CATS = ['한식', '중식', '일식', '양식', '분식', '면', '밥', '국물'];

  // f: { cats: [], solo, noHot, light, maxP (0=상관없음) }
  function filterMenus(menus, f) {
    return menus.filter((m) =>
      (!f.cats || !f.cats.length || f.cats.some((c) => m.c.includes(c))) &&
      (!f.solo || m.solo) && (!f.noHot || !m.hot) && (!f.light || m.light) &&
      (!f.maxP || m.p <= f.maxP));
  }
  // 제외 목록과 바로 앞 결과를 빼고 하나 고르기. 고를 게 없으면 null.
  function pickMenu(list, excluded = [], current = null, ri = randInt) {
    let pool = list.filter((m) => !excluded.includes(m.n));
    if (pool.length > 1 && current) pool = pool.filter((m) => m.n !== current);
    if (!pool.length) return null;
    return pool[ri(pool.length)];
  }

  const logic = { randInt, CATS, filterMenus, pickMenu };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logic; return; }

  // ---------- 화면 ----------
  const { $, esc, toast, today } = window.EC;
  const MENUS = window.LUNCH_MENUS || [];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'ec_lunch_v1';
  const PRICE = { 1: '1만 원 안팎', 2: '1만~1만 5천 원', 3: '1만 5천 원 넘음' };
  const st = { cats: [], solo: false, noHot: false, light: false, maxP: 0, ex: [], cur: null, rolling: false };

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d) {
        Object.assign(st, { cats: d.cats || [], solo: !!d.solo, noHot: !!d.noHot, light: !!d.light, maxP: d.maxP || 0 });
        st.ex = d.day === today() ? (d.ex || []) : []; // 날짜가 바뀌면 제외 목록 비움
      }
    } catch (e) { /* 무시 */ }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ cats: st.cats, solo: st.solo, noHot: st.noHot, light: st.light, maxP: st.maxP, ex: st.ex, day: today() })); } catch (e) { /* 무시 */ } }
  const list = () => filterMenus(MENUS, st);

  function drawFilters() {
    $('#cats').innerHTML = `<button type="button" class="chip${st.cats.length ? '' : ' on'}" data-c="">아무거나</button>` +
      CATS.map((c) => `<button type="button" class="chip${st.cats.includes(c) ? ' on' : ''}" data-c="${c}">${c}</button>`).join('');
    ['solo', 'noHot', 'light'].forEach((k) => { $('#' + k).checked = st[k]; });
    document.querySelectorAll('#price .chip').forEach((b) => b.classList.toggle('on', +b.dataset.p === st.maxP));
    const n = list().filter((m) => !st.ex.includes(m.n)).length;
    $('#count').textContent = `조건에 맞는 메뉴 ${n}개`;
    $('#exBox').classList.toggle('hide', !st.ex.length);
    $('#exList').innerHTML = st.ex.map((x) => `<button type="button" class="chip" data-x="${esc(x)}" aria-label="${esc(x)} 다시 넣기">${esc(x)} ✕</button>`).join('');
  }

  function showMenu(m) {
    $('#emo').textContent = m.e; $('#name').textContent = m.n;
    const tags = m.c.slice(); if (m.hot) tags.push('매콤'); if (m.light) tags.push('가벼움'); if (m.solo) tags.push('혼밥 OK');
    $('#tags').innerHTML = tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('') + `<span class="tag">💰 ${PRICE[m.p]}</span>`;
  }

  function roll() {
    if (st.rolling) return;
    const pool = list();
    const m = pickMenu(pool, st.ex, st.cur && st.cur.n);
    if (!m) { toast('조건에 맞는 메뉴가 없어요. 조건을 풀어 보세요'); return; }
    $('#out').classList.remove('hide');
    const finish = () => { st.cur = m; showMenu(m); st.rolling = false; $('#out').classList.add('pop'); setTimeout(() => $('#out').classList.remove('pop'), 400); };
    if (reduce || pool.length < 3) { finish(); return; }
    st.rolling = true; let k = 0; const steps = 12;
    const shuffle = () => { // 고르는 듯 보여 주기만 함. 결과는 이미 정해짐(m)
      const x = pool[randInt(pool.length)]; $('#emo').textContent = x.e; $('#name').textContent = x.n; $('#tags').innerHTML = '';
      if (++k < steps) setTimeout(shuffle, 45 + k * 8); else finish();
    };
    shuffle();
  }

  window.EC_SHARE_TEXT = () => st.cur ? `🍱 오늘 점심은 "${st.cur.n}" 어때요? ${st.cur.e}\n(점심 메뉴 추천기가 골라 줬어요)` : '🍱 점심 뭐 먹지? 버튼 한 번이면 골라 줘요';

  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return; const c = b.dataset.c;
    if (!c) st.cats = []; else st.cats = st.cats.includes(c) ? st.cats.filter((x) => x !== c) : st.cats.concat(c);
    save(); drawFilters();
  });
  ['solo', 'noHot', 'light'].forEach((k) => $('#' + k).addEventListener('change', (e) => { st[k] = e.target.checked; save(); drawFilters(); }));
  $('#price').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; st.maxP = +b.dataset.p; save(); drawFilters(); });
  $('#go').addEventListener('click', roll);
  $('#again').addEventListener('click', roll);
  $('#skip').addEventListener('click', () => { if (!st.cur) return; if (!st.ex.includes(st.cur.n)) st.ex.push(st.cur.n); toast(`오늘은 '${st.cur.n}' 빼고 골라요`); save(); drawFilters(); roll(); });
  $('#exList').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; st.ex = st.ex.filter((x) => x !== b.dataset.x); save(); drawFilters(); });
  $('#exClear').addEventListener('click', () => { st.ex = []; save(); drawFilters(); });

  // 전체 메뉴 목록 (분야별)
  $('#all').innerHTML = CATS.slice(0, 5).map((c) => `<h3>${c}</h3><p>${MENUS.filter((m) => m.c.includes(c)).map((m) => esc(m.n)).join(', ')}</p>`).join('') +
    `<h3>그 밖의 나라 음식</h3><p>${MENUS.filter((m) => !m.c.some((c) => CATS.slice(0, 5).includes(c))).map((m) => esc(m.n)).join(', ')}</p>`;
  $('#total').textContent = MENUS.length;

  load(); drawFilters();
})();
