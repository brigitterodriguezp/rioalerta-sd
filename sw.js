// Service worker: la app abre sin conexión; los datos (Open-Meteo, Firebase, Worker) siempre van a la red.
const CACHE = 'rioalerta-v1';
const SHELL = ['./', './index.html', './css/app.css', './js/app.js', './js/model.js', './js/config.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const datos = /open-meteo\.com|googleapis\.com|firebaseio|workers\.dev|tile\.openstreetmap/.test(u.host);
  if (datos) return; // red directa
  // red primero para la app (siempre la versión nueva), caché si no hay conexión
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
