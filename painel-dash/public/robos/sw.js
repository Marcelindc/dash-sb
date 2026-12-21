// App Robôs SB (/robos/). Serve para instalar no celular, abrir mesmo sem rede e receber os avisos dos robôs:
// a tela tenta sempre a versão nova; sem internet, abre a última guardada (os dados dos robôs nunca vêm do cache).
const CACHE_NAME = 'robos-sb-v1';
const APP_SHELL = ['/robos/', '/robos/manifest.webmanifest', '/robos/icone-192.png', '/robos/icone-512.png', '/robos/apple-touch-icon.png', '/robos/icone-aviso.png'];

// Aviso do servidor (robô sem sinal, robô voltou, teste): mostra a notificação e, com o app aberto, atualiza a tela.
self.addEventListener('push', (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = { texto: event.data ? event.data.text() : '' };
  }
  const quando = Date.parse(dados.quando || '');
  event.waitUntil((async () => {
    await self.registration.showNotification(dados.titulo || 'Robôs SB', {
      body: dados.texto || '',
      tag: dados.tag || 'robos-sb',
      renotify: true,
      icon: '/robos/icone-192.png',
      badge: '/robos/icone-aviso.png',
      timestamp: Number.isFinite(quando) ? quando : Date.now(),
      data: { url: dados.url || '/robos/' },
    });
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    janelas.forEach((janela) => janela.postMessage({ tipo: 'aviso-robos', dados }));
  })());
});

// Tocar no aviso abre o app (ou traz para a frente, se já estiver aberto).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url || '/robos/', self.location.origin).href;
  event.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aberta = janelas.find((janela) => new URL(janela.url).pathname.startsWith('/robos'));
    if (aberta) {
      await aberta.focus();
      return;
    }
    await self.clients.openWindow(destino);
  })());
});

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
        keys.filter((key) => key.startsWith('robos-sb-') && key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/robos/', clone));
          }
          return response;
        })
        .catch(() => caches.match('/robos/'))
    );
    return;
  }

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
