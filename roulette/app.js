// 룰렛 돌리기 — 뽑기(crypto)·멈출 각도 계산·바퀴 그리기·소리·기록.
// 먼저 crypto 로 당첨 항목을 정하고, 바퀴가 그 칸에 정확히 멈추게 돌려요.
(function () {
  'use strict';

  // ---------- 순수 계산 ----------
  function randU32() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; }
  // 0 이상 1 미만, 53비트
  function randFloat() { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2097152 + (a[1] >>> 11)) / 9007199254740992; }
  function cleanWeights(ws) { return ws.map((w) => (Number.isFinite(+w) && +w > 0 ? +w : 0)); }
  // 비율대로 하나 고르기
  function pickIndex(weights, rf = randFloat) {
    const w = cleanWeights(weights); const total = w.reduce((a, b) => a + b, 0);
    if (!(total > 0)) throw new Error('no weight');
    let r = rf() * total;
    for (let i = 0; i < w.length; i++) { if (r < w[i]) return i; r -= w[i]; }
    for (let i = w.length - 1; i >= 0; i--) if (w[i] > 0) return i; // 소수점 끝자리 오차
    return 0;
  }
  // 칸: 위(바늘)에서 시계 방향 각도(도). [start, end)
  function segments(weights) {
    const w = cleanWeights(weights); const total = w.reduce((a, b) => a + b, 0) || 1;
    let a = 0; return w.map((x) => { const s = a; a += (x / total) * 360; return { start: s, end: a }; });
  }
  const mod = (a, m) => ((a % m) + m) % m;
  // 바퀴를 시계 방향으로 rot 도 돌렸을 때 바늘(맨 위) 아래 칸
  function indexAt(rot, segs) {
    const a = mod(-rot, 360);
    for (let i = 0; i < segs.length; i++) if (a >= segs[i].start && a < segs[i].end) return i;
    return segs.length - 1;
  }
  // idx 칸 안쪽(가장자리 15%는 피함)에 멈추는 최종 각도
  function targetRotation(current, segs, idx, turns, rf = randFloat) {
    const s = segs[idx]; const a = s.start + (0.15 + 0.7 * rf()) * (s.end - s.start);
    const base = current + turns * 360;
    return base + mod(-a - base, 360);
  }
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  const logic = { randFloat, pickIndex, segments, indexAt, targetRotation, easeOut, mod };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logic; return; }

  // ---------- 화면 ----------
  const { $, esc, toast } = window.EC;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'];
  const KEY = 'ec_roulette_v1';
  const PRESETS = {
    yesno: ['예', '아니오'],
    lunch: ['김치찌개', '짜장면', '돈가스', '국밥', '초밥', '햄버거'],
    dice: ['1', '2', '3', '4', '5', '6'],
    penalty: ['노래 한 곡', '커피 쏘기', '설거지', '어깨 안마 1분', '통과!'],
  };
  const st = { items: [], weighted: false, sound: true, removeWin: false, history: [], rot: 0, spinning: false, last: null };

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && Array.isArray(d.items) && d.items.length >= 2) Object.assign(st, { items: d.items, weighted: !!d.weighted, sound: d.sound !== false, removeWin: !!d.removeWin, history: d.history || [] });
    } catch (e) { /* 무시 */ }
    if (st.items.length < 2) st.items = PRESETS.lunch.map((n) => ({ n, w: 1 }));
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ items: st.items, weighted: st.weighted, sound: st.sound, removeWin: st.removeWin, history: st.history.slice(0, 30) })); } catch (e) { /* 저장 못 해도 계속 */ } }

  const valid = () => st.items.filter((it) => String(it.n).trim() && (!st.weighted || +it.w > 0));
  const weightsOf = (list) => list.map((it) => (st.weighted ? +it.w : 1));

  // 바퀴 그리기 (한 번만 그리고, 돌릴 때는 CSS 로 회전 → 느린 폰도 부드럽게)
  function colorFor(i, n) { let c = COLORS[i % COLORS.length]; if (i === n - 1 && n > 1 && i % COLORS.length === 0) c = COLORS[4]; return c; }
  function drawWheel() {
    const cv = $('#wheel'); const list = valid();
    const size = Math.min(420, Math.max(240, $('#wheelBox').clientWidth - 8));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(size * dpr); cv.style.width = cv.style.height = size + 'px';
    $('#wheelBox').style.height = size + 'px';
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = size / 2, cx = R, cy = R;
    g.clearRect(0, 0, size, size);
    if (list.length < 2) { g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(cx, cy, R - 2, 0, Math.PI * 2); g.fill(); return; }
    const segs = segments(weightsOf(list));
    const rad = (d) => ((d - 90) * Math.PI) / 180;
    segs.forEach((s, i) => {
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 2, rad(s.start), rad(s.end)); g.closePath();
      g.fillStyle = colorFor(i, list.length); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      const span = s.end - s.start; if (span < 4) return;
      const mid = rad((s.start + s.end) / 2);
      g.save(); g.translate(cx, cy); g.rotate(mid);
      let t = String(list[i].n); if (t.length > 9) t = t.slice(0, 8) + '…';
      const fs = Math.max(11, Math.min(22, size / 17, (span / 360) * Math.PI * R * 0.9));
      g.font = `800 ${fs}px 'Pretendard','Malgun Gothic',sans-serif`; g.fillStyle = '#fff'; g.textAlign = 'right'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 3;
      g.fillText(t, R - 16, 0, R * 0.62);
      g.restore();
    });
    g.beginPath(); g.arc(cx, cy, R - 2, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
  }
  function setRot(r) { $('#wheel').style.transform = `rotate(${r}deg)`; }

  // 똑딱 소리 (WebAudio, 파일 없음)
  let ac = null, lastTick = 0;
  function tick() {
    if (!st.sound || !ac) return;
    const now = performance.now(); if (now - lastTick < 40) return; lastTick = now;
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = 'triangle'; o.frequency.value = 1100;
    gn.gain.setValueAtTime(0.18, ac.currentTime); gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.05);
    o.connect(gn).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.06);
  }
  function ding() {
    if (!st.sound || !ac) return;
    [880, 1320].forEach((f, k) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sine'; o.frequency.value = f; const t0 = ac.currentTime + k * 0.12; gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35); o.connect(gn).connect(ac.destination); o.start(t0); o.stop(t0 + 0.4); });
  }

  function spin() {
    if (st.spinning) return;
    const list = valid();
    if (list.length < 2) { toast('항목을 2개 이상 써 주세요'); return; }
    if (st.sound && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume();
    const ws = weightsOf(list); const segs = segments(ws);
    const idx = pickIndex(ws); // ← 당첨은 여기서 crypto 로 먼저 정함
    const from = st.rot; const to = targetRotation(from, segs, idx, reduce ? 1 : 6);
    const dur = reduce ? 700 : 5200; const t0 = performance.now();
    st.spinning = true; $('#spin').disabled = true; $('#out').classList.add('hide');
    let lastIdx = indexAt(from, segs);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur); const r = from + (to - from) * easeOut(t);
      setRot(r);
      const k = indexAt(r, segs); if (k !== lastIdx) { lastIdx = k; tick(); }
      if (t < 1) requestAnimationFrame(step); else done(to, list[idx], segs);
    };
    requestAnimationFrame(step);
  }
  function done(to, item, segs) {
    st.rot = to % 360; setRot(st.rot); // 숫자가 너무 커지지 않게 (보이는 모습은 같음)
    st.spinning = false; $('#spin').disabled = false;
    const name = String(item.n);
    st.last = { name, items: valid().map((x) => x.n) };
    st.history.unshift({ n: name, t: new Date().toTimeString().slice(0, 5) }); st.history = st.history.slice(0, 30);
    $('#winner').textContent = name; $('#out').classList.remove('hide');
    ding();
    if (st.removeWin && valid().length > 2) {
      const i = st.items.indexOf(item); if (i >= 0) st.items.splice(i, 1);
      $('#removed').textContent = `'${name}'은(는) 목록에서 뺐어요.`;
      drawItems(); drawWheel(); setRot(st.rot);
    } else $('#removed').textContent = '';
    drawHistory(); save();
  }

  function drawItems() {
    $('#items').innerHTML = st.items.map((it, i) =>
      `<div class="irow"><span class="sw" style="background:${colorFor(i, st.items.length)}"></span>` +
      `<input type="text" maxlength="20" data-i="${i}" data-k="n" value="${esc(it.n)}" aria-label="항목 ${i + 1}">` +
      `<input type="number" class="wt${st.weighted ? '' : ' hide'}" min="0" step="1" data-i="${i}" data-k="w" value="${esc(it.w)}" aria-label="항목 ${i + 1} 비율">` +
      `<button type="button" class="x" data-del="${i}" aria-label="항목 ${i + 1} 지우기">✕</button></div>`).join('');
    $('#cnt').textContent = st.items.length;
    $('#add').disabled = st.items.length >= 20;
  }
  function drawHistory() {
    $('#hist').innerHTML = st.history.length ? st.history.map((h, i) => `<li><b>${esc(h.n)}</b> <span class="hint">${esc(h.t)}</span></li>`).join('') : '<li class="hint">아직 없어요</li>';
  }
  function syncToggles() {
    $('#weighted').checked = st.weighted; $('#removeWin').checked = st.removeWin;
    $('#sound').textContent = st.sound ? '🔊 소리 켬' : '🔇 소리 끔'; $('#sound').setAttribute('aria-pressed', st.sound);
  }

  window.EC_SHARE_TEXT = () => st.last
    ? `🎡 룰렛 결과: "${st.last.name}" 당첨!\n(후보: ${st.last.items.join(', ')})`
    : '🎡 룰렛 돌리기 — 항목만 쓰면 바로 돌려요';

  // 이벤트
  $('#items').addEventListener('input', (e) => {
    const el = e.target; const i = +el.dataset.i; if (!st.items[i]) return;
    st.items[i][el.dataset.k] = el.dataset.k === 'w' ? el.value : el.value; clearTimeout(st._t); st._t = setTimeout(() => { drawWheel(); save(); }, 250);
  });
  $('#items').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b || st.spinning) return;
    if (st.items.length <= 2) { toast('2개는 있어야 해요'); return; }
    st.items.splice(+b.dataset.del, 1); drawItems(); drawWheel(); save();
  });
  $('#add').addEventListener('click', () => { if (st.items.length >= 20 || st.spinning) return; st.items.push({ n: '', w: 1 }); drawItems(); drawWheel(); save(); const ins = document.querySelectorAll('#items input[data-k="n"]'); ins[ins.length - 1].focus(); });
  $('#presets').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (!c || st.spinning) return; st.items = PRESETS[c.dataset.p].map((n) => ({ n, w: 1 })); drawItems(); drawWheel(); save(); });
  $('#weighted').addEventListener('change', (e) => { st.weighted = e.target.checked; drawItems(); drawWheel(); save(); });
  $('#removeWin').addEventListener('change', (e) => { st.removeWin = e.target.checked; save(); });
  $('#sound').addEventListener('click', () => { st.sound = !st.sound; syncToggles(); save(); });
  $('#spin').addEventListener('click', spin);
  $('#wheelBox').addEventListener('click', spin);
  $('#clearHist').addEventListener('click', () => { st.history = []; drawHistory(); save(); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!st.spinning) drawWheel(); }, 200); });

  load(); syncToggles(); drawItems(); drawWheel(); setRot(st.rot); drawHistory();
})();
