// 도배·이사 비용 어림 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.

// 카톡 상담 주소. 비어 있으면 '카톡 상담하기' 버튼이 숨겨진다. (사장님이 채움)
const CONTACT_URL = '';

(function () {
  'use strict';

  const PYEONG = 400 / 121; // 1평 = 400/121 ㎡ ≈ 3.3058㎡

  // 많이 쓰는 벽지 1롤 크기 (제품마다 다를 수 있음 — 포장에 적힌 크기 확인)
  const ROLLS = {
    silk: { w: 1.06, l: 15.6, name: '실크 벽지 (폭 106cm × 15.6m)' },
    wide: { w: 0.93, l: 17.75, name: '광폭 합지 (폭 93cm × 17.75m)' },
    narrow: { w: 0.53, l: 12.5, name: '소폭 합지 (폭 53cm × 12.5m)' },
  };

  // 숨고 「포장이사 예상금액」 공개 자료 (숨고 실제 거래 기준).
  // 평수별 표: 2026-06-02 ~ 2026-11-26 거래 기준 / 원룸·투룸의 일반이사: 2026-12-03 업데이트 표
  // [평균, 최저, 최고] 원
  const MOVE = {
    oneroom: { name: '원룸', pack: [340000, 250000, 440000], half: [250000, 180000, 300000], basic: [180000] },
    tworoom: { name: '투룸', pack: [420000, 300000, 590000], half: [310000, 200000, 390000], basic: [230000] },
    p10: { name: '10평대', pack: [870000, 500000, 1200000], half: [520000, 330000, 690000] },
    p20: { name: '20평대', pack: [1260000, 900000, 1600000], half: [680000, 440000, 900000] },
    p30: { name: '30평대', pack: [1300000, 800000, 1800000], half: [860000, 510000, 1300000] },
    p40: { name: '40평 이상' },
  };

  const toPyeong = (m2) => m2 / PYEONG;

  // 한 방의 도배 양 계산. room: {w, d, h, minus}, roll: {w, l}, marginM: 위아래 여유(m), ceiling: 천장 포함?
  // 벽: 방 둘레 ÷ 벽지 폭 = 필요한 폭(장) 수, 한 폭 길이 = 천장 높이 + 여유, 한 롤에서 나오는 폭 수 = 롤 길이 ÷ 한 폭 길이(버림)
  // 천장: 가로·세로 두 방향 중 롤이 덜 드는 쪽
  function roomPaper(room, roll, marginM, ceiling) {
    const w = +room.w, d = +room.d, h = +room.h, minus = Math.max(0, +room.minus || 0);
    if (!(w > 0 && d > 0 && h > 0 && roll.w > 0 && roll.l > 0)) return null;
    const perim = 2 * (w + d);
    const wallArea = Math.max(0, perim * h - minus);
    const wallStripLen = h + marginM;
    const wallPerRoll = Math.floor(roll.l / wallStripLen + 1e-9);
    const wallStrips = Math.ceil(perim / roll.w - 1e-9);
    if (wallPerRoll < 1) return { error: '천장 높이가 벽지 한 롤 길이보다 길어요' };
    const wallRolls = Math.ceil(wallStrips / wallPerRoll);
    let ceilArea = 0, ceilStrips = 0, ceilRolls = 0;
    if (ceiling) {
      ceilArea = w * d;
      const opt = [[w, d], [d, w]].map(([along, across]) => {
        const len = along + marginM;
        const per = Math.floor(roll.l / len + 1e-9);
        const strips = Math.ceil(across / roll.w - 1e-9);
        return per >= 1 ? { strips, rolls: Math.ceil(strips / per) } : null;
      }).filter(Boolean);
      if (!opt.length) return { error: '천장이 너무 길어서 한 롤로 한 폭이 안 나와요' };
      const best = opt.sort((a, b) => a.rolls - b.rolls || a.strips - b.strips)[0];
      ceilStrips = best.strips; ceilRolls = best.rolls;
    }
    return { wallArea, ceilArea, area: wallArea + ceilArea, wallStrips, ceilStrips, wallRolls, ceilRolls, rolls: wallRolls + ceilRolls };
  }

  // 여러 방 합계 (방마다 따로 계산해 더함 — 남는 자투리는 보수용)
  function housePaper(rooms, roll, marginM, ceiling) {
    const each = rooms.map((r) => roomPaper(r, roll, marginM, ceiling));
    const ok = each.filter((x) => x && !x.error);
    const sum = (k) => ok.reduce((s, x) => s + x[k], 0);
    return { each, wallArea: sum('wallArea'), ceilArea: sum('ceilArea'), area: sum('area'), rolls: sum('rolls'), strips: sum('wallStrips') + sum('ceilStrips') };
  }

  function moveInfo(key) { return MOVE[key] || null; }

  const api = { PYEONG, ROLLS, MOVE, toPyeong, roomPaper, housePaper, moveInfo, CONTACT_URL };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, $$, esc, fmt, wonKo, toast } = window.EC;
  const man = (n) => wonKo(n).replace(' 원', '');
  let shareText = '';

  // 상담 버튼
  const kakao = $('#kakao');
  if (CONTACT_URL) { kakao.href = CONTACT_URL; kakao.classList.remove('hide'); } else kakao.classList.add('hide');

  // 벽지 종류
  $('#roll').addEventListener('change', () => $('#customRoll').classList.toggle('hide', $('#roll').value !== 'custom'));

  // 방 목록
  const rowsEl = $('#rooms');
  function addRoom(name = '', w = '', d = '') {
    const div = document.createElement('div');
    div.className = 'room';
    div.innerHTML = `<div class="rhead"><input type="text" class="rn" value="${esc(name)}" placeholder="이름 (예: 안방)" aria-label="방 이름"><button type="button" class="del" aria-label="이 방 빼기">✕</button></div>
      <div class="row3"><label>가로 <span class="unit"><input type="number" class="rw" inputmode="decimal" step="0.01" min="0" value="${w}" placeholder="4"><span>m</span></span></label>
      <label>세로 <span class="unit"><input type="number" class="rd" inputmode="decimal" step="0.01" min="0" value="${d}" placeholder="3"><span>m</span></span></label>
      <label>문·창 빼기 <span class="unit"><input type="number" class="rm" inputmode="decimal" step="0.1" min="0" placeholder="0"><span>㎡</span></span></label></div>`;
    rowsEl.appendChild(div);
  }
  rowsEl.addEventListener('click', (e) => {
    if (!e.target.classList.contains('del')) return;
    if ($$('.room', rowsEl).length <= 1) return toast('방은 1개 이상 있어야 해요');
    e.target.closest('.room').remove();
  });
  $('#addRoom').addEventListener('click', () => { addRoom(); const r = $$('.room', rowsEl).pop(); r.querySelector('.rn').focus(); });
  addRoom('거실', '', '');

  $('#goPaper').addEventListener('click', () => {
    let roll = ROLLS[$('#roll').value];
    if (!roll) {
      const cw = Number($('#cw').value) / 100, cl = Number($('#cl').value);
      if (!(cw > 0 && cl > 0)) return toast('벽지 폭과 길이를 넣어 주세요');
      roll = { w: cw, l: cl, name: `직접 넣은 벽지 (폭 ${fmt(cw * 100)}cm × ${fmt(cl, 2)}m)` };
    }
    const h = Number($('#h').value), margin = (Number($('#margin').value) || 0) / 100;
    if (!(h > 0)) return toast('천장 높이를 넣어 주세요');
    const ceiling = $('#ceil').checked;
    const rooms = $$('.room', rowsEl).map((el, i) => ({
      name: el.querySelector('.rn').value.trim() || `방 ${i + 1}`,
      w: Number(el.querySelector('.rw').value), d: Number(el.querySelector('.rd').value), h,
      minus: Number(el.querySelector('.rm').value) || 0,
    }));
    if (rooms.some((r) => !(r.w > 0 && r.d > 0))) return toast('모든 방의 가로·세로를 넣어 주세요');
    const res = housePaper(rooms, roll, margin, ceiling);
    const bad = res.each.find((x) => x && x.error);
    if (bad) return toast(bad.error);
    $('#pRolls').textContent = fmt(res.rolls) + '롤';
    $('#pArea').textContent = `${fmt(res.area, 1)}㎡ (약 ${fmt(toPyeong(res.area), 1)}평)`;
    $('#pDetail').textContent = `벽 ${fmt(res.wallArea, 1)}㎡${ceiling ? ` + 천장 ${fmt(res.ceilArea, 1)}㎡` : ' (천장 빼고)'} · ${roll.name}`;
    $('#pTbl').innerHTML = rooms.map((r, i) => { const x = res.each[i]; return `<tr><td>${esc(r.name)}</td><td class="n">${fmt(x.area, 1)}㎡</td><td class="n">${x.wallStrips + x.ceilStrips}폭</td><td class="n">${x.rolls}롤</td></tr>`; }).join('');
    $('#outPaper').classList.remove('hide');
    shareText = `도배 어림 계산: ${fmt(res.area, 1)}㎡(약 ${fmt(toPyeong(res.area), 1)}평), ${roll.name} ${fmt(res.rolls)}롤`;
  });

  // 이사
  $('#moveSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#moveSeg button').forEach((x) => x.classList.toggle('on', x === b));
    const m = moveInfo(b.dataset.v);
    const row = (label, a) => a ? `<tr><td class="nw">${label}</td><td class="n nw"><b>${wonKo(a[0])}</b></td><td class="n">${a.length > 1 ? `${man(a[1])} ~ ${wonKo(a[2])}` : '-'}</td></tr>` : `<tr><td>${label}</td><td class="n" colspan="2">자료 없음</td></tr>`;
    if (!m.pack) {
      $('#mTbl').innerHTML = '<tr><td colspan="3">이 크기는 공개된 거래 자료를 찾지 못했어요. 업체 2~3곳에 방문 견적을 받아 비교하세요.</td></tr>';
    } else {
      $('#mTbl').innerHTML = row('포장이사', m.pack) + row('반포장이사', m.half) + row('일반이사', m.basic);
    }
    $('#mTitle').textContent = m.name;
    $('#outMove').classList.remove('hide');
    shareText = m.pack ? `${m.name} 이사 비용 참고(숨고 거래 평균): 포장이사 ${wonKo(m.pack[0])}, 반포장이사 ${wonKo(m.half[0])}` : '이사 비용 어림 계산기';
  });

  window.EC_SHARE_TEXT = () => shareText || '도배·이사 비용 어림 계산기';
})();
