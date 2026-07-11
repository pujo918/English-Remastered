const CACHE_NAME = 'english-master-v1.0';
const STATIC_CACHE = 'em-static-v1.0';
const DATA_CACHE = 'em-data-v1.0';

const STATIC_FILES = [
  './',
  './index.html',
  './vocabulary.html',
  './grammar.html',
  './reading.html',
  './weakness.html',
  './settings.html',
  './css/main.css',
  './js/app.js',
  './js/db.js',
  './js/csv-parser.js',
  './js/vocabulary.js',
  './js/grammar.js',
  './js/reading.js',
  './js/weakness.js',
  './js/settings.js',
  './js/flashcard.js',
  './manifest.json'
];

const CSV_FILES = [
  './data/vocabulary_beginner.csv',
  './data/vocabulary_english.csv',
  './data/vocabulary_toefl.csv',
  './data/idiom.csv',
  './data/slang.csv',
  './data/grammar.csv',
  './data/reading.csv'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(STATIC_FILES);
    }).then(() => {
      return caches.open(DATA_CACHE).then((cache) => {
        return Promise.allSettled(
          CSV_FILES.map(file => cache.add(file).catch(err => console.warn('Cache miss:', file, err)))
        );
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter(name => name !== STATIC_CACHE && name !== DATA_CACHE)
          .map(name => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.pathname.endsWith('.csv')) {
    event.respondWith(
      caches.open(DATA_CACHE).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          const fetchPromise = fetch(request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => cachedResponse);
          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type === 'opaque') {
          return networkResponse;
        }
        const responseClone = networkResponse.clone();
        caches.open(STATIC_CACHE).then((cache) => {
          cache.put(request, responseClone);
        });
        return networkResponse;
      }).catch(() => {
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
