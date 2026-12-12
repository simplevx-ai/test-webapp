// 자동차세 계산기 (비영업용 승용) — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 기준: 지방세법 제127조(cc당 80·140·200원, 그 밖의 승용 10만 원, 차령 3년부터 5%씩 최대 50% 경감),
//       시행령 제122조(차령 계산), 제128조(연세액 10만 원 이하 6월 한 번에, 연납 공제), 제151조(지방교육세 30%),
//       행정안전부 보도자료(2026.1.29·2026.6) 연납 공제 5%.
(function () {
  'use strict';

  const CC_RATE = (cc) => (cc <= 1000 ? 80 : cc <= 1600 ? 140 : 200);
  const EV_TAX = 100000; // 전기차·수소차 등 그 밖의 승용자동차 (비영업용)
  const EDU = 0.3; // 지방교육세
  const PREPAY_RATE = 0.05; // 연납 공제율 (2026년 5%)
  const floor10 = (x) => Math.floor(Math.round(x * 100) / 100 / 10) * 10;
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const daysH1 = (y) => (isLeap(y) ? 182 : 181); // 1월 1일 ~ 6월 30일
  const DAYS_H2 = 184; // 7월 1일 ~ 12월 31일

  // 차령 (시행령 제122조): 기산일(최초 등록일)이 1~6월이면 과세연도 − 등록연도 + 1,
  // 7~12월이면 1기분은 과세연도 − 등록연도, 2기분은 +1
  function carAge(taxYear, regYear, regMonth) {
    const a = taxYear - regYear + 1;
    return regMonth <= 6 ? { h1: a, h2: a } : { h1: a - 1, h2: a };
  }
  // 차령 경감률: 3년 이상이면 (차령 − 2) × 5%, 차령 12년 넘으면 12년으로 → 최대 50%
  function reduceRate(age) {
    if (age < 3) return 0;
    return (Math.min(age, 12) - 2) * 0.05;
  }

  // 연납 공제: 납부한 달의 다음 달 1일부터 12월 31일까지 기간의 세액 × 5%
  // prepay: 'jan' | 'mar' | 'jun' | 'sep' | 'none'
  function prepayDays(prepay, year) {
    const h1 = daysH1(year);
    const feb1 = 31; // 1월 날 수
    switch (prepay) {
      case 'jan': return { d1: h1 - feb1, d2: DAYS_H2 }; // 2/1 ~ 6/30, 7/1 ~ 12/31
      case 'mar': return { d1: 30 + 31 + 30, d2: DAYS_H2 }; // 4/1 ~ 6/30
      case 'jun': return { d1: 0, d2: DAYS_H2 }; // 7/1 ~ 12/31
      case 'sep': return { d1: 0, d2: 31 + 30 + 31 }; // 10/1 ~ 12/31
      default: return { d1: 0, d2: 0 };
    }
  }

  // type: 'gas'(배기량 있음) | 'ev'(전기·수소 등), cc, regYear, regMonth, taxYear, prepay
  function carTax({ type = 'gas', cc = 0, regYear, regMonth = 1, taxYear, prepay = 'none', prepayRate = PREPAY_RATE }) {
    let annualBase, h1, h2, age = null, rate = null;
    if (type === 'ev') {
      annualBase = EV_TAX; h1 = h2 = EV_TAX / 2;
    } else {
      cc = Math.round(cc);
      if (!(cc > 0)) return null;
      rate = CC_RATE(cc);
      annualBase = cc * rate;
      if (!(regYear > 1900) || regYear > taxYear) return null;
      age = carAge(taxYear, regYear, regMonth);
      h1 = (annualBase / 2) * (1 - reduceRate(age.h1));
      h2 = (annualBase / 2) * (1 - reduceRate(age.h2));
    }
    const annual = h1 + h2; // 경감 뒤 연세액 (자동차세 본세)
    const oneShot = annual <= 100000; // 10만 원 이하면 6월(1기분)에 한꺼번에
    const tax1 = oneShot ? floor10(annual) : floor10(h1);
    const tax2 = oneShot ? 0 : floor10(h2);
    const june = { tax: tax1, edu: floor10(tax1 * EDU) };
    const dec = { tax: tax2, edu: floor10(tax2 * EDU) };
    june.sum = june.tax + june.edu; dec.sum = dec.tax + dec.edu;
    const yearSum = june.sum + dec.sum;

    // 연납
    let pre = null;
    if (prepay && prepay !== 'none') {
      const { d1, d2 } = prepayDays(prepay, taxYear);
      const deduct = (h1 * d1) / daysH1(taxYear) * prepayRate + (h2 * d2) / DAYS_H2 * prepayRate;
      // 6월·9월 연납은 1기분(6월분)을 이미 따로 내므로, 연납 금액은 남은 몫 기준으로 보여 줌
      const preTax = floor10(annual - deduct);
      const preEdu = floor10(preTax * EDU);
      pre = { prepay, deduct, tax: preTax, edu: preEdu, sum: preTax + preEdu, save: yearSum - (preTax + preEdu), pct: (deduct / annual) * 100 };
    }
    return { type, cc, rate, annualBase, age, reduce1: age ? reduceRate(age.h1) : 0, reduce2: age ? reduceRate(age.h2) : 0, annual, oneShot, june, dec, yearSum, pre };
  }

  const api = { CC_RATE, EV_TAX, PREPAY_RATE, carAge, reduceRate, prepayDays, carTax };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, fmt, toast } = window.EC;
  const nowY = new Date().getFullYear();
  let type = 'gas', last = null;

  // 과세연도: 올해·내년 (12월에는 내년 1월 연납 준비용)
  $('#year').innerHTML = [nowY, nowY + 1].map((y) => `<option value="${y}"${y === nowY ? ' selected' : ''}>${y}년</option>`).join('');
  // 등록 연도·월
  $('#regY').innerHTML = Array.from({ length: 41 }, (_, i) => nowY + 1 - i).map((y) => `<option value="${y}"${y === nowY - 3 ? ' selected' : ''}>${y}년</option>`).join('');
  $('#regM').innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}월</option>`).join('');

  $('#type').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    [...$('#type').children].forEach((x) => x.classList.toggle('on', x === b));
    type = b.dataset.v;
    $('#gasBox').classList.toggle('hide', type === 'ev');
    if (last) run();
  });
  document.querySelectorAll('[data-cc]').forEach((b) => b.addEventListener('click', () => { $('#cc').value = b.dataset.cc; }));
  ['#year', '#regY', '#regM', '#prepay'].forEach((id) => $(id).addEventListener('change', () => { if (last) run(); }));
  $('#cc').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });

  const PRE_NAME = { jan: '1월', mar: '3월', jun: '6월', sep: '9월' };
  function run() {
    const taxYear = Number($('#year').value);
    const input = { type, cc: num($('#cc').value), regYear: Number($('#regY').value), regMonth: Number($('#regM').value), taxYear, prepay: $('#prepay').value };
    if (type === 'gas' && !(input.cc > 0 && input.cc < 20000)) return toast('배기량(cc)을 넣어 주세요 (예: 1,998)');
    if (type === 'gas' && input.regYear > taxYear) return toast('최초 등록 연도가 과세 연도보다 늦어요');
    const r = carTax(input);
    if (!r) return toast('입력을 다시 확인해 주세요');
    last = r;
    $('#out').classList.remove('hide');
    $('#big').textContent = won(r.yearSum);
    $('#bigSub').textContent = r.oneShot ? `연세액이 10만 원 이하라 6월에 한 번에 내요` : `6월 ${won(r.june.sum)} + 12월 ${won(r.dec.sum)}`;
    const ageTxt = r.age ? (r.age.h1 === r.age.h2 ? `차령 ${r.age.h1}년 → ${fmt(r.reduce1 * 100)}% 경감` : `차령 1기 ${r.age.h1}년(${fmt(r.reduce1 * 100)}%)·2기 ${r.age.h2}년(${fmt(r.reduce2 * 100)}%) 경감`) : '전기·수소차는 차령 경감 없음';
    $('#rows').innerHTML =
      (r.type === 'gas' ? `<tr><td>기본 연세액 (${fmt(r.cc)}cc × ${r.rate}원)</td><td class="n">${won(r.annualBase)}</td></tr>` : `<tr><td>기본 연세액 (정액)</td><td class="n">${won(r.annualBase)}</td></tr>`) +
      `<tr><td>${ageTxt}</td><td class="n">${won(r.annual)}</td></tr>` +
      `<tr><td>6월 자동차세 + 지방교육세</td><td class="n">${won(r.june.tax)} + ${won(r.june.edu)}</td></tr>` +
      (r.oneShot ? '' : `<tr><td>12월 자동차세 + 지방교육세</td><td class="n">${won(r.dec.tax)} + ${won(r.dec.edu)}</td></tr>`) +
      `<tr><td><b>1년 합계</b></td><td class="n"><b>${won(r.yearSum)}</b></td></tr>`;
    const pb = $('#preBox');
    if (r.pre) {
      pb.classList.remove('hide');
      const p = r.pre;
      const head = p.prepay === 'jun' ? '6월에 1기분과 함께 2기분을 미리 내면' : p.prepay === 'sep' ? '9월에 2기분을 미리 내면' : `${PRE_NAME[p.prepay]}에 1년 치를 한 번에 내면`;
      pb.innerHTML = `<div class="label">${head}</div><div class="big2">${won(p.sum)} <small>(1년 치 합계)</small></div><p>공제 약 ${won(Math.floor(p.deduct))} (연세액의 약 ${fmt(p.pct, 2)}%) → 따로 낼 때보다 <b>${won(p.save)}</b> 아껴요.</p>` +
        (taxYear > 2026 ? '<p class="warn">' + taxYear + '년 연납 공제율은 아직 발표 전이라 5%로 가정했어요 (확인 필요).</p>' : '');
    } else pb.classList.add('hide');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);

  window.EC_SHARE_TEXT = () => last ? `자동차세 ${last.type === 'ev' ? '(전기차)' : fmt(last.cc) + 'cc'}: 1년 ${won(last.yearSum)}${last.pre ? `, 연납하면 ${won(last.pre.sum)}` : ''} (지방교육세 포함, 참고용)` : '자동차세 계산기';
})();
