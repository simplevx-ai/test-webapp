// 4대보험 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 근거: 국민연금법 부칙 제4조(2025.4.2), 국민건강보험법 시행령 제44조, 노인장기요양보험법 시행령 제4조,
// 고용산재보험료징수법 시행령 제12조. 끝수 처리는 4대사회보험 정보연계센터 모의계산(2026년 기준) 결과와 맞춤.
(function () {
  'use strict';

  // 비율은 [분자, 분모] 정수로 둔다 (소수 오차 방지).
  const YEARS = {
    2026: {
      pension: [475, 10000], pMin: 410000, pMax: 6590000, // 국민연금 9.5% (근로자·회사 4.75%씩), 기준소득월액 2026.7~2027.6
      health: [3595, 100000], hMin: 10080, hMax: 4591730, // 건강보험 7.19% (반씩), 근로자분 하한·상한
      ltc: [9448, 71900], ltcPct: '0.9448', // 장기요양 0.9448% = 건강보험료 × 0.9448/7.19
      emp: [9, 1000], // 고용보험 실업급여 0.9% (근로자·회사 같음)
      total: { pension: '9.5', health: '7.19' },
    },
    2027: {
      pension: [500, 10000], pMin: 410000, pMax: 6590000, // 국민연금 10% (5%씩), 상·하한은 2027년 6월까지
      health: [3595, 100000], hMin: 10080, hMax: 4591730, // 7.19% 동결. 상·하한은 2027년 발표 전 → 2026년 값 (확인 필요)
      ltc: [9994, 71900], ltcPct: '0.9994',
      emp: [9, 1000], // 현재 법령 0.9%. 2027년 1.0% 인상안 추진 중(확정 전)
      total: { pension: '10', health: '7.19' },
    },
  };
  // 고용안정·직업능력개발사업 (회사만 냄)
  const SIZES = {
    A: { name: '150명 미만', rate: [25, 10000], pct: '0.25' },
    B: { name: '150명 이상 우선지원대상기업', rate: [45, 10000], pct: '0.45' },
    C: { name: '150명 이상 1,000명 미만', rate: [65, 10000], pct: '0.65' },
    D: { name: '1,000명 이상·국가·지자체', rate: [85, 10000], pct: '0.85' },
  };

  const part = (amt, [a, b]) => Math.floor(Math.floor(amt) * a / b / 10) * 10; // 10원 미만 버림

  // pay: 비과세를 뺀 월 급여(보수월액). 결과: 항목마다 근로자·회사·합계
  function calc(pay, year = 2026, size = 'A') {
    if (!(pay > 0)) return null;
    const R = YEARS[year], S = SIZES[size] || SIZES.A;
    const pBase = Math.min(Math.max(Math.floor(pay / 1000) * 1000, R.pMin), R.pMax);
    const pension = part(pBase, R.pension);
    const health = Math.min(Math.max(part(pay, R.health), R.hMin), R.hMax);
    const ltc = part(health, R.ltc);
    const empW = part(pay, R.emp);
    const empC = part(pay, R.emp) + part(pay, S.rate);
    const rows = [
      { key: 'pension', name: '국민연금', worker: pension, company: pension },
      { key: 'health', name: '건강보험', worker: health, company: health },
      { key: 'ltc', name: '장기요양보험', worker: ltc, company: ltc },
      { key: 'emp', name: '고용보험', worker: empW, company: empC },
    ];
    rows.forEach((r) => { r.total = r.worker + r.company; });
    const worker = rows.reduce((s, r) => s + r.worker, 0);
    const company = rows.reduce((s, r) => s + r.company, 0);
    return { pay, pBase, rows, worker, company, total: worker + company, netAfterIns: pay - worker };
  }

  const api = { YEARS, SIZES, calc };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, moneyInputs, toast } = window.EC;
  moneyInputs();
  let year = 2026, size = 'A', last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#year', (v) => { year = Number(v); showRates(); if (last) run(); });
  seg('#size', (v) => { size = v; showRates(); if (last) run(); });

  $('#pay').addEventListener('input', () => { const v = num($('#pay').value); $('#payKo').textContent = v > 0 ? wonKo(v) : ''; });
  document.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
    $('#pay').value = Number(b.dataset.set).toLocaleString('ko-KR'); $('#pay').dispatchEvent(new Event('input')); run();
  }));

  function showRates() {
    const R = YEARS[year], S = SIZES[size];
    $('#rates').innerHTML = `
      <tr><td>국민연금</td><td class="n">${R.total.pension}%</td><td class="n">${(R.pension[0] / R.pension[1] * 100).toFixed(2)}%</td><td class="n">${(R.pension[0] / R.pension[1] * 100).toFixed(2)}%</td></tr>
      <tr><td>건강보험</td><td class="n">${R.total.health}%</td><td class="n">3.595%</td><td class="n">3.595%</td></tr>
      <tr><td>장기요양보험</td><td class="n">${R.ltcPct}%</td><td colspan="2" class="n">건강보험료 × ${(R.ltc[0] / R.ltc[1] * 100).toFixed(2)}% 를 반씩</td></tr>
      <tr><td>고용보험</td><td class="n">-</td><td class="n">0.9%</td><td class="n">0.9% + ${S.pct}%</td></tr>`;
  }
  showRates();

  function run() {
    const pay = num($('#pay').value);
    if (!(pay > 0)) { toast('월 급여를 넣어 주세요'); $('#pay').focus(); return; }
    const r = calc(pay, year, size); last = r;
    $('#big').textContent = won(r.worker);
    $('#bigSub').textContent = `회사가 내는 돈 ${won(r.company)} · 둘이 합쳐 ${won(r.total)}`;
    $('#detail').innerHTML = r.rows.map((x) => `<tr><td>${x.name}</td><td class="n">${won(x.worker)}</td><td class="n">${won(x.company)}</td></tr>`).join('')
      + `<tr class="sum"><td>합계</td><td class="n">${won(r.worker)}</td><td class="n">${won(r.company)}</td></tr>`;
    const notes = [];
    if (r.pBase !== Math.floor(pay / 1000) * 1000) notes.push(`국민연금은 기준소득월액 ${r.pBase === YEARS[year].pMax ? '상한' : '하한'} ${won(r.pBase)}으로 계산했어요.`);
    notes.push(`4대보험을 빼면 ${won(r.netAfterIns)} (소득세는 따로 빠져요).`);
    $('#memo').textContent = notes.join(' ');
    $('#out').classList.remove('hide');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);
  $('#pay').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });

  window.EC_SHARE_TEXT = () => last ? `월급 ${won(last.pay)} → 4대보험 내 몫 ${won(last.worker)}, 회사 몫 ${won(last.company)} (${year}년 기준, 참고용)` : '4대보험 계산기';
})();
