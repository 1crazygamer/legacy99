const CACHE_NAME = 'legacy99-v4.5.0';
const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './styles/main.css',
  './assets/icon.svg',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './src/main.js',
  './src/data/archetypes.js',
  './src/data/badges.js',
  './src/data/fiba.js',
  './src/data/nbaRosters.js',
  './src/engine/simEngine.js',
  './src/engine/seasonFlow.js',
  './src/engine/tradeEngine.js',
  './src/engine/storage.js',
  './src/ui/icons.js',
  './src/ui/navDrawer.js',
  './src/ui/creator.js',
  './src/ui/careerView.js',
  './src/ui/leagueView.js',
  './src/ui/brandDealsView.js',
  './src/ui/modals.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first so GitHub Pages updates appear immediately, with offline cache fallback
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
