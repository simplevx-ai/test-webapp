// 배란일 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 날짜는 1970-01-01 부터 센 '날 번호'(정수)로 다뤄서 시간대·서머타임 문제를 피한다.
(function () {
  'use strict';

  const DAY = 86400000;
  const LUTEAL = 14;      // 배란 ~ 다음 생리: 약 14일 (MSD 매뉴얼)
  const FERTILE_BEFORE = 5; // 가임기: 배란 5일 전 ~ 배란일 (6일)
  const PREG_DAYS = 280;  // 분만 예정일: 마지막 생리 첫날 + 280일 (40주)
  const MIN_CYCLE = 21, MAX_CYCLE = 35;

  function toDay(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return NaN;
    const y = +m[1], mo = +m[2], d = +m[3];
    const t = Date.UTC(y, mo - 1, d);
    const dt = new Date(t);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return NaN;
    return Math.round(t / DAY);
  }
  function fromDay(n) {
    const d = new Date(n * DAY);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() };
  }
  const W = ['일', '월', '화', '수', '목', '금', '토'];
  function label(n, withYear) {
    const x = fromDay(n);
    return (withYear ? x.y + '년 ' : '') + x.m + '월 ' + x.d + '일 (' + W[x.w] + ')';
  }
  function iso(n) { const x = fromDay(n); return x.y + '-' + String(x.m).padStart(2, '0') + '-' + String(x.d).padStart(2, '0'); }

  function validCycle(len) { return Number.isInteger(len) && len >= MIN_CYCLE && len <= MAX_CYCLE; }

  // 한 주기 계산: 시작일(생리 첫날) → 다음 생리 예정일, 배란 예정일, 가임기
  function cycleFrom(start, len) {
    const next = start + len;
    const ov = next - LUTEAL;
    return { start, next, ovulation: ov, fertileStart: ov - FERTILE_BEFORE, fertileEnd: ov };
  }
  // 오늘이 속한 주기부터 count 개. 마지막 생리가 오래전이면 주기를 앞으로 밀어서 계산.
  function cycles(lmp, len, today, count = 3) {
    let k = 0;
    if (Number.isFinite(today) && today > lmp) k = Math.floor((today - lmp) / len);
    const out = [];
    for (let i = 0; i < count; i++) out.push(cycleFrom(lmp + (k + i) * len, len));
    return { skipped: k, list: out };
  }
  function dueDate(lmp) { return lmp + PREG_DAYS; }
  // 임신 주수 (마지막 생리 첫날부터 센 주와 날)
  function gestAge(lmp, today) {
    const d = today - lmp;
    if (d < 0) return null;
    return { weeks: Math.floor(d / 7), days: d % 7, total: d };
  }
  // 어떤 날이 무슨 날인지 (달력 표시용)
  function dayKind(n, list) {
    for (const c of list) {
      if (n === c.ovulation) return 'ov';
      if (n >= c.fertileStart && n <= c.fertileEnd) return 'fert';
      if (n === c.next || n === c.start) return 'period';
    }
    return '';
  }

  const api = { toDay, fromDay, label, iso, validCycle, cycleFrom, cycles, dueDate, gestAge, dayKind, LUTEAL, FERTILE_BEFORE, PREG_DAYS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, $$, toast } = window.EC;
  const todayN = toDay(window.EC.today());
  let lastShare = '';

  // 탭
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
    $('#panelOv').classList.toggle('hide', b.dataset.v !== 'ov');
    $('#panelDue').classList.toggle('hide', b.dataset.v !== 'due');
  });

  // 주기 선택
  const sel = $('#len');
  for (let i = MIN_CYCLE; i <= MAX_CYCLE; i++) sel.insertAdjacentHTML('beforeend', `<option value="${i}"${i === 28 ? ' selected' : ''}>${i}일</option>`);
  $('#lmp').max = window.EC.today();
  $('#lmp2').max = window.EC.today();

  function monthGrid(y, m, list) {
    const first = toDay(`${y}-${String(m).padStart(2, '0')}-01`);
    const startW = fromDay(first).w;
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let h = `<div class="mon"><div class="mt">${y}년 ${m}월</div><div class="grid">` + W.map((w) => `<b>${w}</b>`).join('');
    for (let i = 0; i < startW; i++) h += '<span></span>';
    for (let d = 1; d <= days; d++) {
      const n = first + d - 1;
      const k = dayKind(n, list);
      h += `<span class="${k}${n === todayN ? ' today' : ''}">${d}</span>`;
    }
    return h + '</div></div>';
  }

  $('#go').addEventListener('click', () => {
    const lmp = toDay($('#lmp').value);
    const len = Number(sel.value);
    if (!Number.isFinite(lmp)) return toast('마지막 생리 시작일을 골라 주세요');
    if (lmp > todayN) return toast('오늘보다 뒤의 날짜는 넣을 수 없어요');
    if (!validCycle(len)) return toast('주기는 21~35일 사이로 골라 주세요');
    const { skipped, list } = cycles(lmp, len, todayN, 3);
    const c0 = list[0];
    const nextPeriod = c0.next;
    $('#rNext').textContent = label(nextPeriod, true);
    $('#rOv').textContent = label(c0.ovulation, true);
    $('#rFert').textContent = `${label(c0.fertileStart)} ~ ${label(c0.fertileEnd)}`;
    $('#skipNote').classList.toggle('hide', !skipped);
    $('#skipNote').textContent = skipped ? `마지막 생리 시작일이 ${skipped}주기 전이라, 같은 주기(${len}일)가 이어졌다고 보고 지금 주기부터 계산했어요. 최근 날짜로 넣으면 더 정확해요.` : '';
    $('#tbl').innerHTML = list.map((c, i) => `<tr><td>${i + 1}</td><td>${label(c.fertileStart)}~<br>${label(c.fertileEnd)}</td><td>${label(c.ovulation)}</td><td>${label(c.next)}</td></tr>`).join('');
    // 달력: 첫 주기 시작 달 ~ 마지막 생리 예정 달
    const a = fromDay(list[0].start), z = fromDay(list[list.length - 1].next);
    let html = '', y = a.y, m = a.m, guard = 0;
    while ((y < z.y || (y === z.y && m <= z.m)) && guard++ < 6) { html += monthGrid(y, m, list); m++; if (m > 12) { m = 1; y++; } }
    $('#cal').innerHTML = html;
    $('#outOv').classList.remove('hide');
    lastShare = `배란일 계산(참고용): 다음 생리 예정일 ${label(nextPeriod, true)}, 배란 예정일 ${label(c0.ovulation)}, 가임기 ${label(c0.fertileStart)}~${label(c0.fertileEnd)}`;
    $('#outOv').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#go2').addEventListener('click', () => {
    const lmp = toDay($('#lmp2').value);
    if (!Number.isFinite(lmp)) return toast('마지막 생리 시작일을 골라 주세요');
    if (lmp > todayN) return toast('오늘보다 뒤의 날짜는 넣을 수 없어요');
    const due = dueDate(lmp);
    const g = gestAge(lmp, todayN);
    $('#rDue').textContent = label(due, true);
    $('#rWeek').textContent = g ? `${g.weeks}주 ${g.days}일` : '-';
    const left = due - todayN;
    $('#rLeft').textContent = left >= 0 ? `예정일까지 ${left}일 남음` : `예정일에서 ${-left}일 지남`;
    $('#outDue').classList.remove('hide');
    lastShare = `출산 예정일 계산(참고용): ${label(due, true)}, 오늘 ${g.weeks}주 ${g.days}일`;
  });

  window.EC_SHARE_TEXT = () => lastShare || '배란일 계산기';
})();
