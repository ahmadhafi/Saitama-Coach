const CACHE_NAME = 'saitama-project-v22';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './images/aerobic-cardio.jpg',
  './images/challenge-dumbbell.jpg',
  './images/challenge-abs.jpg',
  './images/challenge-fullbody.jpg',
  './images/challenge-lowerbody.jpg',
  './images/focus-arm.jpg',
  './images/hero-saitama.jpg',
  './sprites/side_lying_stretch.jpg',
  './sprites/side_plank.jpg',
  './sprites/superman.jpg',
  './sprites/quad_stretch.jpg',
  './sprites/hamstring_stretch.jpg',
  './sprites/wrist_curl.jpg',
  './sprites/chair_dip.jpg',
  './sprites/calf_raise.jpg',
  './sprites/wall_sit.jpg',
  './sprites/bicycle_crunch.jpg',
  './sprites/chest_stretch.jpg',
  './sprites/bulgarian_split.jpg',
  './sprites/plank_hold.jpg',
  './sprites/cobra_stretch.jpg',
  './sprites/child_pose.jpg',
  './sprites/glute_bridge.jpg',
  './sprites/russian_twist.jpg',
  './sprites/jumping_jacks.jpg',
  './sprites/high_knees.jpg',
  './sprites/mountain_climber.jpg',
  './sprites/burpee.jpg',
  './sprites/skater_hop.jpg',
  './sprites/butt_kicks.jpg',
  './sprites/squat.jpg',
  './sprites/goblet_squat.jpg',
  './sprites/pushup.jpg',
  './sprites/situp.jpg',
  './sprites/reverse_lunge.jpg',
  './sprites/rdl.jpg',
  './sprites/overhead_press.jpg',
  './sprites/floor_press.jpg',
  './sprites/row.jpg',
  './sprites/curl.jpg',
  './sprites/tricep_ext.jpg',
  './sprites/lateral_raise.jpg',
  './sprites/leg_raise.jpg',
  './sprites/core_hold.jpg',
  './wasm/pose_biomechanics.wasm',
  './mediapipe/models/pose_landmarker_full.task',
  './mediapipe/wasm/vision_wasm_internal.js',
  './mediapipe/wasm/vision_wasm_internal.wasm',
  './mediapipe/wasm/vision_wasm_module_internal.js',
  './mediapipe/wasm/vision_wasm_module_internal.wasm',
];

function resolveScopedUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL.map((item) => cache.add(resolveScopedUrl(item))),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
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
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match(resolveScopedUrl('./index.html'))),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      });
    }),
  );
});
