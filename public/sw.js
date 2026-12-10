// Service worker: la app abre sin conexión; los datos (Open-Meteo, Firebase, Worker) siempre van a la red.
// Vite pone nombres con código (ej. assets/index-a1b2c3.js), así que los leemos del index.html al instalar.
const CACHE = 'rioalerta-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
async function instalar() {
  const c = await caches.open(CACHE);
  await Promise.all(SHELL.map(u => c.add(u).catch(() => null)));
  try {
    const html = await (await fetch('./index.html', { cache: 'no-store' })).text();
    const assets = [...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map(m => './' + m[1]);
    await Promise.all(assets.map(u => c.add(u).catch(() => null)));
  } catch { }
}
self.addEventListener('install', e => e.waitUntil(instalar().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.protocol.startsWith('http')) return;
  const datos = /open-meteo\.com|googleapis\.com|gstatic\.com|firebaseio|workers\.dev|tile\.openstreetmap/.test(u.host);
  if (datos) return; // red directa
  // red primero para la app (siempre la versión nueva), caché si no hay conexión
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
