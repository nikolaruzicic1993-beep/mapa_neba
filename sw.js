// Čuva aplikaciju u telefonu da radi bez interneta. Pri svakoj izmeni fajlova povećaj broj verzije.
const V = 'mapa-neba-18', F = ['./', 'index.html', 'nebo.js', 'muzika.js', 'tekstovi.js', 'deca.css', 'deca.js', 'deca-tekstovi.js', 'planete3d.js', 'g-andromeda.webp', 'g-put.webp', 'g-svemir.webp', 'm-mesec.webp', 't-jupiter.webp', 't-mars.webp', 't-merkur.webp', 't-mesec.webp', 't-neptun.webp', 't-oblaci.webp', 't-prsten.png', 't-saturn.webp', 't-sunce.webp', 't-uran.webp', 't-venera.webp', 't-zemlja.webp', 'zvezde.json', 'astronomy.browser.min.js', 'satellite.min.js', 'manifest.webmanifest', 'ikona-180.png', 'ikona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mapa-neba-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), moje = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !(moje || font)) return;
  e.respondWith(caches.match(e.request, {ignoreSearch: moje}).then(r => r || fetch(e.request).then(o => { const k = o.clone(); if (o.ok || o.type === 'opaque') caches.open(V).then(c => c.put(e.request, k)); return o })));
});
