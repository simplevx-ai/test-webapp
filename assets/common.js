// 테스트웹앱 프로그램 — 모든 계산기가 함께 쓰는 도움 코드.
// 계산기 페이지는 <body data-tool="slug"> 를 두고 이 파일을 불러온다. 그러면 위 머리줄·공유 버튼·다른 계산기 목록·아래 줄이 자동으로 붙는다.
// 이 파일은 공통 틀이다. 계산기별 코드는 각 폴더의 app.js 에만 쓴다.
(function () {
  'use strict';
  const SITE = '테스트웹앱 프로그램';

  // 30개 목록 (첫 화면·다른 계산기 링크에 쓰임). slug = 폴더 이름.
  const TOOLS = [
    { slug: 'salary', name: '연봉 실수령액 계산기', cat: '돈·직장', icon: '💰' },
    { slug: 'severance', name: '퇴직금 계산기', cat: '돈·직장', icon: '📦' },
    { slug: 'unemployment', name: '실업급여 계산기', cat: '돈·직장', icon: '🧾' },
    { slug: 'insurance', name: '4대보험 계산기', cat: '돈·직장', icon: '🛡️' },
    { slug: 'weekly-pay', name: '주휴수당 계산기', cat: '돈·직장', icon: '⏱️' },
    { slug: 'vat', name: '부가세 계산기', cat: '돈·직장', icon: '🧮' },
    { slug: 'loan', name: '대출 이자 계산기', cat: '돈·직장', icon: '🏦' },
    { slug: 'pyeong', name: '평수 계산기', cat: '집·부동산', icon: '📐' },
    { slug: 'brokerage', name: '중개수수료 계산기', cat: '집·부동산', icon: '🤝' },
    { slug: 'acquisition-tax', name: '취득세 계산기', cat: '집·부동산', icon: '🏠' },
    { slug: 'remodel-cost', name: '도배·이사 비용 어림 계산기', cat: '집·부동산', icon: '🧱' },
    { slug: 'electricity', name: '전기요금 계산기', cat: '집·부동산', icon: '💡' },
    { slug: 'dday', name: '날짜·디데이 계산기', cat: '날짜·나이', icon: '📅' },
    { slug: 'age', name: '만 나이 계산기', cat: '날짜·나이', icon: '🎂' },
    { slug: 'discharge', name: '전역일 계산기', cat: '날짜·나이', icon: '🎖️' },
    { slug: 'lunar', name: '음력·양력 변환', cat: '날짜·나이', icon: '🌙' },
    { slug: 'charcount', name: '글자수 세기', cat: '공부·글쓰기', icon: '✍️' },
    { slug: 'typing', name: '타자 연습', cat: '공부·글쓰기', icon: '⌨️' },
    { slug: 'gpa', name: '학점 계산기', cat: '공부·글쓰기', icon: '🎓' },
    { slug: 'bmr', name: '기초대사량·BMI 계산기', cat: '건강', icon: '⚖️' },
    { slug: 'ovulation', name: '배란일 계산기', cat: '건강', icon: '🌸' },
    { slug: 'personality', name: '성격 유형 테스트', cat: '재미·공유', icon: '🧩' },
    { slug: 'ladder', name: '사다리타기', cat: '재미·공유', icon: '🪜' },
    { slug: 'roulette', name: '룰렛 돌리기', cat: '재미·공유', icon: '🎡' },
    { slug: 'lunch', name: '점심 메뉴 추천', cat: '재미·공유', icon: '🍱' },
    { slug: 'reaction', name: '반응속도 테스트', cat: '재미·공유', icon: '⚡' },
    { slug: 'timer', name: '타이머·스톱워치', cat: '생활 도구', icon: '⏲️' },
    { slug: 'gift-money', name: '축의금·조의금 정하기', cat: '생활 도구', icon: '✉️' },
    { slug: 'car-tax', name: '자동차세 계산기', cat: '생활 도구', icon: '🚗' },
    { slug: 'bg-remove', name: '사진 배경 지우기', cat: '생활 도구', icon: '🖼️' },
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 숫자 읽기: "3,500만" "35000000" "3.5" 모두 받음. 못 읽으면 NaN.
  function num(v) {
    if (typeof v === 'number') return v;
    let s = String(v ?? '').replace(/[,\s원]/g, '').trim();
    if (!s) return NaN;
    let mul = 1;
    if (/억$/.test(s)) { mul = 1e8; s = s.slice(0, -1); }
    else if (/천만$/.test(s)) { mul = 1e7; s = s.slice(0, -2); }
    else if (/만$/.test(s)) { mul = 1e4; s = s.slice(0, -1); }
    const n = Number(s);
    return Number.isFinite(n) ? n * mul : NaN;
  }
  const fmt = (n, d = 0) => Number.isFinite(n) ? n.toLocaleString('ko-KR', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '-';
  const won = (n) => Number.isFinite(n) ? Math.round(n).toLocaleString('ko-KR') + '원' : '-';
  // 큰 돈을 한글로: 35,000,000 → "3,500만 원"
  function wonKo(n) {
    if (!Number.isFinite(n)) return '-';
    n = Math.round(n); const neg = n < 0; n = Math.abs(n);
    const eok = Math.floor(n / 1e8), man = Math.floor((n % 1e8) / 1e4), rest = n % 1e4;
    const parts = [];
    if (eok) parts.push(eok.toLocaleString('ko-KR') + '억');
    if (man) parts.push(man.toLocaleString('ko-KR') + '만');
    if (rest || !parts.length) parts.push(rest.toLocaleString('ko-KR'));
    return (neg ? '-' : '') + parts.join(' ') + ' 원';
  }
  // 입력칸에 쓰는 동안 천 단위 쉼표 넣기: <input data-money>
  function moneyInputs(root = document) {
    $$('input[data-money]', root).forEach((el) => {
      el.setAttribute('inputmode', 'numeric');
      el.addEventListener('input', () => {
        const raw = el.value.replace(/[^\d]/g, '');
        el.value = raw ? Number(raw).toLocaleString('ko-KR') : '';
      });
    });
  }
  function toast(msg) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('복사했어요'); return true; }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('복사했어요'); } catch (_) { toast('복사가 안 돼요'); } ta.remove(); return false; }
  }
  async function share(text) {
    const url = location.href.split('#')[0];
    const data = { title: document.title, text: text || document.title, url };
    if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copy((text ? text + '\n' : '') + url);
  }
  // 한국 시간 기준 오늘 (YYYY-MM-DD)
  function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function base() { return document.body.dataset.root || '../'; }

  function decorate() {
    const slug = document.body.dataset.tool;
    const root = base();
    if (!$('header.top')) {
      const h = document.createElement('header'); h.className = 'top';
      h.innerHTML = `<div class="wrap"><a class="home" href="${root}"><img src="${root}icons/icon-192.png" alt="">${SITE}</a></div>`;
      document.body.prepend(h);
    }
    if (!slug) return;
    const main = $('main');
    // 공유 버튼 (결과 아래에 data-share 자리가 있으면 거기, 없으면 맨 아래)
    if (!$('.share')) {
      const box = document.createElement('div'); box.className = 'share';
      box.innerHTML = '<button type="button" data-act="share">📤 친구에게 보내기</button><button type="button" data-act="link">🔗 주소 복사</button>';
      box.addEventListener('click', (e) => { const a = e.target.closest('button')?.dataset.act; if (a === 'share') share(window.EC_SHARE_TEXT && window.EC_SHARE_TEXT()); if (a === 'link') copy(location.href.split('#')[0]); });
      const spot = $('[data-share]') || main;
      spot.appendChild(box);
    }
    // 같은 분야 + 다른 분야 계산기
    const me = TOOLS.find((t) => t.slug === slug);
    const same = TOOLS.filter((t) => t.slug !== slug && me && t.cat === me.cat);
    const other = TOOLS.filter((t) => t.slug !== slug && (!me || t.cat !== me.cat));
    const pick = same.concat(other.sort(() => Math.random() - .5)).slice(0, 6);
    const more = document.createElement('section'); more.className = 'card more';
    more.innerHTML = `<h2>다른 계산기</h2><div class="list">${pick.map((t) => `<a href="${root}${t.slug}/">${t.icon} ${esc(t.name)}</a>`).join('')}</div><p class="center" style="margin:12px 0 0"><a href="${root}">전체 30개 보기 →</a></p>`;
    main.appendChild(more);
    const f = document.createElement('footer');
    f.innerHTML = `${SITE} · 무료 · 입력한 값은 이 기기 밖으로 나가지 않아요<br>계산 결과는 참고용이에요. 중요한 결정은 해당 기관에 꼭 확인하세요.`;
    document.body.appendChild(f);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register(root + 'sw.js').catch(() => {});
  }

  window.EC = { SITE, TOOLS, $, $$, esc, num, fmt, won, wonKo, moneyInputs, toast, copy, share, today };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorate); else decorate();
})();
