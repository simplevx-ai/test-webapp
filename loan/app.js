// 대출 이자 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
(function () {
  'use strict';

  const METHODS = {
    equal: '원리금균등',
    principal: '원금균등',
    bullet: '만기일시',
  };

  // 상환 일정 만들기.
  // principal: 원금(원), annualRate: 연이율(%), months: 전체 기간(개월, 거치 포함), grace: 거치 기간(개월), method: equal|principal|bullet
  // 달마다 이자·원금은 원 단위 반올림. 마지막 달에 남은 원금을 모두 갚아 끝수를 맞춤.
  function schedule({ principal, annualRate, months, grace = 0, method = 'equal' }) {
    const P = Math.round(principal);
    const n = Math.round(months);
    if (!(P > 0) || !(n >= 1) || !(annualRate >= 0)) return null;
    let g = Math.max(0, Math.round(grace));
    if (method === 'bullet') g = 0; // 만기일시는 원래 내내 이자만 냄
    if (g >= n) return null;
    const r = annualRate / 100 / 12;
    const N = n - g; // 원금을 갚는 달 수
    const rows = [];
    let bal = P;
    let pmt = 0;
    if (method === 'equal') pmt = r === 0 ? P / N : (P * r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1);
    const per = P / N; // 원금균등의 달마다 원금
    for (let m = 1; m <= n; m++) {
      const interest = Math.round(bal * r);
      let prin = 0;
      const inGrace = m <= g;
      if (method === 'bullet') prin = m === n ? bal : 0;
      else if (inGrace) prin = 0;
      else if (m === n) prin = bal;
      else if (method === 'equal') prin = Math.round(pmt) - interest;
      else prin = Math.round(per);
      if (prin > bal) prin = bal;
      bal -= prin;
      rows.push({ n: m, pay: prin + interest, interest, principal: prin, balance: bal, grace: inGrace });
    }
    const totalInterest = rows.reduce((s, x) => s + x.interest, 0);
    const pays = rows.filter((x) => !x.grace);
    return {
      method, rows, totalInterest, totalPay: P + totalInterest,
      graceMonths: g, gracePay: g ? rows[0].pay : 0,
      firstPay: pays[0].pay, // 거치가 끝난 뒤 첫 달 (거치 없으면 1회차)
      lastPay: rows[rows.length - 1].pay,
      maxPay: Math.max(...rows.map((x) => x.pay)),
    };
  }

  // 세 방식 한 번에
  function compare(input) {
    return Object.keys(METHODS).map((k) => schedule({ ...input, method: k }));
  }

  const api = { METHODS, schedule, compare };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, fmt, moneyInputs, toast } = window.EC;
  moneyInputs();
  let unit = 'm', method = 'equal', last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#unit', (v) => { unit = v; $('#termUnit').textContent = v === 'y' ? '년' : '개월'; });
  seg('#method', (v) => { method = v; $('#graceBox').classList.toggle('hide', v === 'bullet'); if (last) run(); });

  $('#amt').addEventListener('input', () => { const v = num($('#amt').value); $('#amtKo').textContent = v > 0 ? wonKo(v) : ''; });
  document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
    const v = (num($('#amt').value) || 0) + Number(b.dataset.add);
    $('#amt').value = v.toLocaleString('ko-KR'); $('#amt').dispatchEvent(new Event('input'));
  }));

  function readInput() {
    const principal = num($('#amt').value);
    const annualRate = num($('#rate').value);
    const t = num($('#term').value);
    const months = unit === 'y' ? t * 12 : t;
    const grace = method === 'bullet' ? 0 : (num($('#grace').value) || 0);
    if (!(principal > 0)) return toast('빌린 돈(원금)을 넣어 주세요'), null;
    if (!(annualRate >= 0) || annualRate > 100) return toast('연이율을 % 로 넣어 주세요 (예: 4.5)'), null;
    if (!(months >= 1) || months > 600 || months !== Math.round(months)) return toast('기간을 다시 넣어 주세요 (1개월 ~ 50년)'), null;
    if (grace >= months) return toast('거치 기간은 전체 기간보다 짧아야 해요'), null;
    return { principal, annualRate, months, grace };
  }

  function rowHtml(x) {
    return `<tr${x.grace ? ' class="gr"' : ''}><td>${x.n}${x.grace ? ' <small>거치</small>' : ''}</td><td class="n">${fmt(x.pay)}</td><td class="n">${fmt(x.principal)}</td><td class="n">${fmt(x.interest)}</td><td class="n">${fmt(x.balance)}</td></tr>`;
  }

  function run() {
    const inp = readInput(); if (!inp) return;
    const all = compare(inp);
    const s = all.find((x) => x.method === method);
    last = { inp, s };
    const out = $('#out'); out.classList.remove('hide');
    let big, sub = '';
    if (method === 'principal') { big = won(s.firstPay); sub = `첫 달 ${won(s.firstPay)} → 마지막 달 ${won(s.lastPay)} (매달 조금씩 줄어요)`; }
    else if (method === 'bullet') { big = won(s.rows[0].pay); sub = `매달 이자만 내고, 마지막 달에 원금 ${wonKo(inp.principal)}을 한꺼번에 갚아요`; }
    else { big = won(s.firstPay); sub = '매달 같은 금액 (마지막 달은 끝수 때문에 몇 원 달라요)'; }
    if (s.graceMonths) sub = `거치 ${s.graceMonths}개월 동안은 이자만 매달 ${won(s.gracePay)}<br>` + sub;
    $('#big').textContent = big;
    $('#bigLabel').textContent = `${METHODS[method]} · ${method === 'principal' ? '첫 달 납입금' : '월 납입금'}`;
    $('#sub').innerHTML = sub;
    $('#tInt').textContent = won(s.totalInterest);
    $('#tAll').textContent = won(s.totalPay);
    $('#cmp').innerHTML = all.map((x) => `<tr${x.method === method ? ' class="me"' : ''}><td>${METHODS[x.method]}</td><td class="n">${fmt(x.firstPay)}원${x.method === 'principal' ? '<br><small>→ ' + fmt(x.lastPay) + '원</small>' : ''}${x.method === 'bullet' ? '<br><small>마지막 달 ' + fmt(x.lastPay) + '원</small>' : ''}</td><td class="n">${fmt(x.totalInterest)}원</td></tr>`).join('');
    const cheapest = all.reduce((a, b) => (b.totalInterest < a.totalInterest ? b : a));
    const dearest = all.reduce((a, b) => (b.totalInterest > a.totalInterest ? b : a));
    $('#cmpNote').textContent = cheapest.totalInterest === dearest.totalInterest ? '' : `이자는 ${METHODS[cheapest.method]}이 가장 적고, ${METHODS[dearest.method]}이 가장 많아요 (차이 ${won(dearest.totalInterest - cheapest.totalInterest)}).`;
    renderTable(false);
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderTable(full) {
    const rows = last.s.rows;
    const show = full ? rows : rows.slice(0, 12);
    $('#sch').innerHTML = show.map(rowHtml).join('');
    const more = $('#more');
    more.classList.toggle('hide', full || rows.length <= 12);
    more.textContent = `전체 ${rows.length}회차 보기`;
  }
  $('#more').addEventListener('click', () => renderTable(true));
  $('#go').addEventListener('click', run);
  ['#amt', '#rate', '#term', '#grace'].forEach((id) => $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); }));

  window.EC_SHARE_TEXT = () => {
    if (!last) return '대출 이자 계산기';
    const { inp, s } = last;
    return `대출 ${wonKo(inp.principal)}, 연 ${inp.annualRate}%, ${inp.months}개월, ${METHODS[s.method]} → 월 ${won(s.firstPay)}, 총이자 ${won(s.totalInterest)} (참고용)`;
  };
})();
