// Service Worker for Dice Goblinz - Production Version
// Import shared caching core with cache-busting query parameter
const VERSION = '0.1.11';
importScripts(`/sw-resources.js?v=${VERSION}`);
importScripts(`/sw-core.js?v=${VERSION}`);

const cacheConfig = CacheConfig.create(VERSION, 'dice-goblinz-cache-');
const CACHE_VERSION = cacheConfig.version;
const CACHE_NAMES = cacheConfig;
const CACHE_PREFIX = cacheConfig.prefix;
const LOG_PREFIX = `[Dice Goblinz ${CACHE_VERSION}]`;

const coreResources = CacheConfig.getCoreResources(AppCacheResources.core);
const staticAssets = CacheConfig.getStaticAssets(AppCacheResources.static);

console.log(`${LOG_PREFIX} Configuration loaded:`, {
  version: CACHE_VERSION,
  versionedCache: CACHE_NAMES.name,
  staticCache: CACHE_NAMES.staticName,
  coreResources: coreResources.length,
  staticAssets: staticAssets.length
});

self.addEventListener('install', event => {
  event.waitUntil(
    ServiceWorkerCore.handleInstall(
      CACHE_NAMES,
      coreResources,
      staticAssets,
      LOG_PREFIX,
      false
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    ServiceWorkerCore.handleActivate(CACHE_NAMES, CACHE_PREFIX, LOG_PREFIX)
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) return;

  event.respondWith(
    ServiceWorkerCore.handleFetch(event.request, CACHE_NAMES, LOG_PREFIX)
      .catch(error => {
        if (event.request.mode === 'navigate' && url.origin === self.location.origin && url.pathname === '/') {
          return caches.match('/');
        }
        console.error(`${LOG_PREFIX} Fetch failed for ${event.request.url}:`, error);
        throw error;
      })
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    event.waitUntil(
      ServiceWorkerCore.handleMessage(event, CACHE_NAMES.name, CACHE_VERSION, LOG_PREFIX)
    );
  } else {
    ServiceWorkerCore.handleMessage(event, CACHE_NAMES.name, CACHE_VERSION, LOG_PREFIX);
  }
});
