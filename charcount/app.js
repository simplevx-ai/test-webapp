// 글자수 세기 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
(function () {
  'use strict';

  // 줄바꿈 정리: \r\n, \r → \n
  const norm = (t) => String(t ?? '').replace(/\r\n?/g, '\n');

  // 공백 포함 글자수. withNewline=false 면 줄바꿈(엔터)은 세지 않음.
  function charsWithSpace(text, withNewline = true) {
    const arr = Array.from(norm(text));
    return withNewline ? arr.length : arr.filter((c) => c !== '\n').length;
  }
  // 공백 제외 글자수: 띄어쓰기·탭·줄바꿈 모두 뺌
  function charsNoSpace(text) {
    return Array.from(norm(text)).filter((c) => !/\s/.test(c)).length;
  }
  // UTF-8 바이트: 영문·숫자 1, 한글 3, 이모지 4
  function bytesUtf8(text) {
    let n = 0;
    for (const ch of norm(text)) {
      const cp = ch.codePointAt(0);
      n += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    }
    return n;
  }
  // 한글 2바이트 방식(EUC-KR·완성형처럼 셈): 영문·숫자·기호(ASCII) 1, 그 밖(한글 등) 2. 줄바꿈 1.
  function bytesKr2(text) {
    let n = 0;
    for (const ch of norm(text)) n += ch.codePointAt(0) < 0x80 ? 1 : 2;
    return n;
  }
  function words(text) {
    const t = norm(text).trim();
    return t ? t.split(/\s+/).length : 0;
  }
  function lines(text) {
    const t = norm(text);
    return t ? t.split('\n').length : 0;
  }
  // 문단: 빈 줄로 나뉜 덩어리
  function paragraphs(text) {
    return norm(text).split(/\n\s*\n/).filter((p) => p.trim()).length;
  }
  // 200자 원고지(20칸 × 10줄) 어림 계산.
  // 적용한 규칙: 엔터마다 새 문단 → 새 줄에서 첫 칸 비우고 시작, 한 글자(띄어쓰기 포함) = 한 칸,
  // 줄 맨 앞에 오는 띄어쓰기는 칸을 쓰지 않음. 숫자·영문 두 자 한 칸, 문장부호 처리 같은 세부 규칙은 넣지 않음.
  function manuscript(text, cols = 20, rows = 10) {
    const paras = norm(text).split('\n').map((p) => p.trim()).filter(Boolean);
    let total = 0;
    for (const p of paras) {
      let lineCount = 1, col = 1; // 첫 칸 들여쓰기
      for (const ch of Array.from(p)) {
        if (col >= cols) { lineCount++; col = 0; }
        if (col === 0 && /\s/.test(ch)) continue;
        col++;
      }
      total += lineCount;
    }
    return { lines: total, pages: total ? Math.ceil(total / rows) : 0 };
  }
  function countAll(text, opt = {}) {
    const withNewline = opt.withNewline !== false;
    return {
      withSpace: charsWithSpace(text, withNewline),
      noSpace: charsNoSpace(text),
      utf8: bytesUtf8(text),
      kr2: bytesKr2(text),
      words: words(text),
      lines: lines(text),
      paragraphs: paragraphs(text),
      ms: manuscript(text),
    };
  }
  // 글자 제한 진행률 (0~1 넘을 수 있음)
  function limitState(count, limit) {
    if (!(limit > 0)) return null;
    return { ratio: count / limit, left: limit - count, over: count > limit };
  }

  const api = { norm, charsWithSpace, charsNoSpace, bytesUtf8, bytesKr2, words, lines, paragraphs, manuscript, countAll, limitState };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, $$, fmt, copy, toast } = window.EC;
  const KEY = 'ec-charcount-v1';
  const ta = $('#txt');
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  let limit = Number(saved.limit) || 1000;
  let limitBy = saved.limitBy || 'with';
  let withNewline = saved.withNewline !== false;
  ta.value = saved.text || '';
  $('#nl').checked = withNewline;
  $('#limitBy').value = limitBy;

  function setLimitChips() {
    const preset = [500, 1000, 1500, 2000];
    $$('#limits .chip').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === limit || (b.dataset.v === 'custom' && !preset.includes(limit))));
    $('#customLimit').classList.toggle('hide', preset.includes(limit));
    if (!preset.includes(limit)) $('#customLimit input').value = limit;
  }

  let last = null;
  function render() {
    const c = countAll(ta.value, { withNewline });
    last = c;
    $('#cWith').textContent = fmt(c.withSpace);
    $('#cNo').textContent = fmt(c.noSpace);
    $('#cUtf8').textContent = fmt(c.utf8);
    $('#cKr2').textContent = fmt(c.kr2);
    $('#cWords').textContent = fmt(c.words);
    $('#cLines').textContent = fmt(c.lines);
    $('#cParas').textContent = fmt(c.paragraphs);
    $('#cMs').textContent = fmt(c.ms.pages);
    $('#cMsLines').textContent = fmt(c.ms.lines);
    const n = limitBy === 'no' ? c.noSpace : c.withSpace;
    const st = limitState(n, limit);
    const bar = $('#bar i');
    bar.style.width = Math.min(100, st.ratio * 100).toFixed(1) + '%';
    $('#bar').classList.toggle('over', st.over);
    $('#bar').classList.toggle('near', !st.over && st.ratio >= 0.9);
    $('#limitMsg').innerHTML = st.over
      ? `<b class="bad">${fmt(-st.left)}자 넘었어요!</b> (${fmt(n)} / ${fmt(limit)}자)`
      : `${fmt(n)} / ${fmt(limit)}자 · <b>${fmt(st.left)}자</b> 더 쓸 수 있어요`;
  }
  let saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify({ text: ta.value, limit, limitBy, withNewline })); } catch (e) {}
    }, 300);
  }

  ta.addEventListener('input', () => { render(); save(); });
  $('#nl').addEventListener('change', (e) => { withNewline = e.target.checked; render(); save(); });
  $('#limitBy').addEventListener('change', (e) => { limitBy = e.target.value; render(); save(); });
  $('#limits').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (b.dataset.v === 'custom') { $('#customLimit').classList.remove('hide'); $$('#limits .chip').forEach((x) => x.classList.toggle('on', x === b)); $('#customLimit input').focus(); return; }
    limit = Number(b.dataset.v); setLimitChips(); render(); save();
  });
  $('#customLimit input').addEventListener('input', (e) => {
    const v = Math.round(Number(e.target.value.replace(/[^\d]/g, '')));
    if (v > 0) { limit = v; render(); save(); }
  });
  $('#clear').addEventListener('click', () => {
    if (!ta.value) return;
    if (!confirm('쓴 글을 모두 지울까요? 지우면 되돌릴 수 없어요.')) return;
    ta.value = ''; render(); save(); ta.focus(); toast('지웠어요');
  });
  $('#copyTxt').addEventListener('click', () => { if (ta.value) copy(ta.value); else toast('복사할 글이 없어요'); });

  window.EC_SHARE_TEXT = () => last ? `글자수 세기 결과: 공백 포함 ${fmt(last.withSpace)}자, 공백 제외 ${fmt(last.noSpace)}자, 원고지 약 ${fmt(last.ms.pages)}장` : '글자수 세기';
  setLimitChips();
  render();
})();
