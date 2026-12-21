const CACHE_NAME = 'dash-comercial-sb-v2';
const APP_SHELL = ['/', '/manifest.webmanifest', '/pwa-icon-v2-192.png', '/pwa-icon-v2-512.png', '/apple-touch-icon-v2.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // Só os caches do próprio DASH: o app Robôs SB (/robos/) tem o dele, no mesmo site.
        keys.filter((key) => key.startsWith('dash-comercial-sb-') && key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // O app Robôs SB tem service worker próprio (/robos/sw.js); antes dele, a página não pode virar o "/" do DASH.
  if (url.pathname === '/robos' || url.pathname.startsWith('/robos/')) return;

  // Navegação: tenta sempre a versão nova e usa o shell apenas como contingência.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/', clone));
          return response;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Arquivos estáticos: cache rápido com atualização em segundo plano.
  if (['style', 'script', 'image', 'font', 'manifest'].includes(request.destination)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
