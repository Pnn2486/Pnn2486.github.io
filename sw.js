// Network first so updates show at once; the saved copy is used when offline.
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open('study-clock').then(cache => cache.addAll(FILES))));
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open('study-clock').then(async cache => {
    try {
      const fresh = await fetch(e.request, { cache: 'no-cache' });
      if (fresh.ok) cache.put(e.request, fresh.clone());
      return fresh;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  }));
});
