/* HALF-LIGHT service worker — offline app shell.
 * Cache-first for assets, network-first for navigations with a cached
 * index.html fallback. Only same-origin GET requests are cached.
 */
const VERSION = 'half-light-v2-2026-12-18';
const CACHE = VERSION;

const PRECACHE = [
  './index.html',
  './styles.css',
  './styles-game.css',
  './styles-cards.css',
  './styles-overlays.css',
  './styles-extra.css',
  './styles-expansion.css',
  './styles-codex.css',
  './styles-atmosphere.css',
  './styles-meta.css',
  './js/data.js',
  './js/art.js',
  './js/expansion.js',
  './js/art-expansion.js',
  './js/fx.js',
  './js/engine.js',
  './js/flow.js',
  './js/codex.js',
  './js/atmosphere.js',
  './js/pwa.js',
  './assets/fonts/cinzel.woff2',
  './assets/fonts/cormorant.woff2',
  './assets/fonts/cormorant-italic.woff2',
  './assets/fonts/outfit.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './manifest.webmanifest',
  './sw.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => {
        // First install takes over immediately; updates wait for the user.
        if (!self.registration.active) return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('half-light-') && key !== CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Navigations: network first, fall back to the cached shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok && !url.search) {
            const cache = await caches.open(CACHE);
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch {
          const cache = await caches.open(CACHE);
          const cached =
            (await cache.match(request, { ignoreSearch: true })) ||
            (await cache.match('./index.html'));
          return cached || Response.error();
        }
      })()
    );
    return;
  }

  // Everything else: cache first, then network, then cache the result.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.status === 200) {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return Response.error();
      }
    })()
  );
});
