// 본업 문의 배너 (방충망·벽걸이TV 시공 카톡 상담) — 앱 4개 공통, 2026-12-17
// 쓰는 법: <script src="promo.js" data-at="#view" data-pos="after|before|end|keep-end"></script>
//   after/before = 그 요소 뒤/앞, end = 그 요소 안 맨 끝, keep-end = 안 맨 끝 + 다시 그려져도 맨 끝 유지
(function () {
  var KAKAO = 'https://open.kakao.com/o/g9dwThZi';
  var me = document.currentScript || {};
  var ds = me.dataset || {};
  var css = '.hp-box{max-width:640px;width:calc(100% - 24px);margin:16px auto;padding:14px 16px;background:#fff8db;border:1.5px solid #f2c94c;border-radius:14px;color:#3d3200;font-family:inherit;box-sizing:border-box;text-align:left}' +
    '.hp-box .hp-t{font-weight:800;font-size:16px}.hp-box .hp-s{font-size:14.5px;margin-top:3px}' +
    '.hp-box .hp-a{display:block;margin-top:10px;padding:11px 12px;border-radius:10px;background:#fee500;color:#191600;font-weight:800;font-size:15.5px;text-align:center;text-decoration:none}' +
    '.hp-box .hp-m{font-size:12px;color:#8a7a3a;margin-top:6px;text-align:center}';
  function box() {
    var a = document.createElement('aside');
    a.className = 'hp-box';
    a.innerHTML = '<div class="hp-t">🏠 방충망 · 벽걸이TV 시공</div>' +
      '<div class="hp-s">전문가가 문제없이 시공 가능합니다</div>' +
      '<a class="hp-a" href="' + KAKAO + '" target="_blank" rel="noopener">카톡 상담하기 →</a>' +
      '<div class="hp-m">이 앱을 만든 사람이 직접 하는 일이에요</div>';
    return a;
  }
  function run() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var t = document.querySelector(ds.at || 'main') || document.body;
    var pos = ds.pos || 'end', b = box();
    if (pos === 'after') t.parentNode.insertBefore(b, t.nextSibling);
    else if (pos === 'before') t.parentNode.insertBefore(b, t);
    else {
      t.appendChild(b);
      if (pos === 'keep-end') new MutationObserver(function () { if (t.lastElementChild !== b) t.appendChild(b); }).observe(t, { childList: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
