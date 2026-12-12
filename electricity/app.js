// 전기요금 계산기 (주택용 저압) — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
// 기준: 한국전력 주택용 전력(저압) 요금표(2023.5.16 이후 단가, 2026년 4분기까지 동결),
//       기후환경요금 9.0원/kWh, 연료비조정요금 +5원/kWh(2026년 4분기), 부가세 10%, 전력산업기반기금 2.7%(2025.7.1~)
(function () {
  'use strict';

  const RATE = {
    base: [910, 1600, 7300], // 기본요금 (원/호) — 사용량이 속한 구간 하나만
    energy: [120.0, 214.6, 307.3], // 전력량요금 (원/kWh) — 구간마다 나눠 붙음
    superUser: 736.2, // 하계(7·8월)·동계(12·1·2월) 1,000kWh 넘는 부분
    climate: 9.0, // 기후환경요금 원/kWh
    fuel: 5.0, // 연료비조정요금 원/kWh (2026년 4분기)
    vat: 0.1,
    fund: 0.027, // 전력산업기반기금
  };
  // 구간 경계 (kWh): 하계 7~8월 300/450, 그 밖 200/400
  const TIERS = { summer: [300, 450], winter: [200, 400], other: [200, 400] };

  function seasonOfMonth(m) {
    if (m === 7 || m === 8) return 'summer';
    if (m === 12 || m === 1 || m === 2) return 'winter';
    return 'other';
  }

  // kwh: 한 달 사용량, season: summer | winter | other
  function bill(kwh, season = 'other', R = RATE) {
    const k = Math.max(0, Math.round(kwh));
    const [t1, t2] = TIERS[season] || TIERS.other;
    const tier = k <= t1 ? 1 : k <= t2 ? 2 : 3;
    const base = R.base[tier - 1];
    const u1 = Math.min(k, t1);
    const u2 = Math.max(0, Math.min(k, t2) - t1);
    let u3 = Math.max(0, k - t2);
    let uSuper = 0;
    if (season !== 'other' && k > 1000) { uSuper = k - 1000; u3 -= uSuper; }
    const parts = [
      { from: 1, to: t1, kwh: u1, rate: R.energy[0] },
      { from: t1 + 1, to: t2, kwh: u2, rate: R.energy[1] },
      { from: t2 + 1, to: season !== 'other' ? 1000 : null, kwh: u3, rate: R.energy[2] },
    ];
    if (uSuper) parts.push({ from: 1001, to: null, kwh: uSuper, rate: R.superUser });
    const energy = Math.floor(parts.reduce((s, p) => s + p.kwh * p.rate, 0) + 1e-9); // 원 미만 버림
    const climate = Math.floor(k * R.climate + 1e-9);
    const fuel = Math.floor(k * R.fuel + 1e-9);
    const subtotal = base + energy + climate + fuel; // 전기요금계
    const vat = Math.round(subtotal * R.vat); // 원 미만 4사5입
    const fund = Math.floor((subtotal * R.fund) / 10 + 1e-9) * 10; // 10원 미만 버림
    const total = Math.floor((subtotal + vat + fund) / 10) * 10; // 10원 미만 버림
    return { kwh: k, season, tier, base, parts, energy, climate, fuel, subtotal, vat, fund, total };
  }

  const api = { RATE, TIERS, seasonOfMonth, bill };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, num, won, fmt, toast } = window.EC;
  let season = seasonOfMonth(new Date().getMonth() + 1), last = null;

  function setSeason(v) {
    season = v;
    [...$('#season').children].forEach((x) => x.classList.toggle('on', x.dataset.v === v));
  }
  setSeason(season);
  $('#season').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; setSeason(b.dataset.v); if (last) run(); });
  document.querySelectorAll('[data-kwh]').forEach((b) => b.addEventListener('click', () => { $('#kwh').value = b.dataset.kwh; run(); }));
  $('#kwh').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });

  const NAME = { summer: '여름(7·8월)', winter: '겨울(12·1·2월)', other: '봄·가을(그 밖의 달)' };
  function run() {
    const k = num($('#kwh').value);
    if (!(k >= 0) || $('#kwh').value === '') return toast('한 달 사용량(kWh)을 넣어 주세요');
    if (k > 100000) return toast('사용량을 다시 확인해 주세요');
    const b = bill(k, season);
    last = b;
    $('#out').classList.remove('hide');
    $('#big').textContent = won(b.total);
    $('#bigSub').textContent = `${NAME[season]} · ${fmt(b.kwh)}kWh · 누진 ${b.tier}단계`;
    const pr = b.parts.filter((p) => p.kwh > 0).map((p) => `<tr><td class="ind">${fmt(p.from)}~${p.to ? fmt(p.to) : ''}kWh: ${fmt(p.kwh)} × ${fmt(p.rate, 1)}원</td><td class="n">${fmt(Math.floor(p.kwh * p.rate + 1e-9))}원</td></tr>`).join('');
    $('#rows').innerHTML =
      `<tr><td>기본요금 (${b.tier}단계)</td><td class="n">${won(b.base)}</td></tr>` +
      `<tr><td>전력량요금</td><td class="n">${won(b.energy)}</td></tr>` + pr +
      `<tr><td>기후환경요금 (${fmt(b.kwh)} × 9원)</td><td class="n">${won(b.climate)}</td></tr>` +
      `<tr><td>연료비조정요금 (${fmt(b.kwh)} × 5원)</td><td class="n">${won(b.fuel)}</td></tr>` +
      `<tr><td><b>전기요금계</b></td><td class="n"><b>${won(b.subtotal)}</b></td></tr>` +
      `<tr><td>부가가치세 10%</td><td class="n">${won(b.vat)}</td></tr>` +
      `<tr><td>전력산업기반기금 2.7%</td><td class="n">${won(b.fund)}</td></tr>` +
      `<tr><td><b>청구금액</b> (10원 미만 버림)</td><td class="n"><b>${won(b.total)}</b></td></tr>`;
    // 다음 단계까지 남은 양
    const [t1, t2] = TIERS[season];
    $('#tip').textContent = b.tier === 1 ? `${fmt(t1 - b.kwh)}kWh 더 쓰면 2단계로 올라가요.` : b.tier === 2 ? `${fmt(t2 - b.kwh)}kWh 더 쓰면 3단계(가장 비싼 단가)로 올라가요.` : `3단계예요. 이 달은 ${fmt(t2)}kWh 넘는 부분에 가장 비싼 단가가 붙었어요.`;
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#go').addEventListener('click', run);

  window.EC_SHARE_TEXT = () => last ? `전기요금(주택용 저압, ${NAME[last.season]}) ${fmt(last.kwh)}kWh → 약 ${won(last.total)} (참고용)` : '전기요금 계산기';
})();
