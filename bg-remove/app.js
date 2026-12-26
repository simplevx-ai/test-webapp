// 사진 배경 지우기 — 브라우저 안에서만 처리 (사진을 어디에도 올리지 않음).
// 라이브러리: Transformers.js 3.8.1 (Apache-2.0, jsDelivr CDN)
// 모델: onnx-community/ormbg-ONNX 의 8비트 모델 (Apache-2.0, Hugging Face 에서 받음)
(function () {
  'use strict';

  const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
  const MODEL = 'onnx-community/ormbg-ONNX';

  // 긴 쪽이 max 를 넘으면 비율 그대로 줄이기
  function fitSize(w, h, max) {
    if (!(w > 0 && h > 0)) return { w: 0, h: 0, scaled: false };
    const k = Math.min(1, max / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)), scaled: k < 1 };
  }
  // 투명 RGBA 를 단색 배경 위에 얹기 (bg = [r,g,b])
  function flatten(rgba, bg) {
    const out = new Uint8ClampedArray(rgba.length);
    for (let i = 0; i < rgba.length; i += 4) {
      const a = rgba[i + 3] / 255;
      out[i] = rgba[i] * a + bg[0] * (1 - a);
      out[i + 1] = rgba[i + 1] * a + bg[1] * (1 - a);
      out[i + 2] = rgba[i + 2] * a + bg[2] * (1 - a);
      out[i + 3] = 255;
    }
    return out;
  }
  function hexToRgb(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [255, 255, 255]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mb(bytes) { return (bytes / 1e6).toFixed(1); }

  const logic = { fitSize, flatten, hexToRgb, mb, LIB, MODEL };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logic; return; }

  // ---------- 화면 ----------
  const { $, toast } = window.EC;
  const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 4;
  const MAX_SIDE = lowMem ? 1280 : 1600;
  const st = { src: null, w: 0, h: 0, cut: null, bg: 'none', color: '#ffffff', busy: false, name: '사진' };

  // 계산은 별도 일꾼(Web Worker)에서 → 계산하는 동안에도 화면이 멈추지 않음
  const WORKER_SRC = `
    let seg = null, T = null, loading = null; const prog = {};
    async function load() {
      T = await import(${JSON.stringify(LIB)});
      T.env.allowLocalModels = false;
      seg = await T.pipeline('background-removal', ${JSON.stringify(MODEL)}, {
        dtype: 'q8', device: 'wasm',
        progress_callback: (p) => {
          if (p.status === 'progress' && p.file) {
            prog[p.file] = [p.loaded || 0, p.total || 0];
            let l = 0, t = 0; for (const k in prog) { l += prog[k][0]; t += prog[k][1]; }
            self.postMessage({ type: 'progress', loaded: l, total: t });
          }
        },
      });
    }
    self.onmessage = async (e) => {
      const m = e.data;
      try {
        if (!seg) { self.postMessage({ type: 'stage', s: 'load' }); if (!loading) loading = load(); await loading; }
        self.postMessage({ type: 'stage', s: 'run' });
        if (m.type !== 'run') return;
        const img = new T.RawImage(new Uint8ClampedArray(m.buf), m.w, m.h, 4);
        const out = await seg(img);
        const r = Array.isArray(out) ? out[0] : out;
        let d = r.data; if (r.channels !== 4) throw new Error('channels ' + r.channels);
        if (d.byteOffset !== 0 || d.buffer.byteLength !== d.byteLength) d = d.slice();
        self.postMessage({ type: 'done', w: r.width, h: r.height, buf: d.buffer }, [d.buffer]);
      } catch (err) { loading = null; seg = null; self.postMessage({ type: 'error', msg: String((err && err.message) || err) }); }
    };`;
  let worker = null, slowT = 0;
  // 받는 중에 45초 동안 소식이 없으면: 계속 기다리되, 단추를 살려 처음부터 다시 받을 수 있게 한다
  function watch(on) {
    clearTimeout(slowT); if (st.stuck) { st.stuck = false; st.busy = true; $('#run').disabled = true; }
    if (on) slowT = setTimeout(() => { st.stuck = true; st.busy = false; $('#run').disabled = false; $('#statusText').textContent = '인터넷이 느려서 아직 받는 중이에요. 조금 더 기다리거나, 인터넷을 확인하고 [배경 지우기]를 다시 눌러 주세요.'; }, 45000);
  }
  function getWorker() {
    if (worker) return worker;
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    worker = new Worker(url, { type: 'module' });
    worker.onerror = (e) => { fail('load', e && e.message); worker = null; };
    worker.onmessage = onMsg;
    return worker;
  }

  function setStatus(text, pct) {
    $('#status').classList.remove('hide');
    $('#statusText').textContent = text;
    const bar = $('#statusBar');
    if (pct == null) { bar.parentElement.classList.add('busy'); bar.style.width = '100%'; }
    else { bar.parentElement.classList.remove('busy'); bar.style.width = Math.max(2, Math.min(100, pct)) + '%'; }
  }
  function fail(stage, msg) {
    watch(false); st.busy = false; $('#run').disabled = false;
    if (stage === 'load' && worker) { worker.terminate(); worker = null; } // 못 받은 프로그램은 다음에 새로 받는다
    $('#status').classList.add('hide');
    const box = $('#err'); box.classList.remove('hide');
    const offline = navigator.onLine === false;
    const mem = /memory|allocation|out of|RangeError/i.test(msg || '');
    box.innerHTML = '<b>배경을 지우지 못했어요.</b><br>' + (offline ? '인터넷이 끊겨 있어요. 처음 한 번은 인터넷으로 프로그램을 받아야 해요. 연결한 뒤 다시 눌러 주세요.'
      : mem ? '사진이 너무 크거나 기기 메모리가 부족해요. 다른 앱을 닫거나 더 작은 사진으로 해 보세요.'
      : stage === 'load' ? '배경 지우기 프로그램을 받지 못했어요. 인터넷 연결을 확인하고 잠시 뒤 다시 눌러 주세요. 회사·학교 인터넷은 막혀 있을 수 있어요.'
      : '처리하다가 문제가 생겼어요. 다시 눌러 보거나 다른 사진으로 해 보세요.');
    if (msg) console.warn('[bg-remove]', msg);
  }

  function onMsg(e) {
    const m = e.data;
    watch(m.type === 'progress' || m.s === 'load');
    if (m.type === 'stage') {
      st.stage = m.s;
      if (m.s === 'load') setStatus('배경 지우기 프로그램 준비 중… (처음 한 번만 받아요)', null);
      if (m.s === 'run') setStatus('배경을 지우는 중… 기기에 따라 5초~1분 걸려요', null);
    } else if (m.type === 'progress') {
      if (m.total > 0) setStatus(`프로그램 받는 중… ${mb(m.loaded)}MB / ${mb(m.total)}MB`, (m.loaded / m.total) * 100);
    } else if (m.type === 'done') {
      if (st.sent !== st.src) { st.busy = false; $('#run').disabled = false; $('#status').classList.add('hide'); toast('사진이 바뀌었어요. 다시 눌러 주세요'); return; } // 기다리는 사이 다른 사진을 골랐으면 앞 사진 결과는 버린다
      st.cut = new ImageData(new Uint8ClampedArray(m.buf), m.w, m.h);
      st.busy = false; $('#run').disabled = false; $('#status').classList.add('hide');
      $('#outCard').classList.remove('hide');
      paint();
      $('#outCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('배경을 지웠어요');
    } else if (m.type === 'error') fail(st.stage, m.msg);
  }

  async function readFile(file) {
    if (!file || !/^image\//.test(file.type || 'image/')) { toast('사진 파일을 골라 주세요'); return; }
    st.name = (file.name || '사진').replace(/\.[^.]+$/, '').slice(0, 40);
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      try { bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
      catch (e2) { toast('이 사진은 열 수 없어요 (HEIC는 JPG로 바꿔 주세요)'); return; }
    }
    const W = bmp.width || bmp.naturalWidth, H = bmp.height || bmp.naturalHeight;
    const fit = fitSize(W, H, MAX_SIDE);
    const cv = document.createElement('canvas'); cv.width = fit.w; cv.height = fit.h;
    const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0, fit.w, fit.h);
    if (bmp.close) bmp.close();
    st.src = cv; st.w = fit.w; st.h = fit.h; st.cut = null;
    const pv = $('#preview'); pv.width = fit.w; pv.height = fit.h; pv.getContext('2d').drawImage(cv, 0, 0);
    $('#inCard').classList.remove('hide'); $('#outCard').classList.add('hide'); $('#err').classList.add('hide');
    $('#size').textContent = `${W}×${H}` + (fit.scaled ? ` → ${fit.w}×${fit.h}로 줄여서 처리해요` : '');
  }

  function run() {
    if (!st.src || st.busy) return;
    if (st.stuck) { st.stuck = false; if (worker) worker.terminate(); worker = null; }
    st.busy = true; $('#run').disabled = true; $('#err').classList.add('hide');
    setStatus('준비 중…', null);
    let w;
    try { w = getWorker(); } catch (e) { fail('load', e && e.message); return; }
    st.sent = st.src;
    const data = st.src.getContext('2d').getImageData(0, 0, st.w, st.h).data;
    const buf = data.buffer.slice(0);
    w.postMessage({ type: 'run', w: st.w, h: st.h, buf }, [buf]);
  }

  // 결과 그리기: 투명 / 흰색 / 고른 색
  function composed() {
    const c = document.createElement('canvas'); c.width = st.cut.width; c.height = st.cut.height;
    const g = c.getContext('2d');
    if (st.bg === 'none') g.putImageData(st.cut, 0, 0);
    else g.putImageData(new ImageData(flatten(st.cut.data, st.bg === 'white' ? [255, 255, 255] : hexToRgb(st.color)), c.width, c.height), 0, 0);
    return c;
  }
  function paint() {
    if (!st.cut) return;
    const out = $('#result'); out.width = st.cut.width; out.height = st.cut.height;
    out.getContext('2d').drawImage(composed(), 0, 0);
    out.parentElement.classList.toggle('checker', st.bg === 'none');
    document.querySelectorAll('#bgs .chip').forEach((b) => b.classList.toggle('on', b.dataset.bg === st.bg));
  }
  function download() {
    if (!st.cut) return;
    composed().toBlob((blob) => {
      if (!blob) { toast('저장하지 못했어요'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      const d = new Date(); const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      a.download = `${st.name}_배경제거_${stamp}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('PNG로 저장했어요');
    }, 'image/png');
  }

  window.EC_SHARE_TEXT = () => '🖼️ 사진 배경 지우기 — 사진을 올리지 않고 내 폰 안에서 무료로 배경을 지워요';

  $('#file').addEventListener('change', (e) => { readFile(e.target.files && e.target.files[0]); e.target.value = ''; });
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) readFile(f); });
  $('#run').addEventListener('click', run);
  $('#bgs').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; st.bg = b.dataset.bg; if (st.bg === 'color') $('#color').click(); paint(); });
  $('#color').addEventListener('input', (e) => { st.color = e.target.value; st.bg = 'color'; $('#swatch').style.background = st.color; paint(); });
  $('#save').addEventListener('click', download);
  $('#retry').addEventListener('click', () => { $('#file').click(); });
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
    $('#err').classList.remove('hide'); $('#err').innerHTML = '<b>이 브라우저에서는 쓸 수 없어요.</b><br>크롬·사파리·삼성 인터넷 최신 버전으로 열어 주세요.';
  }
})();
