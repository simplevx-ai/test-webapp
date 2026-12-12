// 퇴직금 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 근거: 근로자퇴직급여 보장법 제8조(계속근로기간 1년에 30일분 이상의 평균임금), 근로기준법 제2조제1항제6호(평균임금),
// 고용노동부 퇴직금 계산기(moel.go.kr) 계산 방식과 예제.
(function () {
  'use strict';

  const DAY = 86400000;
  function parse(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCDate() === +m[3] ? d : null; }
  const iso = (d) => d.toISOString().slice(0, 10);

  // 재직일수와 평균임금 기간. join: 입사일, lastDay: 마지막으로 일한 날 (고용노동부 계산기의 '퇴직일자' = 그 다음 날)
  function period(join, lastDay) {
    const a = parse(join), b = parse(lastDay);
    if (!a || !b || b < a) return null;
    const end = new Date(b.getTime() + DAY); // 퇴직일
    const workDays = Math.round((end - a) / DAY); // 재직일수
    const y = end.getUTCFullYear(), m = end.getUTCMonth() - 3, day = end.getUTCDate();
    let start = new Date(Date.UTC(y, m, day));
    if (start.getUTCDate() !== day) start = new Date(Date.UTC(y, m + 1, 1)); // 그 달에 같은 날이 없으면 다음 달 1일
    if (start < a) start = a; // 3개월이 안 되면 입사일부터
    return { workDays, retireDate: iso(end), avgStart: iso(start), avgEnd: iso(b), avgDays: Math.round((end - start) / DAY) };
  }

  // wage3: 3개월 임금 총액(세전), avgDays: 그 기간 날수, bonusYear: 1년 상여금 총액, leavePay: 연차수당(1년분)
  function severance({ wage3, avgDays, workDays, bonusYear = 0, leavePay = 0, ordinaryDaily = 0 }) {
    if (!(wage3 > 0) || !(avgDays > 0) || !(workDays > 0)) return null;
    const bonusAdd = bonusYear * 3 / 12;
    const leaveAdd = leavePay * 3 / 12;
    const totalWage = wage3 + bonusAdd + leaveAdd;
    let daily = totalWage / avgDays; // 1일 평균임금
    const usedOrdinary = ordinaryDaily > daily;
    if (usedOrdinary) daily = ordinaryDaily; // 통상임금이 더 크면 통상임금으로
    const pay = daily * 30 * workDays / 365;
    return { bonusAdd, leaveAdd, totalWage, daily, usedOrdinary, pay: Math.floor(pay), eligible: workDays >= 365, years: workDays / 365 };
  }

  const api = { period, severance };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, fmt, moneyInputs, toast, today } = window.EC;
  moneyInputs();
  let wmode = 'month', last = null;
  $('#lastDay').value = today();

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#wmode', (v) => { wmode = v; $('#wLabel').textContent = v === 'month' ? '한 달 세전 급여 (기본급+수당)' : '퇴사 전 3개월 세전 급여 합계'; });
  $('#moreBtn').addEventListener('click', () => { $('#more').classList.toggle('hide'); });

  function run() {
    const p = period($('#join').value, $('#lastDay').value);
    if (!p) { toast('입사일과 마지막 근무일을 바르게 골라 주세요'); return; }
    const w = num($('#wage').value);
    if (!(w > 0)) { toast('급여를 넣어 주세요'); $('#wage').focus(); return; }
    const wage3 = wmode === 'month' ? w * 3 : w;
    const r = severance({ wage3, avgDays: p.avgDays, workDays: p.workDays, bonusYear: num($('#bonus').value) || 0, leavePay: num($('#leave').value) || 0 });
    last = { ...r, ...p };
    $('#big').textContent = r.eligible ? won(r.pay) : '0원';
    $('#bigSub').textContent = r.eligible ? `재직 ${fmt(p.workDays)}일 (약 ${fmt(r.years, 1)}년)` : `재직 ${fmt(p.workDays)}일 — 1년(365일)이 안 돼 퇴직금이 없어요`;
    $('#detail').innerHTML = `
      <tr><td>재직일수</td><td class="n">${fmt(p.workDays)}일</td></tr>
      <tr><td>평균임금 기간</td><td class="n">${p.avgStart} ~ ${p.avgEnd}<br><small>${p.avgDays}일</small></td></tr>
      <tr><td>3개월 급여</td><td class="n">${won(wage3)}</td></tr>
      ${r.bonusAdd ? `<tr><td>상여금 더함 (×3/12)</td><td class="n">${won(r.bonusAdd)}</td></tr>` : ''}
      ${r.leaveAdd ? `<tr><td>연차수당 더함 (×3/12)</td><td class="n">${won(r.leaveAdd)}</td></tr>` : ''}
      <tr><td>1일 평균임금</td><td class="n">${fmt(r.daily, 2)}원</td></tr>
      <tr class="sum"><td>퇴직금 (세전)<br><small>1일 평균임금 × 30 × 재직일수 ÷ 365</small></td><td class="n">${won(r.pay)}</td></tr>`;
    $('#memo').textContent = r.eligible
      ? '세금(퇴직소득세)을 빼기 전 금액이에요. 회사 규정이나 퇴직연금(DC형) 가입 여부에 따라 실제 금액은 다를 수 있어요.'
      : '계속 일한 기간이 1년 미만이면 법으로 정한 퇴직금이 없어요. 회사 규정에 따로 정한 것이 있는지 확인해 보세요.';
    if (!r.eligible) $('#detail').querySelector('tr.sum td.n').textContent = `(계산상 ${won(r.pay)})`;
    $('#out').classList.remove('hide');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);

  window.EC_SHARE_TEXT = () => last ? (last.eligible ? `퇴직금 예상 약 ${wonKo(last.pay)} (재직 ${fmt(last.workDays)}일, 세전·참고용)` : '재직 1년 미만이라 퇴직금 대상이 아니에요') : '퇴직금 계산기';
})();
