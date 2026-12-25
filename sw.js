// 테스트웹앱 프로그램 — 화면 파일을 폰에 저장해 인터넷 없이도 열리게 한다. (tools/build.mjs 가 만듦, 직접 고치지 말 것)
const CACHE = 'test-webapp-v1.0.2';
const FILES = ['./', 'gate.js', 'acquisition-tax/app.js', 'acquisition-tax/index.html', 'age/app.js', 'age/index.html', 'assets/common.css', 'assets/common.js', 'assets/promo.js', 'bg-remove/app.js', 'bg-remove/index.html', 'bmr/app.js', 'bmr/index.html', 'brokerage/app.js', 'brokerage/index.html', 'car-tax/app.js', 'car-tax/index.html', 'charcount/app.js', 'charcount/index.html', 'dday/app.js', 'dday/index.html', 'discharge/app.js', 'discharge/index.html', 'electricity/app.js', 'electricity/index.html', 'gift-money/app.js', 'gift-money/index.html', 'gpa/app.js', 'gpa/index.html', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'index.html', 'insurance/app.js', 'insurance/index.html', 'ladder/app.js', 'ladder/index.html', 'loan/app.js', 'loan/index.html', 'lunar/app.js', 'lunar/data.js', 'lunar/index.html', 'lunch/app.js', 'lunch/data.js', 'lunch/index.html', 'manifest.webmanifest', 'ovulation/app.js', 'ovulation/index.html', 'personality/app.js', 'personality/index.html', 'pyeong/app.js', 'pyeong/index.html', 'reaction/app.js', 'reaction/index.html', 'remodel-cost/app.js', 'remodel-cost/index.html', 'roulette/app.js', 'roulette/index.html', 'salary/app.js', 'salary/data.js', 'salary/index.html', 'severance/app.js', 'severance/index.html', 'timer/app.js', 'timer/index.html', 'typing/app.js', 'typing/index.html', 'unemployment/app.js', 'unemployment/index.html', 'updater.js', 'vat/app.js', 'vat/index.html', 'weekly-pay/app.js', 'weekly-pay/index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('test-webapp-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
