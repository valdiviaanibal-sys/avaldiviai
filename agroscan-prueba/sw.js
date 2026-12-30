/* La app se mudó a /veriload-prueba/: esta copia solo se retira. Los datos del teléfono no se tocan. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("agroscan-prueba-") || k === "agroscan-ocr-1").map((k) => caches.delete(k)))).then(() => self.registration.unregister()).then(() => self.clients.matchAll({ type: "window" })).then((c) => c.forEach((x) => x.navigate(x.url).catch(() => {})))));
