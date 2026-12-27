"use strict";

const ELO_CACHE_NAME = "elo-web-offline-v42-cp176-dnit-tigre-r1";
const CHAT_URL = new URL("./elo.html", self.registration.scope).href;
const STATIC_ASSETS = new Set([
  "./assets/elo-favicon-cp142.png",
  "./elo.css?v=20261012-profile-diagnostics-v1",
  "./relatorio-qualidade-obras/elo-runtime-config.js?v=20260920-observability-final-v1",
  "./relatorio-qualidade-obras/elo-telemetry.js?v=20260920-observability-final-v1",
  "./relatorio-qualidade-obras/elo-proactive-reasoning-policy.js?v=20260920-proactive-v1",
  "./relatorio-qualidade-obras/elo-communication-policy.js?v=20261010-safe-humor-v2",
  "./relatorio-qualidade-obras/elo-live-data-router.js?v=20261004-live-data-v1",
  "./relatorio-qualidade-obras/rdo-canonical-auth.js?v=20261014-rdo-auth-fallback-v1",
  "./relatorio-qualidade-obras/elo-command-bridge.js?v=20261017-ui-tenant-isolation-v1",
  "./assets/elo-rebello-web-cp176.js?v=cp176-dnit-tigre-r1",
  "./relatorio-qualidade-obras/elo-assistente-cp176.js?v=cp176-dnit-tigre-r1",
  "./relatorio-qualidade-obras/elo-music-catalog.js?v=20261003-player-v2",
  "./relatorio-qualidade-obras/elo-music-resolver.js?v=20261003-player-v2",
  "./relatorio-qualidade-obras/elo-media-player.js?v=20261003-player-v2",
  "./relatorio-qualidade-obras/elo-offline-media-library.js?v=20261004-audio-v1",
  "./relatorio-qualidade-obras/elo-offline-memory-adapter.js",
  "./relatorio-qualidade-obras/elo-offline-router.js?v=20261003-player-v2",
  "./relatorio-qualidade-obras/offline-media/classical/library.json",
  "./relatorio-qualidade-obras/offline-media/pack-v1/catalog.json?v=20261004-audio-v1"
].map(path => new URL(path, self.registration.scope).href));

function hasDirective(value, names) {
  return value.split(",").some(directive => names.includes(directive.split("=")[0].trim().toLowerCase()));
}

function bypassResponseCache(response) {
  const directives = response.headers.get("cache-control") || "";
  const vary = response.headers.get("vary") || "";
  return hasDirective(directives, ["no-store", "private"]) ||
    hasDirective(vary, ["*", "authorization", "cookie"]);
}

function canCache(response) {
  return response.ok && !response.redirected && response.type !== "opaque" && !bypassResponseCache(response);
}

async function updateCache(cache, url, response) {
  if (!cache) return;
  try {
    if (canCache(response)) await cache.put(url, response.clone());
    else if (bypassResponseCache(response)) await cache.delete(url);
  } catch {
    // A disponibilidade da rede não depende de conseguir gravar o cache.
  }
}

async function serveChat(request) {
  const cache = await caches.open(ELO_CACHE_NAME).catch(() => null);
  try {
    const response = await fetch(request, { cache: "no-store" });
    await updateCache(cache, CHAT_URL, response);
    return response;
  } catch (error) {
    const saved = cache && await cache.match(CHAT_URL);
    if (saved) return saved;
    throw error;
  }
}

async function serveStatic(request, url) {
  const cache = await caches.open(ELO_CACHE_NAME).catch(() => null);
  const saved = cache && await cache.match(url);
  if (saved) return saved;
  const response = await fetch(request);
  await updateCache(cache, url, response);
  return response;
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(ELO_CACHE_NAME).catch(() => null);
    if (cache) {
      await Promise.all([CHAT_URL, ...STATIC_ASSETS].map(async url => {
        try {
          const response = await fetch(url, { cache: "no-store", credentials: "omit", redirect: "error" });
          await updateCache(cache, url, response);
        } catch {
          // Os arquivos indisponíveis serão solicitados em suas próximas visitas.
        }
      }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("elo-web-offline-") && name !== ELO_CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const chat = url.pathname === new URL(CHAT_URL).pathname;
  const networkOnly = request.headers.has("authorization") || ["no-store", "reload", "no-cache"].includes(request.cache) ||
    hasDirective(request.headers.get("cache-control") || "", ["no-store", "no-cache"]) ||
    /^\/(?:api|auth|session|obras|projetos|pdf)(?:\/|$)/i.test(url.pathname) ||
    /\/assets\/elo-(?:public|workspace)-config\.js$/.test(url.pathname) || /\.pdf$/i.test(url.pathname) || (chat && url.search);

  if (networkOnly) {
    event.respondWith(fetch(request, { cache: "no-store" }));
  } else if (chat) {
    event.respondWith(serveChat(request));
  } else if (STATIC_ASSETS.has(url.href)) {
    event.respondWith(serveStatic(request, url.href));
  }
});
