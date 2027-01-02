const CACHE_NAME = 'mmmmh2o-shell-v2';
const PRECACHE_PATHS = [
  './',
  './en/',
  './notes/',
  './notes/en/',
  './offline.html',
  './manifest.json',
  './assets/css/style.css',
  './assets/js/theme.js',
  './assets/js/script.js',
  './assets/js/nav-prefetch.js',
  './assets/js/unified-search.js',
  './assets/js/pwa.js',
  './assets/images/avatar-48.avif',
  './assets/images/avatar-96.avif',
  './assets/images/avatar-144.avif',
  './assets/images/avatar-192.avif',
  './assets/images/pwa-192.png',
  './assets/images/pwa-512.png',
  './assets/images/pwa-maskable-512.png'
];
const STATIC_RE = /\.(?:css|js|mjs|png|jpe?g|webp|avif|svg|ico|woff2?|ttf)$/i;
const DATA_RE = /\.(?:json|xml|txt)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(PRECACHE_PATHS.map(async (path) => {
      const url = new URL(path, self.registration.scope).href;
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response && response.ok) await cache.put(url, response);
      } catch (error) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        const offlineUrl = new URL('./offline.html', self.registration.scope).href;
        const offline = await cache.match(offlineUrl);
        if (offline) return Response.redirect(offlineUrl, 302);
        return Response.error();
      }
    })());
    return;
  }

  if (STATIC_RE.test(url.pathname)) {
    const network = fetch(request).then(async (response) => {
      if (response && response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    }).catch(() => null);
    event.waitUntil(network.then(() => undefined));
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      const response = await network;
      return response || Response.error();
    })());
    return;
  }

  if (DATA_RE.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await cache.match(request, { ignoreSearch: true });
        return cached || Response.error();
      }
    })());
  }
});
