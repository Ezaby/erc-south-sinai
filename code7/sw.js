/* CODE 7 service worker (WS4) — versioned cache.
   Strategy: network-first for HTML/JS/JSON (fresh code wins, cache is the
   offline fallback); cache-first for audio/images/fonts (big, immutable).
   Cross-origin requests (Supabase, CDNs, fonts API) are never intercepted.
   Bump SW_VERSION on every deploy that changes cached files. */
'use strict';
const SW_VERSION = 'code7-v30-20261211-regfreeze';
const SHELL = [
  './',
  'index.html',
  'app.js',
  'fullscreen.js',
  'fs-data-s1.js',
  'fs-data-s2.js',
  'fs-data-s3.js',
  'fs-data-s4.js',
  'fx.js',
  'consequences.js',
  'consequences-specs.js',
  'cprsim.js',
  'intro.js',
  'hotspots.js',
  'twotap.js',
  'minigames.js',
  'living.js',
  'weather.js',
  'shift.js',
  'coop.js',
  'weekly.js',
  'lab.js',
  'ops.js',
  'career.js',
  'profile.js',
  'data/seasons.json',
  'data/lines.json',
  'data/bank.json',
  'data/sim.json',
  'data/weekly.json',
  'assets/samia.webp',
  'assets/cpr-scene.webp',
  'assets/fx/cpr-head-airway.webp',
  'assets/fx/cpr-head-airway-critical.webp',
  'assets/fx/cpr-face-critical.webp',
  'assets/fx/cpr-face-recovered.webp',
  'assets/fx/cpr-chest.webp',
  'assets/fx/cpr-aed.webp',
  'assets/fx/cpr-recovery.webp',
  'assets/scenes/fs/s1e1-d1-base.webp',
  'assets/scenes/fs/s1e1-d1-r0.webp',
  'assets/scenes/fs/s1e1-d1-r1.webp',
  'assets/scenes/fs/s1e1-d1-r2.webp',
  'assets/scenes/fs/s1e1-d2-base.webp',
  'assets/scenes/fs/s1e1-d2-r0.webp',
  'assets/scenes/fs/s1e1-d2-r1.webp',
  'assets/scenes/fs/s1e1-d2-r2.webp',
  'assets/scenes/fs/s1e1-d3-base.webp',
  'assets/scenes/fs/s1e1-d3-r0.webp',
  'assets/scenes/fs/s1e1-d3-r1.webp',
  'assets/scenes/fs/s1e1-d3-r2.webp',
'assets/scenes/fs/s3e1-d1-base.webp',
  'assets/scenes/fs/s3e1-d1-r0.webp',
  'assets/scenes/fs/s3e1-d1-r1.webp',
  'assets/scenes/fs/s3e1-d1-r2.webp',
  'assets/scenes/fs/s3e1-d2-base.webp',
  'assets/scenes/fs/s3e1-d2-r0.webp',
  'assets/scenes/fs/s3e1-d2-r1.webp',
  'assets/scenes/fs/s3e1-d2-r2.webp',
  'assets/scenes/fs/s3e1-d3-base.webp',
  'assets/scenes/fs/s3e1-d3-r0.webp',
  'assets/scenes/fs/s3e1-d3-r1.webp',
  'assets/scenes/fs/s3e1-d3-r2.webp',
  'assets/scenes/fs/s3e2-d1-base.webp',
  'assets/scenes/fs/s3e2-d1-r0.webp',
  'assets/scenes/fs/s3e2-d1-r1.webp',
  'assets/scenes/fs/s3e2-d1-r2.webp',
  'assets/scenes/fs/s3e2-d2-base.webp',
  'assets/scenes/fs/s3e2-d2-r0.webp',
  'assets/scenes/fs/s3e2-d2-r1.webp',
  'assets/scenes/fs/s3e2-d2-r2.webp',
  'assets/scenes/fs/s3e2-d3-base.webp',
  'assets/scenes/fs/s3e2-d3-r0.webp',
  'assets/scenes/fs/s3e2-d3-r1.webp',
  'assets/scenes/fs/s3e2-d3-r2.webp',
  'assets/scenes/fs/s3e3a-d1-base.webp',
  'assets/scenes/fs/s3e3a-d1-r0.webp',
  'assets/scenes/fs/s3e3a-d1-r1.webp',
  'assets/scenes/fs/s3e3a-d1-r2.webp',
  'assets/scenes/fs/s3e3a-d2-base.webp',
  'assets/scenes/fs/s3e3a-d2-r0.webp',
  'assets/scenes/fs/s3e3a-d2-r1.webp',
  'assets/scenes/fs/s3e3a-d2-r2.webp',
  'assets/scenes/fs/s3e3a-d3-base.webp',
  'assets/scenes/fs/s3e3a-d3-r0.webp',
  'assets/scenes/fs/s3e3a-d3-r1.webp',
  'assets/scenes/fs/s3e3a-d3-r2.webp',
  'assets/scenes/fs/s3e4a-d1-base.webp',
  'assets/scenes/fs/s3e4a-d1-r0.webp',
  'assets/scenes/fs/s3e4a-d1-r1.webp',
  'assets/scenes/fs/s3e4a-d1-r2.webp',
  'assets/scenes/fs/s3e4a-d2-base.webp',
  'assets/scenes/fs/s3e4a-d2-r0.webp',
  'assets/scenes/fs/s3e4a-d2-r1.webp',
  'assets/scenes/fs/s3e4a-d2-r2.webp',
  'assets/scenes/fs/s3e4a-d3-base.webp',
  'assets/scenes/fs/s3e4a-d3-r0.webp',
  'assets/scenes/fs/s3e4a-d3-r1.webp',
  'assets/scenes/fs/s3e4a-d3-r2.webp',
  'assets/scenes/fs/s3e5a-d1-base.webp',
  'assets/scenes/fs/s3e5a-d1-r0.webp',
  'assets/scenes/fs/s3e5a-d1-r1.webp',
  'assets/scenes/fs/s3e5a-d1-r2.webp',
  'assets/scenes/fs/s3e5a-d2-base.webp',
  'assets/scenes/fs/s3e5a-d2-r0.webp',
  'assets/scenes/fs/s3e5a-d2-r1.webp',
  'assets/scenes/fs/s3e5a-d2-r2.webp',
  'assets/scenes/fs/s3e5a-d3-base.webp',
  'assets/scenes/fs/s3e5a-d3-r0.webp',
  'assets/scenes/fs/s3e5a-d3-r1.webp',
  'assets/scenes/fs/s3e5a-d3-r2.webp',
  'assets/scenes/fs/s3e3b-d1-base.webp',
  'assets/scenes/fs/s3e3b-d1-r0.webp',
  'assets/scenes/fs/s3e3b-d1-r1.webp',
  'assets/scenes/fs/s3e3b-d1-r2.webp',
  'assets/scenes/fs/s3e3b-d2-base.webp',
  'assets/scenes/fs/s3e3b-d2-r0.webp',
  'assets/scenes/fs/s3e3b-d2-r1.webp',
  'assets/scenes/fs/s3e3b-d2-r2.webp',
  'assets/scenes/fs/s3e3b-d3-base.webp',
  'assets/scenes/fs/s3e3b-d3-r0.webp',
  'assets/scenes/fs/s3e3b-d3-r1.webp',
  'assets/scenes/fs/s3e3b-d3-r2.webp',
  'assets/scenes/fs/s3e4b-d1-base.webp',
  'assets/scenes/fs/s3e4b-d1-r0.webp',
  'assets/scenes/fs/s3e4b-d1-r1.webp',
  'assets/scenes/fs/s3e4b-d1-r2.webp',
  'assets/scenes/fs/s3e4b-d2-base.webp',
  'assets/scenes/fs/s3e4b-d2-r0.webp',
  'assets/scenes/fs/s3e4b-d2-r1.webp',
  'assets/scenes/fs/s3e4b-d2-r2.webp',
  'assets/scenes/fs/s3e4b-d3-base.webp',
  'assets/scenes/fs/s3e4b-d3-r0.webp',
  'assets/scenes/fs/s3e4b-d3-r1.webp',
  'assets/scenes/fs/s3e4b-d3-r2.webp',
  'assets/scenes/fs/s3e5b-d1-base.webp',
  'assets/scenes/fs/s3e5b-d1-r0.webp',
  'assets/scenes/fs/s3e5b-d1-r1.webp',
  'assets/scenes/fs/s3e5b-d1-r2.webp',
  'assets/scenes/fs/s3e5b-d2-base.webp',
  'assets/scenes/fs/s3e5b-d2-r0.webp',
  'assets/scenes/fs/s3e5b-d2-r1.webp',
  'assets/scenes/fs/s3e5b-d2-r2.webp',
  'assets/scenes/fs/s3e5b-d3-base.webp',
  'assets/scenes/fs/s3e5b-d3-r0.webp',
  'assets/scenes/fs/s3e5b-d3-r1.webp',
  'assets/scenes/fs/s3e5b-d3-r2.webp',
  'assets/scenes/fs/s3e6-d1-base.webp',
  'assets/scenes/fs/s3e6-d1-r0.webp',
  'assets/scenes/fs/s3e6-d1-r1.webp',
  'assets/scenes/fs/s3e6-d1-r2.webp',
  'assets/scenes/fs/s3e6-d2-base.webp',
  'assets/scenes/fs/s3e6-d2-r0.webp',
  'assets/scenes/fs/s3e6-d2-r1.webp',
  'assets/scenes/fs/s3e6-d2-r2.webp',
  'assets/scenes/fs/s3e6-d3-base.webp',
  'assets/scenes/fs/s3e6-d3-r0.webp',
  'assets/scenes/fs/s3e6-d3-r1.webp',
  'assets/scenes/fs/s3e6-d3-r2.webp',
'assets/scenes/fs/s1e2-d1-base.webp',
  'assets/scenes/fs/s1e2-d1-r0.webp',
  'assets/scenes/fs/s1e2-d1-r1.webp',
  'assets/scenes/fs/s1e2-d1-r2.webp',
  'assets/scenes/fs/s1e2-d2-base.webp',
  'assets/scenes/fs/s1e2-d2-r0.webp',
  'assets/scenes/fs/s1e2-d2-r1.webp',
  'assets/scenes/fs/s1e2-d2-r2.webp',
  'assets/scenes/fs/s1e2-d3-base.webp',
  'assets/scenes/fs/s1e2-d3-r0.webp',
  'assets/scenes/fs/s1e2-d3-r1.webp',
  'assets/scenes/fs/s1e2-d3-r2.webp',
  'assets/scenes/fs/s1e3-d1-base.webp',
  'assets/scenes/fs/s1e3-d1-r0.webp',
  'assets/scenes/fs/s1e3-d1-r1.webp',
  'assets/scenes/fs/s1e3-d1-r2.webp',
  'assets/scenes/fs/s1e3-d2-base.webp',
  'assets/scenes/fs/s1e3-d2-r0.webp',
  'assets/scenes/fs/s1e3-d2-r1.webp',
  'assets/scenes/fs/s1e3-d2-r2.webp',
  'assets/scenes/fs/s1e3-d3-base.webp',
  'assets/scenes/fs/s1e3-d3-r0.webp',
  'assets/scenes/fs/s1e3-d3-r1.webp',
  'assets/scenes/fs/s1e3-d3-r2.webp',
  'assets/scenes/fs/s1e4-d1-base.webp',
  'assets/scenes/fs/s1e4-d1-r0.webp',
  'assets/scenes/fs/s1e4-d1-r1.webp',
  'assets/scenes/fs/s1e4-d1-r2.webp',
  'assets/scenes/fs/s1e4-d2-base.webp',
  'assets/scenes/fs/s1e4-d2-r0.webp',
  'assets/scenes/fs/s1e4-d2-r1.webp',
  'assets/scenes/fs/s1e4-d2-r2.webp',
  'assets/scenes/fs/s1e4-d3-base.webp',
  'assets/scenes/fs/s1e4-d3-r0.webp',
  'assets/scenes/fs/s1e4-d3-r1.webp',
  'assets/scenes/fs/s1e4-d3-r2.webp',
  'assets/scenes/fs/s1e5-d1-base.webp',
  'assets/scenes/fs/s1e5-d1-r0.webp',
  'assets/scenes/fs/s1e5-d1-r1.webp',
  'assets/scenes/fs/s1e5-d1-r2.webp',
  'assets/scenes/fs/s1e5-d2-base.webp',
  'assets/scenes/fs/s1e5-d2-r0.webp',
  'assets/scenes/fs/s1e5-d2-r1.webp',
  'assets/scenes/fs/s1e5-d2-r2.webp',
  'assets/scenes/fs/s1e5-d3-base.webp',
  'assets/scenes/fs/s1e5-d3-r0.webp',
  'assets/scenes/fs/s1e5-d3-r1.webp',
  'assets/scenes/fs/s1e5-d3-r2.webp',
  'assets/scenes/fs/s1e6-d1-base.webp',
  'assets/scenes/fs/s1e6-d1-r0.webp',
  'assets/scenes/fs/s1e6-d1-r1.webp',
  'assets/scenes/fs/s1e6-d1-r2.webp',
  'assets/scenes/fs/s1e6-d2-base.webp',
  'assets/scenes/fs/s1e6-d2-r0.webp',
  'assets/scenes/fs/s1e6-d2-r1.webp',
  'assets/scenes/fs/s1e6-d2-r2.webp',
  'assets/scenes/fs/s1e6-d3-base.webp',
  'assets/scenes/fs/s1e6-d3-r0.webp',
  'assets/scenes/fs/s1e6-d3-r1.webp',
  'assets/scenes/fs/s1e6-d3-r2.webp',
  'assets/logo.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SW_VERSION);
    // allSettled: one missing file must never block the install
    await Promise.allSettled(SHELL.map(u => cache.add(u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== SW_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isStaticAsset(url) {
  return /\.(?:png|jpe?g|webp|gif|svg|mp3|wav|mp4|woff2?|ttf)$/i.test(url.pathname);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // Supabase / CDNs pass through untouched
  if (url.pathname.startsWith('/_vercel/')) return; // Vercel Analytics: never intercept or cache

  if (isStaticAsset(url)) {
    // cache-first for media
    event.respondWith((async () => {
      const cache = await caches.open(SW_VERSION);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) { try { await cache.put(req, res.clone()); } catch (e) {} }
      return res;
    })());
    return;
  }

  // network-first for documents, scripts and data
  event.respondWith((async () => {
    const cache = await caches.open(SW_VERSION);
    try {
      const res = await fetch(req);
      if (res && res.ok) { try { await cache.put(req, res.clone()); } catch (e) {} }
      return res;
    } catch (e) {
      const hit = await cache.match(req, { ignoreSearch: true })
        || (req.mode === 'navigate' ? await cache.match('index.html') : null);
      if (hit) return hit;
      throw e;
    }
  })());
});
