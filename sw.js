// Čuva aplikaciju u telefonu da radi bez interneta. Pri svakoj izmeni fajlova povećaj broj verzije.
const V = 'mapa-neba-38',
  F = [
    './',
    'index.html',
    'nebo.js',
    'muzika.js',
    'tekstovi.js',
    'deca.css',
    'deca.js',
    'deca-tekstovi.js',
    'sistem.js',
    'sistem-tela.js',
    'sistem.json',
    'planete3d.js',
    'g-andromeda.webp',
    'g-put.webp',
    'g-svemir.webp',
    'm-mesec.webp',
    't-jupiter.webp',
    't-mars.webp',
    't-merkur.webp',
    't-mesec.webp',
    't-neptun.webp',
    't-oblaci.webp',
    't-prsten.png',
    't-saturn.webp',
    't-sunce.webp',
    't-uran.webp',
    't-venera.webp',
    't-zemlja.webp',
    't-fobos.webp',
    't-dejmos.webp',
    't-io.webp',
    't-evropa.webp',
    't-ganimed.webp',
    't-kalisto.webp',
    't-mimas.webp',
    't-enkelad.webp',
    't-tetida.webp',
    't-diona.webp',
    't-reja.webp',
    't-titan.webp',
    't-japet.webp',
    'zvezde.json',
    'astronomy.browser.min.js',
    'satellite.min.js',
    'manifest.webmanifest',
    'ikona-180.png',
    'ikona-512.png',
    's-alegreya.woff2',
    's-alegreya-kosa.woff2',
    's-alegreya-sans-400.woff2',
    's-alegreya-sans-500.woff2',
    's-alegreya-sans-700.woff2',
    's-baloo-2.woff2',
    's-licenca.txt',
  ];
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(V)
      .then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  )
);
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(x => x.startsWith('mapa-neba-') && x !== V).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  )
);
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      r =>
        r ||
        fetch(e.request).then(o => {
          const k = o.clone();
          if (o.ok) caches.open(V).then(c => c.put(e.request, k));
          return o;
        })
    )
  );
});
