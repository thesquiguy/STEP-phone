// Offline support. Heavy, versioned assets come from the cache first; the page and small
// scripts come from the network first, so updates show up on the next open.
const VERSION = 'stepv-2';
const HEAVY = ['./occt-js.wasm.gz', './occt-js.js', './three.module.js', './three.core.js', './sample-assembly.stp'];
const LIGHT = ['./', './index.html', './worker.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll([...HEAVY, ...LIGHT])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const heavy = /\.(gz|wasm|stp)$|three\.(core|module)\.js$|occt-js\.js$/.test(new URL(req.url).pathname);
  if (heavy) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  } else {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  }
});
