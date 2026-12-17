/* ===== service-worker.js - PWA Cache ===== */
var CACHE_NAME = 'rappels-pwa-v1';
var urlsToCache = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

// Installation du service worker
self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function (cache) {
                return cache.addAll(urlsToCache);
            })
            .catch(function (error) {
                console.error('Erreur installation SW:', error);
            })
    );
    self.skipWaiting();
});

// Activation du service worker
self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (cacheNames) {
            return Promise.all(
                cacheNames.filter(function (name) {
                    return name !== CACHE_NAME;
                }).map(function (name) {
                    return caches.delete(name);
                })
            );
        })
    );
    self.clients.claim();
});

// Gestion des requêtes réseau
self.addEventListener('fetch', function (event) {
    event.respondWith(
        caches.match(event.request)
            .then(function (response) {
                if (response) {
                    return response;
                }
                return fetch(event.request).catch(function () {
                    // En mode hors-ligne, retourner la page d'accueil
                    if (event.request.headers.get('accept').indexOf('text/html') !== -1) {
                        return caches.match('./index.html');
                    }
                });
            })
    );
});
