// Čuva aplikaciju u telefonu da radi bez interneta. Pri svakoj izmeni fajlova povećaj broj verzije.
// Slike i slova se uzimaju iz prethodne verzije u telefonu, zato izmenjena slika mora da dobije novo ime.
const V = 'mapa-neba-41',
  F = [
    './',
    'index.html',
    'nebo.js',
    'muzika.js',
    'misije.js',
    'dnevnik.js',
    'tekstovi.js',
    'katalog.js',
    'g-hchi.webp',
    'g-m11.webp',
    'g-m13.webp',
    'g-m15.webp',
    'g-m22.webp',
    'g-m27.webp',
    'g-m3.webp',
    'g-m31.webp',
    'g-m33.webp',
    'g-m35.webp',
    'g-m37.webp',
    'g-m41.webp',
    'g-m42.webp',
    'g-m44.webp',
    'g-m45.webp',
    'g-m5.webp',
    'g-m8.webp',
    'g-m81.webp',
    'g-stanica.webp',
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
    (async () => {
      const c = await caches.open(V),
        ima = await Promise.all(F.map(f => /^[gmst]-.*\.(webp|png|woff2)$/.test(f) && caches.match(f)));
      await c.addAll(F.filter((_, i) => !ima[i]).map(f => new Request(f, { cache: 'reload' })));
      await Promise.all(ima.map((r, i) => r && c.put(F[i], r)));
      await self.skipWaiting();
    })()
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
