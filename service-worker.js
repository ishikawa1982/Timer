/**
 * service-worker.js — Offline cache for the Clockwork Reunion Timer.
 *
 * Uses a simple cache-first strategy over the app shell so the whole
 * experience (including the vendored GSAP library) works with no network.
 * Bump CACHE_VERSION whenever the shell changes to invalidate old caches.
 */

const CACHE_VERSION = 'crt-v1';
const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.webmanifest',
  './assets/vendor/gsap.min.js',
  './assets/js/timer.js',
  './assets/js/audio.js',
  './assets/js/scene.js',
  './assets/js/characters.js',
  './assets/images/icon-192.png',
  './assets/images/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          // Cache same-origin successful responses for next time.
          if (response.ok && new URL(request.url).origin === self.location.origin) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
