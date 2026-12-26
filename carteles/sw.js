/*! © 2026 Anibal Valdivia. Todos los derechos reservados. */
/* Carteles Distribuidora Bianco: modo sin internet. Subir VERSION en cada publicación.
   2.7: la app abre siempre desde la copia completa de su versión. Antes cada archivo se renovaba por su cuenta y con señal lenta
   quedaban mezclados archivos nuevos y antiguos. La versión nueva se descarga entera y se usa al volver a abrir. */
const VERSION = 'carteles-2.10.0', IA = 'carteles-ia-1';
const BASE = ['./', 'app.js', 'temas.js', 'motor.js', 'recorte.js', 'exportar.js', 'qrcode.js', 'dominio.js', 'nube.js', 'vectores.js', 'catalogo.js', 'nombres.json', 'vec/iconos.json', 'lib/supabase.js', 'manifest.json', 'fuentes/anton.ttf', 'fuentes/montserrat.ttf', 'fuentes/montserrat-it.ttf', 'fuentes/roboto.ttf', 'img/logo.png', 'img/sanremo.jpg', 'img/icono-192.png', 'lib/pdf-lib.min.js', 'lib/fontkit.umd.min.js', 'lib/xlsx.full.min.js', 'lib/jszip.min.js', 'lib/ort.wasm.min.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))); });
// El dominio lo comparten otras apps: solo se borran los cachés propios.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('carteles-') && n !== VERSION && n !== IA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) { if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(guardado(e.request, VERSION)); return; }
  if (!u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('/version.json')) return;      // siempre directo a internet
  e.respondWith(u.pathname.includes('/ia/') ? guardado(e.request, IA) : fresco(e.request));
});
async function guardado(r, n) { const c = await caches.open(n), y = await c.match(r); if (y) return y; const x = await fetch(r); if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x; }
async function fresco(r) {
  const c = await caches.open(VERSION), y = r.mode === 'navigate' ? await c.match('./') : await c.match(r, { ignoreSearch: true });
  return y || fetch(r);
}
