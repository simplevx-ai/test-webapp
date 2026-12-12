// 사다리타기 — 가로줄 만들기·길 따라가기·화면 그리기.
// 무작위는 모두 crypto.getRandomValues 를 씀 (Math.random 안 씀).
(function () {
  'use strict';

  // ---------- 순수 계산 (node 시험에서도 씀) ----------
  function randU32() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; }
  // 0 ~ n-1 고르게 (치우침 없게 버리기 방식)
  function randInt(n) {
    const lim = Math.floor(0x100000000 / n) * n; let x;
    do { x = randU32(); } while (x >= lim);
    return x % n;
  }
  function randFloat() { return randU32() / 0x100000000; }
  function shuffle(arr, ri = randInt) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // 가로줄: slots 칸(위→아래) × (n-1) 사이. 이웃한 사이는 같은 높이에 줄이 생기지 않게
  // 사이 번호 i 는 slot 이 i 와 짝/홀이 같을 때만 줄을 둘 수 있음 → 길이 항상 하나로 정해짐.
  function makeRungs(n, slots, rf = randFloat, p = 0.5) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const rungs = [];
      const count = new Array(Math.max(n - 1, 0)).fill(0);
      for (let s = 0; s < slots; s++) {
        const row = new Array(Math.max(n - 1, 0)).fill(false);
        for (let i = 0; i < n - 1; i++) {
          if ((s % 2) === (i % 2) && rf() < p) { row[i] = true; count[i]++; }
        }
        rungs.push(row);
      }
      if (count.every((c) => c >= 2)) return rungs; // 사이마다 가로줄 2개 이상
    }
    // 아주 드물게: 사이마다 2개씩 억지로 넣기
    const rungs = Array.from({ length: slots }, () => new Array(n - 1).fill(false));
    for (let i = 0; i < n - 1; i++) { let put = 0; for (let s = i % 2; s < slots && put < 2; s += 4) { rungs[s][i] = true; put++; } }
    return rungs;
  }

  // 한 사람 길 따라가기: 끝 칸 번호와 지나간 점(칸, slot) 목록
  function trace(start, rungs, n) {
    let col = start; const pts = [{ col, s: -1 }];
    for (let s = 0; s < rungs.length; s++) {
      const row = rungs[s];
      if (col > 0 && row[col - 1]) { pts.push({ col, s }); col--; pts.push({ col, s }); }
      else if (col < n - 1 && row[col]) { pts.push({ col, s }); col++; pts.push({ col, s }); }
    }
    pts.push({ col, s: rungs.length });
    return { end: col, pts };
  }
  function mapping(rungs, n) { return Array.from({ length: n }, (_, i) => trace(i, rungs, n).end); }

  const PRESETS = {
    win: (n) => Array.from({ length: n }, (_, i) => (i === 0 ? '당첨 🎉' : '꽝')),
    coffee: (n) => Array.from({ length: n }, (_, i) => (i === 0 ? '커피 쏘기 ☕' : '통과')),
    order: (n) => Array.from({ length: n }, (_, i) => (i + 1) + '번'),
    clean: (n) => Array.from({ length: n }, (_, i) => (i === 0 ? '청소 당번 🧹' : '통과')),
    meal: (n) => Array.from({ length: n }, (_, i) => (i === 0 ? '밥 사기 🍚' : '얻어먹기')),
  };

  const logic = { randInt, randFloat, shuffle, makeRungs, trace, mapping, PRESETS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logic; return; }

  // ---------- 화면 ----------
  const { $, esc, toast } = window.EC;
  const COLORS = ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5', '#0d9488', '#b45309'];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SLOTS = 14;
  const st = { n: 4, names: [], results: [], preset: 'win', hide: true, rungs: null, order: null, map: null, done: [], busy: false };

  function defaults() {
    for (let i = 0; i < 12; i++) if (st.names[i] == null) st.names[i] = '사람' + (i + 1);
    if (st.preset !== 'custom') st.results = PRESETS[st.preset](st.n);
    while (st.results.length < st.n) st.results.push('결과' + (st.results.length + 1));
  }

  function drawInputs() {
    $('#cnt').textContent = st.n;
    const box = $('#rows');
    let h = '<div class="lrow head"><span></span><b>참가자</b><b>결과</b></div>';
    for (let i = 0; i < st.n; i++) {
      h += `<div class="lrow"><span class="dot" style="background:${COLORS[i]}">${i + 1}</span>` +
        `<input type="text" maxlength="12" data-k="names" data-i="${i}" value="${esc(st.names[i])}" aria-label="참가자 ${i + 1} 이름">` +
        `<input type="text" maxlength="12" data-k="results" data-i="${i}" value="${esc(st.results[i])}" aria-label="결과 ${i + 1}"></div>`;
    }
    box.innerHTML = h;
    document.querySelectorAll('#presets .chip').forEach((c) => c.classList.toggle('on', c.dataset.p === st.preset));
  }

  function build() {
    // 빈칸은 기본 이름으로
    for (let i = 0; i < st.n; i++) {
      if (!String(st.names[i] || '').trim()) st.names[i] = '사람' + (i + 1);
      if (!String(st.results[i] || '').trim()) st.results[i] = '결과' + (i + 1);
    }
    st.hide = $('#hide').checked;
    st.rungs = makeRungs(st.n, SLOTS);
    // 결과 자리 섞기: 아래 j 번째 자리에 results[order[j]] 를 둠
    st.order = st.hide ? shuffle([...Array(st.n).keys()]) : [...Array(st.n).keys()];
    st.map = mapping(st.rungs, st.n);
    st.done = new Array(st.n).fill(false);
    $('#play').classList.remove('hide');
    $('#out').classList.add('hide');
    render();
    $('#play').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  let geo = null;
  function render() {
    const wrap = $('#board');
    const W = Math.max(260, Math.min(640, wrap.clientWidth || 320));
    const colW = W / st.n, slotH = 24, top = 10, H = top * 2 + (SLOTS + 1) * slotH;
    const x = (c) => colW * (c + 0.5);
    const y = (s) => top + (s + 1) * slotH;
    geo = { W, H, x, y, colW };
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="사다리 그림">`;
    for (let c = 0; c < st.n; c++) svg += `<line x1="${x(c)}" y1="${top}" x2="${x(c)}" y2="${H - top}" class="pole"/>`;
    st.rungs.forEach((row, s) => row.forEach((on, i) => { if (on) svg += `<line x1="${x(i)}" y1="${y(s)}" x2="${x(i + 1)}" y2="${y(s)}" class="rung"/>`; }));
    svg += '<g id="paths"></g></svg>';
    wrap.innerHTML = svg;
    const narrow = colW < 46; // 좁으면 글자를 세로로 세워서 보여 줌
    $('#tops').classList.toggle('narrow', narrow); $('#bottoms').classList.toggle('narrow', narrow);
    const fs = colW < 34 ? 12 : colW < 50 ? 13.5 : 15.5;
    $('#tops').innerHTML = st.names.slice(0, st.n).map((nm, i) =>
      `<button type="button" class="tb" data-i="${i}" style="border-color:${COLORS[i]};font-size:${fs}px" aria-label="${esc(nm)} 길 따라가기">${esc(nm)}</button>`).join('');
    drawBottoms();
  }
  function drawBottoms() {
    const fs = geo.colW < 34 ? 12 : geo.colW < 50 ? 13.5 : 15.5;
    $('#bottoms').innerHTML = st.order.map((ri, j) => {
      const who = st.map.indexOf(j);
      const show = !st.hide || st.done[who];
      return `<div class="bb${show ? ' open' : ''}" style="font-size:${fs}px;${show ? 'border-color:' + COLORS[who] : ''}">${show ? esc(st.results[ri]) : '?'}</div>`;
    }).join('');
  }

  function pathOf(i) {
    const { pts } = trace(i, st.rungs, st.n);
    const H = geo.H, top = 10;
    return pts.map((p) => {
      const yy = p.s < 0 ? top : p.s >= SLOTS ? H - top : geo.y(p.s);
      return [geo.x(p.col), yy];
    });
  }

  function animate(i, fast) {
    return new Promise((resolve) => {
      const g = $('#paths');
      const old = g.querySelector(`[data-i="${i}"]`); if (old) old.remove();
      const pts = pathOf(i);
      let len = 0; for (let k = 1; k < pts.length; k++) len += Math.abs(pts[k][0] - pts[k - 1][0]) + Math.abs(pts[k][1] - pts[k - 1][1]);
      const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      pl.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
      pl.setAttribute('class', 'trail'); pl.dataset.i = i;
      pl.style.stroke = COLORS[i];
      g.appendChild(pl);
      const fin = () => { st.done[i] = true; drawBottoms(); resolve(); };
      if (reduce) { fin(); return; }
      const dur = Math.max(fast ? 500 : 900, Math.min(fast ? 900 : 2200, len * (fast ? 1.6 : 3.2)));
      pl.style.strokeDasharray = len; pl.style.strokeDashoffset = len;
      pl.getBoundingClientRect();
      pl.style.transition = `stroke-dashoffset ${dur}ms linear`;
      pl.style.strokeDashoffset = 0;
      setTimeout(fin, dur + 30);
    });
  }

  function resultOf(i) { return st.results[st.order[st.map[i]]]; }
  function showList() {
    const all = st.done.every(Boolean);
    const rows = [];
    for (let i = 0; i < st.n; i++) if (st.done[i]) rows.push(`<tr><td><span class="dot sm" style="background:${COLORS[i]}"></span>${esc(st.names[i])}</td><td class="n"><b>${esc(resultOf(i))}</b></td></tr>`);
    $('#list').innerHTML = rows.join('');
    $('#outTitle').textContent = all ? '전체 결과' : '지금까지 결과';
    $('#out').classList.remove('hide');
  }

  async function one(i) {
    if (st.busy) return; st.busy = true;
    document.querySelectorAll('#paths .trail').forEach((t) => t.classList.add('old')); // 앞서 본 길은 흐리게
    await animate(i, false);
    st.busy = false;
    showList();
    toast(`${st.names[i]} → ${resultOf(i)}`);
  }
  async function all() {
    if (st.busy) return; st.busy = true;
    for (let i = 0; i < st.n; i++) if (!st.done[i]) await animate(i, true);
    st.busy = false;
    showList();
    $('#out').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }

  window.EC_SHARE_TEXT = () => {
    if (!st.map || !st.done.some(Boolean)) return '🪜 사다리타기 — 이름만 넣으면 바로 해요';
    const lines = []; for (let i = 0; i < st.n; i++) if (st.done[i]) lines.push(`${st.names[i]} → ${resultOf(i)}`);
    return '🪜 사다리타기 결과\n' + lines.join('\n');
  };

  // 이벤트
  $('#minus').addEventListener('click', () => { if (st.n > 2) { st.n--; defaults(); drawInputs(); } });
  $('#plus').addEventListener('click', () => { if (st.n < 12) { st.n++; defaults(); drawInputs(); } });
  $('#presets').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    st.preset = c.dataset.p; if (st.preset !== 'custom') st.results = PRESETS[st.preset](st.n);
    drawInputs();
  });
  $('#rows').addEventListener('input', (e) => {
    const el = e.target; if (!el.dataset.k) return;
    st[el.dataset.k][+el.dataset.i] = el.value;
    if (el.dataset.k === 'results' && st.preset !== 'custom') { st.preset = 'custom'; document.querySelectorAll('#presets .chip').forEach((c) => c.classList.toggle('on', c.dataset.p === 'custom')); }
  });
  $('#make').addEventListener('click', build);
  $('#again').addEventListener('click', build);
  $('#allBtn').addEventListener('click', all);
  $('#tops').addEventListener('click', (e) => { const b = e.target.closest('.tb'); if (b) one(+b.dataset.i); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (st.rungs && !st.busy) { render(); st.done.forEach((d, i) => { if (d) animateNow(i); }); } }, 200); });
  function animateNow(i) { // 크기 바뀐 뒤 이미 본 길 다시 그리기 (움직임 없이)
    const pts = pathOf(i);
    const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    pl.setAttribute('points', pts.map((p) => p.join(',')).join(' ')); pl.setAttribute('class', 'trail'); pl.dataset.i = i; pl.style.stroke = COLORS[i];
    $('#paths').appendChild(pl);
  }

  defaults(); drawInputs();
})();
