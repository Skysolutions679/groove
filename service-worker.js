'use strict';

const CACHE_NAME = 'otara-shell-v8';
const APP_PATH = '/index.html';
const SHELL_PATHS = [
  APP_PATH,
  '/css/styles.css',
  '/js/app.js',
  '/manifest.json',
  '/icons/icon.svg',
  '/images/logo.png',
  '/images/hero-poster.svg',
  '/offline.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const responses = await Promise.all(SHELL_PATHS.map(async (path) => {
      const request = new Request(path, { cache: 'reload' });
      const response = await fetch(request);
      if (!response.ok) throw new Error(`Unable to cache ${path}: ${response.status}`);
      return [request, response];
    }));

    for (const [request, response] of responses) {
      await cache.put(request, response.clone());
    }
    await cache.put(new Request('/'), responses[0][1].clone());
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith('otara-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
          return response;
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) ||
          (await cache.match('/')) ||
          (await cache.match('/offline.html'));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch {
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
