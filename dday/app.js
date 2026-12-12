// 날짜·디데이 계산기 — 계산은 아래 순수 함수(날 번호 정수 계산, 시간대 영향 없음), 화면은 맨 아래.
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
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (c) => `${c.y}-${pad(c.m)}-${pad(c.d)}`;
  function parse(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > monthLen(y, mo)) return null;
    return { y, m: mo, d };
  }
  const toN = (c) => dnum(c.y, c.m, c.d);
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const weekday = (c) => WEEK[((toN(c) % 7) + 7 + 4) % 7];
  const fmt = (c) => `${c.y}년 ${c.m}월 ${c.d}일 (${weekday(c)})`;

  // 디데이: 목표일 - 오늘. countFirst = 지난 날을 셀 때 시작일을 1일째로 (예: 사귄 날 = 1일)
  function dday(target, today, countFirst) {
    const n = toN(target) - toN(today);
    if (n > 0) return { n, label: `D-${n}`, text: `${n}일 남았어요` };
    if (n === 0) return { n, label: 'D-Day', text: countFirst ? '오늘이 1일째예요' : '바로 오늘이에요' };
    const past = -n + (countFirst ? 1 : 0);
    return { n, label: `D+${past}`, text: countFirst ? `오늘이 ${past}일째예요` : `${-n}일 지났어요` };
  }
  // 월 더하기: 그 달에 같은 날이 없으면 그 달 마지막 날로 (1월 31일 + 1개월 = 2월 28일 또는 29일)
  function addMonths(c, k) {
    const t = c.y * 12 + (c.m - 1) + k, y = Math.floor(t / 12), m = (t % 12 + 12) % 12 + 1;
    return { y, m, d: Math.min(c.d, monthLen(y, m)) };
  }
  const addDays = (c, k) => civil(toN(c) + k);
  // 기간 더하기. unit: day|week|month|year. countFirst(일·주만): 시작일을 1일째로 세어 'N일째 되는 날'
  function addPeriod(c, amount, unit, countFirst) {
    if (unit === 'day') return addDays(c, amount - (countFirst && amount > 0 ? 1 : 0) + (countFirst && amount < 0 ? 1 : 0));
    if (unit === 'week') return addDays(c, amount * 7 - (countFirst && amount > 0 ? 1 : 0) + (countFirst && amount < 0 ? 1 : 0));
    if (unit === 'month') return addMonths(c, amount);
    if (unit === 'year') return addMonths(c, amount * 12);
    return null;
  }
  // 두 날짜 사이
  function between(a, b) {
    let s = a, e = b, sign = 1;
    if (toN(b) < toN(a)) { s = b; e = a; sign = -1; }
    const days = toN(e) - toN(s);
    let months = (e.y - s.y) * 12 + (e.m - s.m);
    while (months > 0 && toN(addMonths(s, months)) > toN(e)) months--;
    const restDays = toN(e) - toN(addMonths(s, months));
    return { sign, days, daysInclusive: days + 1, weeks: Math.floor(days / 7), weekRest: days % 7, months, restDays, years: Math.floor(months / 12), yearMonthRest: months % 12 };
  }
  // 기념일 목록. type: love|baby. countFirst = 시작일을 1일로(흔히 쓰는 방식)
  const PLAN = {
    love: { days: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 10000], years: [1, 2, 3, 4, 5, 10, 20, 30] },
    baby: { days: [50, 100, 200, 300, 500, 1000, 2000, 3000], years: [1, 2, 3, 5, 7, 10] },
  };
  function anniversaries(start, type, countFirst, today) {
    const p = PLAN[type] || PLAN.love, list = [];
    for (const k of p.days) {
      const c = addDays(start, k - (countFirst ? 1 : 0));
      let name = `${k.toLocaleString('ko-KR')}일`;
      if (type === 'baby' && k === 100) name = '100일 (백일)';
      list.push({ name, date: c });
    }
    for (const y of p.years) {
      const c = addMonths(start, y * 12);
      let name = `${y}주년`;
      if (type === 'baby') name = y === 1 ? '첫돌 (만 1세)' : `만 ${y}세 생일`;
      list.push({ name, date: c });
    }
    list.sort((a, b) => toN(a.date) - toN(b.date));
    return list.map((x) => ({ ...x, n: toN(x.date) - toN(today) }));
  }
  // 바로가기 날짜. lunar = 음력 변환 함수(없으면 설·추석 생략). 확인된 날짜만 넣음.
  const FIXED = [{ name: '2028학년도 수능', date: '2027-11-18' }]; // 교육부 2025-06-02 발표
  function quickDates(today, lunar) {
    const out = [], tN = toN(today);
    const xmas = { y: today.y, m: 12, d: 25 }; if (toN(xmas) < tN) xmas.y++;
    out.push({ name: '크리스마스', date: xmas });
    out.push({ name: '새해 첫날', date: { y: today.y + 1, m: 1, d: 1 } });
    if (lunar) {
      for (const [name, lm, ld] of [['설날', 1, 1], ['추석', 8, 15]]) {
        for (let y = today.y - 1; y <= today.y + 1; y++) {
          const r = lunar.lunarToSolar(y, lm, ld, false);
          if (r && !r.error && dnum(r.y, r.m, r.d) >= tN) { out.push({ name, date: { y: r.y, m: r.m, d: r.d } }); break; }
        }
      }
    }
    for (const f of FIXED) { const c = parse(f.date); if (toN(c) >= tN) out.push({ name: f.name, date: c }); }
    return out.sort((a, b) => toN(a.date) - toN(b.date));
  }

  const API = { dnum, civil, parse, iso, weekday, fmt, dday, addMonths, addDays, addPeriod, between, anniversaries, quickDates };
  if (typeof module !== 'undefined') module.exports = API;
  if (typeof document === 'undefined') return;

  // ================= 화면 =================
  const $ = (s) => document.querySelector(s);
  const todayC = () => parse(window.EC ? EC.today() : iso(civil(Math.floor(Date.now() / 864e5))));
  let shareText = '';
  window.EC_SHARE_TEXT = () => shareText || '날짜·디데이 계산기';
  const show = (id, html) => { const o = $(id); o.classList.remove('hide'); o.innerHTML = html; };
  const bad = (id) => show(id, '<div class="big">날짜를 넣어 주세요</div>');

  function tab(name) {
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
    document.querySelectorAll('[data-pane]').forEach((p) => p.classList.toggle('hide', p.dataset.pane !== name));
  }
  function runDday() {
    const t = parse($('#d1').value), now = todayC();
    if (!t) return bad('#out1');
    const r = dday(t, now, $('#first1').checked);
    const name = $('#name1').value.trim();
    show('#out1', `<div class="label">${name ? EC.esc(name) + ' · ' : ''}${fmt(t)}</div><div class="big">${r.label}</div><div style="margin-top:6px">${r.text}</div>`);
    shareText = `${name || fmt(t)} ${r.label} (${r.text})`;
  }
  function runAdd() {
    const s = parse($('#d2').value), amt = parseInt($('#n2').value, 10);
    if (!s || !Number.isFinite(amt)) return show('#out2', '<div class="big">날짜와 숫자를 넣어 주세요</div>');
    const dir = $('#dir2').value === 'before' ? -1 : 1, unit = $('#u2').value, first = $('#first2').checked && (unit === 'day' || unit === 'week');
    const r = addPeriod(s, amt * dir, unit, first);
    const unitKo = { day: '일', week: '주', month: '개월', year: '년' }[unit];
    let note = '';
    if ((unit === 'month' || unit === 'year') && r.d !== s.d) note = `<div class="hint">그 달에 ${s.d}일이 없어 마지막 날로 맞췄어요.</div>`;
    show('#out2', `<div class="label">${fmt(s)}에서 ${amt}${unitKo} ${dir > 0 ? '뒤' : '전'}${first ? ' (시작일을 1일째로)' : ''}</div><div class="big">${fmt(r)}</div>${note}`);
    shareText = `${fmt(s)}에서 ${amt}${unitKo} ${dir > 0 ? '뒤' : '전'} = ${fmt(r)}`;
  }
  function runBetween() {
    const a = parse($('#d3a').value), b = parse($('#d3b').value);
    if (!a || !b) return bad('#out3');
    const r = between(a, b);
    show('#out3', `<div class="label">${fmt(a)} ~ ${fmt(b)}</div><div class="big">${r.days.toLocaleString('ko-KR')}일 차이</div>
      <table class="t"><tr><td>시작일·끝일 모두 포함</td><td class="n">${r.daysInclusive.toLocaleString('ko-KR')}일</td></tr>
      <tr><td>주로 보면</td><td class="n">${r.weeks}주 ${r.weekRest}일</td></tr>
      <tr><td>달로 보면</td><td class="n">${r.months}개월 ${r.restDays}일</td></tr>
      ${r.years ? `<tr><td>해로 보면</td><td class="n">${r.years}년 ${r.yearMonthRest}개월 ${r.restDays}일</td></tr>` : ''}</table>`);
    shareText = `${fmt(a)} ~ ${fmt(b)}: ${r.days}일 차이 (양쪽 포함 ${r.daysInclusive}일)`;
  }
  function runAnniv() {
    const s = parse($('#d4').value);
    if (!s) return bad('#out4');
    const type = $('#type4').value, now = todayC(), first = $('#first4').checked;
    const list = anniversaries(s, type, first, now);
    const next = list.find((x) => x.n >= 0);
    const rows = list.map((x) => `<tr${x.n < 0 ? ' style="color:var(--muted)"' : ''}><td>${x.name}</td><td>${fmt(x.date)}</td><td class="n">${x.n > 0 ? 'D-' + x.n : x.n === 0 ? '오늘' : '지남'}</td></tr>`).join('');
    const since = toN(now) - toN(s) + (first ? 1 : 0);
    show('#out4', `<div class="label">${fmt(s)}부터</div><div class="big">${since >= 0 ? `오늘 ${since.toLocaleString('ko-KR')}일${first ? '째' : ''}` : `${-since}일 뒤 시작`}</div>
      ${next ? `<div style="margin-top:6px">다음 기념일: <b>${next.name}</b> ${fmt(next.date)} (${next.n === 0 ? '오늘' : 'D-' + next.n})</div>` : ''}
      <table class="t"><tr><th>기념일</th><th>날짜</th><th class="n">남은 날</th></tr>${rows}</table>`);
    shareText = next ? `${fmt(s)}부터 ${next.name}: ${fmt(next.date)}` : `${fmt(s)}부터 기념일`;
  }
  function init() {
    const now = todayC();
    ['#d2', '#d3a', '#d4'].forEach((id) => { $(id).value = iso(now); });
    $('#d3b').value = iso(addMonths(now, 1));
    const q = quickDates(now, window.LUNAR);
    $('#quick').innerHTML = q.map((x, i) => `<button type="button" class="chip" data-i="${i}">${x.name} ${x.date.m}/${x.date.d}</button>`).join('');
    $('#quick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const x = q[+b.dataset.i]; $('#d1').value = iso(x.date); $('#name1').value = x.name; runDday();
    });
    if (q[0]) { $('#d1').value = iso(q[0].date); $('#name1').value = q[0].name; }
    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
    $('#go1').addEventListener('click', runDday); $('#go2').addEventListener('click', runAdd);
    $('#go3').addEventListener('click', runBetween); $('#go4').addEventListener('click', runAnniv);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
