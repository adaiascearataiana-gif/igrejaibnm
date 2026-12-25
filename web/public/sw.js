/* Service worker — IBNM 3.0
   - Bíblia e ícones: cache primeiro (funcionam sem internet)
   - Páginas: rede primeiro, cai para o cache / tela offline
   - Push: mostra notificação e abre o link ao tocar */
const VERSAO = 'ibnm3-v1';
const ESTATICO = VERSAO + '-estatico';
const PAGINAS = VERSAO + '-paginas';
const PRE = ['/', '/offline', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/biblia/livros.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ESTATICO).then((c) => c.addAll(PRE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSAO)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'pular') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Supabase, YouTube etc.: direto na rede
  // Bíblia, ícones, fontes e chunks do Next: cache primeiro
  if (url.pathname.startsWith('/biblia/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/_next/static/') || /\.(woff2|png|jpg|svg|webp)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((resp) => { if (resp.ok) { const cp = resp.clone(); caches.open(ESTATICO).then((c) => c.put(req, cp)); } return resp; })));
    return;
  }
  // Navegação: rede primeiro, depois cache, depois offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((resp) => { const cp = resp.clone(); caches.open(PAGINAS).then((c) => c.put(req, cp)); return resp; }).catch(() => caches.match(req).then((r) => r || caches.match('/offline').then((o) => o || caches.match('/')))));
  }
});

self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { titulo: 'IBNM', corpo: e.data && e.data.text() }; }
  const titulo = d.titulo || d.title || 'IBNM';
  const opts = { body: d.corpo || d.body || '', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { link: d.link || d.url || '/' }, tag: d.tag || 'ibnm', renotify: true, vibrate: [80, 40, 80] };
  e.waitUntil(self.registration.showNotification(titulo, opts));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let link = (e.notification.data && e.notification.data.link) || '/';
  link = link.replace(/^\.?\/?#\//, '/'); if (!link.startsWith('/') && !/^https?:/.test(link)) link = '/' + link;
  const destino = /^https?:/.test(link) ? link : location.origin + link;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
    for (const c of lista) { if (c.url.startsWith(location.origin) && 'focus' in c) { c.navigate(destino); return c.focus(); } }
    return self.clients.openWindow(destino);
  }));
});
