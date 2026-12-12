// 타이머·스톱워치·뽀모도로 — 시간은 '시작 시각'을 기억해 계산한다(간격 세기 X).
// 그래서 다른 탭을 보거나 화면이 꺼져도 시간이 틀어지지 않는다. 화면 코드는 맨 아래.
(function () {
  'use strict';

  // 밀리초 → '05:00', '1:02:03', 스톱워치는 1/100초까지 '00:12.34'
  function fmtTime(ms, hundredths) {
    ms = Math.max(0, ms);
    const totalSec = hundredths ? Math.floor(ms / 1000) : Math.ceil(ms / 1000 - 1e-9);
    const h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60;
    const p = (n) => String(n).padStart(2, '0');
    let out = (h ? h + ':' + p(m) : p(m)) + ':' + p(s);
    if (hundredths) out += '.' + p(Math.floor((ms % 1000) / 10));
    return out;
  }

  // 카운트다운 상태: { dur, endAt, left, running }
  function cdNew(dur) { return { dur, endAt: 0, left: dur, running: false }; }
  function cdStart(s, now) { if (s.running || s.left <= 0) return s; return { ...s, running: true, endAt: now + s.left }; }
  function cdPause(s, now) { if (!s.running) return s; return { ...s, running: false, left: Math.max(0, s.endAt - now), endAt: 0 }; }
  function cdLeft(s, now) { return s.running ? Math.max(0, s.endAt - now) : s.left; }
  function cdAdd(s, ms, now) {
    if (s.running) return { ...s, endAt: s.endAt + ms, dur: s.dur + ms };
    const left = Math.max(0, s.left + ms);
    return { ...s, left, dur: Math.max(s.dur, left) };
  }

  // 스톱워치 상태: { startAt, acc, running, laps: [ms 누적] }
  function swNew() { return { startAt: 0, acc: 0, running: false, laps: [] }; }
  function swStart(s, now) { return s.running ? s : { ...s, running: true, startAt: now }; }
  function swStop(s, now) { return s.running ? { ...s, running: false, acc: s.acc + (now - s.startAt), startAt: 0 } : s; }
  function swElapsed(s, now) { return s.acc + (s.running ? now - s.startAt : 0); }
  function swLap(s, now) { return { ...s, laps: s.laps.concat(swElapsed(s, now)) }; }
  // 랩 표: [{ n, lap, total }] (최근 것이 위)
  function lapRows(laps) {
    return laps.map((t, i) => ({ n: i + 1, lap: t - (i ? laps[i - 1] : 0), total: t })).reverse();
  }

  // 뽀모도로: 집중 25분 → 휴식 5분 반복
  const POMO = { work: 25 * 60000, rest: 5 * 60000 };
  function pomoNext(phase, done) {
    return phase === 'work' ? { phase: 'rest', done: done + 1, dur: POMO.rest } : { phase: 'work', done, dur: POMO.work };
  }

  const api = { fmtTime, cdNew, cdStart, cdPause, cdLeft, cdAdd, swNew, swStart, swStop, swElapsed, swLap, lapRows, POMO, pomoNext };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, $$, toast } = window.EC;
  const KEY = 'ec-timer-v1';
  const now = () => Date.now();

  // ----- 소리 (WebAudio, 파일 없음) -----
  let actx = null, scheduled = [];
  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  // delaySec 뒤에 삐삐삐 소리를 미리 예약 (탭이 뒤에 있어도 제때 울리도록)
  function scheduleBeeps(delaySec, count = 12) {
    const c = audio(); if (!c) return;
    cancelBeeps();
    const t0 = c.currentTime + Math.max(0, delaySec);
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 3; j++) {
        const o = c.createOscillator(), g = c.createGain();
        const st = t0 + i * 1.0 + j * 0.18;
        o.type = 'square'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.25, st + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.14);
        o.connect(g).connect(c.destination);
        o.start(st); o.stop(st + 0.15);
        scheduled.push(o);
      }
    }
  }
  function cancelBeeps() { scheduled.forEach((o) => { try { o.stop(); } catch (e) {} }); scheduled = []; }
  function vibrate() { if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]); }

  // ----- 화면 꺼짐 막기 -----
  let lock = null;
  async function wake(on) {
    try {
      if (on && 'wakeLock' in navigator && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }

  // ----- 상태 -----
  let tab = 'timer';
  let tm = cdNew(3 * 60000);
  let sw = swNew();
  let pomo = { phase: 'work', done: 0, s: cdNew(POMO.work) };
  let ringing = false;
  try {
    const sv = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (sv) { tab = sv.tab || tab; tm = sv.tm || tm; sw = sv.sw || sw; pomo = sv.pomo || pomo; }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ tab, tm, sw, pomo })); } catch (e) {} };
  const anyRunning = () => tm.running || sw.running || pomo.s.running;

  function setTab(t) {
    tab = t;
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === t));
    $$('.panel').forEach((p) => p.classList.toggle('hide', p.dataset.p !== t));
    save(); draw();
  }

  function draw() {
    const n = now();
    // 타이머
    const left = cdLeft(tm, n);
    $('#tDisp').textContent = fmtTime(left);
    $('#tStart').textContent = tm.running ? '⏸ 멈춤' : left < tm.dur && left > 0 ? '▶ 계속' : '▶ 시작';
    $('#tBar').style.width = (tm.dur ? (1 - left / tm.dur) * 100 : 0) + '%';
    // 스톱워치
    $('#sDisp').textContent = fmtTime(swElapsed(sw, n), true);
    $('#sStart').textContent = sw.running ? '⏸ 멈춤' : sw.acc ? '▶ 계속' : '▶ 시작';
    $('#sLap').textContent = sw.running ? '🏁 랩' : '↺ 초기화';
    // 뽀모도로
    const pl = cdLeft(pomo.s, n);
    $('#pDisp').textContent = fmtTime(pl);
    $('#pPhase').textContent = pomo.phase === 'work' ? '🍅 집중 시간 (25분)' : '☕ 쉬는 시간 (5분)';
    $('#pPhase').className = 'phase ' + pomo.phase;
    $('#pDone').textContent = pomo.done;
    $('#pStart').textContent = pomo.s.running ? '⏸ 멈춤' : '▶ 시작';
    const cur = tab === 'timer' ? fmtTime(left) : tab === 'stopwatch' ? fmtTime(swElapsed(sw, n)) : fmtTime(pl);
    document.title = anyRunning() ? cur + ' · 타이머' : baseTitle;
  }
  const baseTitle = document.title;

  function drawLaps() {
    const rows = lapRows(sw.laps);
    $('#laps').innerHTML = rows.length ? '<tr><th>랩</th><th class="n">구간</th><th class="n">전체</th></tr>' + rows.map((r) => `<tr><td>${r.n}</td><td class="n">${fmtTime(r.lap, true)}</td><td class="n">${fmtTime(r.total, true)}</td></tr>`).join('') : '';
  }

  function ring(msg) {
    ringing = true;
    vibrate();
    $('#alarmMsg').textContent = msg;
    $('#alarm').classList.remove('hide');
    // 탭이 앞에 있으면 예약된 소리가 이미 울리는 중. 예약이 없었으면(소리 막힘 등) 지금 울림
    if (!scheduled.length) scheduleBeeps(0);
  }
  function stopRing() {
    ringing = false; cancelBeeps();
    if (navigator.vibrate) navigator.vibrate(0);
    $('#alarm').classList.add('hide');
    if (!anyRunning()) wake(false);
    scheduleSoon();
  }

  function loop() {
    const n = now();
    if (tm.running && cdLeft(tm, n) <= 0) {
      tm = { ...tm, running: false, left: 0, endAt: 0 }; save();
      ring('⏰ 시간이 다 됐어요!');
    }
    if (pomo.s.running && cdLeft(pomo.s, n) <= 0) {
      const nx = pomoNext(pomo.phase, pomo.done);
      pomo = { phase: nx.phase, done: nx.done, s: cdStart(cdNew(nx.dur), n) };
      save();
      ring(nx.phase === 'rest' ? '🍅 집중 끝! 5분 쉬어요' : '☕ 휴식 끝! 다시 집중해요');
      setTimeout(() => { if (ringing) stopRing(); }, 6000);
    }
    draw();
  }
  // 다음에 울릴 소리 예약: 돌고 있는 타이머 중 가장 먼저 끝나는 것
  function scheduleSoon() {
    if (ringing) return;
    const n = now();
    const lefts = [tm.running ? cdLeft(tm, n) : Infinity, pomo.s.running ? cdLeft(pomo.s, n) : Infinity];
    const soon = Math.min(...lefts);
    if (Number.isFinite(soon)) scheduleBeeps(soon / 1000); else cancelBeeps();
  }
  setInterval(loop, 100);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { loop(); if (anyRunning()) wake(true); } });

  // ----- 타이머 버튼 -----
  function setDur(ms) {
    stopRing();
    tm = cdNew(ms); save(); scheduleSoon(); draw();
    $$('#presets .chip').forEach((b) => b.classList.toggle('on', Number(b.dataset.m) * 60000 === ms));
  }
  $('#presets').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setDur(Number(b.dataset.m) * 60000); });
  $('#setCustom').addEventListener('click', () => {
    const h = Number($('#ch').value) || 0, m = Number($('#cm').value) || 0, s = Number($('#cs').value) || 0;
    const ms = ((h * 60 + m) * 60 + s) * 1000;
    if (!(ms > 0)) return toast('시간을 넣어 주세요');
    if (ms > 99 * 3600000) return toast('99시간까지 맞출 수 있어요');
    setDur(ms);
  });
  $('#tStart').addEventListener('click', () => {
    stopRing();
    const n = now();
    if (tm.running) { tm = cdPause(tm, n); }
    else { if (cdLeft(tm, n) <= 0) tm = cdNew(tm.dur); tm = cdStart(tm, n); wake(true); }
    save(); scheduleSoon(); draw();
  });
  $('#tReset').addEventListener('click', () => { setDur(tm.dur); });
  $('#tPlus').addEventListener('click', () => { tm = cdAdd(tm, 60000, now()); save(); scheduleSoon(); draw(); });

  // ----- 스톱워치 버튼 -----
  $('#sStart').addEventListener('click', () => { const n = now(); if (sw.running) { sw = swStop(sw, n); } else { sw = swStart(sw, n); wake(true); audio(); } if (!anyRunning()) wake(false); save(); draw(); });
  $('#sLap').addEventListener('click', () => {
    if (sw.running) sw = swLap(sw, now());
    else sw = swNew();
    save(); drawLaps(); draw();
  });

  // ----- 뽀모도로 버튼 -----
  $('#pStart').addEventListener('click', () => {
    stopRing();
    const n = now();
    pomo = { ...pomo, s: pomo.s.running ? cdPause(pomo.s, n) : cdStart(pomo.s, n) };
    if (pomo.s.running) wake(true);
    save(); scheduleSoon(); draw();
  });
  $('#pReset').addEventListener('click', () => { stopRing(); pomo = { phase: 'work', done: 0, s: cdNew(POMO.work) }; save(); scheduleSoon(); draw(); });
  $('#pSkip').addEventListener('click', () => {
    stopRing();
    const nx = pomoNext(pomo.phase, pomo.done);
    pomo = { phase: nx.phase, done: nx.done, s: cdNew(nx.dur) }; save(); scheduleSoon(); draw();
  });

  // ----- 공통 -----
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.v); });
  $('#alarmStop').addEventListener('click', stopRing);
  $('#testSound').addEventListener('click', () => { scheduleBeeps(0, 1); setTimeout(() => scheduleSoon(), 800); });
  $('#full').addEventListener('click', () => {
    const el = $('#stage');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('전체 화면을 쓸 수 없어요'));
    else toast('이 브라우저는 전체 화면을 지원하지 않아요');
  });
  if (!('wakeLock' in navigator)) $('#wakeNote').classList.remove('hide');

  window.EC_SHARE_TEXT = () => '타이머·스톱워치·뽀모도로 — 설치 없이 바로 쓰는 무료 타이머';
  setTab(tab);
  drawLaps();
  if (anyRunning()) { wake(true); }
})();
