// 평수 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
(function () {
  'use strict';

  // 1평 = 6자 × 6자, 1자 = 10/33 m → 1평 = (20/11 m)² = 400/121 ㎡ ≈ 3.305785 ㎡
  const SQM_PER_PYEONG = 400 / 121;

  const sqmToPyeong = (sqm) => (sqm * 121) / 400;
  const pyeongToSqm = (p) => (p * 400) / 121;

  // 소수 둘째 자리까지 반올림 (화면 표시용)
  const r2 = (x) => Math.round(x * 100) / 100;

  // 방 크기 (가로·세로·천장 높이, m) → 바닥·천장·벽 넓이
  // 벽 넓이는 문·창문을 빼기 전 값 (둘레 × 높이)
  function room({ w, d, h = 0 }) {
    if (!(w > 0) || !(d > 0)) return null;
    const floor = w * d;
    const wall = h > 0 ? 2 * (w + d) * h : 0;
    return {
      floorSqm: floor, floorPyeong: sqmToPyeong(floor),
      wallSqm: wall, wallPyeong: sqmToPyeong(wall),
      paperSqm: floor + wall, paperPyeong: sqmToPyeong(floor + wall), // 벽 + 천장(천장 넓이 = 바닥 넓이)
    };
  }

  // 전용면적과 전용률(공급면적 중 전용면적 비율)로 공급면적 어림
  function supplyFromExclusive(exclusiveSqm, ratio) {
    if (!(exclusiveSqm > 0) || !(ratio > 0 && ratio <= 1)) return null;
    const s = exclusiveSqm / ratio;
    return { sqm: s, pyeong: sqmToPyeong(s) };
  }

  const api = { SQM_PER_PYEONG, sqmToPyeong, pyeongToSqm, room, supplyFromExclusive, r2 };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, fmt } = window.EC;
  let lastText = '';

  // ㎡ ↔ 평 (어느 칸에 써도 바로 바뀜)
  const sqm = $('#sqm'), py = $('#py');
  sqm.addEventListener('input', () => {
    const v = num(sqm.value);
    py.value = v > 0 ? r2(sqmToPyeong(v)) : '';
    showConv(v, v > 0 ? sqmToPyeong(v) : NaN);
  });
  py.addEventListener('input', () => {
    const v = num(py.value);
    sqm.value = v > 0 ? r2(pyeongToSqm(v)) : '';
    showConv(v > 0 ? pyeongToSqm(v) : NaN, v);
  });
  function showConv(s, p) {
    const out = $('#convOut');
    if (!(s > 0)) { out.classList.add('hide'); return; }
    out.classList.remove('hide');
    $('#convBig').textContent = `${fmt(s, 2)}㎡ = ${fmt(p, 2)}평`;
    lastText = `${fmt(s, 2)}㎡는 ${fmt(p, 2)}평이에요`;
  }
  document.querySelectorAll('[data-sqm]').forEach((b) => b.addEventListener('click', () => {
    sqm.value = b.dataset.sqm; sqm.dispatchEvent(new Event('input'));
  }));

  // 방 크기
  function runRoom() {
    const res = room({ w: num($('#rw').value), d: num($('#rd').value), h: num($('#rh').value) || 0 });
    if (!res) { window.EC.toast('가로·세로를 m 로 넣어 주세요 (예: 3.6)'); return; }
    $('#roomOut').classList.remove('hide');
    $('#roomBig').textContent = `바닥 ${fmt(res.floorPyeong, 2)}평`;
    $('#roomFloor').textContent = `${fmt(res.floorSqm, 2)}㎡ (${fmt(res.floorPyeong, 2)}평)`;
    $('#roomWall').textContent = res.wallSqm ? `${fmt(res.wallSqm, 2)}㎡ (${fmt(res.wallPyeong, 2)}평)` : '천장 높이를 넣으면 보여요';
    $('#roomPaper').textContent = res.wallSqm ? `${fmt(res.paperSqm, 2)}㎡ (${fmt(res.paperPyeong, 2)}평)` : '-';
    lastText = `방 ${$('#rw').value}m × ${$('#rd').value}m = 바닥 ${fmt(res.floorSqm, 2)}㎡ (${fmt(res.floorPyeong, 2)}평)`;
  }
  $('#roomGo').addEventListener('click', runRoom);
  ['#rw', '#rd', '#rh'].forEach((id) => $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') runRoom(); }));

  // 아파트 크기 표 (전용률 70~80% 로 공급면적 어림)
  $('#aptRows').innerHTML = [49, 59, 74, 84, 101, 114, 135].map((x) => {
    const lo = supplyFromExclusive(x, 0.8), hi = supplyFromExclusive(x, 0.7);
    return `<tr><td>${x}㎡</td><td class="n">${fmt(sqmToPyeong(x), 1)}평</td><td class="n">약 ${Math.round(lo.pyeong)}~${Math.round(hi.pyeong)}평형</td></tr>`;
  }).join('');

  window.EC_SHARE_TEXT = () => lastText ? lastText + ' (평수 계산기)' : '평수 계산기 — ㎡ ↔ 평 바로 바꾸기';
})();
