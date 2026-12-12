// 실업급여(구직급여) 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 근거: 고용보험법 제45조(기초일액)·제46조(구직급여일액)·제50조 별표 1(소정급여일수),
// 고용보험법 시행령 제68조(기초일액 상한 113,500원, 2026.1.1 시행), 최저임금 고시(2026년 10,320원, 2027년 10,700원).
(function () {
  'use strict';

  const MIN_WAGE = { 2026: 10320, 2027: 10700 };
  const BASE_CAP = 113500; // 기초일액 상한 → 구직급여 1일 상한 68,100원
  const PERIODS = ['1년 미만', '1년 이상 3년 미만', '3년 이상 5년 미만', '5년 이상 10년 미만', '10년 이상'];
  const DAYS = { under50: [120, 150, 180, 210, 240], over50: [120, 180, 210, 240, 270] }; // 별표 1 (2019.10.1 이후 이직)

  // 날짜 도우미 (YYYY-MM-DD 문자열, 시간대 영향 없게 UTC로)
  function parse(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCDate() === +m[3] ? d : null; }
  const DAY = 86400000;
  const iso = (d) => d.toISOString().slice(0, 10);
  // 평균임금 기간: 마지막 근무일 다음 날(퇴직일)부터 거꾸로 3개월. 그 달에 같은 날이 없으면 다음 달 1일부터.
  function threeMonths(lastDay) {
    const d = parse(lastDay); if (!d) return null;
    const end = new Date(d.getTime() + DAY); // 퇴직일(산정 사유 발생일)
    const y = end.getUTCFullYear(), m = end.getUTCMonth() - 3, day = end.getUTCDate();
    let start = new Date(Date.UTC(y, m, day));
    if (start.getUTCDate() !== day) start = new Date(Date.UTC(y, m + 1, 1));
    return { start: iso(start), end: iso(d), days: Math.round((end - start) / DAY) };
  }

  // wage3: 퇴직 전 3개월 세전 임금 총액, days3: 그 기간 날수, dayHours: 하루 소정근로시간(최대 8),
  // over50: 50세 이상 또는 장애인, period: 가입기간 0~4, year: 퇴사한 해(최저임금)
  function benefit({ wage3, days3 = 92, dayHours = 8, over50 = false, period = 0, year = 2026 }) {
    if (!(wage3 > 0) || !(days3 > 0)) return null;
    const h = Math.min(Math.max(dayHours, 1), 8);
    const avg = wage3 / days3; // 1일 평균임금
    const minBase = MIN_WAGE[year] * h; // 최저기초일액
    const minDaily = Math.floor(minBase * 0.8); // 최저구직급여일액 (하한)
    const maxDaily = Math.floor(BASE_CAP * 0.6); // 68,100원 (상한)
    let base = Math.min(avg, BASE_CAP), daily, rule;
    if (base < minBase) { base = minBase; daily = minDaily; rule = 'min'; }
    else {
      daily = Math.floor(base * 0.6);
      rule = avg > BASE_CAP ? 'max' : 'normal';
      if (daily < minDaily) { daily = minDaily; rule = 'min'; }
    }
    const days = DAYS[over50 ? 'over50' : 'under50'][period];
    return { avg, base, daily, rule, minDaily, maxDaily, days, total: daily * days, month: daily * 30 };
  }

  const api = { MIN_WAGE, BASE_CAP, PERIODS, DAYS, threeMonths, benefit };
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
  seg('#wmode', (v) => { wmode = v; $('#wLabel').textContent = v === 'month' ? '한 달 평균 세전 급여' : '퇴사 전 3개월 세전 급여 합계'; });

  function run() {
    const tm = threeMonths($('#lastDay').value);
    if (!tm) { toast('마지막 근무일을 골라 주세요'); return; }
    const year = Number(tm.end.slice(0, 4));
    if (!MIN_WAGE[year]) { toast('2026년·2027년 퇴사만 계산할 수 있어요'); return; }
    const w = num($('#wage').value);
    if (!(w > 0)) { toast('급여를 넣어 주세요'); $('#wage').focus(); return; }
    const wage3 = wmode === 'month' ? w * 3 : w;
    const r = benefit({ wage3, days3: tm.days, dayHours: num($('#hours').value) || 8, over50: $('#over50').checked, period: Number($('#period').value), year });
    last = r;
    $('#big').textContent = won(r.total);
    $('#bigSub').textContent = `하루 ${won(r.daily)} × ${r.days}일`;
    const ruleTxt = { min: '하한액을 적용했어요', max: '상한액(하루 68,100원)을 적용했어요', normal: '평균임금의 60%' }[r.rule];
    $('#detail').innerHTML = `
      <tr><td>평균임금 기간</td><td class="n">${tm.start} ~ ${tm.end}<br><small>${tm.days}일</small></td></tr>
      <tr><td>3개월 급여 합계</td><td class="n">${won(wage3)}</td></tr>
      <tr><td>1일 평균임금</td><td class="n">${won(Math.floor(r.avg))}</td></tr>
      <tr><td>1일 구직급여<br><small>${ruleTxt}</small></td><td class="n">${won(r.daily)}</td></tr>
      <tr><td>받는 날수 (소정급여일수)</td><td class="n">${r.days}일</td></tr>
      <tr class="sum"><td>모두 받으면</td><td class="n">${won(r.total)}</td></tr>
      <tr><td>한 달(30일)로 치면</td><td class="n">${won(r.month)}</td></tr>`;
    const m = [];
    if (year === 2027) m.push('⚠️ 2027년 퇴사는 확인이 필요해요. 최저임금 10,700원으로 하한이 하루 ' + won(r.minDaily) + '이 되지만, 상한액과 지급 방식 개편이 추진 중이라 바뀔 수 있어요.');
    m.push('비자발적 퇴사 등 받을 자격이 있을 때의 금액이에요. 실제 금액은 고용센터가 정해요.');
    $('#memo').textContent = m.join(' ');
    $('#out').classList.remove('hide');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);

  window.EC_SHARE_TEXT = () => last ? `실업급여 예상: 하루 ${won(last.daily)} × ${last.days}일 = 약 ${wonKo(last.total)} (참고용)` : '실업급여 계산기';
})();
