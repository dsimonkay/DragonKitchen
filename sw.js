// Net nélkül is működjön: a mentett változat indul, az újabbat a háttérben tölti le,
// és az a következő indításkor jelenik meg.
const CACHE = 'sarkanykonyha-2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const ZENE = ['feszek1.mp3', 'feszek2.mp3', 'erdo1.mp3', 'erdo2.mp3', 'erdo3.mp3', 'konyha1.mp3', 'konyha2.mp3',
  'konyha3.mp3', 'altato.mp3', 'diszko.mp3', 'repul.mp3', 'hangok.flac'].map(f => 'zene/' + f);
const friss = f => new Request(f, { cache: 'reload' });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(friss))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('sarkanykonyha-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// A játék indulás után kéri a zenék előre letöltését, így az nem tartja fel a betöltést.
self.addEventListener('message', e => {
  if (e.data !== 'zene') return;
  e.waitUntil(caches.open(CACHE).then(async c => {
    for (const f of ZENE) if (!(await c.match(f))) await c.add(f).catch(() => {});
  }));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const saved = await cache.match(e.request, { ignoreSearch: true });
    if (saved && url.pathname.includes('/zene/')) return saved;
    const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(r => {
      if (r.ok && r.status === 200) cache.put(e.request, r.clone());
      return r;
    });
    if (saved) {
      e.waitUntil(fresh.catch(() => {}));
      return saved;
    }
    return fresh;
  }));
});
