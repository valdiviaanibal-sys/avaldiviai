// Al publicar cambios, sube el número de versión.
const V = 'maletin-2.0';
const F = ['./', 'app.js', 'clave.js', 'auto.js', 'claves.js', 'recupera.js', 'auditoria.js', 'fuerza.js', 'datos.js', 'version.js', 'logo.js', 'jspdf.js', 'barlow500.woff2', 'barlow700.woff2', 'mono.woff2', 'manifest.json', 'icono192.png', 'icono512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('maletin-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
