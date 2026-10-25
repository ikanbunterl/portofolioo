/* Buku Sketsa — service worker
   Versi: naikkan CACHE_VERSION setiap deploy agar cache lama dibersihkan. */
const CACHE_VERSION = 'buku-sketsa-v2.1.0';
const OFFLINE_URL = './offline.html';

const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './data.js',
  './script.js',
  './manifest.webmanifest',
  OFFLINE_URL,
  './assets/icons/favicon-16.png',
  './assets/icons/favicon-32.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/maskable-512.png',
  './assets/fonts/fonts.css',
  './assets/fonts/caveat-700.woff2',
  './assets/fonts/kalam-400.woff2',
  './assets/fonts/kalam-700.woff2',
  './assets/fonts/patrick-hand-400.woff2',
  './assets/cursors/pencil.png',
  './assets/cursors/brush.png',
  './assets/cursors/ink.png',
  './assets/cursors/eraser.png',
  './assets/img/noise.png',
  './assets/img/stain-1.png',
  './assets/img/stain-2.png',
  './assets/img/portrait-beach-400.webp',
  './assets/img/portrait-beach-600.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // Satu file gagal jangan menggagalkan seluruh instalasi.
    await Promise.all(CORE_ASSETS.map((url) => cache.add(url).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const index = await cache.match('./index.html');
    if (index) return index;
    return cache.match(OFFLINE_URL);
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  return cached || network || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  const isDoc = /\.(?:html|css|js|webmanifest)$/.test(url.pathname);
  event.respondWith(isDoc ? networkFirst(request) : staleWhileRevalidate(request));
});
