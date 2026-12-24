const CACHE_NAME = 'legacy99-v6.0.1';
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
  './src/engine/arenaEngine.js',
  './src/engine/chemistryRivalry.js',
  './src/engine/draftScoutingEngine.js',
  './src/engine/dynastyEngine.js',
  './src/engine/freeAgencyEngine.js',
  './src/engine/injuryEngine.js',
  './src/engine/simEngine.js',
  './src/engine/seasonFlow.js',
  './src/engine/tradeEngine.js',
  './src/engine/storage.js',
  './src/ui/icons.js',
  './src/ui/navDrawer.js',
  './src/ui/creator.js',
  './src/ui/careerView.js',
  './src/ui/leagueView.js',
  './src/ui/arenaView.js',
  './src/ui/draftScoutingView.js',
  './src/ui/dynastyView.js',
  './src/ui/transactionsView.js',
  './src/ui/brandDealsView.js',
  './src/ui/modals.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        APP_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      ))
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

  // Network-first with HTTP revalidation so updated ES modules never clash with stale disk cache
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true })
          .then((cached) => cached || caches.match('./index.html'))
      )
  );
});
