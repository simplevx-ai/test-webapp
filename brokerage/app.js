// 중개수수료(중개보수) 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 기준: 공인중개사법 시행규칙 제20조, 서울특별시·경기도 주택 중개보수 조례 요율표 (주택 2021.12.30 시행, 오피스텔·그 밖 2015.1.6 시행)
(function () {
  'use strict';

  const EOK = 1e8, MAN = 1e4;
  // 주택 상한요율표: [이 금액 미만까지, 요율, 한도액(없으면 null)]
  const HOUSE = {
    sale: [
      [5000 * MAN, 0.006, 250000],
      [2 * EOK, 0.005, 800000],
      [9 * EOK, 0.004, null],
      [12 * EOK, 0.005, null],
      [15 * EOK, 0.006, null],
      [Infinity, 0.007, null],
    ],
    lease: [
      [5000 * MAN, 0.005, 200000],
      [1 * EOK, 0.004, 300000],
      [6 * EOK, 0.003, null],
      [12 * EOK, 0.004, null],
      [15 * EOK, 0.005, null],
      [Infinity, 0.006, null],
    ],
  };
  // 오피스텔: 전용 85㎡ 이하 + 전용 부엌·수세식 화장실·목욕시설 모두 갖춤 → 매매 0.5%, 임대 0.4%. 그 밖 0.9%
  const OFFICETEL = { sale: 0.005, lease: 0.004, other: 0.009 };
  const OTHER = 0.009; // 토지·상가 등 주택 외: 0.9% 이내 협의

  // 거래금액. deal: 'sale' | 'jeonse' | 'monthly'
  // 월세: 보증금 + 월세 × 100. 그 합이 5천만 원 미만이면 보증금 + 월세 × 70.
  function dealAmount({ deal, price = 0, deposit = 0, rent = 0 }) {
    if (deal === 'sale') return { amount: price, rule: '' };
    if (deal === 'jeonse') return { amount: deposit, rule: '' };
    const a100 = deposit + rent * 100;
    if (a100 >= 5000 * MAN) return { amount: a100, rule: 'x100' };
    return { amount: deposit + rent * 70, rule: 'x70' };
  }

  // 상한 중개보수. prop: 'house' | 'officetel' | 'other', officetelOk: 85㎡ 이하·설비 갖춤 여부
  function brokerFee({ prop = 'house', deal, amount, officetelOk = true }) {
    if (!(amount > 0)) return null;
    const kind = deal === 'sale' ? 'sale' : 'lease';
    let rate, cap = null;
    if (prop === 'house') {
      const row = HOUSE[kind].find((r) => amount < r[0]);
      rate = row[1]; cap = row[2];
    } else if (prop === 'officetel') {
      rate = officetelOk ? OFFICETEL[kind] : OFFICETEL.other;
    } else rate = OTHER;
    const raw = Math.floor(amount * rate);
    const fee = cap !== null ? Math.min(raw, cap) : raw;
    const vat = Math.round(fee * 0.1);
    return { rate, cap, raw, fee, capped: cap !== null && raw > cap, vat, total: fee + vat };
  }

  function calc(input) {
    const d = dealAmount(input);
    const f = brokerFee({ ...input, amount: d.amount });
    return f ? { ...d, ...f } : null;
  }

  const api = { HOUSE, OFFICETEL, OTHER, dealAmount, brokerFee, calc };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, fmt, moneyInputs, toast } = window.EC;
  moneyInputs();
  let deal = 'sale', prop = 'house', last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  function layout() {
    $('#boxPrice').classList.toggle('hide', deal !== 'sale');
    $('#boxDeposit').classList.toggle('hide', deal === 'sale');
    $('#boxRent').classList.toggle('hide', deal !== 'monthly');
    $('#depLabel').textContent = deal === 'jeonse' ? '전세 보증금' : '보증금';
    $('#boxOt').classList.toggle('hide', prop !== 'officetel');
  }
  seg('#deal', (v) => { deal = v; layout(); if (last) run(); });
  seg('#prop', (v) => { prop = v; layout(); if (last) run(); });
  ['#price', '#deposit', '#rent'].forEach((id) => {
    $(id).addEventListener('input', () => { const v = num($(id).value); $(id + 'Ko').textContent = v > 0 ? wonKo(v) : ''; });
    $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  });
  $('#otOk').addEventListener('change', () => { if (last) run(); });

  const pct = (r) => fmt(r * 100, 2) + '%';
  function run() {
    const price = num($('#price').value) || 0, deposit = num($('#deposit').value) || 0, rent = num($('#rent').value) || 0;
    if (deal === 'sale' && !(price > 0)) return toast('매매 가격을 넣어 주세요');
    if (deal === 'jeonse' && !(deposit > 0)) return toast('전세 보증금을 넣어 주세요');
    if (deal === 'monthly' && !(rent > 0)) return toast('월세를 넣어 주세요');
    const r = calc({ deal, prop, price, deposit, rent, officetelOk: $('#otOk').checked });
    if (!r) return toast('금액을 다시 확인해 주세요');
    last = r;
    $('#out').classList.remove('hide');
    $('#big').textContent = won(r.fee);
    $('#vat').textContent = won(r.vat);
    $('#total').textContent = won(r.total);
    const lines = [];
    if (deal === 'monthly') {
      lines.push(r.rule === 'x100'
        ? `거래금액 = 보증금 ${wonKo(deposit)} + 월세 ${wonKo(rent)} × 100 = <b>${wonKo(r.amount)}</b>`
        : `보증금 + 월세 × 100 이 5천만 원 미만이라 <b>× 70</b> 적용: ${wonKo(deposit)} + ${wonKo(rent)} × 70 = <b>${wonKo(r.amount)}</b>`);
    } else lines.push(`거래금액 <b>${wonKo(r.amount)}</b>`);
    lines.push(`상한요율 <b>${pct(r.rate)}</b>${r.cap !== null ? ` · 한도액 ${wonKo(r.cap)}` : ''}`);
    lines.push(`${wonKo(r.amount)} × ${pct(r.rate)} = ${won(r.raw)}${r.capped ? ` → 한도액 때문에 <b>${won(r.fee)}</b>` : ''}`);
    $('#how').innerHTML = lines.map((x) => `<li>${x}</li>`).join('');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);
  layout();

  window.EC_SHARE_TEXT = () => last ? `중개수수료(상한): ${won(last.fee)} + 부가세 ${won(last.vat)} = ${won(last.total)} (거래금액 ${wonKo(last.amount)}, 요율 ${pct(last.rate)}, 참고용)` : '중개수수료 계산기';
})();
