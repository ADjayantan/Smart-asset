const CACHE_PREFIX = "smart-asset-monitor-shell-";
const CACHE_NAME = `${CACHE_PREFIX}v3`;
const SCOPE_URL = new URL(self.registration.scope);
const SHELL_URL = SCOPE_URL.href;
const INDEX_URL = new URL("index.html", SCOPE_URL).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const shellResponse = await fetch(SHELL_URL, { cache: "reload" });
      const shellMarkup = await shellResponse.clone().text();
      const linkedAssets = [...shellMarkup.matchAll(/(?:src|href)="([^"]+)"/g)]
        .map((match) => new URL(match[1], SHELL_URL))
        .filter((url) => url.origin === self.location.origin)
        .map((url) => url.href);

      await cache.put(SHELL_URL, shellResponse.clone());
      await cache.put(INDEX_URL, shellResponse);
      if (linkedAssets.length) await cache.addAll(linkedAssets);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          const contentType = response.headers.get("content-type") || "";
          const isAppDocument = contentType.includes("text/html") && (response.ok || response.status === 404);
          if (!isAppDocument) return await caches.match(INDEX_URL) || response;

          const appResponse = response.status === 404
            ? new Response(await response.blob(), { status: 200, statusText: "OK", headers: response.headers })
            : response;
          const copy = appResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(INDEX_URL, copy));
          return appResponse;
        })
        .catch(async () => await caches.match(INDEX_URL) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      return response;
    }))
  );
});
