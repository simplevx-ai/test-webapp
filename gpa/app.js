// 학점 계산기 — 계산은 아래 순수 함수, 화면은 맨 아래. 입력한 과목은 이 기기(localStorage)에만 저장.
(function () {
  'use strict';

  // 등급별 평점. 4.5 만점: 명지대 안내 예, 4.3 만점: 서울대 학칙 제76조 (학교마다 다를 수 있음)
  const SCALES = {
    '4.5': { max: 4.5, grades: { 'A+': 4.5, 'A0': 4.0, 'B+': 3.5, 'B0': 3.0, 'C+': 2.5, 'C0': 2.0, 'D+': 1.5, 'D0': 1.0, 'F': 0 } },
    '4.3': { max: 4.3, grades: { 'A+': 4.3, 'A0': 4.0, 'A-': 3.7, 'B+': 3.3, 'B0': 3.0, 'B-': 2.7, 'C+': 2.3, 'C0': 2.0, 'C-': 1.7, 'D+': 1.3, 'D0': 1.0, 'D-': 0.7, 'F': 0 } },
  };
  const PASS_GRADES = ['P', 'NP']; // 평점 계산에서 빠짐

  const round2 = (x) => Math.round((x + 1e-9) * 100) / 100; // 소수 셋째 자리에서 반올림

  // rows: [{name, credit, grade}] → 결과
  function calcGpa(rows, scaleKey) {
    const S = SCALES[scaleKey];
    let pts = 0, gpaCredits = 0, applied = 0, earned = 0, passCredits = 0, fCredits = 0, skipped = 0;
    for (const r of rows || []) {
      const c = Number(r.credit);
      if (!Number.isFinite(c) || c <= 0 || !r.grade) { if (r.grade || r.credit) skipped++; continue; }
      applied += c;
      if (PASS_GRADES.includes(r.grade)) { if (r.grade === 'P') { earned += c; passCredits += c; } continue; }
      if (!(r.grade in S.grades)) { skipped++; applied -= c; continue; }
      const p = S.grades[r.grade];
      pts += p * c; gpaCredits += c;
      if (r.grade === 'F') fCredits += c; else earned += c;
    }
    const gpa = gpaCredits ? pts / gpaCredits : NaN;
    return { gpa, gpaRounded: Number.isFinite(gpa) ? round2(gpa) : NaN, points: round2(pts), gpaCredits, applied, earned, passCredits, fCredits, skipped, max: S.max };
  }
  // 예시 환산 (학교 공식 아님)
  const ratioPercent = (gpa, max) => round2((gpa / max) * 100);
  const proportional = (gpa, fromMax, toMax) => round2((gpa / fromMax) * toMax);

  const API = { SCALES, calcGpa, ratioPercent, proportional, round2 };
  if (typeof module !== 'undefined') module.exports = API;
  if (typeof document === 'undefined') return;

  // ================= 화면 =================
  const $ = (s) => document.querySelector(s);
  const KEY = 'easycalc-gpa-v1';
  let state = { scale: '4.5', rows: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && SCALES[s.scale] && Array.isArray(s.rows)) state = s; } catch (e) { /* 저장된 값 없음 */ }
  if (!state.rows.length) state.rows = [{ name: '', credit: 3, grade: '' }, { name: '', credit: 3, grade: '' }, { name: '', credit: 3, grade: '' }, { name: '', credit: 2, grade: '' }];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가(사생활 모드 등) */ } };
  let shareText = '';
  window.EC_SHARE_TEXT = () => shareText || '학점 계산기 (4.5·4.3 만점)';

  function gradeOptions(sel) {
    const g = Object.keys(SCALES[state.scale].grades).concat(PASS_GRADES);
    return '<option value="">성적</option>' + g.map((x) => `<option${x === sel ? ' selected' : ''}>${x}</option>`).join('');
  }
  function renderRows() {
    $('#rows').innerHTML = state.rows.map((r, i) => `<div class="grow" data-i="${i}">
      <input type="text" class="nm" value="${EC.esc(r.name)}" placeholder="과목 ${i + 1}" aria-label="과목 이름 ${i + 1}" maxlength="40">
      <select class="cr" aria-label="학점 ${i + 1}">${[0.5, 1, 2, 3, 4, 5, 6].map((c) => `<option value="${c}"${Number(r.credit) === c ? ' selected' : ''}>${c}학점</option>`).join('')}</select>
      <select class="gr" aria-label="성적 ${i + 1}">${gradeOptions(r.grade)}</select>
      <button type="button" class="del" aria-label="과목 ${i + 1} 지우기">✕</button></div>`).join('');
  }
  function update() {
    const r = calcGpa(state.rows, state.scale);
    const out = $('#out');
    if (!r.gpaCredits) { out.innerHTML = '<div class="label">평점</div><div class="big">성적을 골라 주세요</div>'; shareText = ''; return; }
    const other = state.scale === '4.5' ? '4.3' : '4.5';
    out.innerHTML = `<div class="label">${state.scale} 만점 평균 평점</div>
      <div class="big">${r.gpaRounded.toFixed(2)} <span style="font-size:18px;color:var(--muted)">/ ${state.scale}</span></div>
      <table class="t">
        <tr><td>평점에 들어간 학점</td><td class="n">${r.gpaCredits}학점</td></tr>
        <tr><td>신청 학점 (P/NP 포함)</td><td class="n">${r.applied}학점</td></tr>
        <tr><td>취득 학점 (F·NP 빼고)</td><td class="n">${r.earned}학점</td></tr>
        <tr><td>평점 × 학점 합계</td><td class="n">${r.points}</td></tr>
      </table>
      <div class="note"><b>예시 환산 (학교 공식 아님)</b><br>
        만점 대비 비율: ${ratioPercent(r.gpa, r.max)}%<br>
        ${other} 만점으로 단순 비례: ${proportional(r.gpa, r.max, +other).toFixed(2)}<br>
        백분위(100점) 환산은 학교마다 표가 달라요. 학교 학칙의 환산표를 확인하세요.</div>`;
    shareText = `학점 평균 ${r.gpaRounded.toFixed(2)} / ${state.scale} (${r.gpaCredits}학점)`;
  }
  function init() {
    document.querySelectorAll('[data-scale]').forEach((b) => {
      b.classList.toggle('on', b.dataset.scale === state.scale);
      b.addEventListener('click', () => {
        state.scale = b.dataset.scale;
        document.querySelectorAll('[data-scale]').forEach((x) => x.classList.toggle('on', x === b));
        const g = SCALES[state.scale].grades;
        state.rows.forEach((r) => { if (r.grade && !(r.grade in g) && !PASS_GRADES.includes(r.grade)) r.grade = ''; });
        renderRows(); update(); save();
      });
    });
    const rows = $('#rows');
    rows.addEventListener('input', (e) => { const w = e.target.closest('.grow'); if (!w) return; const r = state.rows[+w.dataset.i]; if (e.target.classList.contains('nm')) r.name = e.target.value; save(); });
    rows.addEventListener('change', (e) => {
      const w = e.target.closest('.grow'); if (!w) return; const r = state.rows[+w.dataset.i];
      if (e.target.classList.contains('cr')) r.credit = Number(e.target.value);
      if (e.target.classList.contains('gr')) r.grade = e.target.value;
      update(); save();
    });
    rows.addEventListener('click', (e) => {
      if (!e.target.classList.contains('del')) return;
      state.rows.splice(+e.target.closest('.grow').dataset.i, 1);
      if (!state.rows.length) state.rows.push({ name: '', credit: 3, grade: '' });
      renderRows(); update(); save();
    });
    $('#add').addEventListener('click', () => { state.rows.push({ name: '', credit: 3, grade: '' }); renderRows(); save(); const l = rows.lastElementChild; if (l) l.querySelector('.nm').focus(); });
    $('#reset').addEventListener('click', () => {
      if (!confirm('입력한 과목을 모두 지울까요?')) return;
      state.rows = [{ name: '', credit: 3, grade: '' }]; renderRows(); update(); save();
    });
    renderRows(); update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
