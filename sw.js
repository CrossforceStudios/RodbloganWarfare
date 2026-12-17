importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

// Reference Workbox modules at the top level (outside event listeners)
const { registerRoute } = workbox.routing;
const { NetworkFirst, CacheFirst, StaleWhileRevalidate } = workbox.strategies;
const { ExpirationPlugin } = workbox.expiration;
const { CacheableResponsePlugin } = workbox.cacheableResponse;
const { BackgroundSyncPlugin } = workbox.backgroundSync;

// Cache HTML pages (NetworkFirst ensures fresh content when online)
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new NetworkFirst({
    cacheName: 'html-pages',
    plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })],
  })
);

// Cache CSS and JS (StaleWhileRevalidate serves fast, updates in background)
registerRoute(
  ({ request }) =>
    request.destination === 'style' || request.destination === 'script',
  new StaleWhileRevalidate({
    cacheName: 'assets-cache',
    plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })],
  })
);

// Cache images (CacheFirst with 30-day expiration)
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'images-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 30 * 24 * 60 * 60 }),
    ],
  })
);

// Create a queue that retries failed requests for up to 24 hours
const bgSyncPlugin = new BackgroundSyncPlugin('api-retry-queue', {
  maxRetentionTime: 24 * 60, // Specified in minutes (24 hours)
});

// Intercept POST requests to your API and queue them if offline
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly({
    plugins: [bgSyncPlugin],
  }),
  'POST'
);

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'refresh-game-content') {
    const urlsToRefresh = [
      '/',
      '/posts/'
    ];

    event.waitUntil(
      Promise.all(
        urlsToRefresh.map((url) =>
          contentStrategy.handle({
            event,
            request: new Request(url),
          })
        )
      )
    );
  }
});