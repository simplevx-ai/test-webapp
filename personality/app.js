// 성격 유형 테스트 (MBTI 스타일, 재미용) — 직접 만든 20문항·점수 계산·결과 보여 주기.
// 공식 MBTI® 문항이 아니에요. 결과 카드 글은 index.html 안 #types 에 있어요(검색에도 보이게).
(function () {
  'use strict';

  // 축마다 5문항(홀수라 비기는 일 없음). a/b 쪽 글자를 번갈아 둬서 한쪽만 누르는 버릇을 줄임.
  const QUESTIONS = [
    { q: '쉬는 날 갑자기 시간이 생기면?', a: ['친구에게 연락해서 만날 약속을 잡아요', 'E'], b: ['집에서 혼자 좋아하는 걸 하며 쉬어요', 'I'] },
    { q: '새 물건(가전·휴대폰)을 사면?', a: ['설명서를 보며 하나씩 해 봐요', 'S'], b: ['이것저것 눌러 보며 감으로 익혀요', 'N'] },
    { q: '친구가 고민을 털어놓으면?', a: ['먼저 마음을 알아주고 끝까지 들어 줘요', 'F'], b: ['어떻게 하면 좋을지 방법부터 같이 찾아요', 'T'] },
    { q: '여행을 갈 때 나는?', a: ['날짜별 일정을 미리 짜 둬요', 'J'], b: ['큰 틀만 정하고 가서 정해요', 'P'] },
    { q: '처음 보는 사람이 많은 모임에서는?', a: ['아는 사람 옆에서 먼저 분위기를 살펴요', 'I'], b: ['먼저 인사하고 말을 걸어요', 'E'] },
    { q: '여행 이야기를 할 때 나는?', a: ['그때의 느낌과 분위기를 주로 말해요', 'N'], b: ['무엇을 먹고 어디를 갔는지 자세히 말해요', 'S'] },
    { q: '무언가를 정할 때 나는?', a: ['장단점을 따져서 골라요', 'T'], b: ['함께하는 사람들 마음이 어떨지 먼저 생각해요', 'F'] },
    { q: '일이나 숙제 마감이 다가오면?', a: ['마지막에 몰아서 집중해요', 'P'], b: ['미리미리 나눠서 끝내요', 'J'] },
    { q: '속상한 일이 있으면?', a: ['누군가와 이야기하며 풀어요', 'E'], b: ['혼자 생각을 정리하며 풀어요', 'I'] },
    { q: '하늘의 구름을 보면?', a: ['"비 오겠네" 날씨부터 생각해요', 'S'], b: ['무슨 모양을 닮았는지 상상해요', 'N'] },
    { q: '들으면 더 기쁜 칭찬은?', a: ['"덕분에 힘이 났어요"', 'F'], b: ['"정말 일을 잘하시네요"', 'T'] },
    { q: '내 방이나 책상은?', a: ['물건마다 자리가 정해져 있어요', 'J'], b: ['조금 어질러져도 어디 있는지 다 알아요', 'P'] },
    { q: '연락할 때 더 편한 것은?', a: ['문자로 생각하고 천천히 답하기', 'I'], b: ['전화로 바로 말하기', 'E'] },
    { q: '새 일을 배울 때 더 좋은 것은?', a: ['큰 그림과 왜 하는지부터', 'N'], b: ['실제 예시와 하는 순서부터', 'S'] },
    { q: '친구가 새로 한 머리가 좀 안 어울린다면?', a: ['더 어울리는 스타일을 솔직하게 말해 줘요', 'T'], b: ['좋은 점부터 찾아서 말해 줘요', 'F'] },
    { q: '약속 시간이나 장소가 갑자기 바뀌면?', a: ['그럴 수도 있죠, 괜찮아요', 'P'], b: ['조금 불편해요, 미리 알려 주면 좋겠어요', 'J'] },
    { q: '긴 하루가 끝났을 때 힘이 나는 건?', a: ['사람들과 왁자지껄 저녁 먹기', 'E'], b: ['조용한 내 공간에서 혼자 쉬기', 'I'] },
    { q: '대화할 때 더 자주 하는 말은?', a: ['"만약에 ~라면 어떨까?"', 'N'], b: ['"실제로 해 보니까~"', 'S'] },
    { q: '슬픈 영화를 볼 때 나는?', a: ['주인공 마음이 느껴져 같이 울컥해요', 'F'], b: ['이야기가 말이 되는지 따져 보게 돼요', 'T'] },
    { q: '장을 보러 갈 때는?', a: ['살 것을 적어 가요', 'J'], b: ['가서 보고 끌리는 걸 사요', 'P'] },
  ];
  const AXES = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']];

  // answers: 'a' 또는 'b' 배열 (길이 20)
  function score(answers) {
    const c = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
    QUESTIONS.forEach((q, i) => { const pick = answers[i] === 'a' ? q.a : answers[i] === 'b' ? q.b : null; if (pick) c[pick[1]]++; });
    const code = AXES.map(([x, y]) => (c[x] >= c[y] ? x : y)).join('');
    const pct = {}; AXES.forEach(([x, y]) => { const t = c[x] + c[y] || 1; pct[x] = Math.round((c[x] / t) * 100); pct[y] = 100 - pct[x]; });
    return { code, count: c, pct };
  }
  const isCode = (s) => /^[EI][SN][TF][JP]$/.test(String(s || ''));

  const logic = { QUESTIONS, AXES, score, isCode };
  if (typeof module !== 'undefined' && module.exports) { module.exports = logic; return; }

  // ---------- 화면 ----------
  const { $, esc } = window.EC;
  const KEY = 'ec_personality_last';
  const LABEL = { E: '사람들과 함께', I: '혼자 차분히', S: '지금·사실', N: '상상·가능성', T: '논리·원칙', F: '마음·관계', J: '계획대로', P: '그때그때' };
  const st = { i: 0, ans: [], res: null };

  function show(id) { ['start', 'quiz', 'result'].forEach((k) => $('#' + k).classList.toggle('hide', k !== id)); }
  function typeCard(code) { return document.querySelector(`#types [data-code="${code}"]`); }

  function ask() {
    const q = QUESTIONS[st.i];
    $('#qn').textContent = `${st.i + 1} / ${QUESTIONS.length}`;
    $('#bar').style.width = ((st.i / QUESTIONS.length) * 100) + '%';
    $('#qt').textContent = q.q;
    $('#qa').textContent = q.a[0]; $('#qb').textContent = q.b[0];
    $('#qa').classList.toggle('on', st.ans[st.i] === 'a'); $('#qb').classList.toggle('on', st.ans[st.i] === 'b');
    $('#back').disabled = st.i === 0;
  }
  function answer(v) {
    st.ans[st.i] = v;
    if (st.i < QUESTIONS.length - 1) { st.i++; ask(); } else finish();
  }
  function finish() {
    st.res = score(st.ans);
    try { localStorage.setItem(KEY, st.res.code); } catch (e) { /* 무시 */ }
    try { history.replaceState(null, '', location.pathname + '?t=' + st.res.code); } catch (e) { /* 무시 */ }
    render(st.res.code, st.res.pct);
    show('result');
    $('#result').scrollIntoView({ block: 'start' });
  }
  function render(code, pct) {
    const card = typeCard(code); if (!card) return;
    $('#rCode').textContent = code;
    $('#rBody').innerHTML = card.innerHTML;
    $('#bars').innerHTML = pct ? AXES.map(([x, y]) =>
      `<div class="axis"><div class="ends"><span class="${pct[x] >= pct[y] ? 'win' : ''}">${x} ${LABEL[x]} ${pct[x]}%</span><span class="${pct[y] > pct[x] ? 'win' : ''}">${pct[y]}% ${LABEL[y]} ${y}</span></div>` +
      `<div class="track"><i style="width:${pct[x]}%"></i></div></div>`).join('') : '';
  }
  function start() { st.i = 0; st.ans = []; st.res = null; show('quiz'); ask(); $('#quiz').scrollIntoView({ block: 'start' }); }

  window.EC_SHARE_TEXT = () => {
    if (!st.res) return '🧩 성격 유형 테스트 (MBTI 스타일, 재미용) — 20문항, 3분이면 끝!';
    const card = typeCard(st.res.code); const name = card ? card.querySelector('h3').textContent : '';
    return `🧩 내 성격 유형은 ${st.res.code} "${name}"!\n너는 뭐 나와? (재미로 하는 테스트)`;
  };

  $('#go').addEventListener('click', start);
  $('#retake').addEventListener('click', () => { try { history.replaceState(null, '', location.pathname); } catch (e) { /* 무시 */ } start(); });
  $('#qa').addEventListener('click', () => answer('a'));
  $('#qb').addEventListener('click', () => answer('b'));
  $('#back').addEventListener('click', () => { if (st.i > 0) { st.i--; ask(); } });

  // 친구가 보낸 링크(?t=ENFP)로 들어왔으면 친구 결과 먼저 보여 주기
  const shared = new URLSearchParams(location.search).get('t');
  if (isCode(shared) && typeCard(shared)) {
    const card = typeCard(shared);
    $('#friend').innerHTML = `<div class="label">친구의 결과</div><div class="fc"><span class="emo">${esc(card.querySelector('.emo').textContent)}</span><div><b>${shared}</b> · ${esc(card.querySelector('h3').textContent)}</div></div><p style="margin:8px 0 0">나는 어떤 유형일까요? 아래 '시작하기'를 눌러 보세요.</p>`;
    $('#friend').classList.remove('hide');
  }
  const last = (() => { try { return localStorage.getItem(KEY); } catch (e) { return null; } })();
  if (isCode(last)) { $('#lastBox').innerHTML = `지난번 내 결과: <b>${last}</b> <button type="button" class="chip" id="seeLast">다시 보기</button>`; $('#seeLast').addEventListener('click', () => { st.res = { code: last }; render(last, null); show('result'); }); }
})();
