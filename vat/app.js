// 부가세 계산기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 근거: 부가가치세법 제30조(세율 10퍼센트), 제61조·시행령 제109조(간이과세 기준 1억4백만원), 제69조(납부의무 면제 4,800만원).
(function () {
  'use strict';

  // 1원 미만 끝수: 'floor' 버림(기본) 또는 'round' 반올림. 세액에만 적용하고, 나머지는 빼서 맞춘다.
  const cut = (x, how) => (how === 'round' ? Math.round(x) : Math.floor(x));

  // 공급가액 → 부가세·합계
  function fromSupply(supply, how = 'floor') {
    if (!(supply >= 0)) return null;
    const s = Math.round(supply);
    const vat = cut(s / 10, how);
    return { supply: s, vat, total: s + vat };
  }
  // 합계(부가세 포함) → 공급가액·부가세
  function fromTotal(total, how = 'floor') {
    if (!(total >= 0)) return null;
    const t = Math.round(total);
    const vat = cut(t / 11, how); // 합계 × 10/110
    return { supply: t - vat, vat, total: t };
  }

  const api = { fromSupply, fromTotal };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, wonKo, moneyInputs, toast, copy } = window.EC;
  moneyInputs();
  let dir = 'supply', how = 'floor', last = null;

  function seg(id, cb) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      [...$(id).children].forEach((x) => x.classList.toggle('on', x === b));
      cb(b.dataset.v);
    });
  }
  seg('#dir', (v) => {
    dir = v;
    $('#amtLabel').textContent = v === 'supply' ? '공급가액 (부가세 빼기 전 금액)' : '합계 금액 (부가세 포함)';
    if (last) run(true);
  });
  seg('#how', (v) => { how = v; if (last) run(true); });
  $('#amt').addEventListener('input', () => { const v = num($('#amt').value); $('#amtKo').textContent = v > 0 ? wonKo(v) : ''; if (last) run(true); });

  function run(quiet) {
    const v = num($('#amt').value);
    if (!(v >= 0) || $('#amt').value === '') { if (!quiet) { toast('금액을 넣어 주세요'); $('#amt').focus(); } return; }
    const r = dir === 'supply' ? fromSupply(v, how) : fromTotal(v, how);
    last = r;
    $('#big').textContent = won(dir === 'supply' ? r.total : r.supply);
    $('#bigLabel').textContent = dir === 'supply' ? '합계 (부가세 포함)' : '공급가액 (부가세 뺀 금액)';
    $('#detail').innerHTML = `
      <tr><td>공급가액</td><td class="n">${won(r.supply)}</td></tr>
      <tr><td>부가세 (10%)</td><td class="n">${won(r.vat)}</td></tr>
      <tr class="sum"><td>합계</td><td class="n">${won(r.total)}</td></tr>`;
    $('#out').classList.remove('hide');
    if (!quiet) $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', () => run(false));
  $('#amt').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(false); });
  $('#copyBtn').addEventListener('click', () => { if (last) copy(`공급가액 ${won(last.supply)} / 부가세 ${won(last.vat)} / 합계 ${won(last.total)}`); });

  window.EC_SHARE_TEXT = () => last ? `공급가액 ${won(last.supply)} + 부가세 ${won(last.vat)} = 합계 ${won(last.total)}` : '부가세 계산기';
})();
