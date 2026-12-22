/* Lexie offline helper (service worker).
 *
 * - The page itself: network first, so you always get the newest Lexie when online;
 *   the last copy is used when offline.
 * - Scripts, styles, icons and data: cache first. Their addresses carry ?v=N, so a new
 *   version is a new address and is fetched fresh.
 * - Other sites (verse text, BLB, STEP) are never touched; verses you've read are kept
 *   by the app itself.
 * Bump CACHE together with ?v=N in index.html so old copies are cleared.
 * The page asks this helper its version (message 'version') to tell whether Lexie was
 * updated while it was open.
 */
const CACHE = 'lexie-v78';
const DATA = ['data/forms.json?v=2', 'data/morph.json?v=2', 'data/lemmas.json?v=1', 'data/english.json?v=1', 'manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch('./', { cache: 'no-cache' });
    const html = await res.clone().text();
    await cache.put('./', res);
    // Everything the page asks for on this site (scripts, icons), plus the word data.
    const urls = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1])
      .filter(u => !/^(?:https?:|mailto:|data:)/.test(u));
    await cache.addAll([...new Set([...urls, ...DATA])]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'version' && event.source) event.source.postMessage({ version: CACHE.replace(/^lexie-/, '') });
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // verses, BLB, STEP: straight to the network
  const scope = new URL(self.registration.scope);
  const path = url.pathname;
  if (!path.startsWith(scope.pathname)) return;
  if (path.includes('/samples/') || path.endsWith('/tests.html') || path.endsWith('/sw.js')) return;   // the helper never keeps a copy of itself

  // The page fetched by a script (the tests read it) always comes from the server, never a kept copy.
  if (req.mode !== 'navigate' && (path === scope.pathname || path === scope.pathname + 'index.html')) return;

  if (req.mode === 'navigate') {
    const isApp = path === scope.pathname || path === scope.pathname + 'index.html';
    if (!isApp) return;
    event.respondWith((async () => {
      try {
        // no-cache: always ask the server whether the page changed, so one reload is
        // enough after an update (GitHub Pages lets browsers keep it for 10 minutes).
        const res = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
        if (res.ok) (await caches.open(CACHE)).put('./', res.clone());
        return res;
      } catch (_) {
        return (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  })());
});
