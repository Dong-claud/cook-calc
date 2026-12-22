// 인터넷이 되면 항상 최신 앱을, 안 되면 마지막으로 받은 앱을 연다.
// 시세 서버 같은 다른 주소의 요청은 건드리지 않는다.
const CACHE = 'bdo-calc';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/version.json')) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  const network = fetch(page ? url.href : e.request, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return network;
    // 신호가 약하면 4초까지만 기다리고 저장된 앱을 연다
    const late = new Promise((ok) => setTimeout(ok, 4000));
    const r = await Promise.race([network.catch(() => null), late]);
    return r && r.ok ? r : saved;
  })());
});
