// 기초대사량·BMI 계산기 — 계산은 아래 순수 함수, 화면은 맨 아래. 참고용이며 의료 상담을 대신하지 않음.
(function () {
  'use strict';

  const round1 = (x) => Math.round((x + 1e-9) * 10) / 10;
  const bmi = (w, hCm) => w / ((hCm / 100) * (hCm / 100));

  // 대한비만학회 성인 체질량지수 구간 (소수 첫째 자리로 반올림한 값으로 나눔)
  const BMI_BANDS = [
    { max: 18.5, name: '저체중', color: '#0ea5e9' },
    { max: 23, name: '정상', color: '#16a34a' },
    { max: 25, name: '비만 전단계', color: '#ca8a04' },
    { max: 30, name: '1단계 비만', color: '#ea580c' },
    { max: 35, name: '2단계 비만', color: '#dc2626' },
    { max: Infinity, name: '3단계 비만', color: '#991b1b' },
  ];
  function bmiBand(b) { const v = round1(b); return BMI_BANDS.find((x) => v < x.max); }

  // 미플린-세인트 지어(1990): 남 10W + 6.25H − 5A + 5, 여 … − 161
  function mifflin(sex, w, h, age) { return 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161); }
  // 해리스-베네딕트 수정식(Roza·Shizgal 1984)
  function harrisRevised(sex, w, h, age) {
    return sex === 'm' ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * age : 447.593 + 9.247 * w + 3.098 * h - 4.330 * age;
  }
  // 흔히 쓰는 활동 계수 (참고값, 공식 기준 아님)
  const ACTIVITY = [
    { f: 1.2, name: '거의 안 움직여요', hint: '앉아서 일하고 운동 거의 안 함' },
    { f: 1.375, name: '가볍게 움직여요', hint: '가벼운 운동 주 1~3일' },
    { f: 1.55, name: '보통으로 움직여요', hint: '운동 주 3~5일' },
    { f: 1.725, name: '많이 움직여요', hint: '운동 주 6~7일' },
    { f: 1.9, name: '아주 많이 움직여요', hint: '몸 쓰는 일 + 운동' },
  ];
  // 정상 BMI(18.5~22.9) 체중 범위
  const normalRange = (hCm) => { const m2 = (hCm / 100) ** 2; return { lo: round1(18.5 * m2), hi: round1(22.9 * m2) }; };
  // 흔히 쓰는 표준체중 계산 (남 키² × 22, 여 키² × 21) — 공식 출처 확인 필요
  const standardWeight = (sex, hCm) => round1((hCm / 100) ** 2 * (sex === 'm' ? 22 : 21));
  // 대한비만학회 복부비만 허리둘레 기준
  const waistOver = (sex, cm) => cm >= (sex === 'm' ? 90 : 85);

  function calc(inp) {
    const { sex, age, h, w } = inp;
    if (!(sex === 'm' || sex === 'f')) return { error: '성별을 골라 주세요.' };
    if (!(h >= 100 && h <= 250)) return { error: '키는 100~250cm로 넣어 주세요.' };
    if (!(w >= 20 && w <= 300)) return { error: '몸무게는 20~300kg으로 넣어 주세요.' };
    if (!(age >= 1 && age <= 120)) return { error: '나이를 넣어 주세요.' };
    const b = bmi(w, h);
    const ms = mifflin(sex, w, h, age), hb = harrisRevised(sex, w, h, age);
    return {
      bmi: round1(b), band: bmiBand(b), adult: age >= 19,
      mifflin: Math.round(ms), harris: Math.round(hb),
      tdee: ACTIVITY.map((a) => ({ ...a, kcal: Math.round(ms * a.f) })),
      normal: normalRange(h), standard: standardWeight(sex, h),
      waist: inp.waist > 0 ? { cm: inp.waist, over: waistOver(sex, inp.waist) } : null,
    };
  }

  const API = { bmi, bmiBand, BMI_BANDS, mifflin, harrisRevised, ACTIVITY, normalRange, standardWeight, waistOver, calc, round1 };
  if (typeof module !== 'undefined') module.exports = API;
  if (typeof document === 'undefined') return;

  // ================= 화면 =================
  const $ = (s) => document.querySelector(s);
  const numv = (id) => { const v = parseFloat(String($(id).value).replace(/,/g, '')); return Number.isFinite(v) ? v : NaN; };
  let sex = '', act = 1, shareText = '';
  window.EC_SHARE_TEXT = () => shareText || '기초대사량·BMI 계산기';

  function run() {
    const r = calc({ sex, age: numv('#age'), h: numv('#h'), w: numv('#w'), waist: numv('#waist') });
    const out = $('#out'); out.classList.remove('hide');
    if (r.error) { out.innerHTML = `<div class="big">${r.error}</div>`; return; }
    const pos = Math.min(100, Math.max(0, ((r.bmi - 15) / (40 - 15)) * 100));
    const a = r.tdee[act];
    out.innerHTML = `<div class="label">체질량지수(BMI)</div>
      <div class="big">${r.bmi.toFixed(1)} <span class="band" style="background:${r.band.color}">${r.band.name}</span></div>
      <div class="scale" aria-hidden="true"><i style="left:${pos}%"></i></div>
      <div class="scalelabel"><span>18.5</span><span>23</span><span>25</span><span>30</span><span>35</span></div>
      ${r.adult ? '' : '<div class="note">이 구간은 어른(만 19세 이상) 기준이에요. 어린이·청소년은 성장도표로 따로 봐야 해요.</div>'}
      ${r.waist ? `<div style="margin-top:8px">허리둘레 ${r.waist.cm}cm: 복부비만 기준(${sex === 'm' ? '남 90' : '여 85'}cm) ${r.waist.over ? '<b>이상</b>이에요' : '미만이에요'}</div>` : ''}
      <hr style="border:none;border-top:1px solid #c7d7fe;margin:14px 0">
      <div class="label">기초대사량 (미플린-세인트 지어 식)</div>
      <div class="big">${r.mifflin.toLocaleString('ko-KR')} kcal</div>
      <div class="hint">해리스-베네딕트 수정식으로는 ${r.harris.toLocaleString('ko-KR')} kcal</div>
      <div class="label" style="margin-top:12px">하루 활동대사량 (${a.name})</div>
      <div class="big" style="font-size:26px">약 ${a.kcal.toLocaleString('ko-KR')} kcal</div>
      <table class="t">${r.tdee.map((x, i) => `<tr${i === act ? ' style="font-weight:800"' : ''}><td>${x.name} <span class="hint">×${x.f}</span></td><td class="n">${x.kcal.toLocaleString('ko-KR')} kcal</td></tr>`).join('')}</table>
      <table class="t" style="margin-top:10px">
        <tr><td>정상 BMI(18.5~22.9) 체중</td><td class="n">${r.normal.lo} ~ ${r.normal.hi} kg</td></tr>
        <tr><td>표준체중 <span class="hint">(흔한 계산법, 확인 필요)</span></td><td class="n">${r.standard} kg</td></tr>
      </table>
      <div class="note">참고용 계산이에요. 의료 상담을 대신하지 않아요. 근육이 많거나 임신 중이면 숫자가 맞지 않을 수 있어요.</div>`;
    shareText = `BMI ${r.bmi.toFixed(1)}(${r.band.name}), 기초대사량 약 ${r.mifflin.toLocaleString('ko-KR')}kcal, 하루 활동대사량 약 ${a.kcal.toLocaleString('ko-KR')}kcal`;
  }
  function init() {
    document.querySelectorAll('[data-sex]').forEach((b) => b.addEventListener('click', () => {
      sex = b.dataset.sex; document.querySelectorAll('[data-sex]').forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('#acts').innerHTML = ACTIVITY.map((a, i) => `<option value="${i}"${i === act ? ' selected' : ''}>${a.name} — ${a.hint}</option>`).join('');
    $('#acts').addEventListener('change', (e) => { act = +e.target.value; if (!$('#out').classList.contains('hide')) run(); });
    $('#go').addEventListener('click', run);
    document.querySelectorAll('input').forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
