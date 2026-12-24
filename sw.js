/* Nido · service worker. Guarda en caché solo la app, toda de la misma versión. Los datos van siempre por la red y no se guardan aquí. */
const V = 'nido-502782e3ba', APP = ['./', 'estilo.css', 'vidrio.css', 'tema.js', 'logica.js', 'dibujo.js', 'app.js', 'vidrio.js', 'planner.js', 'cerebro.js', 'rincon.js', 'panel.js', 'arranque.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(APP.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nido-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
self.addEventListener('push', e => { let a = {}; try { a = e.data.json(); } catch (x) { } e.waitUntil(self.registration.showNotification(a.t || 'Nido', { body: a.b || 'Tienes un aviso', icon: 'icons/icon-192.png', tag: (a.t || '') + (a.v || ''), data: a.v || 'hoy' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const v = e.notification.data; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { const c = L.find(x => x.url.startsWith(new URL('./', location).href)); if (c) { c.postMessage({ ir: v }); return c.focus(); } return self.clients.openWindow('./?ir=' + encodeURIComponent(v)); })); });
