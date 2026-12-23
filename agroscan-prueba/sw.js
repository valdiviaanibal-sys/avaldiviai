/* AGROSCAN · funciona sin internet. v33: la página siempre se revisa con el servidor (sin quedar pegada a una versión vieja) */
const CACHE = "agroscan-prueba-v50";
const ARCHIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("agroscan-prueba-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const pagina = e.request.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/") || u.pathname.endsWith("version.json");
  const req = pagina ? new Request(u.origin + u.pathname + u.search, { cache: "no-store", credentials: "same-origin" }) : e.request;
  e.respondWith(fetch(req).then((r) => { if (r.ok && !u.pathname.endsWith("version.json")) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(pagina ? "./index.html" : e.request, c)); } return r; })
    .catch(() => caches.match(pagina ? "./index.html" : e.request).then((r) => r || caches.match("./index.html"))));
});
