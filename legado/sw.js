/* Service Worker — app da Igreja Batista em Nova Metrópole
   Guarda o app no celular para abrir rápido e funcionar sem internet. */
var CACHE = 'ibnm-app-2.0.0';
var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './fonts/inter-latin-wght-normal.woff2',
  './fonts/inter-latin-wght-italic.woff2',
  './fonts/montserrat-latin-wght-normal.woff2',
  './fonts/fraunces-latin-wght-normal.woff2',
  './fonts/fraunces-latin-wght-italic.woff2',
  './fonts/fraunces-latin-ext-wght-normal.woff2',
  './js/config.js',
  './js/db.js',
  './js/pix.js',
  './js/ui.js',
  './js/views.js',
  './js/radio.js',
  './js/admin.js',
  './js/admin-radio.js',
  './js/admin-extra.js',
  './js/biblia.js',
  './js/comunidade.js',
  './js/ministerios.js',
  './js/financeiro.js',
  './js/extras.js',
  './js/app.js',
  './biblia/livros.json',
  './vendor/qrcode.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/logo.png',
  './icons/logo-claro.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(chaves.filter(function (k) {
        return k.indexOf('ibnm-app-') === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (evento) {
  var req = evento.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  /* banco de dados e login sempre direto na rede */
  if (url.hostname.indexOf('supabase.co') >= 0 || url.pathname.indexOf('/auth/v1') >= 0 || url.pathname.indexOf('/rest/v1') >= 0) return;

  /* páginas: rede primeiro, cache se estiver sem internet */
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0) {
    evento.respondWith(
      fetch(req).then(function (resp) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copia); });
        return resp;
      }).catch(function () {
        return caches.match(req).then(function (r) { return r || caches.match('./index.html'); });
      })
    );
    return;
  }

  /* arquivos do app: cache primeiro */
  evento.respondWith(
    caches.match(req).then(function (cacheado) {
      if (cacheado) return cacheado;
      return fetch(req).then(function (resp) {
        if (resp && resp.status === 200 && url.origin === location.origin) {
          var copia = resp.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copia); });
        }
        return resp;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});

/* ---------- notificações no celular (web push) ---------- */
self.addEventListener('push', function (evento) {
  var dados = {};
  try { dados = evento.data ? evento.data.json() : {}; } catch (e) { dados = { title: 'IBNM', body: evento.data ? evento.data.text() : '' }; }
  var titulo = dados.title || dados.titulo || 'Igreja IBNM';
  var opcoes = {
    body: dados.body || dados.corpo || '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: dados.tag || dados.id || 'ibnm',
    renotify: true,
    data: { link: dados.link || './#/novidades' },
    vibrate: [120, 60, 120]
  };
  evento.waitUntil(self.registration.showNotification(titulo, opcoes));
});

self.addEventListener('notificationclick', function (evento) {
  evento.notification.close();
  var link = (evento.notification.data && evento.notification.data.link) || './';
  var destino = new URL(link.indexOf('#') === 0 ? './' + link : link, self.registration.scope).href;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (lista) {
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].url.indexOf(self.registration.scope) === 0 && 'focus' in lista[i]) {
          lista[i].navigate(destino);
          return lista[i].focus();
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});

self.addEventListener('pushsubscriptionchange', function (evento) {
  evento.waitUntil(self.clients.matchAll().then(function (l) { l.forEach(function (c) { c.postMessage({ tipo: 'push-renovar' }); }); }));
});
