const CACHE_NAME = 'waldkita-fuchsbau-v13';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/world_map.webp',
  './assets/actors.webp',
  './assets/props.webp',
  './assets/kids.webp',
  './assets/ch02_props.webp',
  './assets/ch03_props.webp',
  './assets/ch04_props.webp',
  './assets/ch05_props.webp',
  './assets/ch06_props.webp',
  './assets/fest_page1.webp',
  './assets/fest_page2.webp',
  './assets/fest_page3.webp',
  './assets/index-664VYBP5.js',
  './assets/index-BPBC-fhA.css',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', clone));
            return res;
          }
          return caches.match('./index.html', { ignoreSearch: true }).then(r => r || res);
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
