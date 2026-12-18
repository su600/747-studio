/* Only the explicitly listed studio shell is cached. Bump VERSION on release. */
const VERSION = 'v35';
const CACHE_PREFIX = '747-su600-cn-studio-shell-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const APP_PATHS = new Set(['/studio/', '/studio/index.html']);
const STATIC_PATHS = new Set([
  '/studio/manifest.webmanifest',
  '/studio/icons/icon-180.png',
  '/studio/icons/icon-192.png',
  '/studio/icons/icon-512.png',
  '/studio/icons/icon-512-maskable.png',
]);
const APP_KEY = new URL('/studio/', self.location.origin).href;
const PRECACHE = [APP_KEY, ...Array.from(STATIC_PATHS, path =>
  new URL(path, self.location.origin).href)];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Installation fails rather than claiming offline support for an incomplete shell.
    await cache.addAll(PRECACHE.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function cachedApp() {
  try {
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(APP_KEY);
  } catch (_) {
    return undefined;
  }
}

async function navigate(request) {
  const controller = new AbortController();
  // Avoid a hung connection blocking an already-cached offline launch indefinitely.
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(request, { cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);
    if (response.status >= 500) {
      const fallback = await cachedApp();
      if (fallback) return fallback;
    }
    const requested = new URL(request.url);
    const finalURL = new URL(response.url);
    const contentType = response.headers.get('content-type') || '';
    // Never let query-specific, redirected-away, or non-HTML responses replace the shell.
    if (response.status === 200 && !requested.search &&
        finalURL.origin === self.location.origin && APP_PATHS.has(finalURL.pathname) &&
        !finalURL.search && contentType.toLowerCase().includes('text/html')) {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(APP_KEY, response.clone());
      } catch (_) {
        // A storage failure must not break an otherwise successful online load.
      }
    }
    return response;
  } catch (_) {
    const fallback = await cachedApp();
    return fallback || new Response('摄影棚离线缓存不可用，请联网后重试。', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' && APP_PATHS.has(url.pathname)) {
    event.respondWith(navigate(request));
  } else if (!url.search && STATIC_PATHS.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
