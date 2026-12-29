const SHELL_CACHE = 'saitama-shell-v30';
const MEDIA_CACHE = 'saitama-media-v1';

// Lightweight core shell (<150 KB). Heavy sprites (1.5 MB) and MediaPipe WASM/models (~36 MB)
// are cached lazily into immutable MEDIA_CACHE on first use so deploys never re-download 39 MB.
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

function resolveScopedUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

function isMediaOrMlAsset(pathname) {
  return (
    pathname.includes('/sprites/') ||
    pathname.includes('/images/') ||
    pathname.includes('/mediapipe/') ||
    pathname.includes('/wasm/')
  );
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL.map((item) => cache.add(resolveScopedUrl(item))),
        ),
      ),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== MEDIA_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  const isHtmlNav =
    req.mode === 'navigate' ||
    req.headers.get('accept')?.includes('text/html');

  if (isHtmlNav) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match(resolveScopedUrl('./index.html'))),
        ),
    );
    return;
  }

  // Immutable media & ML assets: cache-first in persistent MEDIA_CACHE (survives app shell updates)
  if (isMediaOrMlAsset(url.pathname)) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res.ok) {
              cache.put(req, res.clone());
            }
            return res;
          });
        }),
      ),
    );
    return;
  }

  // Versioned JS/CSS build chunks & static shell assets
  event.respondWith(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            cache.put(req, res.clone());
          }
          return res;
        });
      }),
    ),
  );
});
