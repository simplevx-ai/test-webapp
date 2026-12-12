// 주휴수당 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 근거: 근로기준법 제55조(유급 주휴일), 제18조제3항(주 15시간 미만 제외), 시행령 제9조 별표 2(단시간근로자),
// 고용노동부 안내: 주휴시간 = 1주 소정근로시간 ÷ 40 × 8 (최대 8시간). 최저임금 고시(2026년 10,320원, 2027년 10,700원).
(function () {
  'use strict';

  const MIN_WAGE = { 2026: 10320, 2027: 10700 };
  const WEEKS_PER_MONTH = 4.345; // 365 ÷ 7 ÷ 12

  // wage: 시급(원), weekHours: 1주 소정근로시간
  function weekly(wage, weekHours) {
    if (!(wage > 0) || !(weekHours > 0)) return null;
    const eligible = weekHours >= 15;
    const capped = Math.min(weekHours, 40);
    const holidayHours = eligible ? Math.round(capped / 40 * 8 * 100) / 100 : 0; // 주휴시간 (소수 둘째 자리)
    const holidayPay = Math.round(holidayHours * wage); // 주휴수당 (원 미만 반올림)
    const basePay = Math.round(weekHours * wage);
    const monthHours = Math.round((weekHours + holidayHours) * WEEKS_PER_MONTH); // 월 환산 시간 (예: 40시간 → 209시간)
    return {
      wage, weekHours, eligible, holidayHours, holidayPay, basePay,
      weekTotal: basePay + holidayPay,
      monthHours, monthPay: monthHours * wage,
      over40: weekHours > 40,
    };
  }

  function minWageCheck(wage, year) {
    const m = MIN_WAGE[year];
    return { min: m, ok: wage >= m, short: Math.max(0, m - wage) };
  }

  const api = { MIN_WAGE, WEEKS_PER_MONTH, weekly, minWageCheck };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, fmt, moneyInputs, toast } = window.EC;
  moneyInputs();
  let year = 2026, mode = 'day', last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#year', (v) => { year = Number(v); $('#minNote').textContent = `${year}년 최저시급 ${fmt(MIN_WAGE[year])}원`; if (last) run(); });
  seg('#mode', (v) => { mode = v; $('#byDay').classList.toggle('hide', v !== 'day'); $('#byWeek').classList.toggle('hide', v !== 'week'); });
  $('#useMin').addEventListener('click', () => { $('#wage').value = MIN_WAGE[year].toLocaleString('ko-KR'); });

  function hours() {
    if (mode === 'week') return num($('#weekH').value);
    const d = num($('#dayH').value), n = num($('#days').value);
    return d > 0 && n > 0 ? d * n : NaN;
  }

  function run() {
    const wage = num($('#wage').value);
    if (!(wage > 0)) { toast('시급을 넣어 주세요'); $('#wage').focus(); return; }
    const h = hours();
    if (!(h > 0)) { toast('일하는 시간을 넣어 주세요'); return; }
    if (h > 52) { toast('1주 52시간이 넘으면 계산할 수 없어요'); return; }
    const r = weekly(wage, h); last = r;
    const mw = minWageCheck(wage, year);
    $('#big').textContent = won(r.holidayPay);
    $('#bigSub').textContent = r.eligible ? `한 주에 주휴 ${fmt(r.holidayHours, 2)}시간 × 시급 ${won(wage)}` : '1주 15시간 미만이라 주휴수당이 없어요';
    $('#detail').innerHTML = `
      <tr><td>1주 일하는 시간</td><td class="n">${fmt(h, 2)}시간</td></tr>
      <tr><td>1주 기본 급여</td><td class="n">${won(r.basePay)}</td></tr>
      <tr><td>주휴수당</td><td class="n">${won(r.holidayPay)}</td></tr>
      <tr class="sum"><td>1주 받을 돈 (세전)</td><td class="n">${won(r.weekTotal)}</td></tr>
      <tr><td>한 달 환산 시간<br><small>(일한 시간 + 주휴) × 4.345주</small></td><td class="n">${fmt(r.monthHours)}시간</td></tr>
      <tr class="sum"><td>한 달 환산 월급 (세전)</td><td class="n">${won(r.monthPay)}</td></tr>`;
    const msgs = [];
    if (!mw.ok) msgs.push(`⚠️ ${year}년 최저시급 ${won(mw.min)}보다 ${won(mw.short)} 적어요. 최저임금 위반일 수 있어요.`);
    else msgs.push(`✅ ${year}년 최저시급 ${won(mw.min)} 이상이에요.`);
    if (r.over40) msgs.push('1주 40시간을 넘는 시간은 연장근로라서 주휴수당은 40시간까지만 셈해요. 연장수당은 따로예요.');
    if (r.eligible) msgs.push('정한 날을 모두 나와야(개근) 받을 수 있어요.');
    $('#memo').textContent = msgs.join(' ');
    $('#out').classList.remove('hide');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);

  window.EC_SHARE_TEXT = () => last ? `시급 ${won(last.wage)}, 주 ${fmt(last.weekHours, 2)}시간 → 주휴수당 ${won(last.holidayPay)}, 월 환산 ${won(last.monthPay)} (참고용)` : '주휴수당 계산기';
})();
