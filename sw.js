/* Tawakkul — офлайн-версия приложения. */
const VERSION = 'tawakkul-20261207-testt';
const SCOPE = self.registration.scope;
const CACHE_PREFIX = 'tawakkul:' + SCOPE + ':';
const APP_CACHE = CACHE_PREFIX + VERSION;
const SHELL = new URL('index.html', SCOPE).href;
const ASSETS = [
  'assets/fonts/Kitab-Bold.woff2',
  'assets/fonts/Kitab-Regular.woff2',
  'assets/fonts/OldMadina.woff2',
  'assets/app/icon-192.png',
  'assets/app/icon-512.png',
];

async function installShell() {
  const response = await fetch(SHELL, { cache: 'reload' });
  if (!response.ok) throw new Error('Не удалось загрузить index.html');
  const html = await response.clone().text();
  const paths = new Set(ASSETS.map(path => new URL(path, SCOPE).href));
  for (const [, path] of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
    const url = new URL(path, SCOPE).href;
    if (url.startsWith(SCOPE)) paths.add(url);
  }
  const cache = await caches.open(APP_CACHE);
  await cache.addAll([...paths].map(url => new Request(url, { cache: 'reload' })));
  await cache.put(SHELL, response);
  await self.skipWaiting();
}
self.addEventListener('install', e => e.waitUntil(installShell()));

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== APP_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function serve(request, key) {
  const cache = await caches.open(APP_CACHE);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const response = await fetch(request);
    if (response.ok && response.status !== 206) {
      try { await cache.put(key, response.clone()); } catch (err) { /* Место в кэше может закончиться. */ }
    }
    return response;
  } catch (err) {
    return Response.error();
  }
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  const url = new URL(request.url);
  if (request.headers.has('range') || url.pathname.endsWith('.pdf')) return;
  if (request.mode === 'navigate') {
    const path = url.origin + url.pathname;
    if (path === SCOPE || path === SHELL) e.respondWith(serve(request, SHELL));
    return;
  }
  e.respondWith(serve(request, request.url));
});

/* нажатие на уведомление о намазе открывает приложение */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const app = cs.find(c => c.url.startsWith(SCOPE));
    return app ? app.focus() : self.clients.openWindow(new URL('./#/namaz', SCOPE).href);
  }));
});
