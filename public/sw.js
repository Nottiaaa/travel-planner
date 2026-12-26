/*
 * Atlas offline core.
 *
 * Static app shell assets (JS/CSS/fonts/images, including the bundled trip JSON)
 * are cached after the first successful visit. Navigation is network-first with
 * a cached index.html fallback, so the core itinerary can still be read offline.
 *
 * Cross-origin map tiles and external navigation links are intentionally not
 * cached or faked: with no network the map may be incomplete, while addresses,
 * times, public transport notes and checklists remain available.
 */
const CACHE_NAME = "atlas-shell-v0.1.0";
const SCOPE = self.registration.scope;
const INDEX = `${SCOPE}index.html`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll([SCOPE, INDEX]))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith("atlas-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(INDEX, response.clone());
          return response;
        } catch {
          return (
            (await cache.match(request, { ignoreSearch: true })) ||
            (await cache.match(INDEX)) ||
            (await cache.match(SCOPE)) ||
            new Response("Atlas 当前离线，且该页面尚未缓存。", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        const fallback = await cache.match(request, { ignoreSearch: true });
        if (fallback) return fallback;
        throw new Error("offline-and-not-cached");
      }
    })(),
  );
});
