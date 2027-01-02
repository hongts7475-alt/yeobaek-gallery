// 여백 (YEOBAEK) Service Worker v9 — 5개국어 지원 + Vite 번들 호환 + 라이선스 API 캐시 우회
const CACHE_NAME = 'yeobaek-pwa-v9';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
/*__VITE_ASSETS__*/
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

  // 라이선스 인증·결제 외부 API는 절대 캐시하지 않음
  if (
    url.hostname.includes('compass-ai.biz') ||
    url.hostname.includes('polar.sh') ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  // 폰트 및 정적 이미지: Cache-first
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

  // 앱 셸(HTML·번들 JS·CSS): Network-first + 오프라인 폴백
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
