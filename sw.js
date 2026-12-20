// Gör att appen fungerar utan internet. Höj versionen när någon fil ändras.
const CACHE = 'traningslogg-v5';
const FILES = ['./', 'style.css', 'app.js', 'ovningar.js', 'traning.js', 'statistik.js', 'mat.js', 'jag.js', 'mat.json', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('traningslogg-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(e.request.mode === 'navigate' ? './' : e.request)) || fetch(e.request);
  })());
});
