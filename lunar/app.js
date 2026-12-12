// 음력·양력 변환 — 계산은 아래 순수 함수, 화면은 맨 아래.
(function () {
  'use strict';
  const DATA = (typeof LUNAR_DATA !== 'undefined') ? LUNAR_DATA : require('./data.js');

  // ---- 날짜를 '날 번호'로 (1970-01-01 = 0). 시간대와 상관없는 정수 계산 ----
  function dnum(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    const era = Math.floor(y / 400), yoe = y - era * 400;
    const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function civil(n) {
    const z = n + 719468, era = Math.floor(z / 146097), doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9);
    return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d };
  }
  const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const monthLen = (y, m) => [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const validSolar = (y, m, d) => Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) && m >= 1 && m <= 12 && d >= 1 && d <= monthLen(y, m);
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const weekday = (n) => WEEK[((n % 7) + 7 + 4) % 7];

  // ---- 음력 표 풀기 ----
  const YEARS = (function () {
    const p = DATA.first.split('-').map(Number);
    let start = dnum(p[0], p[1], p[2]);
    return DATA.enc.split(',').map((s, i) => {
      const v = parseInt(s, 36), leap = Math.floor(v / 8192), bits = v % 8192;
      const n = leap ? 13 : 12, months = [];
      for (let k = 0, mo = 0; k < n; k++) {
        const isLeap = leap && k === leap; // 윤달은 같은 번호 평달 바로 뒤
        if (!isLeap) mo++;
        const len = 29 + ((bits >> k) & 1);
        months.push({ m: mo, leap: !!isLeap, len, start });
        start += len;
      }
      return { y: DATA.firstYear + i, leap, months, start: months[0].start, end: start - 1 };
    });
  })();
  const FIRST_YEAR = YEARS[0].y, LAST_YEAR = YEARS[YEARS.length - 1].y;
  const RANGE = { solarFrom: civil(YEARS[0].start), solarTo: civil(YEARS[YEARS.length - 1].end), lunarFrom: FIRST_YEAR, lunarTo: LAST_YEAR };

  // 양력 → 음력. 범위 밖이면 null
  function solarToLunar(y, m, d) {
    if (!validSolar(y, m, d)) return null;
    const n = dnum(y, m, d);
    if (n < YEARS[0].start || n > YEARS[YEARS.length - 1].end) return null;
    let lo = 0, hi = YEARS.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (YEARS[mid].start <= n) lo = mid; else hi = mid - 1; }
    const Y = YEARS[lo];
    for (let i = Y.months.length - 1; i >= 0; i--) {
      const mo = Y.months[i];
      if (mo.start <= n) return { y: Y.y, m: mo.m, d: n - mo.start + 1, leap: mo.leap, monthLen: mo.len };
    }
    return null;
  }
  // 음력 → 양력. 잘못된 날이면 {error}
  function lunarToSolar(ly, lm, ld, leap) {
    leap = !!leap;
    const Y = YEARS[ly - FIRST_YEAR];
    if (!Y) return { error: `${FIRST_YEAR}~${LAST_YEAR}년 음력만 바꿀 수 있어요.` };
    const mo = Y.months.find((x) => x.m === lm && x.leap === leap);
    if (!mo) return { error: leap ? `음력 ${ly}년에는 윤${lm}월이 없어요.${Y.leap ? ` (이 해 윤달은 윤${Y.leap}월)` : ' (이 해는 윤달이 없어요)'}` : '달을 다시 확인해 주세요.' };
    if (!Number.isInteger(ld) || ld < 1 || ld > mo.len) return { error: `음력 ${ly}년 ${leap ? '윤' : ''}${lm}월은 ${mo.len}일까지예요.` };
    const c = civil(mo.start + ld - 1);
    return { y: c.y, m: c.m, d: c.d };
  }
  function leapMonthOf(ly) { const Y = YEARS[ly - FIRST_YEAR]; return Y ? Y.leap : 0; }
  function monthLenLunar(ly, lm, leap) { const Y = YEARS[ly - FIRST_YEAR]; if (!Y) return 0; const mo = Y.months.find((x) => x.m === lm && x.leap === !!leap); return mo ? mo.len : 0; }

  // 간지(세차)와 띠: 음력 해 기준. 1984년 = 갑자년
  const STEM = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const STEM_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCH = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const BRANCH_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  function ganji(ly) {
    const s = (((ly - 4) % 10) + 10) % 10, b = (((ly - 4) % 12) + 12) % 12;
    return { ko: STEM[s] + BRANCH[b], hanja: STEM_H[s] + BRANCH_H[b], animal: ANIMAL[b] };
  }

  // 음력 생일(월·일·윤달)을 어느 해 양력 날짜로. 없는 날은 흔히 쓰는 방식으로 바꿔 알려 줌.
  function lunarBirthdayIn(year, lm, ld, leap) {
    let useLeap = !!leap, day = ld, note = '';
    const Y = YEARS[year - FIRST_YEAR];
    if (!Y) return { error: '범위 밖' };
    if (useLeap && Y.leap !== lm) { useLeap = false; note = `${year}년에는 윤${lm}월이 없어 평달 ${lm}월로 계산했어요. `; }
    const len = monthLenLunar(year, lm, useLeap);
    if (day > len) { note += `${year}년 음력 ${useLeap ? '윤' : ''}${lm}월은 ${len}일까지라 ${len}일로 계산했어요. `; day = len; }
    const r = lunarToSolar(year, lm, day, useLeap);
    return { ...r, lunar: { y: year, m: lm, d: day, leap: useLeap }, note: note.trim() };
  }

  const pad = (n) => String(n).padStart(2, '0');
  const fmtSolar = (s) => `${s.y}년 ${s.m}월 ${s.d}일 (${weekday(dnum(s.y, s.m, s.d))})`;
  const fmtLunar = (l) => `음력 ${l.y}년 ${l.leap ? '윤' : ''}${l.m}월 ${l.d}일`;

  const API = { dnum, civil, weekday, validSolar, solarToLunar, lunarToSolar, leapMonthOf, monthLenLunar, ganji, lunarBirthdayIn, fmtSolar, fmtLunar, RANGE, YEARS };
  if (typeof module !== 'undefined') module.exports = API;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.LUNAR = API;
  // 다른 계산기(날짜·나이)도 이 파일로 음력을 쓰므로, 화면 코드는 음력 페이지에서만 실행
  if (document.body && document.body.dataset.tool !== 'lunar') return;

  // ================= 화면 =================
  const $ = (s) => document.querySelector(s);
  const todayParts = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };
  let lastShare = '';
  window.EC_SHARE_TEXT = () => lastShare || '음력·양력 변환 (1900~2100년, 윤달 포함)';

  function readInt(id) { const v = parseInt(String($(id).value).replace(/[^\d]/g, ''), 10); return Number.isFinite(v) ? v : NaN; }
  function showTab(name) {
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
    document.querySelectorAll('[data-pane]').forEach((p) => p.classList.toggle('hide', p.dataset.pane !== name));
  }
  function fillLunarMonths() {
    const y = readInt('#ly'), lm = $('#lm');
    const leap = leapMonthOf(y);
    $('#leapWrap').classList.toggle('hide', !leap);
    $('#leapInfo').textContent = leap ? `이 해에는 윤${leap}월이 있어요.` : '';
    if (!leap) $('#lleap').checked = false;
    lm.dataset.leap = leap;
  }

  function s2l() {
    const y = readInt('#sy'), m = readInt('#sm'), d = readInt('#sd');
    const out = $('#out1');
    out.classList.remove('hide');
    if (!validSolar(y, m, d)) { $('#big1').textContent = '날짜를 다시 확인해 주세요'; $('#sub1').textContent = ''; return; }
    const r = solarToLunar(y, m, d);
    if (!r) { $('#big1').textContent = '1900년 1월 31일 ~ 2101년 1월 28일만 돼요'; $('#sub1').textContent = ''; return; }
    const g = ganji(r.y);
    $('#big1').textContent = fmtLunar(r);
    $('#sub1').innerHTML = `${r.leap ? '<b>윤달</b>이에요. ' : '평달이에요. '}이 달은 ${r.monthLen}일까지 있어요.<br>음력 해: <b>${g.ko}년(${g.hanja}年) · ${g.animal}띠 해</b><br>양력: ${fmtSolar({ y, m, d })}` + (y > 2050 ? '<br><span class="hint">2051년 이후는 천문 계산값이에요(공식 발표 전).</span>' : '') + (y < 1912 ? '<br><span class="hint">1911년 이전은 당시 역서 날짜 기준이에요.</span>' : '');
    lastShare = `양력 ${y}년 ${m}월 ${d}일 = ${fmtLunar(r)} (${g.ko}년)`;
  }
  function l2s() {
    const y = readInt('#ly'), m = readInt('#lm'), d = readInt('#ld'), leap = $('#lleap').checked;
    const out = $('#out2'); out.classList.remove('hide');
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) { $('#big2').textContent = '년·월·일을 넣어 주세요'; $('#sub2').textContent = ''; return; }
    const r = lunarToSolar(y, m, d, leap);
    if (r.error) { $('#big2').textContent = '바꿀 수 없어요'; $('#sub2').textContent = r.error; return; }
    const g = ganji(y);
    $('#big2').textContent = fmtSolar(r);
    $('#sub2').innerHTML = `${fmtLunar({ y, m, d, leap })} (${g.ko}년 · ${g.animal}띠 해)` + (y > 2050 ? '<br><span class="hint">2051년 이후는 천문 계산값이에요(공식 발표 전).</span>' : '');
    lastShare = `${fmtLunar({ y, m, d, leap })} = 양력 ${fmtSolar(r)}`;
  }
  function bday() {
    const m = readInt('#bm'), d = readInt('#bd'), leap = $('#bleap').checked;
    const out = $('#out3'); out.classList.remove('hide');
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 30)) { $('#big3').textContent = '음력 월(1~12)과 일(1~30)을 넣어 주세요'; $('#sub3').innerHTML = ''; return; }
    const t = todayParts(), tn = dnum(t.y, t.m, t.d);
    const rows = [t.y, t.y + 1, t.y + 2].map((Y) => {
      const r = lunarBirthdayIn(Y, m, d, leap);
      if (r.error) return '';
      const n = dnum(r.y, r.m, r.d) - tn;
      const dd = n > 0 ? `D-${n}` : n === 0 ? '오늘!' : '지났어요';
      return `<tr><td>${Y}년</td><td>${fmtSolar(r)}</td><td class="n">${dd}</td></tr>` + (r.note ? `<tr><td colspan="3" class="hint">${r.note}</td></tr>` : '');
    }).join('');
    let first = null;
    for (const Y of [t.y, t.y + 1, t.y + 2]) { const r = lunarBirthdayIn(Y, m, d, leap); if (!r.error && dnum(r.y, r.m, r.d) >= tn) { first = r; break; } }
    $('#big3').textContent = `다음 생일: ${first ? fmtSolar(first) : '-'}`;
    $('#sub3').innerHTML = `<table class="t"><tr><th>해</th><th>양력 날짜</th><th class="n">남은 날</th></tr>${rows}</table>`;
    lastShare = `음력 ${leap ? '윤' : ''}${m}월 ${d}일 생일 → 다음 생일 양력 ${first ? fmtSolar(first) : '-'}`;
  }

  function init() {
    const t = todayParts();
    $('#sy').value = t.y; $('#sm').value = t.m; $('#sd').value = t.d;
    const tl = solarToLunar(t.y, t.m, t.d);
    if (tl) { $('#ly').value = tl.y; $('#lm').value = tl.m; $('#ld').value = tl.d; const g = ganji(tl.y); $('#todayLunar').textContent = `오늘은 ${fmtLunar(tl)} (${g.ko}년 · ${g.animal}띠 해)예요.`; }
    fillLunarMonths();
    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
    $('#ly').addEventListener('input', fillLunarMonths);
    $('#go1').addEventListener('click', s2l);
    $('#go2').addEventListener('click', l2s);
    $('#go3').addEventListener('click', bday);
    document.querySelectorAll('input').forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const pane = el.closest('[data-pane]'); const b = pane && pane.querySelector('.btn'); if (b) b.click(); } }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
