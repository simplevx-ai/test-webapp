// 만 나이 계산기 — 계산은 아래 순수 함수(날 번호 정수 계산), 화면은 맨 아래.
(function () {
  'use strict';

  function dnum(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    const era = Math.floor(y / 400), yoe = y - era * 400;
    const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const monthLen = (y, m) => [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const valid = (c) => c && Number.isInteger(c.y) && Number.isInteger(c.m) && Number.isInteger(c.d) && c.m >= 1 && c.m <= 12 && c.d >= 1 && c.d <= monthLen(c.y, c.m);
  const toN = (c) => dnum(c.y, c.m, c.d);
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const weekday = (c) => WEEK[((toN(c) % 7) + 7 + 4) % 7];
  const fmt = (c) => `${c.y}년 ${c.m}월 ${c.d}일 (${weekday(c)})`;
  const ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const animalOf = (year) => ANIMAL[(((year - 4) % 12) + 12) % 12];

  // 만 나이: 생일(같은 월·일)이 지나야 한 살 더함. 2월 29일생은 평년에 3월 1일부터 한 살 더함(민법 기간 계산).
  function manAge(b, ref) {
    let a = ref.y - b.y;
    if (ref.m < b.m || (ref.m === b.m && ref.d < b.d)) a--;
    return a;
  }
  const yeonAge = (b, ref) => ref.y - b.y;      // 연 나이: 올해 - 태어난 해
  const countAge = (b, ref) => ref.y - b.y + 1; // 세는 나이: 태어나면 1살, 1월 1일마다 +1

  // 다음 생일. 2월 29일생은 평년에 2월 28일로 보여 줌.
  function nextBirthday(b, ref) {
    const on = (Y) => ({ y: Y, m: b.m, d: Math.min(b.d, monthLen(Y, b.m)) });
    let c = on(ref.y);
    if (toN(c) < toN(ref)) c = on(ref.y + 1);
    return { date: c, n: toN(c) - toN(ref), turns: c.y - b.y };
  }

  // 학년: 초·중등교육법 제13조 — 6세가 된 날이 속하는 해의 다음 해 3월 1일 입학 → 태어난 해 + 7년 3월 입학.
  // 학년도는 3월 1일에 바뀜. 조기입학·입학유예는 따지지 않음.
  function schoolGrade(b, ref) {
    const entry = b.y + 7;
    const schoolYear = ref.m >= 3 ? ref.y : ref.y - 1;
    const n = schoolYear - entry + 1;
    if (n <= 0) return { stage: 'before', n, entryYear: entry, text: `초등학교 입학 전 (${entry}년 3월 입학 대상)` };
    if (n <= 6) return { stage: 'elem', n, entryYear: entry, text: `초등학교 ${n}학년` };
    if (n <= 9) return { stage: 'middle', n, entryYear: entry, text: `중학교 ${n - 6}학년` };
    if (n <= 12) return { stage: 'high', n, entryYear: entry, text: `고등학교 ${n - 9}학년` };
    return { stage: 'after', n, entryYear: entry, text: `고등학교 졸업 나이 (${entry + 12}년 2월 졸업 대상)` };
  }

  // 출생연도별 나이 표 (기준 해 Y)
  function ageTable(Y, count) {
    const rows = [];
    for (let by = Y; by > Y - (count || 100); by--) {
      rows.push({ birthYear: by, animal: animalOf(by), yeon: Y - by, manAfter: Y - by, manBefore: Math.max(0, Y - by - 1), count: Y - by + 1 });
    }
    return rows;
  }

  // 띠: 양력 해 기준 + (음력 표가 있으면) 음력 설 기준
  function zodiac(b, lunar) {
    const r = { solar: animalOf(b.y), lunar: null, lunarYear: null };
    if (lunar) { const l = lunar.solarToLunar(b.y, b.m, b.d); if (l) { r.lunarYear = l.y; r.lunar = animalOf(l.y); } }
    return r;
  }

  function calc(b, ref, lunar) {
    if (!valid(b) || !valid(ref)) return { error: '날짜를 다시 확인해 주세요.' };
    if (toN(ref) < toN(b)) return { error: '기준일이 생일보다 앞이에요.' };
    return {
      man: manAge(b, ref), yeon: yeonAge(b, ref), count: countAge(b, ref),
      next: nextBirthday(b, ref), school: schoolGrade(b, ref), zodiac: zodiac(b, lunar),
      daysLived: toN(ref) - toN(b),
    };
  }

  const API = { dnum, manAge, yeonAge, countAge, nextBirthday, schoolGrade, ageTable, animalOf, zodiac, calc, fmt, valid };
  if (typeof module !== 'undefined') module.exports = API;
  if (typeof document === 'undefined') return;

  // ================= 화면 =================
  const $ = (s) => document.querySelector(s);
  const int = (id) => { const v = parseInt(String($(id).value).replace(/[^\d]/g, ''), 10); return Number.isFinite(v) ? v : NaN; };
  const todayC = () => { const [y, m, d] = EC.today().split('-').map(Number); return { y, m, d }; };
  let shareText = '';
  window.EC_SHARE_TEXT = () => shareText || '만 나이 계산기';

  function run() {
    const b = { y: int('#by'), m: int('#bm'), d: int('#bd') };
    let ref = todayC();
    if ($('#useRef').checked) { const [y, m, d] = ($('#ref').value || '').split('-').map(Number); ref = { y, m, d }; }
    const out = $('#out'); out.classList.remove('hide');
    const r = calc(b, ref, window.LUNAR);
    if (r.error) { out.innerHTML = `<div class="big">${r.error}</div>`; return; }
    const z = r.zodiac;
    const zText = z.lunar && z.lunar !== z.solar ? `${z.solar}띠 (양력 해 기준) · 음력 설 기준이면 ${z.lunar}띠` : `${z.solar}띠`;
    const nb = r.next;
    out.innerHTML = `<div class="label">${fmt(ref)} 기준</div>
      <div class="big">만 ${r.man}세</div>
      <table class="t">
        <tr><td>연 나이 <span class="hint">(올해 − 태어난 해)</span></td><td class="n">${r.yeon}세</td></tr>
        <tr><td>세는 나이 <span class="hint">(예전 방식)</span></td><td class="n">${r.count}세</td></tr>
        <tr><td>띠</td><td class="n">${zText}</td></tr>
        <tr><td>다음 생일</td><td class="n">${fmt(nb.date)}<br>${nb.n === 0 ? '오늘! 🎉' : 'D-' + nb.n} · 만 ${nb.turns}세</td></tr>
        ${r.school.n <= 16 ? `<tr><td>학년 <span class="hint">(제때 입학 기준)</span></td><td class="n">${r.school.text}</td></tr>` : ''}
        <tr><td>태어난 지</td><td class="n">${r.daysLived.toLocaleString('ko-KR')}일</td></tr>
      </table>`;
    shareText = `${b.y}년 ${b.m}월 ${b.d}일생 → 만 ${r.man}세 (연 나이 ${r.yeon}세, ${z.solar}띠). 다음 생일 D-${nb.n}`;
  }
  function init() {
    const t = todayC();
    $('#ref').value = EC.today();
    $('#useRef').addEventListener('change', () => $('#refWrap').classList.toggle('hide', !$('#useRef').checked));
    $('#go').addEventListener('click', run);
    document.querySelectorAll('#by,#bm,#bd').forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); }));
    // 올해 출생연도별 나이 표
    const rows = ageTable(t.y, 100).map((r) => `<tr><td>${r.birthYear}년</td><td>${r.animal}</td><td class="n">${r.manBefore === r.manAfter ? r.manAfter : r.manBefore + "~" + r.manAfter}세</td><td class="n">${r.yeon}세</td><td class="n">${r.count}세</td></tr>`).join('');
    $('#tblYear').textContent = t.y;
    $('#tbl').innerHTML = `<tr><th>출생</th><th>띠</th><th class="n">만 나이</th><th class="n">연 나이</th><th class="n">세는 나이</th></tr>${rows}`;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
