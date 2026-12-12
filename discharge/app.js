// 전역일 계산기 — 계산은 아래 순수 함수(날 번호 정수 계산), 화면은 맨 아래.
(function () {
  'use strict';

  function dnum(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    const era = Math.floor(y / 400), yoe = y - era * 400;
    const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function civil(n) {
    const z = n + 719468, era = Math.floor(z / 146097), doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9);
    return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d };
  }
  const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const monthLen = (y, m) => [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const toN = (c) => dnum(c.y, c.m, c.d);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (c) => `${c.y}-${pad(c.m)}-${pad(c.d)}`;
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const fmt = (c) => `${c.y}년 ${c.m}월 ${c.d}일 (${WEEK[((toN(c) % 7) + 7 + 4) % 7]})`;
  function parse(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    const c = { y: +m[1], m: +m[2], d: +m[3] };
    return c.m >= 1 && c.m <= 12 && c.d >= 1 && c.d <= monthLen(c.y, c.m) ? c : null;
  }

  // 병무청 「병역이행안내 개요」의 복무기간 (2026-12-12 확인)
  const TYPES = [
    { id: 'army', name: '육군', months: 18, end: '전역' },
    { id: 'marine', name: '해병대', months: 18, end: '전역' },
    { id: 'navy', name: '해군', months: 20, end: '전역' },
    { id: 'airforce', name: '공군', months: 21, end: '전역' },
    { id: 'reserve', name: '상근예비역', months: 18, end: '전역' },
    { id: 'social', name: '사회복무요원', months: 21, end: '소집해제' },
    { id: 'industry-a', name: '산업기능요원 (현역 대상)', months: 34, end: '복무 만료' },
    { id: 'industry-b', name: '산업기능요원 (보충역 대상)', months: 23, end: '복무 만료' },
    { id: 'research', name: '전문연구요원', months: 36, end: '복무 만료' },
    { id: 'alt', name: '대체복무요원', months: 36, end: '복무 만료' },
  ];

  // 전역일(복무 마지막 날): 입영일부터 세어(병역법 제18조) 개월 수가 끝나는 날.
  // 민법 제160조: 마지막 달의 같은 날 '전날'에 끝나고, 마지막 달에 같은 날이 없으면 그 달 말일에 끝남.
  function endDate(start, months) {
    const t = start.y * 12 + (start.m - 1) + months, y = Math.floor(t / 12), m = (t % 12) + 1;
    if (start.d <= monthLen(y, m)) return civil(dnum(y, m, start.d) - 1);
    return { y, m, d: monthLen(y, m) };
  }
  function status(start, months, today) {
    const end = endDate(start, months);
    const s = toN(start), e = toN(end), t = toN(today);
    const total = e - s + 1;
    const served = Math.min(Math.max(t - s + 1, 0), total);
    const pct = Math.floor((served / total) * 1000) / 10; // 소수 첫째 자리까지, 내림
    return {
      end, total, served, pct,
      left: e - t,                         // 전역일까지 남은 날 (전역일 당일 0)
      state: t < s ? 'before' : t > e ? 'done' : 'serving',
      half: civil(s + Math.ceil(total / 2) - 1),
      d100: civil(e - 100),
    };
  }

  const API = { dnum, civil, parse, iso, fmt, TYPES, endDate, status };
  if (typeof module !== 'undefined') module.exports = API;
  if (typeof document === 'undefined') return;

  // ================= 화면 =================
  const $ = (s) => document.querySelector(s);
  let shareText = '';
  window.EC_SHARE_TEXT = () => shareText || '전역일 계산기';
  let typeId = 'army';

  function run() {
    const start = parse($('#start').value), today = parse(EC.today());
    const out = $('#out'); out.classList.remove('hide');
    if (!start) { out.innerHTML = '<div class="big">입대일을 넣어 주세요</div>'; return; }
    const T = TYPES.find((x) => x.id === typeId);
    const r = status(start, T.months, today);
    const head = r.state === 'before' ? `입대까지 ${toN(start) - toN(today)}일` : r.state === 'done' ? `${T.end} 완료` : r.left === 0 ? `오늘 ${T.end}! 🎉` : `${T.end}까지 ${r.left.toLocaleString('ko-KR')}일`;
    out.innerHTML = `<div class="label">${T.name} ${T.months}개월 · ${T.end}일</div>
      <div class="big">${fmt(r.end)}</div>
      <div style="margin-top:6px;font-weight:800">${head}</div>
      <div class="bar" role="progressbar" aria-valuenow="${r.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${r.pct}%"></i></div>
      <div class="barlabel"><span>복무율 ${r.pct}%</span><span>${r.served.toLocaleString('ko-KR')} / ${r.total.toLocaleString('ko-KR')}일</span></div>
      <table class="t">
        <tr><td>입대일</td><td class="n">${fmt(start)}</td></tr>
        <tr><td>절반 되는 날</td><td class="n">${fmt(r.half)}</td></tr>
        <tr><td>${T.end} 100일 전</td><td class="n">${fmt(r.d100)}</td></tr>
        <tr><td>${T.end}일</td><td class="n">${fmt(r.end)}</td></tr>
      </table>`;
    shareText = `${T.name} ${fmt(start)} 입대 → ${T.end}일 ${fmt(r.end)} (복무율 ${r.pct}%, ${head})`;
  }
  function init() {
    $('#types').innerHTML = TYPES.map((t) => `<button type="button" data-id="${t.id}" class="${t.id === typeId ? 'on' : ''}">${t.name} <small>${t.months}개월</small></button>`).join('');
    $('#types').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]'); if (!b) return;
      typeId = b.dataset.id;
      document.querySelectorAll('#types button').forEach((x) => x.classList.toggle('on', x === b));
      if ($('#start').value) run();
    });
    $('#go').addEventListener('click', run);
    $('#start').addEventListener('change', run);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
