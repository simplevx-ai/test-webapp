// 첫 화면 목록·sitemap.xml·sw.js 를 다시 만든다. 계산기를 고치거나 버전을 올린 뒤: node tools/build.mjs
// 버전은 index.html 의 APP_VERSION 에서 읽는다 (sw.js CACHE 와 항상 같게).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://simplevx-ai.github.io/test-webapp/';
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// common.js 에서 TOOLS 목록 읽기
const ctx = { window: {}, document: { readyState: 'complete', querySelector: () => null, body: { dataset: {} } }, navigator: {}, location: { protocol: 'file:' } };
ctx.document.addEventListener = () => {};
vm.createContext(ctx);
try { vm.runInContext(rd('assets/common.js'), ctx); } catch (e) { /* decorate 는 node 에서 실패해도 됨 */ }
const TOOLS = ctx.window.EC && ctx.window.EC.TOOLS;
if (!TOOLS || TOOLS.length !== 30) throw new Error('TOOLS 30개를 못 읽음');

const missing = TOOLS.filter((t) => !fs.existsSync(path.join(ROOT, t.slug, 'index.html')));
if (missing.length) console.warn('아직 없는 계산기:', missing.map((t) => t.slug).join(', '));

// 검색용 낱말: 이름 + 페이지 <title> 낱말
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const keyOf = (t) => {
  let extra = '';
  try { extra = (rd(path.join(t.slug, 'index.html')).match(/<title>([^<]*)/) || [])[1] || ''; } catch (e) {}
  return (t.name + extra + t.slug).replace(/\s/g, '').toLowerCase();
};
const cats = [...new Set(TOOLS.map((t) => t.cat))];
const list = cats.map((c) => `  <section class="card cat"><h2>${esc(c)}</h2><div class="tools">\n${TOOLS.filter((t) => t.cat === c).map((t) => `    <a href="${t.slug}/" data-k="${esc(keyOf(t))}"><span class="ic">${t.icon}</span>${esc(t.name)}</a>`).join('\n')}\n  </div></section>`).join('\n');
let home = rd('index.html');
home = home.replace(/<!-- LIST:START[^>]*-->[\s\S]*?<!-- LIST:END -->/, `<!-- LIST:START (tools/build.mjs 가 채움) -->\n${list}\n<!-- LIST:END -->`);
fs.writeFileSync(path.join(ROOT, 'index.html'), home);

const ver = (home.match(/APP_VERSION\s*=\s*'([\d.]+)'/) || [])[1];
if (!ver) throw new Error('APP_VERSION 없음');

// sitemap
const day = new Date().toISOString().slice(0, 10);
const urls = [''].concat(TOOLS.filter((t) => !missing.includes(t)).map((t) => t.slug + '/'));
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${BASE}${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);

// sw.js: 모든 화면 파일 (tools/, _template/, icons/make_icon.py 빼고)
const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir ? dir + '/' + f.name : f.name;
    if (f.name.startsWith('.') || ['tools', '_template', 'node_modules'].includes(f.name)) continue;
    if (f.isDirectory()) walk(rel);
    else if (/\.(html|js|css|json|webmanifest|png|svg|webp)$/.test(f.name) && rel !== 'sw.js') files.push(rel);
  }
})('');
files.sort();
const sw = `// 테스트웹앱 프로그램 — 화면 파일을 폰에 저장해 인터넷 없이도 열리게 한다. (tools/build.mjs 가 만듦, 직접 고치지 말 것)
const CACHE = 'test-webapp-v${ver}';
const FILES = ['./', ${files.map((f) => `'${f}'`).join(', ')}];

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
`;
fs.writeFileSync(path.join(ROOT, 'sw.js'), sw);
console.log(`v${ver} · 계산기 ${TOOLS.length - missing.length}/30 · 캐시 파일 ${files.length}개 · sitemap ${urls.length}개`);
