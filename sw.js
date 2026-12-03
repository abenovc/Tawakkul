/* Tawakkul — сервис-воркер: приложение открывается и работает без интернета.
   Ядро сайта кэшируется при установке, суры, страницы мусхафа, звуки и книги — при первом открытии. */
const VERSION = 'tawakkul-20261203-2242';
const CORE = ["./","index.html","manifest.webmanifest","css/style.css","js/alippe.js","js/core.js","js/extra.js","js/hadith.js","js/hifz.js","js/icons.js","js/practice.js","js/prayer.js","js/quran.js","js/search.js","js/translit.js","js/views.js","js/zikr.js","js/data/alippe.js","js/data/alippe_audio.js","js/data/asma.js","js/data/azkar.js","js/data/books.js","js/data/cities.js","js/data/hadith.js","js/data/lessons.js","js/data/letters.js","js/data/native.js","js/data/pages.js","js/data/quran.js","js/data/surahs.js","js/data/tajweed.js","assets/fonts/Kitab-Bold.woff2","assets/fonts/Kitab-Regular.woff2","assets/fonts/OldMadina.woff2","assets/app/apple-touch-icon.png","assets/app/favicon-32.png","assets/app/favicon.svg","assets/app/icon-192.png","assets/app/icon-512.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // аудио чтецов и шрифты Google — из сети
  // сама страница — сначала из сети, чтобы сразу видеть новую версию; без сети — из кэша
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // остальные файлы: сначала кэш, в фоне — обновление
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok && !url.pathname.endsWith('.pdf')) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
/* нажатие на уведомление о намазе открывает приложение */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./#/namaz')));
});
