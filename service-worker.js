// RCPV 7 Rising — cache limitado ao próprio site.
// Dados de conta, Supabase e serviços externos nunca são armazenados por este worker.
const CACHE_PREFIX = "rcpv7-pwa-";
const CACHE_NAME = CACHE_PREFIX + "shell-v11";
const APP_SCOPE = new URL(self.registration.scope);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const shell = [
      APP_SCOPE.href,
      new URL("manifest.webmanifest", APP_SCOPE).href,
      new URL("icons/rcpv7-eagle-icon.svg", APP_SCOPE).href
    ];
    await Promise.all(shell.map(async (url) => {
      try {
        const response = await fetch(url, { cache: "reload" });
        if (response.ok) await cache.put(url, response);
      } catch (_) {
        // A instalação não deve falhar se a rede oscilar.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("message", (event) => {\n  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();\n});\n\nself.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(APP_SCOPE.pathname)) return;

  // Navegações sempre tentam buscar a versão atual do site primeiro.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(APP_SCOPE.href, fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await caches.match(request)) || (await caches.match(APP_SCOPE.href)) ||
          new Response("Você está sem conexão. Verifique a internet e tente novamente.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          });
      }
    })());
    return;
  }

  // Recursos locais usam rede primeiro; o cache é apenas uma alternativa offline.
  event.respondWith((async () => {
    try {
      const fresh = await fetch(request);
      if (fresh.ok && fresh.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, fresh.clone());
      }
      return fresh;
    } catch (_) {
      return (await caches.match(request)) || Response.error();
    }
  })());
});