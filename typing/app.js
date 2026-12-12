// 타자 연습 — 계산은 아래 순수 함수, 화면 코드는 맨 아래.
(function () {
  'use strict';

  // ---------- 연습 문장 (속담은 예부터 전해 오는 말, 나머지는 이 사이트가 직접 쓴 문장) ----------
  const TEXTS = {
    ko: {
      short: [
        '가는 말이 고와야 오는 말이 곱다', '천 리 길도 한 걸음부터', '티끌 모아 태산', '세 살 버릇 여든까지 간다',
        '백지장도 맞들면 낫다', '낮말은 새가 듣고 밤말은 쥐가 듣는다', '소 잃고 외양간 고친다', '등잔 밑이 어둡다',
        '발 없는 말이 천 리 간다', '고래 싸움에 새우 등 터진다', '돌다리도 두들겨 보고 건너라', '윗물이 맑아야 아랫물이 맑다',
        '말 한마디로 천 냥 빚을 갚는다', '원숭이도 나무에서 떨어진다', '콩 심은 데 콩 나고 팥 심은 데 팥 난다',
        '하늘이 무너져도 솟아날 구멍이 있다', '구슬이 서 말이라도 꿰어야 보배', '빈 수레가 요란하다',
        '오늘 할 일을 내일로 미루지 말자.', '아침에 물 한 잔 마시고 하루를 시작해요.', '천천히 정확하게 치면 빠르기는 저절로 늘어요.',
        '손가락은 기본 자리에 두고 화면을 보며 칩니다.', '창문을 열고 맑은 바람을 쐬어 보세요.', '오늘 저녁에는 따뜻한 국을 끓여 먹을까요?',
        '작은 습관이 모여 큰 변화를 만듭니다.', '걷기는 돈이 들지 않는 좋은 운동이에요.', '모르는 것은 부끄러운 일이 아니에요.',
        '매일 조금씩 연습하면 실력이 쌓입니다.', '시장에서 사과 세 개와 배 두 개를 샀어요.', '전화번호는 천천히 또박또박 불러 주세요.',
      ],
      long: [
        [
          '아침 일찍 일어나 창문을 열면 시원한 바람이 들어옵니다.',
          '물 한 잔을 마시고 가볍게 몸을 풀면 하루가 한결 가벼워집니다.',
          '오늘 할 일을 종이에 적어 두면 잊어버릴 걱정이 줄어듭니다.',
          '급한 일부터 하나씩 끝내고 나면 마음도 편안해집니다.',
          '저녁에는 하루를 돌아보며 고마웠던 일을 한 가지 떠올려 봅니다.',
        ],
        [
          '타자는 빨리 치는 것보다 정확하게 치는 것이 먼저입니다.',
          '손가락을 기본 자리에 올려 두고 자판을 보지 않으려고 노력해 보세요.',
          '틀린 글자가 나오면 잠시 멈추고 손가락 위치를 다시 확인합니다.',
          '하루에 십 분씩만 꾸준히 연습해도 한 달 뒤에는 차이가 느껴집니다.',
          '기록이 오르지 않는 날도 있지만 그것도 연습의 한 부분입니다.',
        ],
        [
          '우리 동네 시장은 아침마다 사람들로 북적입니다.',
          '채소 가게 아주머니는 늘 웃으며 덤을 조금 더 얹어 주십니다.',
          '생선 가게 앞에서는 오늘 들어온 고등어 이야기가 한창입니다.',
          '장을 다 보고 나면 따끈한 어묵 국물로 몸을 녹입니다.',
          '돌아오는 길에 이웃을 만나 안부를 묻는 것도 큰 즐거움입니다.',
        ],
      ],
    },
    en: {
      short: [
        'Practice makes perfect.', 'The early bird catches the worm.', 'Actions speak louder than words.', 'Better late than never.',
        'Where there is a will, there is a way.', 'Rome was not built in a day.', 'Time flies like an arrow.', 'No pain, no gain.',
        'Look before you leap.', 'Honesty is the best policy.', 'Every cloud has a silver lining.', 'Two heads are better than one.',
        'The quick brown fox jumps over the lazy dog.', 'Slow and steady wins the race.', 'Knowledge is power.',
        'Keep your fingers on the home row.', 'I drink a glass of water every morning.', 'Please type slowly and carefully.',
        'We will meet at the station at noon.', 'A short walk after dinner is good for you.',
      ],
      long: [
        [
          'Typing well starts with good posture.',
          'Sit up straight and keep your wrists relaxed.',
          'Rest your fingers on the home row keys.',
          'Look at the screen, not at the keyboard.',
          'Accuracy comes first, and speed will follow.',
        ],
        [
          'Every morning I take a short walk around the park.',
          'The air is fresh and the birds are singing.',
          'I say hello to my neighbors on the way.',
          'After the walk I make a cup of warm tea.',
          'It is a simple habit, but it makes my day better.',
        ],
      ],
    },
  };

  // ---------- 두벌식 자판 키 수 ----------
  // 초성: 모두 1번 (쌍자음 ㄲㄸㅃㅆㅉ 은 Shift + 한 키 = 1번으로 셈)
  // 중성: 겹모음 ㅘㅙㅚㅝㅞㅟㅢ = 2번, ㅒ·ㅖ(Shift) 포함 나머지 1번
  // 종성: 겹받침 ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ = 2번, ㄲ·ㅆ 포함 나머지 1번, 받침 없음 0
  const JUNG2 = new Set([9, 10, 11, 14, 15, 16, 19]);
  const JONG2 = new Set([3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18]);
  function keyCount(ch) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xac00 && cp <= 0xd7a3) {
      const s = cp - 0xac00;
      const jung = Math.floor((s % 588) / 28), jong = s % 28;
      return 1 + (JUNG2.has(jung) ? 2 : 1) + (jong === 0 ? 0 : JONG2.has(jong) ? 2 : 1);
    }
    return 1; // 영문·숫자·띄어쓰기·문장부호·낱자모: 1번 (Shift 는 세지 않음)
  }
  function strokes(str) { let n = 0; for (const ch of String(str)) n += keyCount(ch); return n; }

  // 목표 문장과 친 글자 비교
  function compare(target, typed) {
    const t = Array.from(target), y = Array.from(typed);
    const marks = t.map((ch, i) => (i >= y.length ? 'todo' : y[i] === ch ? 'ok' : 'bad'));
    let okChars = 0, okStrokes = 0;
    marks.forEach((m, i) => { if (m === 'ok') { okChars++; okStrokes += keyCount(t[i]); } });
    const extra = Math.max(0, y.length - t.length); // 목표보다 더 친 글자 = 틀린 것
    return { marks, okChars, okStrokes, typedChars: Math.min(y.length, t.length) + extra, extra };
  }
  // 분당 타수 = 맞게 친 키 수 ÷ 걸린 분
  function speed(okStrokes, ms) { return ms > 0 ? okStrokes / (ms / 60000) : 0; }
  // 정확도(%) = 맞은 글자 ÷ (친 글자 수, 목표 문장 길이 중 큰 값)
  function accuracy(okChars, total) { return total > 0 ? (okChars / total) * 100 : 0; }
  // 기록 갱신 여부: 정확도 90% 이상일 때만 최고 기록으로 인정
  function isNewBest(best, res) { return res.acc >= 90 && (!best || res.speed > best.speed); }

  const api = { TEXTS, keyCount, strokes, compare, speed, accuracy, isNewBest };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, $$, esc, fmt, toast } = window.EC;
  const BEST_KEY = 'ec-typing-best-v1';
  let lang = 'ko', kind = 'short';
  let lines = [], idx = 0, lineStart = 0, composing = false;
  let tot = { ms: 0, okStrokes: 0, okChars: 0, total: 0 };
  let tickH = null, lastResult = null;
  const inp = $('#inp');

  const loadBest = () => { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch (e) { return {}; } };
  const bestKey = () => lang + '-' + kind;
  function showBest() {
    const b = loadBest()[bestKey()];
    $('#best').textContent = b ? `${fmt(b.speed)}타 · 정확도 ${fmt(b.acc)}% (${b.date})` : '아직 없음';
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function newSet() {
    const src = TEXTS[lang][kind];
    lines = kind === 'short' ? shuffle(src).slice(0, 10) : src[Math.floor(Math.random() * src.length)].slice();
    idx = 0; tot = { ms: 0, okStrokes: 0, okChars: 0, total: 0 };
    lineStart = 0; inp.value = ''; lastResult = null;
    $('#done').classList.add('hide');
    $('#practice').classList.remove('hide');
    inp.setAttribute('lang', lang === 'ko' ? 'ko' : 'en');
    $('#langHint').textContent = lang === 'ko' ? '한/영 키를 눌러 한글 입력 상태인지 확인하세요.' : '한/영 키를 눌러 영어 입력 상태인지 확인하세요.';
    showBest(); drawLine(); updateStats();
  }

  function drawLine() {
    const target = lines[idx] || '';
    const r = compare(target, inp.value);
    const chars = Array.from(target);
    $('#target').innerHTML = chars.map((ch, i) => {
      let cls = r.marks[i];
      if (cls === 'todo' && i === Array.from(inp.value).length) cls += ' cur';
      return `<span class="${cls}">${esc(ch)}</span>`;
    }).join('') + (r.extra ? `<span class="bad extra">+${r.extra}</span>` : '');
    $('#next').textContent = lines[idx + 1] ? '다음: ' + lines[idx + 1] : '마지막 문장이에요';
    $('#prog').textContent = `${idx + 1} / ${lines.length}`;
  }

  function liveNumbers() {
    const target = lines[idx] || '';
    const r = compare(target, inp.value);
    const ms = tot.ms + (lineStart ? Date.now() - lineStart : 0);
    const ok = tot.okStrokes + r.okStrokes;
    const okc = tot.okChars + r.okChars;
    const all = tot.total + Math.max(r.typedChars, 0);
    return { speed: speed(ok, ms), acc: all ? accuracy(okc, all) : 100, ms };
  }
  function updateStats() {
    const n = liveNumbers();
    $('#sSpeed').textContent = fmt(n.speed);
    $('#sAcc').textContent = fmt(n.acc);
    $('#sTime').textContent = Math.floor(n.ms / 1000) + '초';
  }

  function finishLine() {
    const target = lines[idx];
    if (!target) return;
    if (!lineStart) return; // 아무것도 안 쳤으면 넘기지 않음
    const r = compare(target, inp.value);
    tot.ms += Date.now() - lineStart;
    tot.okStrokes += r.okStrokes;
    tot.okChars += r.okChars;
    tot.total += Math.max(Array.from(target).length, r.typedChars);
    lineStart = 0;
    inp.value = '';
    idx++;
    if (idx >= lines.length) return finishSet();
    drawLine(); updateStats();
  }

  function finishSet() {
    clearInterval(tickH); tickH = null;
    const res = { speed: Math.round(speed(tot.okStrokes, tot.ms)), acc: Math.round(accuracy(tot.okChars, tot.total) * 10) / 10, sec: Math.round(tot.ms / 1000) };
    lastResult = res;
    const all = loadBest();
    const prev = all[bestKey()];
    const nb = isNewBest(prev, res);
    if (nb) { all[bestKey()] = { speed: res.speed, acc: res.acc, date: window.EC.today() }; try { localStorage.setItem(BEST_KEY, JSON.stringify(all)); } catch (e) {} }
    $('#practice').classList.add('hide');
    $('#done').classList.remove('hide');
    $('#rSpeed').textContent = fmt(res.speed) + '타';
    $('#rAcc').textContent = fmt(res.acc) + '%';
    $('#rTime').textContent = res.sec + '초';
    $('#rMsg').textContent = nb ? '🎉 최고 기록이에요!' : res.acc < 90 ? '정확도 90% 이상이면 최고 기록으로 남아요. 천천히 정확하게 쳐 보세요.' : prev ? `최고 기록 ${fmt(prev.speed)}타에 도전해 보세요.` : '';
    showBest();
    $('#again').focus();
  }

  inp.addEventListener('compositionstart', () => { composing = true; });
  inp.addEventListener('compositionend', () => { composing = false; onInput(); });
  inp.addEventListener('input', onInput);
  function onInput() {
    if (!lines[idx]) return;
    if (!lineStart && inp.value) {
      lineStart = Date.now();
      if (!tickH) tickH = setInterval(updateStats, 500);
    }
    drawLine(); updateStats();
    // 끝까지 똑같이 쳤고 한글 조합이 끝났으면 자동으로 다음 문장
    if (!composing && inp.value === lines[idx]) setTimeout(() => { if (inp.value === lines[idx]) finishLine(); }, 120);
  }
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finishLine(); }
  });
  inp.addEventListener('paste', (e) => { e.preventDefault(); toast('붙여 넣기는 안 돼요. 직접 쳐 보세요'); });

  $('#langSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.v; $$('#langSeg button').forEach((x) => x.classList.toggle('on', x === b)); newSet(); inp.focus(); });
  $('#kindSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.v; $$('#kindSeg button').forEach((x) => x.classList.toggle('on', x === b)); newSet(); inp.focus(); });
  $('#restart').addEventListener('click', () => { newSet(); inp.focus(); });
  $('#again').addEventListener('click', () => { newSet(); inp.focus(); });
  $('#target').addEventListener('click', () => inp.focus());

  // 휴대폰(터치만 되는 기기)이면 안내
  if (window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches) $('#phoneNote').classList.remove('hide');

  window.EC_SHARE_TEXT = () => lastResult ? `타자 연습 결과(${lang === 'ko' ? '한글' : '영어'}): 분당 ${fmt(lastResult.speed)}타, 정확도 ${fmt(lastResult.acc)}%` : '타자 연습 해 보세요';
  newSet();
})();
