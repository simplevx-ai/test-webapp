// 취득세 계산기 (주택 매매) — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 기준: 지방세법 제11조 제1항 제8호(주택 유상거래 1~3%), 제13조의2(다주택 중과 8%·12%), 제151조(지방교육세),
//       농어촌특별세법(전용 85㎡ 초과 주택만). 2026년 지자체 지방세 안내(여수시 2026) 표와 대조.
(function () {
  'use strict';

  const EOK = 1e8;

  // 1~3% 구간 세율(%) — 6억 이하 1%, 9억 초과 3%, 그 사이는 (가액 × 2/3억 − 3) × 1/100,
  // 소수점 이하 다섯째 자리에서 반올림해 넷째 자리까지(% 기준, 예: 7억 → 1.6667%)
  function baseRatePct(price) {
    if (price <= 6 * EOK) return 1;
    if (price > 9 * EOK) return 3;
    const r = (price * 2) / (3 * EOK) - 3;
    return Math.round(r * 10000) / 10000;
  }

  // 세율 정하기. homes: 이번에 사는 집을 넣은 주택 수(1·2·3·4 이상), adjusted: 조정대상지역, temp2: 일시적 2주택
  function rates({ price, homes = 1, adjusted = false, over85 = false, temp2 = false }) {
    const h = Math.max(1, Math.min(4, Math.round(homes)));
    let acq; // 취득세율 %
    if (h === 1 || (h === 2 && (temp2 || !adjusted))) acq = baseRatePct(price);
    else if (h === 2) acq = 8; // 조정 2주택
    else if (h === 3) acq = adjusted ? 12 : 8;
    else acq = 12; // 4주택 이상
    const heavy = acq >= 8;
    // 지방교육세: 1~3% 구간은 취득세율 × 1/2 × 20% (= 취득세율의 10%), 중과는 (4% − 2%) × 20% = 0.4%
    const edu = heavy ? 0.4 : acq * 0.1;
    // 농어촌특별세: 전용 85㎡ 이하는 비과세. 초과면 0.2%, 중과 8% → 0.6%, 12% → 1.0%
    const rural = !over85 ? 0 : acq === 8 ? 0.6 : acq === 12 ? 1.0 : 0.2;
    return { acq, edu, rural, heavy };
  }

  // 10원 미만 버림 (소수 계산 오차를 먼저 지움)
  const floor10 = (x) => Math.floor(Math.round(x * 100) / 100 / 10) * 10;

  function calc(input) {
    const price = Math.round(input.price);
    if (!(price > 0)) return null;
    const r = rates({ ...input, price });
    const acqTax = floor10((price * r.acq) / 100);
    const eduTax = floor10((price * r.edu) / 100);
    const ruralTax = floor10((price * r.rural) / 100);
    const total = acqTax + eduTax + ruralTax;
    return { price, ...r, acqTax, eduTax, ruralTax, total, totalPct: (total / price) * 100 };
  }

  const api = { baseRatePct, rates, calc };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, fmt, moneyInputs, toast } = window.EC;
  moneyInputs();
  let homes = 1, adjusted = false, over85 = false, last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#homes', (v) => { homes = Number(v); $('#tempBox').classList.toggle('hide', homes !== 2); if (last) run(); });
  seg('#adj', (v) => { adjusted = v === '1'; if (last) run(); });
  seg('#area', (v) => { over85 = v === '1'; if (last) run(); });
  $('#temp2').addEventListener('change', () => { if (last) run(); });
  $('#price').addEventListener('input', () => { const v = num($('#price').value); $('#priceKo').textContent = v > 0 ? wonKo(v) : ''; });
  $('#price').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });

  const pct = (x) => fmt(x, 4) + '%';
  function run() {
    const price = num($('#price').value);
    if (!(price > 0)) return toast('집값(취득가액)을 넣어 주세요');
    const r = calc({ price, homes, adjusted, over85, temp2: $('#temp2').checked });
    last = r;
    $('#out').classList.remove('hide');
    $('#big').textContent = won(r.total);
    $('#bigKo').textContent = `${wonKo(r.total)} · 집값의 ${fmt(r.totalPct, 2)}%`;
    $('#rows').innerHTML = [
      ['취득세', r.acq, r.acqTax],
      ['지방교육세', r.edu, r.eduTax],
      ['농어촌특별세', r.rural, r.ruralTax],
    ].map(([n, p, v]) => `<tr><td>${n}</td><td class="n">${pct(p)}</td><td class="n">${won(v)}</td></tr>`).join('') +
      `<tr><td><b>합계</b></td><td class="n"><b>${pct(r.acq + r.edu + r.rural)}</b></td><td class="n"><b>${won(r.total)}</b></td></tr>`;
    const notes = [];
    if (r.heavy) notes.push('다주택 <b>중과세율</b>이 적용됐어요.');
    if (!over85) notes.push('전용 85㎡ 이하라 농어촌특별세는 없어요.');
    if (homes === 2 && $('#temp2').checked) notes.push('일시적 2주택은 1주택 세율(1~3%)로 계산했어요. 기한 안에 예전 집을 팔지 못하면 나중에 중과세율로 추가로 낼 수 있어요.');
    $('#why').innerHTML = notes.map((x) => `<li>${x}</li>`).join('');
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);

  window.EC_SHARE_TEXT = () => last ? `집값 ${wonKo(last.price)} 취득세 등 합계 ${won(last.total)} (취득세 ${pct(last.acq)}, 참고용)` : '취득세 계산기';
})();
