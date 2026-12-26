/* 포즈팝 서비스워커 — 인터넷이 되면 항상 최신 파일, 안 되면 저장해둔 파일 */
// 캐시 이름 = 앱 버전 (등록할 때 sw.js?v=버전 으로 넘겨준다 → version.js 한 곳에서 정해짐)
const CACHE = 'posepop-' + (new URL(location.href).searchParams.get('v') || 'dev');
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'i18n.js', 'segment.js', 'face.js', 'camera.js', 'remote.js', 'duo.js', 'ice.js', 'print.js', 'gesture.js', 'zoom.js', 'version.js', 'nav.js', 'export.js', 'deco.js', 'costume.js', 'single.js', 'retouch.js', 'retouch-ui.js', 'themes.js', 'props-hq.js', 'props-xmas.js', 'props-xmas-more.js', 'props-xmas-3d.js', 'props3d/santaHat.webp', 'props3d/antlers.webp', 'props3d/redNose.webp', 'props3d/giftBox.webp', 'props3d/earmuffs.webp', 'props3d/santaBeard.webp', 'props3d/elfHat.webp', 'props3d/hotCocoa.webp', 'props-valentine.js', 'props-more.js', 'characters.js', 'frames.js', 'qr.js', 'config.js', 'viewer.html', 'viewer.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'chars/poppy.webp', 'chars/poppy-wink.webp', 'chars/poppy-wow.webp', 'chars/poppy-puff.webp', 'chars/poppy-soft.webp', 'chars/poppy-pout.webp', 'chars/joy.webp', 'chars/joy-wink.webp', 'chars/joy-wow.webp', 'chars/joy-puff.webp', 'chars/joy-pout.webp', 'chars/joy-soft.webp',
  // 캐릭터 그림: 인터넷이 없어도 캐릭터를 쓸 수 있게 미리 저장
  ...['roar', 'skate', 'jump', 'wave', 'hole'].map((k) => `costumes/dino-${k}.webp`), ...[1, 2, 3, 4].map((i) => `costumes/bunny-${i}.webp`), ...[1, 2, 3, 4].map((i) => `costumes/puppy-${i}.webp`), ...['cat', 'bear', 'panda', 'penguin'].flatMap((n) => [1, 2, 3, 4].map((i) => `costumes/${n}-${i}.webp`)), 'costumes/hero-stand.webp', 'costumes/hero-fly.webp', 'costumes/hero-pose.webp', 'costumes/hero-lift.webp', 'costumes/hero-hole.webp', 'costumes/hero-lift-hole.webp', 'costumes/tkd-ready.webp', 'costumes/tkd-kick.webp', 'costumes/tkd-board.webp', 'costumes/tkd-medal.webp', 'costumes/tkd-hole.webp', 'scenes/xmas-village.webp', 'scenes/xmas-sleigh.webp', 'scenes/xmas-room.webp', 'scenes/xmas-snowman.webp', 'costumes/king-stand.webp', 'costumes/king-order.webp', 'costumes/king-throne.webp', 'costumes/king-manse.webp', 'costumes/king-hole.webp', ...[1, 2, 3, 4].flatMap((i) => [`costumes/ballet-${i}.webp`, `costumes/ballet-hole-${i}.webp`]), 'scenes/rocket.webp', 'scenes/stars.webp', 'scenes/moon.webp', 'scenes/alien.webp',
  ...['curtsy', 'wave', 'heart', 'tada', 'hole'].map((k) => `costumes/princess-${k}.webp`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== 'posepop-thumbs-' + CACHE.slice(8)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
