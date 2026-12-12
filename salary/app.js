// 연봉 실수령액 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 근거: 소득세법 시행령 별표 2 근로소득 간이세액표(2026.2.27 개정, data.js), 국민연금법 부칙 제4조(2025.4.2),
// 국민건강보험법 시행령 제44조, 노인장기요양보험법 시행령 제4조, 고용산재보험료징수법 시행령 제12조.
(function () {
  'use strict';
  const WTAX = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : window.EC_WTAX;

  // 해마다 바뀌는 값 (근로자 부담분). 2027년은 2026-12-12까지 발표된 값만.
  const YEARS = {
    2026: {
      pension: [475, 10000], // 국민연금 9.5%의 절반 = 4.75%
      pMin: 410000, pMax: 6590000, // 기준소득월액 하한·상한 (2026.7~2027.6)
      health: [3595, 100000], // 건강보험 7.19%의 절반 = 3.595%
      hMin: 10080, hMax: 4591730, // 근로자 건강보험료 하한·상한 (4대사회보험 정보연계센터 모의계산 2026년 기준)
      ltc: [9448, 71900], // 장기요양 = 건강보험료 × (0.9448% ÷ 7.19%)
      emp: [9, 1000], // 고용보험(실업급여) 근로자 0.9%
      note: '국민연금 9.5%, 건강보험 7.19%, 장기요양 0.9448%, 고용보험 근로자 0.9%',
    },
    2027: {
      pension: [500, 10000], // 국민연금 10%의 절반 = 5% (국민연금법 부칙 제4조)
      pMin: 410000, pMax: 6590000, // 2027년 6월까지 적용. 7월부터 바뀜
      health: [3595, 100000], // 2027년 7.19% 동결 (2026.9.8 건정심)
      hMin: 10080, hMax: 4591730, // 2027년 상·하한은 발표 전 → 2026년 값 사용 (확인 필요)
      ltc: [9994, 71900], // 2027년 장기요양 0.9994% (2026.10.30 장기요양위원회)
      emp: [9, 1000], // 현재 법령 기준. 2027년 인상(1.0%)안이 추진 중이나 확정 전
      note: '국민연금 10%, 건강보험 7.19%, 장기요양 0.9994%, 고용보험 근로자 0.9%(인상안 확정 전)',
    },
  };

  const floor10 = (n) => Math.floor(n / 10) * 10;
  // 금액 × (분자/분모) 를 10원 미만 버림. 소수 오차가 없도록 정수로 계산
  const part = (amt, [a, b]) => Math.floor(Math.floor(amt) * a / b / 10) * 10;
  const pct = ([a, b], d = 3) => +(a / b * 100).toFixed(d);

  // 4대보험 근로자 부담 (월). pay = 비과세를 뺀 월 급여(원)
  function insurance(pay, year = 2026) {
    const R = YEARS[year];
    const base = Math.min(Math.max(Math.floor(pay / 1000) * 1000, R.pMin), R.pMax); // 천원 미만 버림 후 상·하한
    const pension = part(base, R.pension);
    const health = Math.min(Math.max(part(pay, R.health), R.hMin), R.hMax);
    const ltc = part(health, R.ltc);
    const emp = part(pay, R.emp);
    return { pension, pensionBase: base, health, ltc, emp, total: pension + health + ltc + emp };
  }

  // 근로소득 간이세액표 소득세 (월). pay = 비과세를 뺀 월 급여(원), family = 공제대상가족 수(본인 포함),
  // kids = 그중 8세 이상 20세 이하 자녀 수, ratio = 원천징수 비율(80·100·120)
  function colValue(arr, family) {
    // arr: 가족 1~11명 세액. 11명 넘으면: 11명 세액 − (10명 세액 − 11명 세액) × 11명 넘는 수
    if (family <= 11) return arr[family - 1];
    return Math.max(0, arr[10] - (arr[9] - arr[10]) * (family - 11));
  }
  function tableTax(pay, family) {
    const th = pay / 1000; // 천원
    if (th < 770) return 0;
    if (th < 10000) {
      const rows = WTAX.rows;
      let lo = 0, hi = rows.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (rows[mid][0] <= th) lo = mid; else hi = mid - 1; }
      return colValue(rows[lo].slice(1), family);
    }
    const base = colValue(WTAX.top, family); // 1천만원인 경우의 세액
    const x = Math.floor(pay); // 소수 오차가 없도록 정수로: 98% × 35% = 98×35/10000
    if (x <= 10000000) return base;
    if (x <= 14000000) return base + (x - 10000000) * 98 * 35 / 10000 + 25000;
    if (x <= 28000000) return base + 1397000 + (x - 14000000) * 98 * 38 / 10000;
    if (x <= 30000000) return base + 6610600 + (x - 28000000) * 98 * 40 / 10000;
    if (x <= 45000000) return base + 7394600 + (x - 30000000) * 40 / 100;
    if (x <= 87000000) return base + 13394600 + (x - 45000000) * 42 / 100;
    return base + 31034600 + (x - 87000000) * 45 / 100;
  }
  function kidsDeduction(kids) {
    if (kids <= 0) return 0;
    if (kids === 1) return 20830;
    if (kids === 2) return 45830;
    return 45830 + (kids - 2) * 33330;
  }
  function incomeTax(pay, family = 1, kids = 0, ratio = 100) {
    family = Math.max(1, Math.floor(family)); kids = Math.max(0, Math.min(Math.floor(kids), family - 1));
    let t = tableTax(pay, family) - kidsDeduction(kids);
    if (t < 0) t = 0;
    t = floor10(Math.round(t * ratio) / 100); // 10원 미만 버림
    const local = floor10(t * 0.1); // 지방소득세 10%
    return { tax: t, local };
  }

  // 연봉 → 한 달 실수령액
  function netPay({ annual, nontax = 200000, family = 1, kids = 0, year = 2026, ratio = 100 }) {
    if (!(annual > 0)) return null;
    const gross = Math.floor(annual / 12);
    const nt = Math.min(Math.max(0, nontax || 0), gross);
    const taxable = gross - nt;
    const ins = insurance(taxable, year);
    const it = incomeTax(taxable, family, kids, ratio);
    const deduct = ins.total + it.tax + it.local;
    return { gross, nontax: nt, taxable, ...ins, insTotal: ins.total, tax: it.tax, local: it.local, deduct, net: gross - deduct, netYear: (gross - deduct) * 12 };
  }

  // 연봉별 실수령액 표 (1인 가구, 식대 비과세 20만원)
  const TABLE_STEPS = [24, 26, 28, 30, 32, 34, 36, 38, 40, 45, 50, 55, 60, 65, 70, 80, 90, 100].map((m) => m * 1000000);
  function salaryTable(year = 2026) { return TABLE_STEPS.map((a) => ({ annual: a, ...netPay({ annual: a, year }) })); }

  const api = { YEARS, pct, insurance, tableTax, kidsDeduction, incomeTax, netPay, salaryTable };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, moneyInputs, toast } = window.EC;
  moneyInputs();
  let year = 2026, ratio = 100, last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#year', (v) => { year = Number(v); $('#rateNote').textContent = YEARS[year].note; renderTable(); if (last) run(); });
  seg('#ratio', (v) => { ratio = Number(v); if (last) run(); });

  $('#annual').addEventListener('input', () => { const v = num($('#annual').value); $('#annualKo').textContent = v > 0 ? wonKo(v) : ''; });
  document.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
    $('#annual').value = Number(b.dataset.set).toLocaleString('ko-KR'); $('#annual').dispatchEvent(new Event('input')); run();
  }));
  function step(id, d, min) { const el = $(id); el.value = Math.max(min, (parseInt(el.value, 10) || 0) + d); }
  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const [id, d] = b.dataset.step.split(':'); step('#' + id, Number(d), id === 'family' ? 1 : 0);
    if (last) run();
  }));

  function run() {
    const annual = num($('#annual').value);
    if (!(annual > 0)) { toast('연봉을 넣어 주세요'); $('#annual').focus(); return; }
    let nontax = num($('#nontax').value); if (!Number.isFinite(nontax)) nontax = 0;
    const family = Math.max(1, parseInt($('#family').value, 10) || 1);
    let kids = Math.max(0, parseInt($('#kids').value, 10) || 0);
    if (kids > family - 1) { kids = family - 1; $('#kids').value = kids; toast('자녀 수는 가족 수(본인 빼고)보다 많을 수 없어요'); }
    const r = netPay({ annual, nontax, family, kids, year, ratio });
    last = r;
    $('#big').textContent = won(r.net);
    $('#bigSub').textContent = `1년이면 약 ${wonKo(Math.round(r.netYear / 10000) * 10000)} · 한 달 세전 ${won(r.gross)}`;
    const rows = [
      ['국민연금', r.pension, `기준소득월액 ${won(r.pensionBase)} × ${pct(YEARS[year].pension, 2)}%`],
      ['건강보험', r.health, '3.595%'],
      ['장기요양보험', r.ltc, '건강보험료의 ' + pct(YEARS[year].ltc, 2) + '%'],
      ['고용보험', r.emp, '0.9%'],
      ['소득세', r.tax, '간이세액표' + (ratio !== 100 ? ` ${ratio}%` : '')],
      ['지방소득세', r.local, '소득세의 10%'],
    ];
    $('#detail').innerHTML = rows.map(([a, b, c]) => `<tr><td>${a}<br><small>${c}</small></td><td class="n">${won(b)}</td></tr>`).join('')
      + `<tr class="sum"><td>공제 합계</td><td class="n">${won(r.deduct)}</td></tr>`;
    $('#out').classList.remove('hide');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);
  ['annual', 'nontax'].forEach((id) => $('#' + id).addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); }));

  function renderTable() {
    $('#tblYear').textContent = year;
    $('#tbl').innerHTML = salaryTable(year).map((r) => `<tr><td>${wonKo(r.annual)}</td><td class="n">${won(r.gross)}</td><td class="n">${won(r.deduct)}</td><td class="n"><b>${won(r.net)}</b></td></tr>`).join('');
  }

  $('#rateNote').textContent = YEARS[year].note;
  renderTable();

  window.EC_SHARE_TEXT = () => last ? `연봉 ${wonKo(last.gross * 12)} → 한 달 실수령액 약 ${won(last.net)} (${year}년 기준, 참고용)` : '연봉 실수령액 계산기';
})();
