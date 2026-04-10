const CACHE_NAME = 'ataturk-api-v1.0';
const ASSETS = [
    './',
    './bugun.html',
    './assets/css/bugun.css',
    './assets/js/bugun.js',
    './assets/img/main-logo.svg',
    './assets/img/ata.webp'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.map((k) => {
                    if (k !== CACHE_NAME) return caches.delete(k);
                })
            );
        })
    );
});

self.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET') return;
    
    if (e.request.url.includes('/api/')) {
        e.respondWith(
            caches.open(CACHE_NAME).then(async (cache) => {
                try {
                    const response = await fetch(e.request);
                    cache.put(e.request, response.clone());
                    return response;
                } catch (err) {
                    const cachedResponse = await cache.match(e.request);
                    if (cachedResponse) return cachedResponse;
                    throw err;
                }
            })
        );
        return;
    }

    e.respondWith(
        caches.match(e.request).then((res) => {
            return res || fetch(e.request).then((netRes) => {
                return caches.open(CACHE_NAME).then((cache) => {
                    cache.put(e.request, netRes.clone());
                    return netRes;
                });
            });
        })
    );
});
