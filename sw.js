// 테스트웹앱 프로그램 — 화면 파일을 폰에 저장해 인터넷 없이도 열리게 한다. (tools/build.mjs 가 만듦, 직접 고치지 말 것)
const CACHE = 'test-webapp-v1.0.3';
const FILES = ['./', 'gate.js', 'acquisition-tax/app.js', 'acquisition-tax/index.html', 'age/app.js', 'age/index.html', 'assets/common.css', 'assets/common.js', 'assets/promo.js', 'bg-remove/app.js', 'bg-remove/index.html', 'bmr/app.js', 'bmr/index.html', 'brokerage/app.js', 'brokerage/index.html', 'car-tax/app.js', 'car-tax/index.html', 'charcount/app.js', 'charcount/index.html', 'dday/app.js', 'dday/index.html', 'discharge/app.js', 'discharge/index.html', 'electricity/app.js', 'electricity/index.html', 'gift-money/app.js', 'gift-money/index.html', 'gpa/app.js', 'gpa/index.html', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'index.html', 'insurance/app.js', 'insurance/index.html', 'ladder/app.js', 'ladder/index.html', 'loan/app.js', 'loan/index.html', 'lunar/app.js', 'lunar/data.js', 'lunar/index.html', 'lunch/app.js', 'lunch/data.js', 'lunch/index.html', 'manifest.webmanifest', 'ovulation/app.js', 'ovulation/index.html', 'personality/app.js', 'personality/index.html', 'pyeong/app.js', 'pyeong/index.html', 'reaction/app.js', 'reaction/index.html', 'remodel-cost/app.js', 'remodel-cost/index.html', 'roulette/app.js', 'roulette/index.html', 'salary/app.js', 'salary/data.js', 'salary/index.html', 'severance/app.js', 'severance/index.html', 'timer/app.js', 'timer/index.html', 'typing/app.js', 'typing/index.html', 'unemployment/app.js', 'unemployment/index.html', 'updater.js', 'vat/app.js', 'vat/index.html', 'weekly-pay/app.js', 'weekly-pay/index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(new Request(f, { cache: 'no-cache' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('test-webapp-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 파일 주고받기 — 모든 앱 공통(고칠 때는 집 PC '클로드\도구\웹앱비밀번호\sw.src.js' 를 바꿔 한꺼번에 넣는다)
// 인터넷이 되면 새 파일, 늦거나(화면 3초·나머지 10초, 저장본으로 연 화면은 모두 3초) 끊기거나 오류 답이 오면 저장해 둔 파일을 준다.
const fromSaved = new Set(); // 저장본으로 연 화면 — 나머지 파일도 저장본으로 줘서 버전이 섞이지 않게 한다
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (typeof LIB === 'string' && q.url === LIB) { e.respondWith(caches.match(LIB).then((r) => r || fetch(q))); return; }
  if (u.origin !== location.origin || u.searchParams.has('upd')) return; // 새 버전 확인은 늘 서버에서
  const page = q.mode === 'navigate', id = u.origin + u.pathname; // ?t= ?v= 가 달라도 한 벌만 저장
  let keep = Promise.resolve();
  const net = fetch(q, { cache: 'no-cache' }).then((r) => {
    if (r.status === 200 && r.type === 'basic') { const copy = r.clone(); keep = caches.open(CACHE).then((c) => c.put(id, copy)).catch(() => {}); }
    return r;
  });
  e.waitUntil(net.then(() => keep, () => {}));
  e.respondWith((async () => {
    const old = await caches.open(CACHE).then((c) => c.match(id, { ignoreSearch: true, ignoreVary: true })).catch(() => null);
    if (!old) {
      try { return await net; } catch (x) { return page && id !== self.registration.scope && await caches.match(self.registration.scope) ? Response.redirect(self.registration.scope) : Response.error(); }
    }
    if (!page && q.destination && fromSaved.has(e.clientId)) return old;
    const r = await Promise.race([net.catch(() => null), new Promise((ok) => setTimeout(ok, page || fromSaved.has(e.clientId) ? 3000 : 10000))]);
    if (r && (r.ok || r.type === 'opaqueredirect')) return r;
    if (page && e.resultingClientId) fromSaved.add(e.resultingClientId);
    return old;
  })());
});
