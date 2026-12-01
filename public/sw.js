// Service worker de CTP Acosta: deja la app instalable y abre la última versión vista si no hay internet.
// No guarda datos de Firebase (notas, mensajes...): eso siempre va a la red.
const VERSION = "ctp-v1";
const BASE = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/img/Layer_2.png", "/img/lucho.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASE).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Firebase, mapas, fuentes: red normal

  // Páginas: primero la red (siempre la versión nueva); sin internet, la guardada.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone();
          caches.open(VERSION).then((c) => c.put("/", copia));
          return r;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Archivos de la app (js, css, imágenes): guardados primero, y se actualizan por detrás.
  e.respondWith(
    caches.match(req).then((guardado) => {
      const red = fetch(req)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(VERSION).then((c) => c.put(req, copia));
          }
          return r;
        })
        .catch(() => guardado);
      return guardado || red;
    })
  );
});
