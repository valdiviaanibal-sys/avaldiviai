'use strict';
/* Service worker del Maletín de Redes. Al publicar, subir CACHE junto con version.js y version.json. */
const V = '4.5', CACHE = 'maletin-' + V;
const NUCLEO = ['./', 'index.html', 'manifest.json', 'acceso.js', 'version.js', 'app.js', 'auto.js', 'clave.js', 'claves.js', 'recupera.js', 'auditoria.js', 'exposicion.js', 'amass.js', 'cable.js', 'cambios.js', 'mejora.js', 'datos.js', 'logo.js', 'fuerza.js', 'jspdf.js', 'icono192.png', 'icono512.png', 'barlow500.woff2', 'barlow700.woff2', 'mono.woff2'];
// La página pide estos archivos con ?v=VERSION: así nunca se mezcla una página nueva con archivos viejos
const PROPIOS = /^(?!fuerza|jspdf).*\.js$/;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(NUCLEO.map(u => c.add(new Request(PROPIOS.test(u) ? u + '?v=' + V : u, { cache: 'reload' }))))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('maletin-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // La versión publicada siempre desde la red, nunca de caché.
  if (url.pathname.endsWith('version.json')) { e.respondWith(fetch(req).catch(() => caches.match(req))); return; }
  // La página principal: primero la red (así llegan las actualizaciones), con la caché de respaldo sin señal.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try { const r = await fetch(req); if (r.ok) (await caches.open(CACHE)).put('index.html', r.clone()); return r; }
      catch (x) { return (await caches.match(req)) || (await caches.match('index.html')) || (await caches.match('./')); }
    })());
    return;
  }
  // Archivos de la app: de la caché si están; si no, de la red y se guardan.
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try { const r = await fetch(req); if (r.ok) (await caches.open(CACHE)).put(req, r.clone()); return r; }
    catch (x) { return (await caches.match(req, { ignoreSearch: true })) || Response.error(); }
  })());
});
