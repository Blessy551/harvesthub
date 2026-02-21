// HarvestHub P1: Offline Service Worker
const CACHE_NAME = 'harvesthub-v1';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll([
                '/',
                '/locales/en.json',
                '/locales/te.json',
                '/locales/hi.json',
            ]);
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        fetch(event.request).catch(() =>
            caches.match(event.request).then((r) => r || new Response('Offline', { status: 503, statusText: 'Service Unavailable' }))
        )
    );
});
