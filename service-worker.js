const CACHE_NAME = "iadsder-pwa-v58";

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.json",
  "/himnario/manifest.json",
  "/css/styles.css",
  "/js/app.js",
  "/js/improvements.js",
  "/js/comments-config.js",
  "/js/i18n.js",
  "/js/pwa.js",
  "/data/ajustes.json",
  "/data/versiculo.json",
  "/data/filiales.json",
  "/data/galeria.json",
  "/data/galeria-principal.json",
  "/data/videos.json",
  "/data/en-vivo.json",
  "/data/novedades.json",
  "/data/comentarios.json",
  "/archivos/filiales.html",
  "/img/pwa-192.png",
  "/img/pwa-512.png",
  "/img/whatsapp-icon.svg",
  "/himnario/",
  "/himnario/index.html",
  "/himnario/inicio.html",
  "/himnario/hymn.html",
  "/himnario/favoritos.html",
  "/himnario/mihimnario.html",
  "/himnario/proyeccion.html",
  "/himnario/index.css",
  "/himnario/style.css",
  "/himnario/js/app.js",
  "/himnario/js/hymn.js",
  "/himnario/js/himnos_seccion_1.json",
  "/himnario/js/fondo.js",
  "/himnario/js/versiculo.js",
  "/himnario/js/estilosusuario.js",
  "/himnario/img/logo2.png",
  "/himnario/img/logo2.ico",
  "/himnario/img/infographic_2572455.png",
  "/himnario/icons/share.svg",
  "/himnario/icons/whatsapp.svg",
  "/himnario/icons/telegram.svg",
  "/himnario/icons/gmail.svg",
  "/himnario/icons/copy.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(key => {
        if (key !== CACHE_NAME) return caches.delete(key);
        return Promise.resolve();
      })))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // El administrador y sus API privadas nunca deben usar la caché de la PWA.
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/admin/") || url.pathname.startsWith("/api/"))
  ) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true })
          .then(cached => cached || caches.match("/offline.html")))
    );
    return;
  }

  if (url.origin !== self.location.origin) {
    // Deja que el navegador gestione directamente recursos externos.
    // Esto es especialmente importante para transmisiones de audio continuas:
    // algunos navegadores móviles interrumpen el stream si pasa por un worker.
    return;
  }

  if (url.pathname.startsWith("/data/")) {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request, { ignoreSearch: true }))
    );
    return;
  }

  // Las imágenes optimizadas comparten la ruta /.netlify/images y se
  // distinguen por sus parámetros. En ellas nunca se debe ignorar la búsqueda.
  const cacheMatch = url.pathname === "/.netlify/images"
    ? caches.match(request)
    : caches.match(request, { ignoreSearch: true });

  event.respondWith(
    cacheMatch.then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
