/* 포즈팝 서비스워커 — 인터넷이 되면 항상 최신 파일, 안 되면 저장해둔 파일 */
const CACHE = 'posepop-v111';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'i18n.js', 'segment.js', 'remote.js', 'duo.js', 'ice.js', 'print.js', 'zoom.js', 'deco.js', 'costume.js', 'themes.js', 'props-hq.js', 'props-xmas.js', 'props-xmas-more.js', 'props-valentine.js', 'props-more.js', 'characters.js', 'frames.js', 'qr.js', 'config.js', 'viewer.html', 'viewer.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
