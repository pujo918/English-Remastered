const CACHE_NAME = 'english-master-v2.7';
const STATIC_CACHE = 'em-static-v2.7';
const DATA_CACHE = 'em-data-v2.7';

const STATIC_FILES = [
  './',
  './index.html',
  './vocabulary.html',
  './grammar.html',
  './reading.html',
  './listening.html',
  './weakness.html',
  './profile.html',
  './settings.html',
  './css/main.css',
  './js/app.js',
  './js/db.js',
  './js/audio.js',
  './js/mascot-dialogues.js',
  './js/mascot.js',
  './js/cloud-sync.js',
  './js/achievements.js',
  './js/profile.js',
  './js/listening.js',
  './data/listening_data.js',
  './js/csv-parser.js',
  './js/vocabulary.js',
  './js/grammar.js',
  './js/reading.js',
  './js/weakness.js',
  './js/settings.js',
  './data/data_fallback.js',
  './manifest.json'
];

const CSV_FILES = [
  './data/vocabulary_beginner.csv',
  './data/vocabulary_english.csv',
  './data/vocabulary_toefl.csv',
  './data/idiom.csv',
  './data/slang.csv'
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

  // Network-first for HTML, JS, CSS so updates appear immediately when online,
  // falling back to cache when offline.
  event.respondWith(
    fetch(request).then((networkResponse) => {
      if (networkResponse && networkResponse.status === 200 && networkResponse.type !== 'opaque') {
        const responseClone = networkResponse.clone();
        caches.open(STATIC_CACHE).then((cache) => {
          cache.put(request, responseClone);
        });
      }
      return networkResponse;
    }).catch(() => {
      return caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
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

// ─── Web Push Notification Handler (Anti-Double via unique tag) ──────────────
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Waktunya Belajar — English Master',
    body: 'Yuk luangkan 5 menit untuk review kosakata atau tonton 1 video listening hari ini!',
    tag: 'english-master-daily-reminder',
    url: './index.html'
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch (e) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: './assets/icons/icon-192.png',
      badge: './assets/icons/icon-96.png',
      tag: payload.tag || 'english-master-daily-reminder',
      renotify: false,
      data: { url: payload.url || './index.html' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || './index.html';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
