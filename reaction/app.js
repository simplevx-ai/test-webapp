// 반응속도 테스트 — 1.5~5초 무작위로 기다렸다가 초록색이 되면 누르기, 5번 평균.
(function () {
  'use strict';

  function randFloat() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 0x100000000; }
  const MIN_WAIT = 1500, MAX_WAIT = 5000, ROUNDS = 5;
  const REF_MS = 280; // Xu·Claypool(2025) 논문이 인용한 Human Benchmark 평균 (약 280ms)
  function randomDelay(rf = randFloat) { return MIN_WAIT + rf() * (MAX_WAIT - MIN_WAIT); }
  function summarize(times) {
    if (!times.length) return null;
    const sum = times.reduce((a, b) => a + b, 0);
    return { avg: Math.round(sum / times.length), best: Math.round(Math.min(...times)), worst: Math.round(Math.max(...times)) };
  }
  // 누른 시각이 초록이 되기 전이면 '너무 빨라요'
  function judge(goAt, tapAt) { if (goAt == null || tapAt < goAt) return { early: true }; return { early: false, ms: tapAt - goAt }; }
  function compare(avg, ref = REF_MS) { const d = Math.round(ref - avg); return { diff: Math.abs(d), faster: d > 0, same: d === 0 }; }

  const logic = { randomDelay, summarize, judge, compare, MIN_WAIT, MAX_WAIT, ROUNDS, REF_MS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logic; return; }

  // ---------- 화면 ----------
  const { $, toast } = window.EC;
  const KEY = 'ec_reaction_v1';
  const pad = $('#pad'), big = $('#padBig'), small = $('#padSmall');
  const st = { phase: 'idle', times: [], timer: null, goAt: null, rec: { bestAvg: null, bestOne: null, hist: [] }, last: null };

  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) st.rec = Object.assign(st.rec, d); } catch (e) { /* 무시 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st.rec)); } catch (e) { /* 무시 */ } };

  function setPad(cls, a, b) { pad.className = 'pad ' + cls; big.textContent = a; small.textContent = b || ''; }
  function dots() { $('#dots').innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<span class="${i < st.times.length ? 'on' : ''}">${i < st.times.length ? Math.round(st.times[i]) : i + 1}</span>`).join(''); }

  function startWait() {
    st.phase = 'wait'; st.goAt = null;
    setPad('wait', '기다리세요…', '초록색이 되면 바로 누르세요');
    clearTimeout(st.timer);
    st.timer = setTimeout(() => {
      st.phase = 'go';
      setPad('go', '지금 누르세요!', '');
      // 화면이 바뀌는 바로 그 프레임 시각을 기준으로
      requestAnimationFrame(() => { st.goAt = performance.now(); });
    }, randomDelay());
  }

  function press(ev) {
    const now = performance.now();
    // ev.timeStamp 는 performance.now() 와 같은 기준(최신 브라우저). 이상하면 지금 시각 사용
    const t = ev && ev.timeStamp > 0 && Math.abs(ev.timeStamp - now) < 1000 ? ev.timeStamp : now;
    switch (st.phase) {
      case 'idle': case 'done': st.times = []; dots(); $('#out').classList.add('hide'); startWait(); break;
      case 'wait': {
        clearTimeout(st.timer); st.phase = 'early';
        setPad('early', '너무 빨라요! 😅', '초록색이 된 다음에 눌러야 해요. 눌러서 다시 하기');
        break;
      }
      case 'go': {
        if (st.goAt == null) st.goAt = now; // 아주 드물게 프레임 전에 누른 경우
        const r = judge(st.goAt, t); const ms = r.early ? Math.max(1, now - st.goAt) : Math.max(1, r.ms);
        st.times.push(ms); dots();
        if (st.times.length < ROUNDS) { st.phase = 'shown'; setPad('shown', Math.round(ms) + ' ms', `${st.times.length} / ${ROUNDS}번 · 눌러서 다음`); }
        else finish();
        break;
      }
      case 'early': case 'shown': startWait(); break;
    }
  }

  function finish() {
    st.phase = 'done';
    const s = summarize(st.times); st.last = s;
    setPad('shown', s.avg + ' ms', '5번 평균 · 눌러서 다시 하기');
    const newBest = st.rec.bestAvg == null || s.avg < st.rec.bestAvg;
    if (newBest) st.rec.bestAvg = s.avg;
    if (st.rec.bestOne == null || s.best < st.rec.bestOne) st.rec.bestOne = s.best;
    st.rec.hist = [{ avg: s.avg, d: new Date().toISOString().slice(0, 10) }].concat(st.rec.hist || []).slice(0, 10);
    save();
    $('#avg').textContent = s.avg + ' ms';
    $('#each').textContent = st.times.map((x) => Math.round(x)).join(' · ') + ' ms';
    $('#bestNow').textContent = s.best + ' ms';
    const c = compare(s.avg);
    $('#cmp').textContent = c.same ? `참고 평균(약 ${REF_MS}ms)과 같아요.` : `참고 평균(약 ${REF_MS}ms)보다 ${c.diff}ms ${c.faster ? '빨라요 👍' : '느려요'}.`;
    $('#newBest').classList.toggle('hide', !newBest);
    $('#out').classList.remove('hide');
    drawRec();
    if (newBest) toast('내 최고 기록이에요! 🎉');
  }

  function drawRec() {
    $('#recAvg').textContent = st.rec.bestAvg != null ? st.rec.bestAvg + ' ms' : '-';
    $('#recOne').textContent = st.rec.bestOne != null ? st.rec.bestOne + ' ms' : '-';
    $('#recHist').innerHTML = (st.rec.hist || []).length ? st.rec.hist.map((h) => `<li>${h.avg} ms <span class="hint">${h.d}</span></li>`).join('') : '<li class="hint">아직 없어요</li>';
  }

  window.EC_SHARE_TEXT = () => st.last ? `⚡ 내 반응속도는 평균 ${st.last.avg}ms! (5번 평균, 최고 ${st.last.best}ms)\n너는 몇 ms 나와?` : '⚡ 반응속도 테스트 — 초록색이 되면 누르기, 나는 몇 ms?';

  pad.addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); press(e); });
  pad.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(e); } });
  $('#resetRec').addEventListener('click', () => { st.rec = { bestAvg: null, bestOne: null, hist: [] }; save(); drawRec(); toast('기록을 지웠어요'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (st.phase === 'wait' || st.phase === 'go')) { clearTimeout(st.timer); st.phase = 'early'; setPad('early', '멈췄어요', '눌러서 이어 하기'); } });

  dots(); drawRec();
})();
