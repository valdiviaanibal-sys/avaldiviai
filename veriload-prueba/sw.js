/* Veriload · funciona sin internet. v33: la página siempre se revisa con el servidor (sin quedar pegada a una versión vieja) */
const CACHE = "veriload-prueba-v55";
const ARCHIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith("veriload-prueba-") && k !== CACHE) || k.startsWith("agroscan-prueba-") || k === "agroscan-ocr-1").map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  /* v52: lector de fechas: se guarda aparte y no se vuelve a bajar con cada versión */
  if (u.pathname.includes("/ocr/")) return e.respondWith(caches.open("veriload-ocr-1").then(async (k) => { const h = await k.match(u.origin + u.pathname); if (h) return h; const r = await fetch(e.request); if (r.ok) k.put(u.origin + u.pathname, r.clone()); return r; }));
  const pagina = e.request.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/") || u.pathname.endsWith("version.json");
  const req = pagina ? new Request(u.origin + u.pathname + u.search, { cache: "no-store", credentials: "same-origin" }) : e.request;
  if (u.searchParams.has("nueva")) return; /* descarga completa de una versión: directo al servidor */
  const guardar = (r) => { if (r.ok && !u.pathname.endsWith("version.json")) { const c = r.clone(); return caches.open(CACHE).then((k) => k.put(pagina ? "./index.html" : e.request, c)).then(() => r, () => r); } return r; };
  const copia = () => caches.match(pagina ? "./index.html" : e.request);
  if (u.pathname.endsWith("version.json")) return e.respondWith(fetch(req).catch(() => new Response("null", { status: 503, headers: { "Content-Type": "application/json" } })));
  /* v51: si la red no responde en 3 segundos se abre la copia guardada; la red termina en segundo plano */
  const red = fetch(req).then(guardar); e.waitUntil(red.catch(() => {}));
  e.respondWith((async () => {
    const lenta = new Promise((ok) => setTimeout(ok, 3000, null));
    try { const r = await Promise.race([red, lenta]); if (r) return r; } catch (x) {}
    return (await copia()) || red.catch(() => caches.match("./index.html"));
  })());
});
