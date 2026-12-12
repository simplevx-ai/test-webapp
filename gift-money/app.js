// 축의금·조의금 정하기 — 공개된 조사 결과만으로 금액 범위를 보여 준다. 화면 코드는 맨 아래.
(function () {
  'use strict';

  // 조사 자료 (발표 연도·무엇을 쟀는지). 숫자는 보도·발표에 나온 그대로.
  const SRC = {
    incruit: '인크루트 직장인 844명 설문 (2025년 5월 발표) — 직장 동료 결혼식에 참석해 식사할 때 적정 축의금',
    shinhan: '신한은행 「2024 보통사람 금융생활 보고서」 (2024년 4월 발표, 만 20~64세 1만 명, 2023년 10~11월 조사) — 결혼식 참석·불참 때 내는 축의금',
    gayeon: '가연결혼정보 「결혼 비용 및 축의금 인식 조사」 (2026년 8월 발표, 25~39세 미혼 506명·기혼 502명) — 친구 결혼식에 참석할 때 적정 축의금',
    chosun: '조선일보 ‘아무튼, 주말’·틸리언 프로 설문 (2026년 5월, 전국 성인 1,500명) — 보통 내는 축의금·조의금',
    nh: 'NH농협은행 축의금 트렌드 보고서 (2026년 5월 발표) — 2023~2025년 축의금 이체 533만 건 실제 송금액',
    kakao: '카카오페이 「2025 머니리포트」(2025년 12월)·송금 10주년 리포트(2026년 5월) — 송금봉투 실제 송금 자료',
  };

  const EV = {
    meal: { src: 'incruit' },
    generalAttend: [
      { src: 'shinhan', text: '결혼식에 참석할 때: 10만 원 67.4%, 5만 원 16.9%, 20만 원 8.6% (평균 11만 원)' },
      { src: 'chosun', text: '보통 내는 축의금: 10만 원 65.3%, 5만 원 이하 21.9%, 15만 원 6.3%, 20만 원 5.7% (평균 9만 7,900원)' },
    ],
    absent: { src: 'shinhan', text: '결혼식에 못 가고 축의금만 낼 때: 5만 원이 52.8%로 가장 많음 (평균 8만 원)' },
    transfer: [
      { src: 'nh', text: '2025년 실제 송금 평균 11만 7천 원 · 5만 원 42.3%, 10만 원 39.7%, 20만 원 7.5%' },
      { src: 'kakao', text: '송금봉투 축의금 평균이 2025년 처음 10만 원을 넘음 · 2023년부터 10만 원이 가장 많이 보낸 금액' },
    ],
    funeral: [
      { src: 'chosun', text: '보통 내는 조의금: 10만 원 61.8%, 5만 원 이하 25.7%, 15만 원 7.2%, 20만 원 4.6% (평균 9만 5,300원). 나이별 평균: 20대 8만 9,000원 ~ 60대 이상 10만 8,400원' },
      { src: 'kakao', text: '송금 10주년 리포트(2026년 5월): 부의금 송금봉투에서 처음으로 10만 원 비중이 5만 원을 넘어섬' },
    ],
  };

  const REL = {
    family: '가족·친척', friend: '친한 친구', coClose: '직장 동료 (사적으로 친함)', coWork: '직장 동료 (일로만 아는 사이)', acq: '지인', client: '거래처',
  };

  // event: 'wedding' | 'funeral', rel: REL 키, attend: 'meal' | 'nomeal' | 'absent'
  function suggest(event, rel, attend) {
    const out = { main: '', sub: '', evidence: [], notes: [] };
    const noRelData = () => out.notes.push(`‘${REL[rel]}’만 따로 조사한 공개 자료는 찾지 못했어요. 아래는 관계를 나누지 않은 전체 조사예요.`);
    if (event === 'funeral') {
      out.main = '10만 원';
      out.sub = '가장 많이 내는 금액 · 그다음은 5만 원 이하';
      out.evidence = EV.funeral.slice();
      out.notes.push(`‘${REL[rel]}’ 관계별 조의금 조사 자료는 찾지 못했어요. 전체 조사 결과예요.`);
      if (rel === 'family') out.notes.push('가족·친척은 집안마다 정한 방식이 다른 경우가 많아요. 집안 어른과 상의하세요.');
      if (rel === 'client') out.notes.push('회사에 경조사비 기준이 있으면 그 기준을 먼저 따르세요.');
      return out;
    }
    if (attend === 'absent') {
      out.main = '5만 원';
      out.sub = '못 가고 돈만 보낼 때 가장 많은 금액';
      out.evidence.push(EV.absent);
      if (rel !== 'coWork' && rel !== 'acq') out.notes.push('불참할 때 관계별로 나눈 조사는 찾지 못했어요. 가까운 사이라면 더 내는 사람도 많아요(금액을 정하는 가장 큰 기준은 ‘얼마나 친한가’라는 응답이 가장 많았어요 — 가연 2026, 조선일보 2026).');
    } else if (attend === 'nomeal') {
      out.main = '5만~10만 원';
      out.sub = '참석(10만 원이 가장 많음)과 불참(5만 원이 가장 많음) 조사 사이';
      out.notes.push('‘참석하지만 식사는 안 할 때’만 따로 물은 공개 조사는 찾지 못했어요. 참석·불참 조사를 함께 보여 드려요.');
      out.evidence.push(EV.generalAttend[0], EV.absent);
    } else if (rel === 'coWork') {
      out.main = '10만 원';
      out.sub = '10만 원 60.1% · 5만 원 30%';
      out.evidence.push({ src: 'incruit', text: '일로 엮인 직장 동료 결혼식에 참석해 식사할 때: 10만 원 60.1%, 5만 원 30% (2023년 같은 조사에서는 덜 친한 동료에게 5만 원 65.1%가 1위)' });
    } else if (rel === 'coClose') {
      out.main = '10만~20만 원';
      out.sub = '10만 원이 가장 많고, 15만·20만 원도 27%';
      out.evidence.push({ src: 'incruit', text: '사적으로 친한 직장 동료 결혼식에 참석해 식사할 때: 10만 원 59.7%, 20만 원 14.3%, 15만 원 12.7%, 5만 원 9.4%' });
    } else if (rel === 'friend') {
      out.main = '10만~30만 원';
      out.sub = '친구 결혼식 참석 적정 금액 평균: 미혼 13만 원, 기혼 29만 원';
      out.evidence.push({ src: 'gayeon', text: '친구 결혼식에 참석할 때 적정 축의금 평균: 미혼 13만 원, 기혼 29만 원 (기혼은 ‘상대가 내 결혼식에 낸 금액’을 고려한다 60.6%)' });
      out.evidence.push(EV.generalAttend[0]);
    } else {
      out.main = '10만 원';
      out.sub = '참석할 때 가장 많은 금액 · 그다음 5만 원';
      noRelData();
      out.evidence.push(...EV.generalAttend);
    }
    if (rel === 'family') out.notes.push('가족·친척은 집안마다 정한 방식이 다른 경우가 많아요. 집안 어른과 상의하세요.');
    if (rel === 'client') out.notes.push('회사에 경조사비 기준이 있으면 그 기준을 먼저 따르세요.');
    if (attend !== 'absent') out.notes.push('호텔 결혼식이면 평균 12만 원으로 올라가요 (10만 원 57.2%, 20만 원 15.6%, 15만 원 9% — 신한은행 2024).');
    out.evidence.push(...EV.transfer);
    return out;
  }

  const api = { SRC, REL, suggest };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- 화면 ----------
  const { $, $$, esc } = window.EC;
  const st = { event: 'wedding', rel: 'coWork', attend: 'meal' };
  let last = null;

  function render() {
    $('#attendBox').classList.toggle('hide', st.event !== 'wedding');
    const r = suggest(st.event, st.rel, st.attend);
    last = r;
    $('#rTitle').textContent = `${st.event === 'wedding' ? '축의금' : '조의금'} · ${REL[st.rel]}`;
    $('#rMain').textContent = r.main;
    $('#rSub').textContent = r.sub;
    $('#rEv').innerHTML = r.evidence.map((e) => `<li>${esc(e.text)}<br><span class="hint">— ${esc(SRC[e.src])}</span></li>`).join('');
    $('#rNotes').innerHTML = r.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('');
  }
  function bindSeg(id, key) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      st[key] = b.dataset.v;
      $$(id + ' button').forEach((x) => x.classList.toggle('on', x === b));
      render();
    });
  }
  bindSeg('#evSeg', 'event'); bindSeg('#relSeg', 'rel'); bindSeg('#attSeg', 'attend');

  window.EC_SHARE_TEXT = () => last ? `${st.event === 'wedding' ? '축의금' : '조의금'}(${REL[st.rel]}) 조사로 본 금액: ${last.main} — ${last.sub}` : '축의금·조의금 정하기';
  render();
})();
