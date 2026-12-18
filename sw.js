// Offline cache for the viewer. Bump VERSION when any file changes.
const VERSION = 'stepv-1';
const FILES = ['./', './index.html', './worker.js', './occt-import-js.js', './occt-import-js.wasm',
  './three.module.js', './three.core.js', './TrackballControls.js', './sample-assembly.stp',
  './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
