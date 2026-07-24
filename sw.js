const CACHE_NAME = 'obstacle-cam-v1';
const urlsToCache = [
  './index.html',
  './style.css',
  './script.js',
  './manifest.json'
];

// インストール時にファイルをスマホに保存（キャッシュ）
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

// ネットが切れていても保存したファイルからアプリを起動
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});