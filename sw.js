const VERSION = 'tspdt-watchlist-v19';
const scope = self.registration.scope;
const abs = p => new URL(p, scope).href;
const CORE = [abs('./'), abs('index.html'), abs('manifest.webmanifest'),
  abs('icons/icon-192.png'), abs('icons/icon-512.png'), abs('icons/apple-touch-icon.png')];
const INDEX = abs('index.html');

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const final = new URL(res.url);
          const isIndex = final.pathname.endsWith('/index.html') || final.pathname.endsWith('/');
          if (res.ok && isIndex) {
            const copy = res.clone();
            caches.open(VERSION).then(c => c.put(INDEX, copy));
          }
          return res;
        })
        .catch(() => caches.match(INDEX).then(hit => hit || caches.match(abs('./'))))
    );
    return;
  }

  if (url.pathname.includes('/posters/')) {
    event.respondWith(
      caches.match(req).then(hit => {
        if (hit) return hit;
        return fetch(req).then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then(c => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});