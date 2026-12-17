/* حصون: الفتوحات — service worker
   يخزّن قشرة التطبيق حتى تفتح اللعبة بلا نت. */
const V = 'husoon-v1';
const SHELL = ['./', './index.html', './game.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null)))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V && k !== 'husoon-game-html').map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const name = url.pathname.split('/').pop();
  if (name === 'game.html' || name === 'index.html' || name === '') {
    e.respondWith((async () => {
      const c = await caches.open(V);
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh && fresh.ok) { c.put(req, fresh.clone()); return fresh; }
      } catch (err) {}
      const hit = await c.match(req, { ignoreSearch: true });
      return hit || Response.error();
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(V);
    const hit = await c.match(req, { ignoreSearch: true });
    return hit || fetch(req).catch(() => Response.error());
  })());
});
