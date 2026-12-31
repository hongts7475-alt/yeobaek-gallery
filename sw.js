// 여백 (YEOBAEK) Service Worker — Offline-capable PWA caching with relative subpath support
const CACHE_NAME = 'yeobaek-pwa-v5';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './src/main.js',
  './src/polarConfig.js',
  './src/billing.js',
  './src/patentEngine.js',
  './src/db.js',
  './src/presets.js',
  './src/icons.js',
  './src/renderer.js',
  './src/views/gallery.js',
  './src/views/editor.js',
  './src/views/camera.js',
  './src/styles/app.css',
  './public/samples/jeju-sunset.jpg',
  './public/samples/kyoto-alley.jpg',
  './public/samples/cafe-morning.jpg',
  './public/icons/icon-192.png',
  './public/icons/icon-512.png',
  './public/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache-first for fonts and sample/icon images
  if (
    url.origin.includes('fonts.googleapis.com') ||
    url.origin.includes('fonts.gstatic.com') ||
    url.pathname.includes('/public/')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
      })
    );
    return;
  }

  // Network-first for app shell (fresh updates when online, instant offline fallback)
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
