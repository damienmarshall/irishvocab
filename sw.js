// Irish Vocab Learner — service worker.
//
// Exists so the site is installable as a PWA (Android share-sheet capture
// needs an installed PWA with a share_target in the manifest). It also gives a
// basic offline shell. The app talks to Supabase directly; those responses are
// never cached here.

const CACHE = 'irish-vocab-v1';
const CORE = ['./', './index.html', './site.webmanifest', './icon128.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Navigations (including the share-target ?capture=1&text=... URL) go
  // network-first so the query params always reach the page; fall back to the
  // cached shell when offline.
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('./index.html')));
    return;
  }

  // Same-origin static assets: cache-first.
  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request)));
  }
});
