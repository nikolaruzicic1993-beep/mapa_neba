// Mapa neba: računanje položaja, crtanje, pretraga, večerašnji spisak, stanica, senzori.
{
  const A = Astronomy,
    R = Math.PI / 180,
    $ = id => document.getElementById(id);
  const cv = $('nebo'),
    g = cv.getContext('2d'),
    kod = document.documentElement;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mem = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('nebo.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('nebo.' + k, JSON.stringify(v));
      } catch {}
    },
  };

  const mirno = matchMedia('(prefers-reduced-motion:reduce)').matches,
    SIROKO = matchMedia('(min-width:900px),(orientation:landscape) and (max-height:500px)');

  // ---------- stanje ----------
  const S = {
    pomak: 0,
    mesto: mem.get('mesto', { ime: 'Beograd', la: 44.817, lo: 20.457 }),
    linije: mem.get('linije', true),
    crveno: mem.get('crveno', false),
    mere: mem.get('mere', false),
    gust: mem.get('gust', 5.5),
    proba: null,
    az: 180,
    alt: 32,
    fov: 75,
    prati: false,
    kam: false,
    cilj: null,
    misija: null, // dečja misija u toku, vidi misije.js
    poravnanje: null,
  };

  const vreme = () => new Date(Date.now() + S.pomak);
  let posm,
    W = 0,
    H = 0,
    N = null,
    prljavo = true,
    gustP = S.gust; // gustP: ono što se crta, klizi ka S.proba ili S.gust
  const novoMesto = () => (posm = new A.Observer(S.mesto.la, S.mesto.lo, 150));
  novoMesto();

  // ---------- vektori i pomoćne funkcije ----------
  // Horizontski sistem: x sever, y zapad, z zenit
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

  const horV = (az, alt) => [
    Math.cos(alt * R) * Math.cos(az * R),
    -Math.cos(alt * R) * Math.sin(az * R),
    Math.sin(alt * R),
  ];

  const azOd = v => (Math.atan2(-v[1], v[0]) / R + 360) % 360,
    altOd = v => Math.asin(Math.max(-1, Math.min(1, v[2]))) / R;
  const eqV = (ra, de) => [
    Math.cos(de * R) * Math.cos(ra * R),
    Math.cos(de * R) * Math.sin(ra * R),
    Math.sin(de * R),
  ];

  const raz = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
  const meko = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  const obrt = (m, v) => [
    m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
    m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
    m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
  ];

  // Vazduh savija svetlost, pa se sve vidi malo više nego što jeste: pri horizontu oko 0,5°, na 10° visine 0,1°.
  // Tablica po sinusu visine daje koliko vektor treba pomeriti ka zenitu.
  const PRELOM = Float32Array.from({ length: 4096 }, (_, i) => {
    const h = Math.asin((i + 0.5) / 2048 - 1) / R;
    return (A.Refraction('normal', h) * R) / Math.max(0.01, Math.cos(h * R));
  });
  const prelom = z => PRELOM[Math.max(0, Math.min(4095, ((z + 1) * 2048) | 0))];
  const vidljivo = ([x, y, z]) => {
    const k = prelom(z);
    return norm([x * (1 - z * k), y * (1 - z * k), z + k * (1 - z * z)]);
  };

  const cap = s => s.replace(/^./, c => c.toUpperCase());
  const dva = n => String(n).padStart(2, '0');
  const hm = d => dva(d.getHours()) + ':' + dva(d.getMinutes());
  const MES = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'],
    DAN = ['nedelja', 'ponedeljak', 'utorak', 'sreda', 'četvrtak', 'petak', 'subota'];
  const dat = d => DAN[d.getDay()] + ', ' + d.getDate() + '. ' + MES[d.getMonth()];
  const br = (x, n = 0) => x.toLocaleString('sr-Latn-RS', { maximumFractionDigits: n });
  const STR = ['sever', 'severoistok', 'istok', 'jugoistok', 'jug', 'jugozapad', 'zapad', 'severozapad'];
  const strana = az => STR[Math.round(az / 45) % 8],
    naStrani = az => 'na ' + strana(az) + 'u',
    saStrane = az => 'sa ' + strana(az) + 'a';
  const visina = a =>
    a < 10
      ? 'veoma nisko'
      : a < 25
      ? 'nisko'
      : a < 50
      ? 'na srednjoj visini'
      : a < 75
      ? 'visoko'
      : 'skoro iznad glave';
  const gdeJe = (az, a) => (a > 78 ? 'skoro iznad glave' : visina(a) + ' ' + naStrani(az));
  const LAT = {
    љ: 'lj',
    њ: 'nj',
    џ: 'dz',
    ђ: 'dj',
    ж: 'z',
    ч: 'c',
    ћ: 'c',
    ш: 's',
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'g',
    д: 'd',
    е: 'e',
    з: 'z',
    и: 'i',
    ј: 'j',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'h',
    ц: 'c',
  };

  const prost = s =>
    s
      .toLowerCase()
      .replace(/[а-џ]/g, c => LAT[c] ?? c)
      .replace(/đ/g, 'dj')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  // ---------- objekti ----------
  const O = [],
    poId = {};
  const dodaj = o => {
    o.kljuc = [o.ime, ...(o.drugo || [])].map(prost);
    O.push(o);
    poId[o.id] = o;
    return o;
  };

  const telo = {};
  for (const [k, [ime, opis, vrsta]] of Object.entries(PLANETE))
    telo[k] = dodaj({ id: k, ime, opis, vrsta, body: k, drugo: [k], h: [0, 0, -1], mag: 0 });
  telo.Venus.kljuc.push('zornjaca', 'vecernjaca');
  const mss = dodaj({
    id: 'mss',
    ime: STANICA[0],
    opis: STANICA[1],
    vrsta: 'stanica',
    drugo: ['MSS', 'ISS', 'svemirska stanica', 'stanica'],
    h: [0, 0, -1],
  });

  let rot = null,
    rotT = 0,
    sunAlt = -30;

  function podaciStigli(j) {
    const n = j.stars.length / 4,
      v = new Float32Array(n * 3),
      m = new Float32Array(n),
      c = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const e = eqV(j.stars[i * 4], j.stars[i * 4 + 1]),
        bv = j.stars[i * 4 + 3];
      v.set(e, i * 3);
      m[i] = j.stars[i * 4 + 2];
      c[i] = bv < 0 ? 0 : bv < 0.3 ? 1 : bv < 0.6 ? 2 : bv < 0.95 ? 3 : bv < 1.35 ? 4 : 5;
    }
    N = { n, v, m, c, dec: j.dec, mw: [], linije: {} };
    for (let i = 0; i < j.mw.length; i += 3) N.mw.push([...eqV(j.mw[i], j.mw[i + 1]), j.mw[i + 2]]);
    for (const [k, l] of Object.entries(j.lines))
      N.linije[k] = l.map(p => {
        const r = [];
        for (let i = 0; i < p.length; i += 2) r.push(eqV(p[i], p[i + 1]));
        return r;
      });
    for (const [k, [la, lo, d, rank]] of Object.entries(j.pos))
      dodaj({
        id: 's.' + k,
        k,
        ime: SAZVEZDJA[k][0],
        opis: SAZVEZDJA[k][1],
        vrsta: 'sazvezdje',
        drugo: [la, ...SAZVEZDJA[k].slice(2)],
        lat: la,
        e: eqV(lo, d),
        ra: lo,
        de: d,
        rank,
      });
    for (const [i, ime, k, ly, bay] of j.named) {
      const t = ZVEZDE[ime];
      dodaj({
        id: 'z.' + ime,
        ime: t ? t[0] : ime,
        opis: t && t[1],
        vrsta: 'zvezda',
        drugo: [ime],
        lat: ime,
        e: [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]],
        ra: j.stars[i * 4],
        de: j.stars[i * 4 + 1],
        mag: m[i],
        k,
        ly,
        bay,
        boja: c[i],
      });
    }
    for (const [id, ime, ra, de, mag, opis, ly, tamno] of DUBOKO)
      dodaj({
        id,
        ime,
        opis,
        vrsta: 'duboko',
        drugo: [id, KATALOG[id].naziv, KATALOG[id].tip],
        e: eqV(ra, de),
        ra,
        de,
        mag,
        ly,
        tamno,
      });
  }

  const horOd = o => (o.e ? vidljivo(obrt(rot, o.e)) : o.h);

  function racunaj(sad) {
    const t = sad.getTime();
    if (!rot || Math.abs(t - rotT) > 150) {
      rot = A.Rotation_EQJ_HOR(A.MakeTime(sad), posm).rot;
      rotT = t;
    }
    if (!racunaj.t || Math.abs(t - racunaj.t) > 1500) {
      racunaj.t = t;
      for (const o of Object.values(telo)) {
        const q = A.Equator(o.body, sad, posm, false, true);
        o.eq = norm([q.vec.x, q.vec.y, q.vec.z]);
      }
      if (!racunaj.m || Math.abs(t - racunaj.m) > 6e5) {
        racunaj.m = t;
        for (const o of Object.values(telo)) {
          const il = A.Illumination(o.body, sad);
          o.mag = il.mag;
          o.osv = il.phase_fraction;
        }
      }
    }
    for (const o of Object.values(telo)) o.h = vidljivo(obrt(rot, o.eq));
    sunAlt = altOd(obrt(rot, telo.Sun.eq)); // prava visina, od nje zavise sumrak i mrak
    const p = stanicaU(sad);
    if (p) {
      mss.h = horV(p.az, p.alt);
      mss.km = p.km;
      mss.sunce = p.sunce;
    } else mss.h = [0, 0, -1];
  }

  // ---------- udaljenost od Zemlje ----------
  const AJ_KM = 149597870.7;
  // Najmanja i najveća udaljenost u AJ, izračunate istom bibliotekom za svaki dan od 1900. do 2100. (Mesec do 1960.)
  const RASPON = {
    Sun: [0.9832, 1.0168],
    Moon: [0.002382, 0.002719],
    Mercury: [0.549, 1.4515],
    Venus: [0.2643, 1.736],
    Mars: [0.3727, 2.6763],
    Jupiter: [3.9488, 6.456],
    Saturn: [8.0305, 11.0503],
    Uranus: [17.2897, 21.0927],
    Neptune: [28.8147, 31.3249],
  };

  // od centra Zemlje, kako se udaljenosti planeta i inače navode
  function daljina(o, t) {
    const au = h => {
        const v = A.GeoVector(o.body, new Date(t.getTime() + h * 36e5), true);
        return Math.hypot(v.x, v.y, v.z);
      },
      sad = au(0),
      [min, max] = RASPON[o.body],
      km =
        o.body === 'Moon' ? x => br(Math.round((x * AJ_KM) / 1000) * 1000) + ' km' : x => miliona(x) + ' km';
    return {
      au: sad,
      tekst: km(sad),
      smer: au(12) < au(-12) ? 'približava se' : 'udaljava se',
      raspon: `od ${km(min).replace(/( miliona?)? km$/, '')} do ${km(max)}`,
      deo: Math.max(0, Math.min(1, (sad - min) / (max - min))),
    };
  }

  const miliona = x => {
    const n = Math.round((x * AJ_KM) / 1e6);
    return br(n) + (n % 10 === 1 && n % 100 !== 11 ? ' milion' : ' miliona');
  };

  // ---------- svemirska stanica ----------
  let sat = null,
    satEp = 0,
    prelaziK = '',
    prelaziL = [];
  const tleOk = l =>
    l.length === 69 &&
    l.slice(2, 7) === '25544' &&
    [...l.slice(0, 68)].reduce((s, c) => s + (c === '-' ? 1 : +c || 0), 0) % 10 === +l[68];

  function ucitajTle(l1, l2) {
    l1 = (l1 || '').trimEnd();
    l2 = (l2 || '').trimEnd();
    if (l1[0] !== '1' || l2[0] !== '2' || !tleOk(l1) || !tleOk(l2)) return false;
    const s = satellite.twoline2satrec(l1, l2),
      ep = (s.jdsatepoch - 2440587.5) * 864e5;
    if (s.error || ep > Date.now() + 864e5 || ep < satEp) return false;
    sat = s;
    satEp = ep;
    prelaziK = '';
    mem.set('tle', [l1, l2]);
    return true;
  }

  const tleIz = x => {
    const l = x.split(/\r?\n/).map(s => s.trim()),
      i = l.findIndex(s => /^1 25544/.test(s));
    return i < 0 ? false : ucitajTle(l[i], l[i + 1]);
  };

  {
    const s = mem.get('tle');
    ucitajTle(...STANICA_TLE);
    if (s) ucitajTle(...s);
  }

  let tleProba = 0; // posle neuspeha čeka deset minuta, da ne opterećuje tuđe servere

  async function osveziTle() {
    if (Date.now() - mem.get('tleT', 0) < 432e5 || Date.now() - tleProba < 6e5) return;
    tleProba = Date.now();
    for (const [u, f] of [
      ['https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE', tleIz],
      [
        'https://api.wheretheiss.at/v1/satellites/25544/tles',
        x => {
          const j = JSON.parse(x);
          return ucitajTle(j.line1, j.line2);
        },
      ],
      [
        'https://db.satnogs.org/api/tle/?norad_cat_id=25544&format=json',
        x => {
          const j = JSON.parse(x)[0];
          return ucitajTle(j.tle1, j.tle2);
        },
      ],
    ]) {
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout?.(8000) }); // sajt koji ćuti ne sme da zadrži sledeći
        if (r.ok && f(await r.text())) {
          mem.set('tleT', Date.now());
          pisiTle();
          prljavo = true;
          return;
        }
      } catch {}
    }
  }

  const starost = t => Math.abs(t - satEp) / 864e5;
  const bezPutanje = () =>
    starost(vreme().getTime()) <= 30
      ? ''
      : starost(Date.now()) > 30
      ? 'Podaci o putanji su prestari. Osveži ih u podešavanjima.'
      : 'Za ovaj datum ne može da se izračuna kad stanica prelazi. Putanja važi najviše 30 dana pre i posle poslednjih podataka.';

  // položaj od centra Zemlje u km, u ekvatorskom sistemu tog datuma
  const stanicaKm = d => (sat && starost(d.getTime()) <= 30 && satellite.propagate(sat, d)?.position) || null;

  function stanicaU(d, bezSunca) {
    const poz = stanicaKm(d);
    if (!poz) return null;
    const gm = satellite.gstime(d),
      l = satellite.ecfToLookAngles(
        { latitude: posm.latitude * R, longitude: posm.longitude * R, height: 0.15 },
        satellite.eciToEcf(poz, gm)
      );
    const alt = l.elevation / R,
      o = { az: (l.azimuth / R + 360) % 360, alt: alt + A.Refraction('normal', alt), km: l.rangeSat };
    if (!bezSunca) {
      const s = A.RotateVector(A.Rotation_EQJ_EQD(d), A.GeoVector('Sun', d, false)),
        u = norm([s.x, s.y, s.z]),
        p = [poz.x, poz.y, poz.z],
        k = dot(p, u);
      o.sunce = k > 0 || Math.hypot(...cross(p, u)) > 6378;
    }
    return o;
  }

  const visinaSunca = d => {
    const q = A.Equator('Sun', d, posm, true, true);
    return A.Horizon(d, posm, q.ra, q.dec, null).altitude;
  };

  function prelazi() {
    // spisak važi pola sata, zato se računa od početka tog pola sata, a završeni prelazi se izbacuju tek na kraju
    const sad = vreme().getTime(),
      t0 = Math.floor(sad / 18e5) * 18e5,
      k = [t0, S.mesto.la, S.mesto.lo, satEp].join(),
      dalje = () => prelaziL.filter(p => p.do_.t > sad);
    if (k === prelaziK) return dalje();
    prelaziK = k;
    prelaziL = [];
    const kraj = t0 + 6 * 864e5;
    for (let t = t0 - 3e5; t < kraj; t += 3e4) {
      const p = stanicaU(new Date(t), true);
      if (!p) break;
      if (p.alt < 10) continue;
      let a = t - 3e4,
        q;
      const vid = [];
      for (; ; a += 5e3) {
        q = stanicaU(new Date(a));
        if (!q || (q.alt < 10 && a > t)) break;
        if (q.alt >= 10 && q.sunce) vid.push({ t: a, ...q });
      }
      t = a + 24e5;
      if (vid.length < 9 || visinaSunca(new Date(vid[0].t)) > -5) continue;
      const vrh = vid.reduce((x, y) => (y.alt > x.alt ? y : x)),
        od = vid[0],
        do_ = vid[vid.length - 1];
      if (do_.t < t0 || vrh.alt < 12) continue;
      prelaziL.push({ od, vrh, do_, put: vid.filter((_, i) => i % 2 === 0) });
    }
    return dalje();
  }

  const opisPrelaza = p =>
    `${
      strana(p.od.az) === strana(p.do_.az)
        ? naStrani(p.od.az)
        : saStrane(p.od.az) + ' ka ' + strana(p.do_.az) + 'u'
    }, najviše ${Math.round(p.vrh.alt)}°, traje ${Math.max(1, Math.round((p.do_.t - p.od.t) / 6e4))} min`;
  const dalekoDana = (d, s = vreme()) => {
    const a = new Date(d),
      b = new Date(s);
    a.setHours(12, 0, 0, 0);
    b.setHours(12, 0, 0, 0);
    return Math.round((a - b) / 864e5);
  };

  const kad = d => {
    const n = dalekoDana(d);
    return (
      (n === 0
        ? d.getHours() >= 17
          ? 'večeras'
          : 'danas'
        : n === 1
        ? 'sutra'
        : DAN[d.getDay()] + ' ' + d.getDate() + '. ' + MES[d.getMonth()]) +
      ' u ' +
      hm(d)
    );
  };

  // ---------- pogled ----------
  let P = { f: [1, 0, 0], r: [0, -1, 0], u: [0, 0, 1] },
    F = 1;

  function pogledIz(az, alt) {
    const ca = Math.cos(alt * R),
      sa = Math.sin(alt * R),
      cz = Math.cos(az * R),
      sz = Math.sin(az * R);
    return { f: [ca * cz, -ca * sz, sa], r: [-sz, -cz, 0], u: [-sa * cz, sa * sz, ca] };
  }

  const pr = v => {
    const c = dot(v, P.f),
      k = (2 * F) / (1 + c);
    return c < -0.5 ? null : [W / 2 + dot(v, P.r) * k, H / 2 - dot(v, P.u) * k, c];
  };

  const naEkranu = (p, m = 0) => p && p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < H + m;

  const PAL = {
    plavo: {
      zv: ['#a8c3ff', '#d3dfff', '#fbfaff', '#fff0d6', '#ffd29c', '#ffb07a'],
      lin: 'rgba(220,226,238,.26)',
      linS: 'rgba(212,242,90,.95)',
      talas: '#a9bbe0',
      saz: 'rgba(214,220,232,.78)',
      ime: '#eef0f4',
      tlo: '#07090d',
      str: '#c9ced8',
      cilj: '#d4f25a',
      mw: '190,196,210',
      dub: '#b9c0cc',
    },
    crveno: {
      zv: ['#ff5a48', '#ff5a48', '#ff6a58', '#ff6a58', '#ff5040', '#ff4030'],
      lin: 'rgba(200,40,30,.42)',
      linS: 'rgba(255,90,70,.95)',
      talas: '#ff5a48',
      saz: 'rgba(215,60,48,.9)',
      ime: '#ff6a58',
      tlo: '#030000',
      str: '#d24a3c',
      cilj: '#ff4a36',
      mw: '170,25,18',
      dub: '#d24a3c',
    },
  };

  let pal = PAL.plavo,
    sprMW,
    sprSj = {};

  function sprajt(boja, r = 32) {
    const c = document.createElement('canvas');
    c.width = c.height = r * 2;
    const x = c.getContext('2d'),
      q = x.createRadialGradient(r, r, 0, r, r, r);
    q.addColorStop(0, boja(1));
    q.addColorStop(0.25, boja(0.45));
    q.addColorStop(1, boja(0));
    x.fillStyle = q;
    x.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  function magla() {
    const r = 48,
      c = document.createElement('canvas');
    c.width = c.height = r * 2;
    const x = c.getContext('2d'),
      q = x.createRadialGradient(r, r, 0, r, r, r);
    for (let i = 0; i <= 10; i++)
      q.addColorStop(i / 10, `rgba(${pal.mw},${(Math.cos((i / 10) * Math.PI) + 1) / 2})`);
    x.fillStyle = q;
    x.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  const hexA = h => {
    const n = parseInt(h.slice(1), 16);
    return a => `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };

  function boje() {
    pal = S.crveno ? PAL.crveno : PAL.plavo;
    sprMW = magla();
    sprSj = {};
    kod.toggleAttribute('data-crveno', S.crveno);
    document.querySelector('meta[name=theme-color]').content = S.crveno ? '#080000' : '#11141b';
    $('crveno').setAttribute('aria-pressed', S.crveno);
    prljavo = true;
  }

  const sjaj = b => (sprSj[b] ??= sprajt(hexA(b)));
  const mes = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const rgb = c => `rgb(${c})`;
  const NEBO = [
    [-18, [8, 10, 14], [22, 26, 34]],
    [-10, [13, 17, 26], [46, 54, 70]],
    [-4, [28, 41, 66], [106, 112, 132]],
    [2, [30, 66, 128], [128, 150, 190]],
    [12, [32, 80, 150], [112, 158, 204]],
  ];

  function bojaNeba() {
    if (S.crveno)
      return [
        [8, 0, 0],
        [24, 2, 2],
      ];
    let i = 0;
    while (i < NEBO.length - 2 && sunAlt > NEBO[i + 1][0]) i++;
    const [a, b] = [NEBO[i], NEBO[i + 1]],
      t = Math.max(0, Math.min(1, (sunAlt - a[0]) / (b[0] - a[0])));
    const grad = (1 - meko(2.5, 6.5, gustP)) * (1 - meko(-9, 1, sunAlt)); // gradska svetla se vide samo noću
    return [mes(mes(a[1], b[1], t), [36, 37, 42], grad * 0.8), mes(mes(a[2], b[2], t), [84, 77, 72], grad)];
  }

  const brdo = az =>
    0.9 + 0.55 * Math.sin(az * R * 3 + 1) + 0.35 * Math.sin(az * R * 8 + 2) + 0.15 * Math.sin(az * R * 23);
  const JELE = Array.from({ length: 46 }, (_, i) => [
    (i * 137.508 + (i % 3) * 2.1) % 360,
    1.3 + ((i * 7) % 5) * 0.28,
  ]);

  const SLOVA = '"Public Sans",-apple-system,system-ui,sans-serif';
  let zauzeto = [],
    dugmad = [],
    dugmadT = -1e9;

  function natpis(t, x, y, boja, font, pri = 'left', obavezno) {
    g.font = font;
    const w = g.measureText(t).width;
    if (pri === 'center') x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, x)); // da ga ivica ekrana ne preseče
    const x0 = pri === 'center' ? x - w / 2 : x,
      b = [x0 - 3, y - 11, x0 + w + 3, y + 7];
    if (!obavezno && zauzeto.some(z => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1])) return null;
    zauzeto.push(b);
    g.textAlign = pri;
    g.fillStyle = boja;
    g.fillText(t, x, y + 4);
    return b;
  }

  let pogoci = [];

  // ---------- linije sazvežđa ----------
  // Talas kreće od dugmeta: svako sazvežđe se crta od zvezde do zvezde, a zvezda zasija kad linija stigne. Gašenje ide
  // istim putem nazad. lin je vreme crtanja: 0 je ništa, KRAJ je mirno.
  const KRAJ = 1.5,
    udeo01 = x => Math.max(0, Math.min(1, x));
  let lin = 0,
    LIN = null, // [{ k, v, d, t }]: sazvežđe, zvezde, kada linija kreće i koliko se crta
    kadIme = {}; // kada se pojavi ime sazvežđa

  function talas() {
    const r = $('linije').getBoundingClientRect(),
      ox = r.left + 24,
      oy = r.top + 24,
      m = Math.hypot(W, H),
      daleko = v => {
        const p = pr(vidljivo(obrt(rot, v)));
        return p ? Math.min(1.2, Math.hypot(p[0] - ox, p[1] - oy) / m) : 1.2;
      };
    kadIme = {};
    LIN = [];
    for (const [k, ls] of Object.entries(N.linije))
      for (const l of ls) {
        const a = daleko(l[0]),
          b = daleko(l[l.length - 1]),
          d = Math.min(a, b) * 0.5;
        LIN.push({ k, v: b < a ? [...l].reverse() : l, d, t: 0.2 + Math.min(0.28, l.length * 0.035) });
        kadIme[k] = Math.min(kadIme[k] ?? 9, d + 0.3);
      }
  }

  function crtajLinije(pe, izb) {
    const mirno = lin >= KRAJ,
      putanja = (v, f) => {
        // do f-tog dela linije; linija ne dodiruje zvezde, da se one bolje vide
        let q = null;
        for (let j = 0; j < v.length && j < f + 1; j++) {
          const p = pe(v[j]);
          if (p && q && (naEkranu(p, 200) || naEkranu(q, 200))) {
            const x = p[0] - q[0],
              y = p[1] - q[1],
              s = Math.min(0.2, 5 / (Math.hypot(x, y) || 1)),
              e = Math.min(1 - s, f - j + 1);
            if (e > s) {
              g.moveTo(q[0] + x * s, q[1] + y * s);
              g.lineTo(q[0] + x * e, q[1] + y * e);
            }
          }
          q = p;
        }
      };
    g.lineWidth = 1.1;
    g.strokeStyle = pal.lin;
    if (mirno) {
      g.beginPath();
      for (const l of LIN) if (l.k !== izb) putanja(l.v, l.v.length);
      g.stroke();
    } else
      for (const l of lin > 0 ? LIN : []) {
        const x = udeo01((lin - l.d) / l.t);
        if (!x || l.k === izb) continue;
        const n = l.v.length - 1,
          proslo = lin - l.d - l.t; // otkad je linija cela
        g.beginPath();
        putanja(l.v, n * (1 - (1 - x) * (1 - x)));
        g.strokeStyle = pal.lin;
        g.stroke();
        if (!S.linije) continue;
        // vrh linije je svetliji, a zvezda do koje je stigla zasija
        g.globalAlpha = 0.6 * (proslo < 0 ? 1 : Math.exp(-proslo * 7));
        g.strokeStyle = pal.talas;
        g.stroke();
        for (let j = 0; j <= n; j++) {
          const s = lin - l.d - l.t * (1 - Math.sqrt(1 - j / n)),
            p = s > 0 && s < 0.7 && pe(l.v[j]);
          if (!p || !naEkranu(p, 20)) continue;
          g.globalAlpha = Math.exp(-s * 6.5);
          g.drawImage(sjaj(pal.zv[1]), p[0] - 19, p[1] - 19, 38, 38);
        }
        g.globalAlpha = 1;
      }
    if (!izb) return;
    g.strokeStyle = pal.linS;
    g.beginPath();
    for (const l of N.linije[izb]) putanja(l, l.length);
    g.globalAlpha = 0.2;
    g.lineWidth = 8;
    g.stroke();
    g.globalAlpha = 1;
    g.lineWidth = 1.8;
    g.stroke();
  }

  function crtaj(sad, izmena) {
    racunaj(sad);
    if (!S.prati) P = pogledIz(S.az, S.alt);
    F = Math.min(W, H) / 2 / (2 * Math.tan((S.fov * R) / 4));
    const gran = Math.min(6.5, gustP + Math.max(0, Math.log2(75 / S.fov)) * 0.8),
      altF = altOd(P.f),
      nagib = Math.atan2(P.r[2], P.u[2]);
    g.clearRect(0, 0, W, H);
    pogoci = [];
    if (izmena || performance.now() - dugmadT > 250) {
      dugmadT = performance.now();
      dugmad = [...document.querySelectorAll('#gore button,#dole>*,.list')].map(b => {
        const r = b.getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom];
      });
    }
    zauzeto = [...dugmad]; // natpisi ne idu ispod dugmadi, kartice i spiskova
    const dan = meko(-9, 1, sunAlt),
      cx = W / 2,
      cy = H / 2,
      dij = Math.hypot(W, H);
    // nebo
    if (!S.kam) {
      const [vrh, dno] = bojaNeba();
      g.save();
      g.translate(cx, cy);
      g.rotate(nagib);
      const yh = 2 * F * Math.tan((Math.max(-80, Math.min(80, altF)) * R) / 2),
        yv = yh - 2 * F * Math.tan(27 * R),
        q = g.createLinearGradient(0, yh, 0, yv);
      q.addColorStop(0, rgb(dno));
      q.addColorStop(0.35, rgb(mes(dno, vrh, 0.6)));
      q.addColorStop(1, rgb(vrh));
      g.fillStyle = q;
      g.fillRect(-dij, -dij, dij * 2, dij * 2);
      g.restore();
      const zar = S.crveno ? 0 : meko(-15, -5, sunAlt) * (1 - meko(1, 9, sunAlt)),
        z = zar > 0 && pr(horV(azOd(telo.Sun.h), 0));
      if (z) {
        const r = F * 1.05,
          q2 = g.createRadialGradient(z[0], z[1], 0, z[0], z[1], r);
        q2.addColorStop(0, `rgba(255,150,104,${0.85 * zar})`);
        q2.addColorStop(0.4, `rgba(226,104,112,${0.4 * zar})`);
        q2.addColorStop(1, 'rgba(120,70,140,0)');
        g.fillStyle = q2;
        g.fillRect(0, 0, W, H);
      }
    }
    if (N) {
      // spojena matrica: ekvatorski J2000 u ekranske ose
      const kol = i => [rot[i][0], rot[i][1], rot[i][2]],
        K = [0, 1, 2].map(kol),
        m = [P.r, P.u, P.f].map(o => K.map(k => dot(o, k)));
      // zenit u ekvatorskom sistemu i na ekranu, za prelamanje kao u vidljivo()
      const [a, b, c] = m,
        [z0, z1, z2] = K.map(k => k[2]),
        [za, zb, zc] = [P.r[2], P.u[2], P.f[2]],
        pe = v => {
          const vis = z0 * v[0] + z1 * v[1] + z2 * v[2],
            d = prelom(vis),
            f = 1 - vis * d,
            z = (c[0] * v[0] + c[1] * v[1] + c[2] * v[2]) * f + zc * d;
          if (z < -0.35) return null;
          const k = (2 * F) / (1 + z);
          return [
            cx + ((a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * f + za * d) * k,
            cy - ((b[0] * v[0] + b[1] * v[1] + b[2] * v[2]) * f + zb * d) * k,
            z,
          ];
        };
      const vid = 1 - 0.62 * dan;
      // Mlečni put
      const mlecni = meko(5, 6.5, gustP) * (1 - dan);
      if (dan < 0.75 && mlecni > 0) {
        const d = 15 * R * F;
        g.globalCompositeOperation = 'lighter';
        for (const w of N.mw) {
          if (rot[0][2] * w[0] + rot[1][2] * w[1] + rot[2][2] * w[2] < -0.14) continue; // cela mrlja je ispod horizonta, iza tla
          const p = pe(w);
          if (!naEkranu(p, d)) continue;
          g.globalAlpha = (0.016 + 0.02 * w[3]) * mlecni;
          g.drawImage(sprMW, p[0] - d / 2, p[1] - d / 2, d, d);
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }
      // linije
      const izb = S.cilj?.vrsta === 'sazvezdje' ? S.cilj.k : null;
      if (lin > 0 || izb) crtajLinije(pe, izb);
      // zvezde
      const rub = gran + 0.25 * meko(6, 6.5, gran),
        uv = 1 + Math.max(0, 75 / S.fov - 1) * 0.12,
        { v, m: mg, c: bj, n } = N;
      const [a0, a1, a2] = a,
        [b0, b1, b2] = b,
        [c0, c1, c2] = c;
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const M = mg[i];
        if (M > gran) break;
        const x = v[j],
          y = v[j + 1],
          z = v[j + 2],
          vis = z0 * x + z1 * y + z2 * z,
          d = prelom(vis),
          f = 1 - vis * d,
          w = (c0 * x + c1 * y + c2 * z) * f + zc * d;
        if (w < -0.2) continue;
        const k = (2 * F) / (1 + w),
          X = cx + ((a0 * x + a1 * y + a2 * z) * f + za * d) * k,
          Y = cy - ((b0 * x + b1 * y + b2 * z) * f + zb * d) * k;
        if (X < -9 || X > W + 9 || Y < -9 || Y > H + 9) continue;
        const r = Math.max(0.55, 0.55 + (5 - M) * 0.44) * uv,
          boja = pal.zv[bj[i]];
        g.globalAlpha = vid * Math.min(1, 0.5 + (gran - M) * 0.22) * Math.min(1, (rub - M) * 4); // najslabije se postepeno pale, na 6,5 se vide sve
        if (M < 2.2) {
          const d = r * (M < 0.6 ? 9 : 6.5);
          g.globalAlpha *= 0.75;
          g.drawImage(sjaj(boja), X - d / 2, Y - d / 2, d, d);
          g.globalAlpha = vid;
        }
        g.fillStyle = boja;
        if (r < 0.9) g.fillRect(X - r, Y - r, r * 2, r * 2);
        else {
          g.beginPath();
          g.arc(X, Y, r, 0, 7);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    // magline i jata; imena se pojave na kraju talasa
    const bledo = udeo01((lin - 0.7) / 0.4);
    for (const o of O)
      if (o.vrsta === 'duboko' && (lin > 0 || S.cilj === o)) {
        const h = horOd(o),
          p = pr(h);
        if (h[2] < 0 || !naEkranu(p)) continue;
        g.globalAlpha = S.cilj === o ? 1 : bledo;
        g.strokeStyle = pal.dub;
        g.lineWidth = 1.2;
        g.setLineDash([2, 3]);
        g.beginPath();
        g.arc(p[0], p[1], 8, 0, 7);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
        pogoci.push([p[0], p[1], o, 3]);
      }
    // putanja stanice
    if (S.cilj === mss) {
      const pl = prelazi()[0];
      if (pl) {
        g.strokeStyle = pal.cilj;
        g.lineWidth = 2;
        g.setLineDash([7, 6]);
        g.beginPath();
        let q = null;
        for (const t of pl.put) {
          const p = pr(horV(t.az, t.alt));
          if (p && q) {
            g.moveTo(q[0], q[1]);
            g.lineTo(p[0], p[1]);
          }
          q = p;
        }
        g.stroke();
        g.setLineDash([]);
        const ist = new Set();
        for (const [t, i] of [
          [pl.od, 0],
          [pl.vrh, 1],
          [pl.do_, 2],
        ]) {
          const p = pr(horV(t.az, t.alt)),
            h = hm(new Date(t.t));
          if (naEkranu(p)) {
            g.fillStyle = pal.cilj;
            g.beginPath();
            g.arc(p[0], p[1], 3.5, 0, 7);
            g.fill();
            if (!ist.has(h))
              natpis(
                h,
                p[0] + 9,
                p[1] + (i === 1 ? -12 : 0),
                pal.cilj,
                '600 14px ' + SLOVA
              );
            ist.add(h);
          }
        }
      }
    }
    // Sunce, planete, Mesec
    const imena = [];
    for (const o of Object.values(telo)) {
      const p = pr(o.h);
      if (!naEkranu(p, 40)) continue;
      let r;
      if (o.id === 'Moon') {
        r = Math.max(11, F * 0.26 * R);
        mesec(p, r, o);
      } else if (o.id === 'Sun') {
        r = Math.max(12, F * 0.27 * R);
        const bo = S.crveno ? '#ff5a48' : '#fff1c4';
        g.drawImage(sjaj(bo), p[0] - r * 5, p[1] - r * 5, r * 10, r * 10);
        g.fillStyle = bo;
        g.beginPath();
        g.arc(p[0], p[1], r, 0, 7);
        g.fill();
      } else {
        const bo = S.crveno
          ? '#ff6a58'
          : {
              Mercury: '#d9d2cc',
              Venus: '#fffbe8',
              Mars: '#ff8a5c',
              Jupiter: '#ffe6c0',
              Saturn: '#f3d79a',
              Uranus: '#a9e6ea',
              Neptune: '#a2d2ee',
            }[o.id];
        r = Math.max(2.4, Math.min(6, 4.4 - o.mag * 0.5));
        g.drawImage(sjaj(bo), p[0] - r * 4, p[1] - r * 4, r * 8, r * 8);
        g.fillStyle = bo;
        g.beginPath();
        g.arc(p[0], p[1], r, 0, 7);
        g.fill();
        if (o.id === 'Saturn') {
          g.strokeStyle = bo;
          g.lineWidth = 1.4;
          g.beginPath();
          g.ellipse(p[0], p[1], r * 2.1, r * 0.7, -0.35, 0, 7);
          g.stroke();
          r *= 2;
        }
      }
      pogoci.push([p[0], p[1], o, 0]);
      imena.push([o, p, r]);
    }
    if (mss.h[2] > 0) {
      const p = pr(mss.h);
      if (naEkranu(p)) {
        g.globalAlpha = mss.sunce ? 1 : 0.45;
        g.fillStyle = S.cilj === mss ? pal.cilj : pal.ime;
        g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5);
        g.fillRect(p[0] - 9, p[1] - 1, 18, 2);
        g.globalAlpha = 1;
        pogoci.push([p[0], p[1], mss, 0]);
        imena.push([mss, p, 9]);
      }
    }
    tlo(altF, nagib, dij);
    // natpisi
    const F1 = '500 15px ' + SLOVA,
      F2 = '500 15px ' + SLOVA;
    if (S.cilj && ($('kartica').hidden || !$('kartica').hasAttribute('data-panel')))
      znak(imena.find(([o]) => o === S.cilj)?.[2] ?? 0);
    else nisan = null;
    const krije = o => S.misija?.krije(o);
    for (const [o, p, r] of imena)
      if (o.h[2] > -0.01 && (lin > 0 || o === S.cilj) && !krije(o)) {
        g.globalAlpha = o === S.cilj ? 1 : bledo;
        natpis(o === mss ? 'MSS' : o.ime, p[0] + r + 6, p[1], pal.ime, '650 16px ' + SLOVA);
      }
    g.globalAlpha = 1;
    if (N && lin > 0) {
      g.globalAlpha = bledo;
      const gz = 1.35 + Math.max(0, Math.log2(75 / S.fov)) * 1.7,
        gr = S.fov > 85 ? 1 : S.fov > 45 ? 2 : 3,
        saz = [];
      for (const o of O) {
        if (o.vrsta === 'zvezda' && o.mag < Math.min(4.6, gran)) {
          const h = horOd(o);
          if (h[2] < 0.005) continue;
          const p = pr(h);
          if (!naEkranu(p)) continue;
          pogoci.push([p[0], p[1], o, 1 + o.mag * 0.25]);
          if (o.mag < gz && !krije(o)) natpis(o.ime, p[0] + 9, p[1], pal.ime, F1);
        } else if (o.vrsta === 'sazvezdje' && o.rank <= gr) saz.push(o);
        else if (o.vrsta === 'duboko' && S.fov < 60) {
          const h = horOd(o),
            p = pr(h);
          if (h[2] > 0 && naEkranu(p) && !krije(o)) natpis(o.ime, p[0] + 13, p[1], pal.dub, F1);
        }
      }
      for (const o of saz) {
        const h = horOd(o);
        if (h[2] < 0.03) continue;
        const p = pr(h);
        if (krije(o)) {
          if (naEkranu(p)) pogoci.push([p[0], p[1], o, 6]);
          continue;
        }
        g.globalAlpha = udeo01((lin - kadIme[o.k]) / 0.3) || 0;
        const b =
          naEkranu(p, 30) && natpis(o.ime, p[0], p[1], o === S.cilj ? pal.linS : pal.saz, F2, 'center');
        if (b) pogoci.push([(b[0] + b[2]) / 2, p[1], o, 6]);
      }
      g.globalAlpha = 1;
    } else if (N)
      for (const o of O)
        if (o.vrsta === 'zvezda' && o.mag < Math.min(3, gran)) {
          const h = horOd(o),
            p = pr(h);
          if (h[2] > 0 && naEkranu(p)) pogoci.push([p[0], p[1], o, 1 + o.mag * 0.25]);
        }
    if (S.poravnanje) {
      g.strokeStyle = pal.cilj;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, 24, 0, 7);
      for (const [x, y] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        g.moveTo(cx + x * 10, cy + y * 10);
        g.lineTo(cx + x * 40, cy + y * 40);
      }
      g.stroke();
    }
  }

  const slMes = Object.assign(new Image(), { src: 'm-mesec.webp', onload: () => (prljavo = true) });

  function mesec(p, r, o) {
    const s = telo.Sun.h,
      t = norm(o.h.map((x, i) => x + (s[i] - x) * 0.02)),
      q = pr(t),
      u = q ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0,
      sv = S.crveno ? '#ff6a58' : '#fdf6e3',
      ta = S.crveno ? '#3a0906' : '#2a2e38';
    g.globalAlpha = 0.55 * o.osv;
    g.drawImage(sjaj(sv), p[0] - r * 4, p[1] - r * 4, r * 8, r * 8);
    g.globalAlpha = 1;
    g.save();
    g.translate(p[0], p[1]);
    g.rotate(u);
    g.fillStyle = ta;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    const k = 2 * o.osv - 1;
    g.fillStyle = sv;
    g.beginPath();
    g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    g.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < 0);
    g.fill();
    if (slMes.naturalWidth) {
      // pravi izgled Meseca, sa severom ka nebeskom polu
      const pol = obrt(rot, [0, 0, 1]),
        w = pr(norm(o.h.map((x, i) => x + pol[i] * 0.02))),
        nu = w ? Math.atan2(w[1] - p[1], w[0] - p[0]) + Math.PI / 2 : 0;
      g.clip();
      g.rotate(nu - u);
      g.drawImage(slMes, -r, -r, r * 2, r * 2);
      if (S.crveno) {
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = '#ff5a48';
        g.fillRect(-r, -r, r * 2, r * 2);
      }
    } else if (r > 9) {
      g.clip();
      g.rotate(-u);
      g.fillStyle = S.crveno ? 'rgba(90,10,6,.35)' : 'rgba(150,140,130,.35)';
      for (const [x, y, d] of [
        [-0.35, -0.35, 0.3],
        [0.2, -0.4, 0.22],
        [0.4, -0.1, 0.2],
        [-0.45, 0.15, 0.28],
        [-0.05, 0.5, 0.13],
      ]) {
        g.beginPath();
        g.arc(x * r, y * r, d * r, 0, 7);
        g.fill();
      }
    }
    g.restore();
  }

  function tlo(altF, nagib, dij) {
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(nagib);
    g.globalAlpha = S.kam ? 0.35 : 0.93;
    g.fillStyle = pal.tlo;
    const D = dij * 1.2;
    g.beginPath();
    if (Math.abs(altF) < 0.4) {
      const y = 2 * F * Math.tan((altF * R) / 2);
      g.rect(-D, y, 2 * D, 2 * D);
    } else {
      // horizont je u ovoj projekciji tačan krug
      const y = (-2 * F) / Math.tan(altF * R),
        r = (2 * F) / Math.abs(Math.sin(altF * R));
      if (altF > 0) g.rect(-D, -D, 2 * D, 2 * D);
      g.arc(0, y, r, 0, 2 * Math.PI);
    }
    g.fill('evenodd');
    g.restore();
    // brda i jele duž horizonta
    g.globalAlpha = S.kam ? 0.35 : 1;
    g.fillStyle = pal.tlo;
    if (altF < 80) {
      const az0 = azOd(P.f),
        sir = Math.min(150, S.fov * 1.3 + 25 + Math.abs(altF)),
        g1 = [],
        g2 = [];
      for (let d = -sir; d <= sir; d += 2) {
        const az = az0 + d,
          p = pr(horV(az, brdo(az))),
          q = pr(horV(az, -0.6));
        if (p && q) {
          g1.push(p);
          g2.push(q);
        }
      }
      if (g1.length > 1) {
        g.beginPath();
        g1.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g2.reverse().forEach(p => g.lineTo(p[0], p[1]));
        g.fill();
      }
      for (const [az, v] of JELE) {
        const b = brdo(az),
          p = [
            [-0.35, b - 0.3],
            [0, b + v],
            [0.35, b - 0.3],
          ].map(([d, a]) => pr(horV(az + d, a)));
        if (p.every(q => naEkranu(q, 60))) {
          g.beginPath();
          p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
          g.fill();
        }
      }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      const p = pr(horV(i * 45, -3));
      if (naEkranu(p, 20))
        natpis(
          i % 2 ? ['SI', 'JI', 'JZ', 'SZ'][(i - 1) / 2] : ['Sever', 'Istok', 'Jug', 'Zapad'][i / 2],
          p[0],
          p[1],
          pal.str,
          (i % 2 ? '500 14px ' : '650 17px ') + SLOVA,
          'center'
        );
    }
  }

  // ---------- nišan: krug koji se uhvati za objekat ----------
  // Samo čita gde je objekat na ekranu, mapu ne pomera. Mere su u tačkama ekrana.
  let nisan = null; // o: objekat, r i v: poluprečnik i njegova brzina, zak: uhvaćen, puls: odsjaj od 1 do 0, t: poslednji kadar

  // sredina slobodnog dela ekrana, iznad kartice; tu `leti()` dovodi objekat, a od nje se meri i „još 24°“
  // misija objekat prepoznaje na sredini ekrana (`ugaoDo`), pa tamo vodi i strelica
  const sredinaNeba = () => (SIROKO.matches || S.misija ? H / 2 : (80 + H - $('dole').offsetHeight) / 2);

  function crtajNisan(p, telo) {
    const sad = performance.now(),
      d = Math.hypot(p[0] - W / 2, p[1] - sredinaNeba()),
      mali = Math.max(22, telo + 6),
      sirok = mali + 12 + Math.min(1, Math.max(0, (d - 22) / 160)) * 70;
    if (nisan?.o !== S.cilj) nisan = { o: S.cilj, r: sirok, v: 0, zak: false, puls: 0, t: sad };
    const n = nisan,
      dt = Math.min(40, sad - n.t);
    n.t = sad;
    // bez „Prati“ nema šta da se traži, pa se krug uhvati čim mapa stane i više ne pušta
    if (!n.zak && (S.prati ? d < 22 : !let_)) {
      n.zak = true;
      n.v = mirno ? 0 : -0.25;
      n.puls = mirno ? 0 : 1;
    } else if (n.zak && S.prati && d > 45) n.zak = false;
    const cilj = n.zak ? mali : sirok;
    for (let i = dt; i > 0; i -= 4) {
      const h = Math.min(4, i);
      n.v += (0.00032 * (cilj - n.r) - 0.021 * n.v) * h;
      n.r += n.v * h;
    }
    n.puls = Math.max(0, n.puls - dt / 420);
    if (mirno || (Math.abs(cilj - n.r) < 0.2 && Math.abs(n.v) < 0.002)) {
      n.r = cilj;
      n.v = 0;
    }
    if (n.r !== cilj || n.puls) prljavo = true; // crta se dok se krug kreće, posle miruje zbog baterije
    lukovi(p, Math.max(8, n.r), n.zak ? 3 : 2.2);
    if (!n.puls) return;
    g.globalAlpha = n.puls * 0.6;
    g.beginPath();
    g.arc(p[0], p[1], mali + (1 - n.puls) * 36, 0, 7);
    g.stroke();
    g.globalAlpha = 1;
  }

  // razmaci između lukova ostaju i kad je uhvaćen, jer kroz desni prolazi ime objekta
  function lukovi(p, r, debljina) {
    g.lineWidth = debljina;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(p[0], p[1], r, (i * Math.PI) / 2 + 0.35, (i * Math.PI) / 2 + 1.22);
      g.stroke();
    }
  }

  // deo ekrana koji ne pokrivaju dugmad, kartica i panel vremena
  function slobodno(p) {
    const m = 46,
      gd = 90,
      dd = SIROKO.matches ? H - 60 : Math.min(H - 60, H - $('dole').offsetHeight - 30),
      // na položenom telefonu je panel vremena levo (fixed, pa nema offsetParent)
      v = $('vreme'),
      levo = v.offsetParent ? 0 : v.offsetLeft + v.offsetWidth,
      vidi =
        p && p[0] > m / 2 && p[0] < W - m / 2 && p[1] > gd && p[1] < dd && (p[0] > levo || p[1] < H - v.offsetHeight - m);
    return { m, gd, dd, levo, vidi };
  }

  // telo: poluprečnik nacrtanog tela, 0 za zvezde i maglice
  function znak(telo) {
    const h = horOd(S.cilj),
      p = pr(h),
      { m, gd, dd, levo, vidi } = slobodno(p);
    g.strokeStyle = g.fillStyle = pal.cilj;
    if (vidi) {
      if (S.cilj.vrsta === 'sazvezdje') return;
      // pri poravnanju je krstić merilo, pa krug miruje
      if (S.poravnanje) lukovi(p, 19, 2.2);
      else crtajNisan(p, telo);
      return;
    }
    if (S.prati) nisan = null; // objekat je izašao sa ekrana, pa se ponovo traži
    if (S.cilj === mss && h[2] <= 0) return;
    // strelica ka objektu van slobodnog dela; meri se od njegove sredine, jer sredinu ekrana pokriva kartica
    // na širokom ekranu je kartica desno, pa strelica i natpis stoje levo od nje
    const desno = SIROKO.matches && !$('kartica').hidden ? $('kartica').getBoundingClientRect().left : W,
      nag = 2 * Math.atan((H / 2 - sredinaNeba()) / 2 / F),
      napred = dot(h, P.f),
      gore = dot(h, P.u),
      x = dot(h, P.r),
      y = napred * Math.sin(nag) - gore * Math.cos(nag),
      u = Math.atan2(y, x),
      cx = (levo + desno) / 2,
      cy = (gd + dd) / 2,
      a = (desno - levo) / 2 - m,
      b = Math.max(40, (dd - gd) / 2 - 20),
      k = Math.min(a / Math.abs(Math.cos(u) || 1e-6), b / Math.abs(Math.sin(u) || 1e-6), 150),
      X = cx + Math.cos(u) * k,
      Y = cy + Math.sin(u) * k;
    g.save();
    g.translate(X, Y);
    g.rotate(u);
    g.beginPath();
    g.moveTo(24, 0);
    g.lineTo(-12, -17);
    g.lineTo(-4, 0);
    g.lineTo(-12, 17);
    g.closePath();
    g.fill();
    g.restore();
    const st = Math.round(Math.acos(Math.max(-1, Math.min(1, napred * Math.cos(nag) + gore * Math.sin(nag)))) / R);
    natpis(
      `${S.cilj === mss ? 'MSS' : S.cilj.ime}, još ${st}°`,
      cx,
      cy + (Math.sin(u) > 0.3 && k < 60 ? -40 : S.cilj === mss ? 42 : 0),
      pal.cilj,
      '650 18px ' + SLOVA,
      'center',
      true
    );
  }

  // ---------- petlja ----------
  let let_ = null,
    inA = 0,
    inH = 0,
    zadnji = 0,
    proslo = 0;
  // „transform-origin“ za SVG zavisi od pregledača, zato ovde
  $('igla').style.transformOrigin = '12px 12px';
  const granica = () => {
    S.alt = Math.max(-45, Math.min(90, S.alt));
    S.az = (S.az + 360) % 360;
  };

  function petlja(t) {
    requestAnimationFrame(petlja);
    if (S.pauza) return;
    if (let_) {
      const k = Math.min(1, (t - let_.t) / 800),
        e = k * k * (3 - 2 * k);
      S.az = let_.az + let_.daz * e;
      S.alt = let_.alt + let_.dalt * e;
      granica();
      if (k === 1) let_ = null;
      prljavo = true;
    }
    if (Math.abs(inA) + Math.abs(inH) > 0.02 && !prsti.size) {
      S.az += inA;
      S.alt += inH;
      inA *= 0.92;
      inH *= 0.92;
      granica();
      prljavo = true;
    }
    const dt = Math.max(1, Math.min(100, t - proslo));
    if (S.prati) glatko(dt);
    if (tece) pomeriVreme(dt, t);
    proslo = t;
    const gc = S.proba ?? S.gust;
    if (gustP !== gc) {
      gustP = mirno || Math.abs(gc - gustP) < 0.01 ? gc : gustP + (gc - gustP) * 0.15;
      prljavo = true;
    }
    const krajLin = S.linije ? KRAJ : 0;
    if (N && lin !== krajLin) {
      if (lin === 0 || lin === KRAJ) talas();
      const sek = dt / 1000;
      lin = mirno ? krajLin : S.linije ? Math.min(KRAJ, lin + sek / 0.8) : Math.max(0, lin - sek * 3);
      prljavo = true;
    }
    utisaj(t);
    const zivo = S.cilj === mss && !mirno; // izabrana stanica se vidno kreće
    if (prljavo || S.prati || t - zadnji > (zivo ? 60 : mss.h[2] > 0 ? 200 : 1000)) {
      const izmena = prljavo;
      prljavo = false;
      zadnji = t;
      crtaj(vreme(), izmena);
      kompas();
    }
  }

  // ---------- „Prati“: kompas, natpis i utišavanje ----------
  let kudaAlt = -99,
    mirOd = 0; // od kada sme da se utiša

  // igla uvek pokazuje sever, a dugme piše kuda gledaš
  function kompas() {
    $('igla').style.rotate = -S.az.toFixed(1) + 'deg';
    if (!S.prati) return;
    if (Math.abs(S.alt - kudaAlt) > 0.7) kudaAlt = Math.round(S.alt); // da broj ne treperi
    const s = `${cap(strana((S.az + 360) % 360))}, ${kudaAlt}°`;
    if ($('kuda').textContent !== s) $('kuda').textContent = s;
  }

  // Dok gledaš kroz telefon u nebo, dugmad se utišaju. Dodir ili spušten telefon ih odmah vrati.
  function utisaj(t) {
    const bilo = kod.hasAttribute('data-mir'),
      tiho =
        S.prati &&
        t > mirOd &&
        S.alt > (bilo ? -10 : -7) &&
        !document.querySelector('.list:not([hidden]),.prozor:not([hidden]),#dole > :is(#kartica,#traka,#misija):not([hidden])');
    if (tiho !== bilo) kod.toggleAttribute('data-mir', tiho);
  }

  for (const d of ['pointerdown', 'keydown'])
    addEventListener(
      d,
      () => {
        mirOd = performance.now() + 3000;
        kod.removeAttribute('data-mir');
      },
      true
    );

  function leti(h) {
    inA = inH = 0;
    const az = azOd(h),
      alt = Math.max(-20, Math.min(88, altOd(h)));
    const c = Math.max(-45, alt - (2 * Math.atan((H / 2 - sredinaNeba()) / 2 / F)) / R);
    if (mirno) {
      S.az = az;
      S.alt = c;
      prljavo = true;
    } else let_ = { t: performance.now(), az: S.az, alt: S.alt, daz: raz(az, S.az), dalt: c - S.alt };
  }

  function velicina() {
    const d = Math.min(3, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = W * d;
    cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    if (S.kam) ugaoKamere();
    prljavo = true;
  }

  addEventListener('resize', velicina);

  // ---------- prsti, miš, tastatura ----------
  const prsti = new Map();
  let pocetak = null,
    razmak = 0;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    prsti.set(e.pointerId, [e.clientX, e.clientY]);
    let_ = null;
    inA = inH = 0;
    pocetak = prsti.size === 1 ? [e.clientX, e.clientY, performance.now()] : null;
    if (prsti.size === 2) razmak = 0;
  });

  cv.addEventListener('pointermove', e => {
    const q = prsti.get(e.pointerId);
    if (!q) return;
    const dx = e.clientX - q[0],
      dy = e.clientY - q[1];
    prsti.set(e.pointerId, [e.clientX, e.clientY]);
    if (prsti.size === 2) {
      const [a, b] = [...prsti.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (razmak) zum(razmak / d);
      razmak = d;
      return;
    }
    if (pocetak && Math.hypot(e.clientX - pocetak[0], e.clientY - pocetak[1]) < 8) return;
    pocetak = null;
    if (S.prati) return;
    const s = 1 / F / R;
    inA = (-dx * s) / Math.max(0.25, Math.cos(S.alt * R));
    inH = dy * s;
    S.az += inA;
    S.alt += inH;
    granica();
    prljavo = true;
  });

  const pusti = e => {
    prsti.delete(e.pointerId);
    if (e.type === 'pointerup' && pocetak && performance.now() - pocetak[2] < 600)
      dodir(e.clientX, e.clientY);
    pocetak = null;
  };

  cv.addEventListener('pointerup', pusti);
  cv.addEventListener('pointercancel', pusti);
  const zum = k => {
    if (S.kam) return;
    S.fov = Math.max(8, Math.min(120, S.fov * k));
    prljavo = true;
  };

  cv.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zum(Math.exp(e.deltaY * 0.0015));
    },
    { passive: false }
  );

  cv.addEventListener('keydown', e => {
    const k = S.fov / 12,
      d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, k], ArrowDown: [0, -k] }[e.key];
    if (d && !S.prati) {
      S.az += d[0];
      S.alt += d[1];
      granica();
      prljavo = true;
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=') zum(0.85);
    else if (e.key === '-') zum(1.18);
  });

  function dodir(x, y) {
    let n = null,
      m = 1e9;
    for (const [a, b, o, t] of pogoci) {
      const d = Math.hypot(a - x, b - y);
      if (d < 30 && d + t * 5 < m) {
        m = d + t * 5;
        n = o;
      }
    }
    if (S.misija) return n && S.misija.dodir(n);
    if (n) {
      izaberi(n, false);
      // dodirnut je nisko, pa bi ga kartica pokrila
      if (!S.prati && !slobodno(pr(horOd(n))).vidi) leti(horOd(n));
      return;
    }
    naNebo();
  }

  // ---------- paneli ----------
  // Spisak ili kartica ide za prstom, a posle puštanja nastavlja njegovom brzinom i opruga ga otvori ili zatvori.
  // Nov dodir ga hvata usred pokreta. Panel je „hidden“ tek kad izađe sa ekrana.
  const paneli = new Map(
    [...document.querySelectorAll('.list:not(#lTrazi),#kartica')].map(p => [
      p,
      { y: 0, v: 0, kadar: 0, dole: false, otvoren: false },
    ])
  );

  const pomeri = (p, y) => {
    paneli.get(p).y = y;
    p.style.translate = y ? `0 ${y}px` : '';
  };

  const stani = p => {
    const s = paneli.get(p);
    cancelAnimationFrame(s.kadar);
    s.kadar = 0;
  };

  // koliko panel treba da se spusti da izađe sa ekrana
  const doIvice = p => innerHeight - p.getBoundingClientRect().top + paneli.get(p).y;

  const zatvoriPanel = p => (p.id === 'kartica' ? izaberi(null) : zatvori());

  // posle: šta se radi kad panel izađe, umesto običnog zatvaranja
  function opruga(p, dole, posle) {
    const s = paneli.get(p),
      kraj = doIvice(p),
      cilj = dole ? kraj + 80 : 0, // cilj je malo ispod ivice, da panel ne uspori pre nego što izađe
      W0 = 0.018,
      Z = 0.85;
    stani(p);
    s.dole = dole;
    pisiTraku();
    if (dole && p.contains(document.activeElement)) document.activeElement.blur(); // sklanja i tastaturu
    let pre = performance.now();
    const korak = t => {
      s.kadar = requestAnimationFrame(korak);
      for (let d = Math.min(48, t - pre); d > 0; d -= 4) {
        const h = Math.min(4, d);
        s.v += (W0 * W0 * (cilj - s.y) - 2 * Z * W0 * s.v) * h;
        s.y += s.v * h;
      }
      pre = Math.max(pre, t);
      if (mirno || (dole ? s.y >= kraj : Math.abs(s.y) < 0.4 && Math.abs(s.v) < 0.02)) {
        smiri(p);
        if (dole) posle ? posle() : zatvoriPanel(p);
        prljavo = true;
      } else pomeri(p, s.y);
    };
    mirno ? korak(pre) : (s.kadar = requestAnimationFrame(korak));
  }

  function smiri(p) {
    const s = paneli.get(p);
    stani(p);
    pomeri(p, 0);
    s.v = 0;
    s.dole = false;
  }

  const spusti = (p, posle) => opruga(p, true, posle);
  // panel koji se upravo zatvara opet je zatražen
  const vrati = p => paneli.get(p).dole && opruga(p, false);

  const otvaranje = new MutationObserver(l => {
    for (const p of new Set(l.map(m => m.target))) {
      const s = paneli.get(p);
      if (p.hidden) {
        smiri(p);
        s.otvoren = false;
      } else if (!s.otvoren) {
        s.otvoren = true;
        klizi(p);
        if (p.contains(document.activeElement)) {
          // Polje u panelu već čeka tastaturu. Da krene ispod ekrana, iPhone bi pogurao celu stranicu da ga pokaže.
          if (!mirno) p.animate({ opacity: [0, 1] }, 180);
        } else if (!mirno) pomeri(p, doIvice(p));
        opruga(p, false);
      } else vrati(p);
    }
    pisiTraku();
  });
  for (const p of paneli.keys()) otvaranje.observe(p, { attributeFilter: ['hidden'] });

  // zaglavlje postane staklo kad sadržaj klizne ispod njega
  const klizi = p => p.toggleAttribute('data-klizi', p.querySelector('.telo')?.scrollTop > 10);
  document
    .querySelectorAll('.list .telo')
    .forEach(t => t.addEventListener('scroll', () => klizi(t.closest('.list')), { passive: true }));

  // koji spisak pripada kom dugmetu donje trake; na nebu nijedno nije izabrano
  const TRAKA = { lVece: 0, lDog: 0, lJos: 2, lDnev: 2, lZapis: 2 };
  function pisiTraku() {
    const p = [...paneli.keys()].find(p => !p.hidden && !paneli.get(p).dole),
      i = p?.hasAttribute('data-panel') ? 0 : TRAKA[p?.id] ?? -1;
    oznaci($('dok'), i);
  }

  // Koje dugme je izabrano, i oznaka koja do njega klizi; -1 je nijedno.
  function oznaci(el, i) {
    const pre = +el.style.getPropertyValue('--i');
    if (i >= 0 && i !== pre) {
      // ako ništa nije bilo izabrano oznaka se samo pojavi, nema odakle da klizi
      el.dataset.smer = !el.querySelector('[aria-pressed="true"]') ? '' : i > pre ? 'd' : 'l';
      el.style.setProperty('--i', i);
    }
    el.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  }

  // Broj se okrene u novi kao na odometru, pravo na krajnju vrednost (skok: 1 naviše, -1 naniže, 0 samo ispiše).
  // Okreću se samo cifre i reči koje su se promenile; ceo okreće ceo podatak odjednom, za one sa jedinicom.
  // brzo je za prsten i vreme koje teče. Kad promene stižu prebrzo da se pročitaju samo se ispisuju,
  // korak iza prave vrednosti, pa se poslednja okrene čim promene stanu (el._ceka).
  // Cifre postoje samo dok se okreću, posle je u elementu opet običan tekst.
  const OKRET = 620,
    KRATKO = 150,
    NECITKO = 60; // ms između dve promene
  function ispisi(el, txt, skok = 0, ceo = false, kasni = 0, brzo = false) {
    const ceka = el._ceka;
    if ((ceka?.txt ?? el._broj?.t ?? el.textContent) === txt) return;
    clearTimeout(ceka?.sat);
    el._ceka = null;
    if (brzo && skok && !mirno) {
      const t = performance.now(),
        necitko = t - (el._kad ?? -1e9) < NECITKO;
      el._kad = t;
      if (necitko) {
        if (ceka) ispisi(el, ceka.txt);
        const okreni = () => {
          el._ceka = null;
          ispisi(el, txt, skok, ceo);
        };
        el._ceka = { txt, sat: setTimeout(okreni, NECITKO + 20) };
        return;
      }
    }
    let b = el._broj;
    const pre = b ? b.t : el.textContent,
      okret = brzo ? KRATKO : OKRET,
      razmak = brzo ? 0 : 26,
      // [tekst, oznaka]: ista oznaka znači da se taj deo nije promenio; cifre se broje od kraja, da se 9. i 10. poklope
      delovi = t =>
        ceo
          ? [[t, t]]
          : (t.match(/\S+\s*/g) ?? []).flatMap((r, i) =>
              /\d/.test(r) ? [...r].map((c, j) => [c, [i, r.length - j, c].join()]) : [[r, i + r]]
            );
    if (pre === txt) return;
    if (!skok || mirno || !pre || !el.offsetParent) {
      const d = delovi(txt);
      if (b && !skok && b.novi.children.length === d.length) {
        // vrednost se malo promenila dok se okreće
        d.forEach(([c, oznaka], i) => {
          b.novi.children[i].textContent = c;
          b.novi.children[i]._oznaka = oznaka;
        });
        b.citac.textContent = b.t = txt;
        return;
      }
      el._broj = null;
      el.textContent = txt;
      return;
    }
    const sloj = t => {
      const l = document.createElement('span');
      for (const [c, oznaka] of delovi(t)) {
        const s = l.appendChild(document.createElement('span'));
        s.textContent = c;
        s._oznaka = oznaka;
      }
      return l;
    };
    if (!b) {
      const citac = document.createElement('span'),
        okvir = document.createElement('span');
      citac.className = 'ck';
      okvir.className = 'okr';
      okvir.setAttribute('aria-hidden', 'true');
      b = el._broj = { citac, okvir, novi: sloj(pre) };
      okvir.append(b.novi);
      el.replaceChildren(citac, okvir);
    }
    const stari = b.novi,
      novi = (b.novi = sloj(txt)),
      // ako se broj već okretao, cifre nastavljaju odatle gde su
      poc = new Map([...stari.children].map(x => (s => [x._oznaka, [s.transform, s.opacity]])(getComputedStyle(x)))),
      ostaje = new Set([...novi.children].map(x => x._oznaka)),
      kada = i => ({ duration: okret, delay: kasni + i * razmak, easing: 'cubic-bezier(.22,1,.3,1)', fill: 'both' });
    b.citac.textContent = b.t = txt;
    stari.className = 'st';
    b.okvir.append(novi);
    [...novi.children].forEach((x, i) => {
      const od = poc.get(x._oznaka);
      if (od) {
        if (od[0] !== 'none') x.animate([{ transform: od[0], opacity: od[1] }, { transform: 'none', opacity: 1 }], kada(i));
      } else
        x.animate(
          [
            { transform: `translateY(${skok * 105}%)`, opacity: 0 },
            { opacity: 1, offset: 0.45 },
            { transform: 'none', opacity: 1 },
          ],
          kada(i)
        );
    });
    [...stari.children].forEach((x, i) => {
      const [transform, opacity] = poc.get(x._oznaka);
      if (ostaje.has(x._oznaka)) x.style.visibility = 'hidden';
      else
        x.animate(
          [
            { transform, opacity },
            { opacity: 0, offset: 0.5 },
            { transform: `translateY(${-skok * 105}%)`, opacity: 0 },
          ],
          kada(i)
        );
    });
    setTimeout(() => {
      stari.remove();
      if (el._broj !== b || b.novi !== novi) return; // u međuvremenu je krenuo sledeći
      el._broj = null;
      el.textContent = b.t;
    }, okret + kasni + razmak * Math.max(novi.children.length, stari.children.length) + 40);
  }

  // dodir praznog neba i drugi dodir na isto dugme donje trake zatvaraju sve što je otvoreno
  function naNebo() {
    const p = [...paneli.keys()].find(p => !p.hidden);
    prikaziVreme(false);
    if (p) return spusti(p);
    zatvori();
    izaberi(null);
  }

  // otpor preko ivice: što se dalje vuče, panel sve manje popušta
  const OTPOR = 120,
    guma = x => (x * OTPOR) / (OTPOR - x),
    izGume = y => (y * OTPOR) / (OTPOR + y);
  let hvat = null;
  for (const [p, s] of paneli) {
    p.addEventListener(
      'touchstart',
      e => {
        if (e.touches.length > 1 || e.target.closest('input,textarea,.prs,[data-brisi]')) return;
        const t = e.touches[0];
        hvat = {
          x: t.clientX,
          y: t.clientY,
          t: e.timeStamp,
          od: s.y < 0 ? izGume(s.y) : s.y,
          vuce: !!s.kadar,
        };
        if (!s.kadar) return;
        stani(p); // uhvaćen u pokretu
        s.v = 0;
        e.preventDefault();
      },
      { passive: false }
    );
    p.addEventListener(
      'touchmove',
      e => {
        if (!hvat || p.hidden) return;
        const t = e.touches[0],
          dx = t.clientX - hvat.x,
          dy = t.clientY - hvat.y;
        if (!hvat.vuce) {
          if (Math.hypot(dx, dy) < 4) return;
          const sadrzaj = p.id === 'kartica' ? p : e.target.closest('.telo'),
            slobodan =
              !sadrzaj ||
              (dy > 0 ? sadrzaj.scrollTop <= 0 : sadrzaj.scrollHeight <= sadrzaj.clientHeight + 1);
          if (Math.abs(dx) > Math.abs(dy) || !slobodan) return (hvat = null); // običan skrol
          hvat.vuce = true;
        }
        if (e.cancelable) e.preventDefault();
        const x = hvat.od + dy,
          y = x < 0 ? guma(x) : x;
        s.v = s.v * 0.4 + ((y - s.y) / Math.max(4, e.timeStamp - hvat.t)) * 0.6;
        hvat.t = e.timeStamp;
        pomeri(p, y);
      },
      { passive: false }
    );
    const pusti = e => {
      if (hvat?.vuce && !p.hidden) {
        if (e.timeStamp - hvat.t > 80) s.v = 0; // prst je stao pre puštanja
        opruga(p, e.type === 'touchend' && s.y + s.v * 400 > doIvice(p) / 2);
      }
      hvat = null;
    };
    p.addEventListener('touchend', pusti);
    p.addEventListener('touchcancel', pusti);
  }

  // Spiskovi stoje u delu ekrana koji tastatura ne pokriva, i kad telefon pogura stranicu.
  const vv = window.visualViewport;
  function tastatura() {
    const visina = document.documentElement.clientHeight,
      ima = vv.scale < 1.01 && visina - vv.height > 100, // manja razlika je traka pregledača
      stil = document.documentElement.style;
    stil.setProperty('--vt', (ima ? vv.offsetTop : 0) + 'px');
    stil.setProperty('--tast', (ima ? Math.max(0, visina - vv.height - vv.offsetTop) : 0) + 'px');
    kod.toggleAttribute('data-tast', ima);
    if (ima && document.activeElement.closest('.telo'))
      document.activeElement.scrollIntoView({ block: 'nearest' });
  }
  vv?.addEventListener('resize', tastatura);
  vv?.addEventListener('scroll', tastatura);

  // ---------- kartica ----------
  const izlaz = (o, smer, od = vreme()) => {
    let b = o.body;
    if (o.e) {
      A.DefineStar('Star1', ((o.ra + 360) % 360) / 15, o.de, 1000);
      b = 'Star1';
    }
    const r = A.SearchRiseSet(b, posm, smer, od, 1.1);
    return r && r.date;
  };

  // Da li je iznad horizonta. Uz sam horizont odlučuje šta je pre, zalazak ili izlazak, da se kartica slaže sa satima koje piše.
  function gore(o) {
    const a = altOd(horOd(o));
    if (o === mss || Math.abs(a) > 1) return a > 0;
    const iz = izlaz(o, 1),
      za = izlaz(o, -1);
    return iz || za ? !!za && (!iz || za < iz) : a > 0;
  }

  const najvise = (o, t = vreme()) => {
    let b = o.body;
    if (o.e) {
      A.DefineStar('Star1', ((o.ra + 360) % 360) / 15, o.de, 1000);
      b = 'Star1';
    }
    const q = A.SearchHourAngle(b, posm, 0, t);
    return { t: q.time.date, alt: q.hor.altitude, az: q.hor.azimuth };
  };

  const sgod = ly =>
    ly >= 1e6
      ? br(ly / 1e6, 1) + ' miliona svetlosnih godina'
      : (ly > 1000
          ? 'oko ' + br(Math.round(ly / 100) * 100)
          : ly > 100
          ? 'oko ' + br(Math.round(ly / 10) * 10)
          : br(ly, 1)) + ' svetlosnih godina';
  const FAZE = [
    [7, 'mlad mesec'],
    [83, 'mlad srp'],
    [97, 'prva četvrt'],
    [173, 'raste ka punom'],
    [187, 'pun mesec'],
    [263, 'opada'],
    [277, 'poslednja četvrt'],
    [353, 'stari srp'],
    [361, 'mlad mesec'],
  ];

  const faza = t => {
    const f = A.MoonPhase(t);
    return FAZE.find(x => f < x[0])[1];
  };

  function gdeTekst(o) {
    const h = horOd(o),
      a = altOd(h);
    if (gore(o)) return cap(`${gdeJe(azOd(h), a)}, ${Math.max(0, Math.round(a))}° iznad horizonta`);
    if (o === mss)
      return bezPutanje() ? 'Položaj za ovo vreme nije poznat.' : 'Trenutno nije iznad horizonta.';
    const t = izlaz(o, 1);
    return t ? `Sada je ispod horizonta, izlazi ${kad(t)}` : 'Sa ove lokacije se ne vidi.';
  }

  const podnaslov = o =>
    o.vrsta === 'zvezda'
      ? `${KATALOG[o.id]?.tip ?? 'Zvezda'} u sazvežđu ${SAZVEZDJA[o.k]?.[0] ?? ''}`
      : o.vrsta === 'sazvezdje'
      ? `Sazvežđe${o.lat === o.ime ? '' : ', ' + o.lat}`
      : o.vrsta === 'duboko'
      ? KATALOG[o.id].tip
      : o.vrsta === 'mesec'
      ? `Zemljin satelit, ${faza(vreme())}, osvetljeno ${Math.round(o.osv * 100)}%`
      : o.vrsta === 'sunce'
      ? 'Zvezda'
      : o.vrsta === 'planeta'
      ? 'Planeta'
      : 'Veštački satelit';

  const GRCKA = Object.fromEntries(
    'Alp α|Bet β|Gam γ|Del δ|Eps ε|Zet ζ|Eta η|The θ|Iot ι|Kap κ|Lam λ|Mu μ|Nu ν|Xi ξ|Omi ο|Pi π|Rho ρ|Sig σ|Tau τ|Ups υ|Phi φ|Chi χ|Psi ψ|Ome ω'
      .split('|')
      .map(s => s.split(' '))
  );
  // naziv po kome se objekat traži u knjigama i na internetu, npr. „Sirius, α CMa“
  const svetski = o =>
    (o.vrsta === 'zvezda'
      ? [o.lat, GRCKA[o.bay?.split('-')[0]] && `${GRCKA[o.bay.split('-')[0]]} ${o.k}`]
      : [KATALOG[o.id]?.naziv, /^M\d+$/.test(o.id) && o.id]
    )
      .filter(Boolean)
      .join(', ');

  const opisSjaja = ({ id, mag, vrsta }) =>
    id === 'Sun'
      ? 'ne gledaj u njega bez zaštite'
      : mag < -3
      ? 'vidi se i u sumrak'
      : mag < 0.5 && vrsta !== 'duboko'
      ? 'među najsjajnijima na nebu'
      : mag < 2.2
      ? 'vidi se i iz grada'
      : vrsta === 'duboko'
      ? mag < 4.5
        ? 'treba tamno nebo'
        : 'treba dvogled'
      : mag < 4
      ? 'vidi se van centra grada'
      : mag <= 6
      ? 'treba tamno nebo'
      : 'treba dvogled';

  let spisak = null, // spisak iz kog je kartica otvorena, za povratak
    uSvemir = null; // objekat do kog se došlo iz „Svemira“ i funkcija koja vraća na isto mesto

  // ---------- red koji preraste u karticu ----------
  // Spisak i kartica menjaju hidden odmah, kao i inače. Ono što treba da se vidi dok traje pokret drži data-duh.
  const rast = { red: null, pokreti: [] };

  function prekiniRast() {
    rast.pokreti.forEach(a => a.cancel());
    rast.pokreti = [];
    rast.red?.classList.remove('pr');
    rast.red = null;
    document.querySelectorAll('[data-duh]').forEach(e => e.removeAttribute('data-duh'));
  }

  // kako kartica, slika i ime izgledaju dok stoje na mestu reda
  function naMestuReda(k, red) {
    const K = k.getBoundingClientRect(),
      r = red.getBoundingClientRect(),
      h = k.querySelector('h2'),
      lik = k.querySelector('.lik'),
      H2 = h.getBoundingClientRect(),
      ime = red.querySelector('b'),
      b = ime.getBoundingClientRect(),
      vel = e => parseFloat(getComputedStyle(e).fontSize),
      f = vel(ime) / vel(h),
      l = {
        okvir: `inset(${r.top - K.top}px ${K.right - r.right}px ${K.bottom - r.bottom}px ${r.left - K.left}px round 22px)`,
        ime: `translate(${b.left - H2.left}px, ${(b.top + b.bottom) / 2 - H2.top - (parseFloat(getComputedStyle(h).lineHeight) * f) / 2}px) scale(${f})`,
      };
    if (lik?.offsetWidth) {
      const a = red.querySelector('.slicica').getBoundingClientRect(),
        c = lik.getBoundingClientRect(),
        s = a.width / c.width;
      l.lik = `translate(${a.left - c.left}px, ${a.top - c.top}px) scale(${s})`;
    }
    return l;
  }

  const delovi = k => ({ okvir: k, ime: k.querySelector('h2'), lik: k.querySelector('.lik') });

  function rasti(k, lista, red) {
    const m = naMestuReda(k, red),
      d = delovi(k),
      o = { duration: 420, easing: 'cubic-bezier(.24,.86,.22,1)' };
    lista.dataset.duh = '';
    rast.red = red;
    red.classList.add('pr');
    rast.pokreti = [
      k.animate([{ clipPath: m.okvir }, { clipPath: 'inset(0 0 0 0 round 30px)' }], o),
      d.ime.animate([{ transform: m.ime }, { transform: 'none' }], o),
      k
        .querySelector('.ost')
        .animate(
          [
            { opacity: 0, transform: 'translateY(14px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 240, delay: 170, easing: 'ease-out', fill: 'backwards' }
        ),
      k.querySelector('.nazad').animate({ opacity: [0, 1] }, { duration: 160, delay: 200, fill: 'backwards' }),
    ];
    if (m.lik) rast.pokreti.push(d.lik.animate([{ transform: m.lik }, { transform: 'none' }], o));
    rast.pokreti[0].onfinish = prekiniRast;
  }

  // Nazad u red, od položaja u kom je kartica sada, pa može da prekine i otvaranje na pola.
  function skupi(k, sad, red) {
    const m = naMestuReda(k, red),
      d = delovi(k),
      o = { duration: 340, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' };
    k.dataset.duh = '';
    rast.red = red;
    red.classList.add('pr');
    rast.pokreti = [
      k.animate([{ clipPath: sad.okvir }, { clipPath: m.okvir }], o),
      d.ime.animate([{ transform: sad.ime }, { transform: m.ime }], o),
      ...[k.querySelector('.ost'), k.querySelector('.nazad')].map(e =>
        e.animate({ opacity: [sad.ost, 0] }, { duration: 120, fill: 'forwards' })
      ),
    ];
    if (m.lik) rast.pokreti.push(d.lik.animate([{ transform: sad.lik }, { transform: m.lik }], o));
    rast.pokreti[0].onfinish = () => {
      prekiniRast();
      red.querySelectorAll('small,.noc').forEach(e => e.animate({ opacity: [0, 1] }, 180));
    };
  }

  // iz: panel sa spiskom, ili funkcija koja vraća u „Svemir“
  function izaberi(o, idi = true, iz = null, red = null) {
    prekiniRast();
    if (typeof iz === 'function') {
      uSvemir = { o, vrati: iz };
      iz = null;
    } else if (iz || (o && o !== uSvemir?.o)) uSvemir = null; // isti objekat zadrži povratak i kad se kartica skloni zbog vremena
    S.cilj = o;
    spisak = iz && { p: iz, skrol: iz.querySelector('.telo').scrollTop, pomak: S.pomak };
    prljavo = true;
    const k = $('kartica');
    if (!o) {
      k.hidden = true;
      return;
    }
    S.misija?.kraj();
    S.cilj = o;
    zatvori();
    skloniPoruku();
    prikaziVreme(false);
    racunaj(vreme());
    // iz „Večeras“ kartica pokrije ceo spisak, a na nebo vodi njeno dugme; inače stoji ispod objekta na nebu
    const panel = iz?.id === 'lVece' && !!red;
    k.toggleAttribute('data-panel', panel);
    if (panel && red && !mirno) {
      iz.dataset.duh = ''; // spisak je ispod i pre nego što kartica krene, inače bi se red izgubio
      paneli.get(k).otvoren = true;
      smiri(k);
    }
    k.hidden = false;
    pisiKarticu();
    vrati(k);
    k.scrollTop = 0;
    if (panel && red && !mirno) {
      iz.querySelector('.telo').scrollTop = spisak.skrol;
      rasti(k, iz, red);
    }
    if (!mirno)
      k.querySelector('.lin')?.animate(
        { clipPath: ['inset(-10px 100% -10px 0)', 'inset(-10px 0% -10px 0)'] },
        { duration: 560, delay: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }
      );
    if (idi && !S.prati && !panel) {
      const p = o === mss && o.h[2] <= 0 && prelazi()[0];
      leti(p ? horV(p.vrh.az, p.vrh.alt) : horOd(o));
    }
  }

  // strelica na kartici, „nazad“ na Androidu i Escape
  const saKartice = () => (spisak ? naSpisak() : uSvemir.vrati());

  function naSpisak() {
    const { p, skrol, pomak, izDogadjaja } = spisak,
      k = $('kartica'),
      id = S.cilj?.id,
      skuplja = k.hasAttribute('data-panel') && !mirno && !paneli.get(k).dole && !paneli.get(k).y;
    let sad;
    if (skuplja) {
      const d = delovi(k);
      sad = {
        okvir: getComputedStyle(k).clipPath,
        ime: getComputedStyle(d.ime).transform,
        lik: d.lik && getComputedStyle(d.lik).transform,
        ost: getComputedStyle(k.querySelector('.ost')).opacity,
      };
      if (sad.okvir === 'none') sad.okvir = 'inset(0px 0px 0px 0px round 30px)';
      paneli.get(p).otvoren = true; // spisak je već na svom mestu, ne dolazi odozdo
    }
    prekiniRast();
    otvori(p.id);
    racunaj(vreme());
    if (S.pomak !== pomak) {
      // vreme promenjeno na kartici („Pokaži tada“) menja i ono što piše na spisku, a događaj vraća ranije vreme
      if (izDogadjaja) postaviVreme(pomak ? new Date(Date.now() + pomak) : null);
      else p.id === 'lVece' ? veceras(!$('veceJos')?.hidden) : trazi();
    }
    p.querySelector('.telo').scrollTop = skrol;
    const red = skuplja && p.querySelector(`[data-id="${id}"]`);
    if (red) {
      const r = red.getBoundingClientRect();
      if (r.bottom < p.getBoundingClientRect().top + 62 || r.top > innerHeight - 80) red.scrollIntoView({ block: 'center' });
      skupi(k, sad, red);
    }
  }

  // „Pokaži na nebu“: kartica se skloni, a mapa dođe do objekta. Ako se sada ne vidi, pređe na trenutak kad se vidi.
  function pokaziNaNebu(o) {
    const k = $('kartica'),
      p = o === mss && prelazi()[0];
    let t = null;
    if (p) t = new Date(p.od.t);
    else if (o !== mss) {
      const svetlo = o.id !== 'Sun' && o.id !== 'Moon' && sunAlt > -5,
        nisko = altOd(horOd(o)) < Math.min(12, dovoljnoVisoko(o));
      if (svetlo || nisko) t = najvisa(o).t;
    }
    if (t) postaviVreme(t);
    S.cilj = o;
    spusti(k, () => {
      k.hidden = true;
      spisak = null;
      prljavo = true;
    });
    if (!S.prati) leti(p ? horV(p.vrh.az, p.vrh.alt) : horOd(o));
  }

  // Visina objekta tokom noći, od zalaska do izlaska Sunca.
  function kriva(o) {
    const n = (o.e || o.body) && o.id !== 'Sun' && okvirNoci();
    if (!n) return '';
    const { zalazak, zora, mrak, b } = n,
      w = 330,
      x = d => ((d - zalazak) / (zora - zalazak)) * w,
      y = a => 104 - (Math.max(0, a) / 90) * 98,
      na = (px, py) => `${px.toFixed(1)} ${py.toFixed(1)}`,
      delovi = [[]],
      naj = najviseNocu(o),
      imaNaj = naj[0] >= 1; // objekat koji se vidi samo u sumrak ima krivu, ali ne i natpis
    for (let i = 0; i <= 80; i++) {
      const d = new Date(+zalazak + ((zora - zalazak) * i) / 80),
        [a] = altU(o, d);
      if (a >= 0) delovi.at(-1).push([x(d), y(a)]);
      else if (delovi.at(-1).length) delovi.push([]);
    }
    const l = delovi.filter(d => d.length > 1);
    if (!l.length) return '';
    const crta = d => 'M' + d.map(p => na(...p)).join('L'),
      sad = vreme(),
      xs = sad > zalazak && sad < zora ? x(sad) : null,
      as = xs !== null && altU(o, sad)[0],
      sati = [];
    for (const d = new Date(zalazak); d < zora; d.setHours(d.getHours() + 1, 0, 0, 0))
      if (d > zalazak && d.getHours() % 3 === 0 && x(d) > 10 && x(d) < w - 10)
        sati.push(`<text x="${x(d).toFixed(1)}" y="123">${dva(d.getHours())}</text>`);
    // natpis je iznad krive, a ispod nje kad gore nema mesta; pomeren je od oznake za sada
    let xn = Math.max(46, Math.min(w - 50, x(naj[2])));
    if (xs !== null && Math.abs(xn - xs) < 46) xn = xs + (xn < xs && xs > 100 ? -50 : xs > w - 100 ? -50 : 50);
    const slika = `viewBox="0 0 ${w} 128"`,
      opis = imaNaj ? `, najviše ${Math.round(naj[0])} stepeni u ${hm(naj[2])}` : '',
      natpis = imaNaj
        ? `<text class="naj" x="${xn.toFixed(1)}" y="${(
            y(naj[0]) + (naj[0] > 80 ? 42 : naj[0] > 72 ? 24 : -12)
          ).toFixed(1)}">${Math.round(naj[0])}° u ${hm(naj[2])}</text>`
        : '';
    return `<div class="kriva"><svg ${slika} role="img" aria-label="Visina tokom noći${opis}"><path fill="var(--ink)" opacity=".06" d="M0 4H${x(mrak).toFixed(1)}V104H0ZM${x(b).toFixed(1)} 4H${w}V104H${x(b).toFixed(
      1
    )}Z"/><path d="M0 104H${w}" stroke="var(--ink)" opacity=".22"/>${sati.join('')}</svg><svg class="lin" ${slika} aria-hidden="true">${l
      .map(
        d =>
          `<path fill="var(--ink)" opacity=".09" d="${crta(d)}L${na(d.at(-1)[0], 104)}L${na(d[0][0], 104)}Z"/><path fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="${crta(d)}"/>`
      )
      .join('')}</svg><svg class="lin" ${slika} aria-hidden="true">${natpis}${
      xs === null
        ? ''
        : `<path d="M${xs.toFixed(1)} 4V104" stroke="var(--accent)" stroke-width="2"/>${
            as > 0
              ? `<circle cx="${xs.toFixed(1)}" cy="${y(as).toFixed(1)}" r="6" fill="var(--accent)" stroke="var(--panel)" stroke-width="3"/>`
              : ''
          }`
    }</svg></div>`;
  }

  // Mesec na kartici: 4 s prava današnja mena, pa za 14 s ceo mesec dana. Strana je uvek ista, uz pravo ljuljanje (libraciju).
  function mesecNaKartici(t0, ms) {
    const u = Math.max(0, (ms % 18000) - 4000) / 14000,
      s = u * u * (3 - 2 * u),
      kraj = 29.530588,
      d = x => A.Libration(new Date(t0 + x * 864e5)),
      a = d(0),
      b = d(kraj),
      l = d(s * kraj);
    const lib = k => l[k] + (a[k] - b[k]) * s,
      f = (A.MoonPhase(new Date(t0)) + 360 * s) * R,
      v = lib('elat') * R; // ispravka vraća kraj tačno na početak, bez trzaja
    return {
      ug: (-lib('elon') * 256) / 360,
      okret: [1, 0, 0, 0, Math.cos(v), Math.sin(v), 0, -Math.sin(v), Math.cos(v)],
      svetlo: [Math.sin(f), 0, -Math.cos(f)],
    };
  }

  // plus i kvačica na istom mestu, pretapaju se kad dugme dobije klasu „da“
  const PLUS =
    '<span class="dva" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg></span>';

  // ---------- odeljak koji se otvara ----------
  const odeljak = (naslov, sadrzaj, otvoren = false, klasa = '') =>
    `<div class="ods${klasa}"><button aria-expanded="${otvoren}"><span>${naslov}</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div><div><div class="sad">${sadrzaj}</div></div></div></div>`;

  const pokaziOdeljak = dugme => {
    if (dugme.getAttribute('aria-expanded') === 'true')
      dugme.parentNode.scrollIntoView({ block: 'nearest', behavior: mirno ? 'auto' : 'smooth' });
  };

  // jedan slušalac za sve, jer se kartica i spiskovi svaki put ispisuju iznova
  document.addEventListener('click', e => {
    const dugme = e.target.closest('.ods > button');
    if (!dugme) return;
    dugme.setAttribute('aria-expanded', dugme.getAttribute('aria-expanded') !== 'true');
    if (mirno) pokaziOdeljak(dugme);
  });
  // tek kad se otvori do kraja, inače se ne zna koliko je visok
  document.addEventListener('transitionend', e => {
    if (e.propertyName === 'grid-template-rows' && e.target.matches('.ods > div'))
      pokaziOdeljak(e.target.previousElementSibling);
  });

  const autorSlike = o => {
    const { autor } = KATALOG[o.id];
    return `Slika: ${esc(autor)}${autor.includes('NOIRLab') ? ', CC BY 4.0' : ''}`;
  };

  let pisana = null; // objekat koji je na kartici, da „Podaci“ ostane otvoren kad se ona ispiše ponovo
  function pisiKarticu() {
    const o = S.cilj;
    if (!o) return;
    const otvoreno = pisana === o && !!$('kartica').querySelector('.ods > [aria-expanded="true"]');
    pisana = o;
    const iznad = gore(o),
      kat = KATALOG[o.id] ?? {},
      red = [], // pomaže da se objekat nađe, uvek se vidi
      podaci = [], // ostalo, u odeljku „Podaci“
      dug = [],
      panel = $('kartica').hasAttribute('data-panel'),
      grafikon = kriva(o);
    if (o !== mss) {
      const iz = izlaz(o, 1),
        za = izlaz(o, -1),
        v = najvisa(o);
      const nn = (o.e || o.body) && o.id !== 'Sun' && noc(),
        w = nn && prozor(o, ...nn);
      if (w) red.push(['Vidi se', opseg(w).slice(8)]);
      if (iznad && za) red.push(['Zalazi', kad(za)]);
      else if (iznad && !iz && !za) red.push(['Zalazi', 'nikad, uvek je iznad horizonta']);
      if (v.alt > 0) {
        // inače piše na grafikonu; Sunce ga nema, a ni objekat koji noću ne izlazi
        if (!grafikon.includes('class="naj"')) red.push(['Najviše', `${kad(v.t)}, ${Math.round(v.alt)}°`]);
        if (!iznad && !panel) dug.push(['v', 'Pokaži tada', v.t]);
      }
      if (o.body) {
        const d = daljina(o, vreme());
        podaci.push([S.pomak ? 'Tada daleko' : 'Sada daleko', `${d.tekst}, ${d.smer} (${d.raspon})`, d.deo]);
      }
      if (o.ly) podaci.push(['Udaljenost', sgod(o.ly)]);
      if (kat.precnik) podaci.push(['Prečnik', kat.precnik]);
      if (o.mag !== undefined) podaci.push(['Sjaj', `${br(o.mag, 1)} mag, ${opisSjaja(o)}`]);
      if (o.vrsta === 'sazvezdje' && N) {
        const z = O.find(x => x.vrsta === 'zvezda' && x.k === o.k);
        if (z) podaci.push(['Najsjajnija zvezda', z.ime]);
      }
    } else if (iznad) {
      red.push([
        'Vidljivost',
        mss.sunce
          ? sunAlt < -5
            ? 'obasjana je, trebalo bi da se vidi'
            : 'nebo je još presvetlo'
          : 'u Zemljinoj je senci',
      ]);
      podaci.push(['Udaljenost', br(Math.round(mss.km)) + ' km']);
    }
    if (o === mss) podaci.push(['Dužina', kat.precnik]);
    const naziv = o.vrsta !== 'sazvezdje' && !o.body && svetski(o);
    if (naziv && naziv !== o.ime) podaci.push(['Međunarodni naziv', naziv]);
    let pre = '',
      l = [];
    if (o === mss) {
      const st = starost(vreme().getTime());
      l = prelazi();
      pre = bezPutanje()
        ? `<p class="opis">${bezPutanje()}</p>`
        : (l.length
            ? `<h3 style="font-size:20px;margin-top:14px">Sledeći vidljivi prelazi</h3><div class="prel">${l
                .slice(0, 5)
                .map(
                  (p, i) =>
                    `<button data-p="${i}"><b>${esc(kad(new Date(p.od.t)))}</b><span>${esc(
                      cap(opisPrelaza(p))
                    )}</span></button>`
                )
                .join('')}</div>`
            : '<p class="opis">U narednih šest dana nema prelaza koji se lepo vide odavde.</p>') +
          (st > 10
            ? '<p class="pod">Podaci o putanji su stariji od deset dana, pa vreme može da odstupi.</p>'
            : '');
    }
    if (panel) dug.push(['n', 'Pokaži na nebu']);
    if (S.prati && iznad && o !== mss && o.vrsta !== 'sunce' && o.vrsta !== 'sazvezdje')
      dug.push(['p', 'Poravnaj po ovome']);
    const zapisan = window.__dnevnik.ima(o.id);
    dug.push(['d', `${PLUS}<span>${zapisan ? 'U dnevniku' : 'U dnevnik'}</span>`]);
    const lik = {
        Sun: 'sunce',
        Moon: 'mesec',
        Mercury: 'merkur',
        Venus: 'venera',
        Mars: 'mars',
        Jupiter: 'jupiter',
        Saturn: 'saturn',
        Uranus: 'uran',
        Neptune: 'neptun',
      }[o.id],
      u3D = { saturn: 0.215, uran: 0.24, sunce: 0.3 }[lik] ?? 0.42, // poluprečnik planete u 3D slici; isti je u alati/slike-likovi.mjs
      dugmad = `<div class="redd">${dug
        .map(
          ([k, t]) =>
            `<button class="dug${k === 'd' ? (zapisan ? ' da' : '') : ' g'}" data-k="${k}"${
              k === 'd' && zapisan ? ' aria-label="U dnevniku je. Dodaj još jedan zapis"' : ''
            }>${t}</button>`
        )
        .join('')}</div>`,
      opis = [kat.trag && kat.trag + '.', o.opis].filter(Boolean).join(' '),
      tabela = l =>
        l.length
          ? `<dl>${l
              .map(
                ([a, b, deo]) =>
                  `<dt>${esc(a)}</dt><dd>${esc(b)}${
                    deo === undefined ? '' : `<i class="skala" style="--p:${Math.round(deo * 100)}%"></i>`
                  }</dd>`
              )
              .join('')}</dl>`
          : '',
      sviPodaci = tabela(podaci) + (kat.slika ? `<p class="pod autor">${autorSlike(o)}</p>` : '');
    $('kartica').innerHTML = `${
      panel
        ? ''
        : '<button class="x" aria-label="Zatvori karticu"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
    }${
      spisak || uSvemir
        ? `<button class="nazad" aria-label="${
            spisak ? 'Nazad na spisak: ' + spisak.p.getAttribute('aria-label') : 'Nazad u Svemir'
          }"><svg class="i" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>`
        : ''
    }${
      kat.slika
        ? `<button class="lik foto" aria-expanded="false" aria-label="Uvećaj sliku"><img src="${kat.slika}" alt="" /></button>`
        : S.crveno || o === mss
        ? ''
        : `<span class="lik" aria-hidden="true">${slicica(
            o,
            vreme(),
            570
          )}</span>`
    }<h2>${esc(o.ime)}</h2><div class="ost"><div class="telo-k"><p class="pod">${esc(podnaslov(o))}</p><p class="gde">${esc(
      gdeTekst(o)
    )}</p></div>${dugmad}${pre}${opis ? `<p class="opis">${esc(opis)}</p>` : ''}${grafikon}${tabela(red)}${
      sviPodaci ? odeljak('Podaci', sviPodaci, otvoreno) : ''
    }</div>`;
    const k = $('kartica'),
      foto = k.querySelector('.foto');
    if (foto)
      foto.onclick = () => {
        const velika = foto.getAttribute('aria-expanded') !== 'true';
        foto.setAttribute('aria-expanded', velika);
        foto.setAttribute('aria-label', velika ? 'Umanji sliku' : 'Uvećaj sliku');
      };
    nacrtajSazvezdja(k);
    nacrtajMesec(k);
    if (!panel) k.querySelector('.x').onclick = () => spusti(k);
    if (spisak || uSvemir) k.querySelector('.nazad').onclick = saKartice;
    if (lik && !S.crveno) {
      // mala 3D slika na kartici; P3 se čita tek kad kartica stigne, jer pravljenje modela zastane
      const c = document.createElement('canvas'),
        n = (c.width = c.height = 300),
        x = c.getContext('2d');
      const okvir = k.querySelector('.lik');
      okvir.dataset.crta = '';
      okvir.prepend(c);
      const t0 = vreme().getTime(),
        p0 = performance.now();
      let ug = 0,
        gotovo = false,
        pre = p0;
      const slika = t => {
        if (!c.isConnected) return;
        requestAnimationFrame(slika);
        const d = Math.max(0, Math.min(60, t - pre));
        pre = t;
        // dok kartica raste stoji slika iz spiska, da pokret ne zastane
        if (k.hidden || rast.red || (mirno && gotovo && lik === 'mesec')) return;
        ug += 0.018 * d;
        const m = lik === 'mesec' ? mesecNaKartici(t0, mirno ? 0 : performance.now() - p0) : { ug };
        x.clearRect(0, 0, n, n);
        gotovo =
          window.P3?.crtaj(
            x,
            lik,
            n / 2,
            n / 2,
            n * u3D,
            m.ug,
            performance.now(),
            m.okret,
            m.svetlo
          ) === 1;
        if (gotovo) delete okvir.dataset.crta;
      };
      requestAnimationFrame(slika);
    }
    const bv = k.querySelector('[data-k=v]');
    if (bv)
      bv.onclick = () => {
        postaviVreme(dug.find(d => d[0] === 'v')[2]);
        k.scrollTop = 0;
        if (!S.prati) leti(horOd(o));
      };
    const bn = k.querySelector('[data-k=n]');
    if (bn) bn.onclick = () => pokaziNaNebu(o);
    const bp = k.querySelector('[data-k=p]');
    if (bp) bp.onclick = () => poravnaj(o);
    k.querySelector('[data-k=d]').onclick = () => window.__dnevnik.nov(o);
    k.querySelectorAll('[data-p]').forEach(
      b =>
        (b.onclick = () => {
          const p = l[+b.dataset.p];
          if (!p) return;
          postaviVreme(new Date(p.od.t));
          S.cilj = mss;
          racunaj(vreme());
          pisiKarticu();
          if (!S.prati) leti(horV(p.vrh.az, Math.min(45, p.vrh.alt)));
        })
    );
  }

  // ---------- vreme ----------
  // Prsten za vreme nema kraj, vrednost su minuti od 1970. Boja mu je dan, sumrak i noć za izabrano mesto.
  const visine = new Map(), // visina Sunca na svakih 10 minuta
    vazni = new Map(); // izlazak, zalazak, početak i kraj mraka, po danima
  const visinaU = v => {
    const i = Math.floor(v / 10),
      uzmi = i => {
        if (!visine.has(i)) visine.set(i, visinaSunca(new Date(i * 6e5)));
        return visine.get(i);
      };
    return uzmi(i) + (uzmi(i + 1) - uzmi(i)) * (v / 10 - i);
  };
  const POVRS = [
    [-18, [78, 92, 128, 0.3]],
    [-5, [150, 116, 118, 0.48]],
    [0, [198, 136, 102, 0.6]],
    [10, [132, 170, 214, 0.62]],
  ];
  const povrsDana = v => {
    const h = visinaU(v),
      i = POVRS.findIndex(p => h < p[0]);
    if (i === 0) return POVRS[0][1].slice();
    if (i < 0) return POVRS.at(-1)[1].slice();
    const [h0, a] = POVRS[i - 1],
      [h1, b] = POVRS[i],
      k = (h - h0) / (h1 - h0);
    return a.map((x, j) => x + (b[j] - x) * k);
  };

  function vazno(dan) {
    if (vazni.has(+dan)) return vazni.get(+dan);
    const l = [];
    for (const smer of [1, -1]) {
      const r = A.SearchRiseSet('Sun', posm, smer, dan, 1)?.date,
        m = A.SearchAltitude('Sun', posm, smer, dan, 1, -6)?.date;
      if (r) l.push({ v: r / 6e4, t: 2, l: smer > 0 ? 'Izlazak' : 'Zalazak', z: true });
      if (m) l.push({ v: m / 6e4, t: -1, z: true });
    }
    vazni.set(+dan, l);
    return l;
  }

  function crticeDana(od, do_) {
    const l = [],
      d0 = new Date(od * 6e4);
    for (let i = 0; ; i++) {
      const dan = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i);
      if (dan / 6e4 > do_) break;
      l.push(...vazno(dan));
    }
    const sunce = l.filter(t => t.l);
    for (let v = Math.ceil(od / 10) * 10; v <= do_; v += 10) {
      const d = new Date(v * 6e4),
        m = d.getMinutes(),
        h = d.getHours(),
        pun = m === 0;
      l.push({
        v,
        t: pun ? 2 : m === 30 ? 1 : 0,
        l: !pun || sunce.some(s => Math.abs(s.v - v) < 46) ? '' : h ? String(h) : 'Ponoć',
        z: pun && !h,
      });
    }
    return l.filter(t => t.v >= od && t.v <= do_);
  }

  let pisanT = Date.now(); // trenutak koji je poslednji ispisan, po njemu se zna smer okretanja
  const kCas = prsten($('kCas'), {
    px: 1.06,
    kor: 5,
    crtice: crticeDana,
    povrs: povrsDana,
    zaok: v => Math.round(v / 5) * 5,
    cit: () => vreme() / 6e4,
    post: v => {
      if (tece || S.kam) postaviVreme(vreme()); // zaustavlja vreme i gasi kameru
      S.pomak = Math.round(v * 6e4) - Date.now();
      racunaj(vreme());
      prljavo = true;
      pisiSat(true);
    },
    aria: v => {
      const d = new Date(v * 6e4);
      return [d.getHours() * 60 + d.getMinutes(), `${hm(d)}, ${dat(d)}`];
    },
  });

  // brzo: vreme vodi prsten ili samo teče
  function pisiSat(brzo) {
    const d = vreme(),
      uzivo = Math.abs(S.pomak) < 3e4,
      skok = Math.sign(d - pisanT),
      dan = `${d.getDate()}. ${MES[d.getMonth()]}`,
      // uz drugu godinu nema mesta i za dan u nedelji
      datum = d.getFullYear() === new Date().getFullYear() ? [dan, `${DAN[d.getDay()].slice(0, 3)}, ${dan}`] : Array(2).fill(`${dan} ${d.getFullYear()}.`);
    pisanT = +d;
    $('sat').toggleAttribute('data-pomereno', !uzivo);
    $('sat').setAttribute('aria-label', uzivo ? 'Promeni vreme' : `Promeni vreme, sada je izabrano ${datum[1]} u ${hm(d)}`);
    $('naSada').hidden = $('sada').hidden = uzivo;
    // dok je otvoren panel dugme je sakriveno, pa se samo ispiše
    const gore = $('vreme').hidden ? skok : 0;
    ispisi($('satV'), hm(d), gore, false, 0, brzo);
    ispisi($('satG'), datum[0], gore, false, 0, brzo);
    ispisi($('vremeV'), hm(d), skok, false, 0, brzo);
    ispisi($('datum'), datum[1], skok, false, 0, brzo);
    kCas.osvezi();
    if (!$('propust').hidden) pisiPropust();
  }

  function postaviVreme(d) {
    teci(0);
    kCas.stani();
    S.pomak = d ? d.getTime() - Date.now() : 0;
    racunaj.t = racunaj.m = 0;
    rot = null;
    racunaj(vreme());
    prljavo = true;
    pisiSat();
    if (S.cilj && !$('kartica').hidden) pisiKarticu();
    if (d && S.kam) {
      kamera(false);
      poruka('Kamera je isključena, jer pokazuje samo sadašnje nebo.');
    }
  }

  function prikaziVreme(da, bezCilja) {
    $('vreme').hidden = !da;
    $('sat').setAttribute('aria-expanded', da);
    if (da) {
      // izabrani objekat ostaje označen, da se vidi kuda ide; stanica ne, jer joj se putanja računa predugo
      if ($('kartica').hidden || S.cilj === mss) S.cilj = null;
      $('kartica').hidden = true;
      if (S.poravnanje) skloniPoruku();
      pisiSat();
      pozdravi(kCas);
    } else teci(0);
    if (bezCilja) S.cilj = null;
    prljavo = true;
  }

  // ---------- vreme teče ----------
  const BRZINE = [
    ['10 min', 6e5],
    ['1 sat', 36e5],
    ['1 dan', 864e5],
    ['7 dana', 6048e5],
  ]; // koliko prođe za sekundu
  let tece = 0, // -1 unazad, 0 pauza, 1 unapred
    korak = mem.get('brzina', 1),
    dani = 0,
    pisano = 0;
  const IK_SMER = {
    '-1': '<path d="M19 4v16L6 12z"/>',
    '0': '<path d="M5 4h5v16H5zM14 4h5v16h-5z"/>',
    '1': '<path d="M5 4v16l13-8z"/>',
  };

  function pisiBrzinu() {
    $('vreme').classList.toggle('tece', !!tece);
    for (const b of document.querySelectorAll('#pusti [data-smer]')) {
      const s = +b.dataset.smer,
        radi = tece === s;
      b.setAttribute('aria-pressed', radi);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IK_SMER[radi ? 0 : s]}</svg>${
        radi ? 'Pauza' : s < 0 ? 'Unazad' : 'Unapred'
      }`;
    }
    const b = $('brzina');
    b.querySelector('b').textContent = BRZINE[korak][0];
    b.setAttribute('aria-label', `Brzina: ${BRZINE[korak][0]} u sekundi. Dodirni za sledeću.`);
  }

  function teci(smer) {
    if (tece === smer) return;
    tece = smer;
    dani = 1; // prvi korak odmah
    pisiBrzinu();
    if (!smer) pisiSat();
  }

  function pomeriVreme(dt, t) {
    const [, v] = BRZINE[korak];
    if (v < 864e5) S.pomak += (tece * v * dt) / 1000;
    else {
      // dan po dan u isto doba dana, da se ne smenjuju dan i noć
      dani += (v / 864e5 / 1000) * dt;
      if (dani < 1) return;
      const d = vreme();
      d.setDate(d.getDate() + tece * Math.floor(dani));
      S.pomak = d.getTime() - Date.now();
      dani %= 1;
    }
    prljavo = true;
    kCas.osvezi();
    if (t - pisano > 200) {
      pisano = t;
      pisiSat(true);
    }
  }

  document.querySelectorAll('#pusti [data-smer]').forEach(
    b =>
      (b.onclick = () => {
        const s = +b.dataset.smer;
        if (tece === s) return teci(0);
        postaviVreme(vreme()); // gasi kameru
        teci(s);
      })
  );
  $('brzina').onclick = () => {
    korak = (korak + 1) % BRZINE.length;
    mem.set('brzina', korak);
    pisiBrzinu();
  };
  pisiBrzinu();

  $('sat').onclick = () => {
    zatvori();
    const da = $('vreme').hidden;
    prikaziVreme(da, !da);
  };

  $('danM').onclick = () => {
    const d = vreme();
    d.setDate(d.getDate() - 1);
    postaviVreme(d);
  };

  $('danP').onclick = () => {
    const d = vreme();
    d.setDate(d.getDate() + 1);
    postaviVreme(d);
  };

  $('sada').onclick = $('naSada').onclick = () => postaviVreme(null);

  $('vise').onclick = () => {
    const da = $('pusti').hidden;
    $('pusti').hidden = !da;
    $('vise').setAttribute('aria-expanded', da);
    $('vise').textContent = da ? 'Manje' : 'Više';
    if (!da) teci(0); // pauza je u redu koji se sklanja
  };

  $('vreme').querySelector('.x').onclick = () => {
    prikaziVreme(false, true);
    $('sat').focus();
  };

  // prvi put se prsten sam malo zavrti, da se vidi da može
  function pozdravi(p) {
    if (mem.get('vidPrsten')) return;
    mem.set('vidPrsten', true);
    p.zavrti();
  }

  // ---------- listovi ----------
  function zatvori() {
    document.querySelectorAll('.list,#propust').forEach(l => (l.hidden = true));
    $('bProp').setAttribute('aria-expanded', false);
    if (document.activeElement === $('upit')) $('upit').blur(); // sklanja tastaturu
    S.proba = null;
    prljavo = true;
    if (staroVreme !== null) {
      const p = staroVreme;
      staroVreme = null;
      postaviVreme(p ? new Date(Date.now() + p) : null);
    }
  }

  function otvori(id) {
    prekiniRast();
    S.misija?.kraj();
    zatvori();
    prikaziVreme(false);
    $('kartica').hidden = true;
    S.cilj = null;
    skloniPoruku();
    $(id).hidden = false;
  }

  // vraća true ako je i dalje otvoren neki spisak
  function nazad() {
    if (S.misija) {
      S.misija.odustani();
      return true;
    }
    if ((spisak || uSvemir) && !$('kartica').hidden) {
      saKartice();
      return true;
    }
    if (!$('lDog').hidden) {
      $('bVece').click();
      return true;
    }
    if (!$('lZapis').hidden) {
      $('zapNazad').click();
      return true;
    }
    zatvori();
    izaberi(null);
    prikaziVreme(false);
  }

  document.querySelectorAll('.list .x').forEach(b => (b.onclick = () => spusti(b.closest('.list'))));
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!nazad()) return;
      e.preventDefault(); // inače bi isti pritisak zatvorio i spisak, vidi CloseWatcher
      e.stopImmediatePropagation(); // ni deo „Svemir“, koji se iz misije upravo otvorio, ne sme da ga čuje
    }
  });

  // Android: „nazad“ zatvara otvoren ekran umesto da napusti aplikaciju, a sa kartice vraća na spisak. Safari nema CloseWatcher, a ni to dugme.
  // Istorija pregledača se namerno ne koristi: na iPhone-u bi prevlačenje od ivice tada vraćalo ekran.
  if (window.CloseWatcher) {
    let cw = null;
    const deca = $('deca');
    const paziNazad = () => {
      const otvoreno = document.querySelector(
        '#deca:not([hidden]),.list:not([hidden]),#propust:not([hidden]),#vreme:not([hidden]),#kartica:not([hidden]),#misija:not([hidden])'
      );
      if (!otvoreno) {
        cw?.destroy();
        cw = null;
      } else if (!cw) {
        cw = new CloseWatcher();
        cw.onclose = () => {
          cw = null;
          if (deca.hidden) nazad();
          else (deca.querySelector('[data-n]') || deca.querySelector('[data-x]')).click();
          paziNazad();
        };
      }
    };
    new MutationObserver(paziNazad).observe(document.body, { subtree: true, attributeFilter: ['hidden'] });
  }

  $('bTrazi').onclick = () => {
    if ($('lTrazi').hidden) {
      otvori('lTrazi');
      racunaj(vreme());
      trazi();
    }
    $('upit').focus({ preventScroll: true });
  };
  $('traX').onclick = zatvori;

  const otvoren = p => !p.hidden && !paneli.get(p).dole;

  $('bVece').onclick = () => {
    if (otvoren($('lVece'))) return naNebo();
    if (!$('kartica').hidden && $('kartica').hasAttribute('data-panel')) return naSpisak();
    const izDogadjaja = !$('lDog').hidden;
    otvori('lVece');
    if (!izDogadjaja) $('lVece').querySelector('.telo').scrollTop = 0;
    racunaj(vreme());
    // dodir odmah po pokretanju, pre nego što pripremi() stigne: panel prvo dođe, pa se računa
    if (!$('veceras').childElementCount && !okvirNoci()?.prozori.size) {
      $('veceras').innerHTML = '<p class="tih">Računam noć...</p>';
      listaT = setTimeout(
        () => {
          veceras();
          redPoRed(0);
        },
        mirno ? 30 : 420
      );
    } else {
      veceras();
      redPoRed(120); // panel tada još klizi odozdo
    }
  };

  // Prvo otvaranje „Večeras“: preporuke uđu jedna za drugom. Nije u veceras(), jer nju zovu i povratak sa kartice i promena mesta.
  let prviPut = true;
  function redPoRed(kasni) {
    if (!prviPut || !otvoren($('lVece'))) return;
    prviPut = false;
    if (mirno) return;
    [...document.querySelectorAll('#veceras > .vred')].slice(0, 5).forEach((red, i) =>
      red.animate(
        { opacity: [0, 1], translate: ['0 10px', '0 0'] },
        { duration: 220, delay: kasni + i * 30, easing: 'ease-out', fill: 'backwards' }
      )
    );
  }

  $('bJos').onclick = () => {
    if (otvoren($('lJos'))) return naNebo();
    otvori('lJos');
    pisiPod();
  };

  const stavka = (id, ime, tekst) =>
    `<button class="stav" data-id="${esc(id)}"><b>${esc(ime)}</b><span>${esc(cap(tekst))}</span></button>`;
  const vezi = el =>
    el
      .querySelectorAll('[data-id]')
      .forEach(
        b =>
          (b.onclick = () => {
            b.getAnimations().forEach(a => a.finish()); // rasti() meri položaj reda, a on možda još ulazi
            izaberi(poId[b.dataset.id], true, el.closest('.list'), b);
          })
      );
  const kratko = o => {
    const h = horOd(o),
      a = altOd(h);
    return gore(o) ? gdeJe(azOd(h), a) : o === mss ? 'pogledaj kad prelazi' : 'sada ispod horizonta';
  };

  const VR = {
    planeta: 'Planeta',
    mesec: 'Zemljin satelit',
    sunce: 'Zvezda',
    zvezda: 'Zvezda',
    sazvezdje: 'Sazvežđe',
    duboko: 'Za dvogled',
    stanica: 'Satelit',
  };

  function trazi() {
    const q = prost($('upit').value);
    let l;
    if (!q)
      l = [
        'Moon',
        'Venus',
        'Mars',
        'Jupiter',
        'Saturn',
        'mss',
        's.Ori',
        's.UMa',
        's.Cas',
        'z.Polaris',
        'z.Sirius',
        'M45',
        'M31',
      ]
        .map(i => poId[i])
        .filter(Boolean)
        .sort((a, b) => gore(b) - gore(a)); // prvo ono što je sada iznad horizonta
    else
      l = O.map(o => {
        let n = 9;
        for (const k of o.kljuc) {
          if (k === q) n = Math.min(n, 0);
          else if (k.startsWith(q)) n = Math.min(n, 1);
          else if (k.split(/[\s(]+/).some(w => w.startsWith(q))) n = Math.min(n, 2);
          else if (q.length > 2 && k.includes(q)) n = Math.min(n, 3);
        }
        return [n, o];
      })
        .filter(x => x[0] < 9)
        .sort((a, b) => a[0] - b[0] || (a[1].mag ?? 0) - (b[1].mag ?? 0))
        .slice(0, 30)
        .map(x => x[1]);
    $('nadjeno').innerHTML = l.length
      ? l.map(o => stavka(o.id, o.ime, VR[o.vrsta] + ', ' + kratko(o))).join('')
      : '<p class="tih">Nema ničega pod tim imenom. Probaj ime planete, zvezde ili sazvežđa, može i na engleskom.</p>';
    vezi($('nadjeno'));
  }

  $('upit').oninput = trazi;
  $('upit').onkeydown = e => {
    if (e.key === 'Enter') {
      const b = $('nadjeno').querySelector('[data-id]');
      if (b) {
        e.target.blur();
        b.click();
      }
    }
  };

  // ---------- šta propuštam ----------
  let staroVreme = null,
    propT = 0; // staroVreme: S.pomak pre nego što je panel prešao na noć
  const okruglo = n => {
    const k = n < 100 ? 5 : n < 1000 ? 10 : 100;
    return Math.round(n / k) * k;
  };

  function prebroj(gust) {
    // zvezde iznad horizonta: [vidljive, sve]
    let vidi = 0,
      sve = 0;
    const { v, m, n } = N,
      a = rot[0][2],
      b = rot[1][2],
      c = rot[2][2];
    for (let i = 0, j = 0; i < n; i++, j += 3)
      if (a * v[j] + b * v[j + 1] + c * v[j + 2] > 0) {
        sve++;
        if (m[i] <= gust) vidi++;
      }
    return [vidi, sve];
  }

  function mrakVeceras() {
    const t = vreme();
    t.setHours(22, 0, 0, 0);
    return visinaSunca(t) < -6 ? t : noc()?.[0];
  }

  // polako: dok se prsten vrti broj se menja odmah, a rečenica za čitač ekrana najviše četiri puta u sekundi
  // cilj: dodirnuto mesto na prstenu; broj se okrene pravo na njega
  let propG = S.gust; // za koju je granicu broj poslednji put ispisan
  function pisiPropust(polako, cilj) {
    const b = $('propN');
    let t,
      brojevi = null,
      n = '',
      f = null;
    if (S.kam) {
      t = 'Dok radi kamera, razlika se ne vidi.';
      n = 'Isključi kameru';
      f = () => {
        kamera(false);
        pisiPropust();
      };
    } else if (sunAlt > -5) {
      const d = mrakVeceras();
      t = d ? 'Sada je previše svetlo za zvezde.' : 'Ovde noćas ne pada mrak, pa se zvezde ne vide.';
      if (d) {
        n = 'Pokaži ' + kad(d);
        f = () => {
          staroVreme ??= S.pomak;
          postaviVreme(d);
        };
      }
    } else if (!N) t = 'Zvezde još nisu učitane.';
    else {
      const g = cilj ?? S.proba ?? S.gust,
        [vidi, sve] = prebroj(g),
        nema = okruglo(sve - vidi);
      brojevi = [br(okruglo(vidi)), nema ? `Propuštaš oko ${br(nema)}${g <= 5 ? ' i ceo Mlečni put' : ''}` : 'Ne propuštaš ništa'];
      t = `${g < 4.5 ? 'Iz grada' : g < 6 ? 'Iz predgrađa ili sela' : 'Sa planine'} vidiš oko ${br(
        okruglo(vidi)
      )} zvezda. ${nema ? `Propuštaš oko ${br(nema)}.` : 'Ne propuštaš ništa.'}`;
    }
    const p = $('propB').children;
    $('propB').hidden = !brojevi;
    if (brojevi) {
      const g = cilj ?? S.proba ?? S.gust;
      ispisi(p[1], brojevi[0], polako && Math.sign(g - propG), false, 0, !cilj);
      propG = g;
      p[2].textContent = brojevi[1];
    }
    $('propTekst').classList.toggle('ck', !!brojevi);
    clearTimeout(propT);
    const kazi = () => $('propTekst').textContent !== t && ($('propTekst').textContent = t);
    polako ? (propT = setTimeout(kazi, 250)) : kazi();
    b.hidden = !f;
    b.textContent = n;
    b.onclick = f;
  }

  // prsten za „Šta propuštam“: crtice prate zvezde, sve ih je više ka planini
  const MESTA = { 25: 'Centar', 40: 'Grad', 55: 'Selo', 65: 'Planina' },
    TAMA = Array.from({ length: 41 }, (_, i) => {
      const l = MESTA[25 + i] ?? '';
      return { v: (25 + i) / 10, t: l ? 2 : i % 5 ? 0 : 1, l, z: !!l };
    });
  let seme = 7;
  const slucaj = () => (seme = (seme * 16807) % 2147483647) / 2147483647,
    ZVEZDICE = Array.from({ length: 300 }, () => [
      2.5 + Math.log10(1 + slucaj() * 89) / 0.489,
      5 + slucaj() * 44,
      0.5 + slucaj() * slucaj() * 1.1,
      0.35 + slucaj() * 0.5,
    ]);
  const kProp = prsten($('propG'), {
    min: 2.5,
    max: 6.5,
    px: 150,
    kor: 0.1,
    crtice: (od, do_) => TAMA.filter(t => t.v >= od - 0.01 && t.v <= do_ + 0.01),
    tacke: ZVEZDICE,
    povrs: v => {
      const t = udeo01((6.5 - v) / 4);
      return [70 + t * 110, 84 + t * 36, 122 - t * 36, 0.3 + t * 0.2];
    },
    zaok: v => Math.round(v * 10) / 10,
    cit: () => S.proba ?? S.gust,
    post: (v, cilj) => {
      S.proba = v;
      prljavo = true;
      pisiPropust(true, cilj);
    },
    aria: v => [Math.round(v * 10) / 10, opisGustine(v)],
  });

  function propusteno() {
    otvori('propust');
    $('bProp').setAttribute('aria-expanded', true);
    S.proba = S.gust;
    kProp.osvezi();
    racunaj(vreme());
    pisiPropust();
    pozdravi(kProp);
  }

  $('propMoje').onclick = () => {
    S.gust = Math.round(S.proba * 10) / 10;
    mem.set('gust', S.gust);
    zatvori();
    poruka('Sačuvano. Mapa sada pokazuje nebo kakvo imaš.');
  };

  $('propust').querySelector('.x').onclick = zatvori;
  $('bProp').onclick = () => ($('propust').hidden ? propusteno() : zatvori());

  // ---------- šta se vidi večeras ----------
  function noc(t = vreme()) {
    const s = visinaSunca(t);
    let a = t;
    if (s > -6) a = A.SearchAltitude('Sun', posm, -1, t, 1.2, -6)?.date;
    if (!a) return null;
    const b = A.SearchAltitude('Sun', posm, 1, a, 1.2, -6)?.date ?? new Date(a.getTime() + 432e5);
    return [a, b];
  }

  const altU = (o, d) => {
    let ra, de;
    if (o.e) {
      const v = obrt(A.Rotation_EQJ_HOR(d, posm).rot, o.e);
      return [altOd(v), azOd(v)];
    }
    const q = A.Equator(o.body, d, posm, true, true),
      h = A.Horizon(d, posm, q.ra, q.dec, null);
    return [h.altitude, h.azimuth];
  };

  // ispod koje visine se objekat ne računa kao vidljiv
  const dovoljnoVisoko = o =>
    ({ Moon: 2, Mercury: 3 }[o.id] ?? { zvezda: 15, duboko: 20, sazvezdje: 25 }[o.vrsta] ?? 8);

  // Venera i Merkur se vide i četvrt sata pre mraka i posle njega
  const rubNoci = o => (o.id === 'Venus' || o.id === 'Mercury' ? 9e5 : 0);

  // Najviša tačka dok je noćas mračno: [visina, azimut, vreme], ili null gde mrak ne pada.
  // Važi za celu noć, i kad je vrh već prošao, pa je svuda isti minut kad god se pita.
  function najviseNocu(o) {
    const n = okvirNoci();
    if (!n) return null;
    if (n.vrhovi.has(o)) return n.vrhovi.get(o);
    const rub = rubNoci(o),
      prvi = Math.floor((n.mrak - rub) / 6e4), // računa se u celim minutima
      zadnji = Math.floor((+n.b + rub) / 6e4),
      visina = m => altU(o, new Date(m * 6e4))[0];
    let naj = prvi,
      h = visina(prvi);
    for (let m = prvi; m < zadnji; ) {
      m = Math.min(m + 20, zadnji);
      const v = visina(m);
      if (v > h) {
        h = v;
        naj = m;
      }
    }
    // vrh je između dva susedna koraka: interval se sužava dok ne ostane jedan minut
    let l = Math.max(prvi, naj - 20),
      d = Math.min(zadnji, naj + 20);
    while (l < d) {
      const s = Math.floor((l + d) / 2);
      if (visina(s) < visina(s + 1)) l = s + 1;
      else d = s;
    }
    const t = new Date(l * 6e4),
      vrh = [...altU(o, t), t];
    n.vrhovi.set(o, vrh);
    return vrh;
  }

  // Za karticu i „Pokaži na nebu“. Objekat koji noću uopšte ne izlazi ima samo najvišu tačku danju.
  function najvisa(o) {
    const v = najviseNocu(o);
    return v && v[0] > 0 ? { t: v[2], alt: v[0] } : najvise(o);
  }

  // Od kada do kada se objekat vidi između a i b. Najviša tačka je uvek za celu noć.
  function prozor(o, a, b) {
    const { prozori } = okvirNoci(),
      pocetak = Math.floor(a / 6e4) * 6e4, // od početka minuta, da važi za svaki trenutak u njemu
      k = [o.id, pocetak, Math.floor(b / 6e4)].join();
    if (!prozori.has(k)) prozori.set(k, ostatakNoci(o, pocetak, b) ?? izracunajProzor(o, new Date(pocetak), b));
    return prozori.get(k);
  }

  // Kad je mrak već pao, ostatak se izvede iz cele noći. Bez vrednosti je kad treba pravi račun:
  // ako je noć tek počela, ili je objekat zašao pa će opet izaći.
  function ostatakNoci(o, pocetak, b) {
    const { mrak } = okvirNoci();
    if (pocetak - mrak < 6e4) return;
    const cela = prozor(o, mrak, b),
      vidiSe = t => altU(o, new Date(t))[0] > dovoljnoVisoko(o);
    if (!cela || cela.do_ < pocetak) return false;
    if (cela.od > pocetak) return { ...cela, odP: false, odMraka: false };
    if (vidiSe(pocetak)) return { ...cela, od: new Date(pocetak), odP: true, odMraka: vidiSe(mrak) };
  }

  function izracunajProzor(o, a, b) {
    const min = dovoljnoVisoko(o),
      rub = rubNoci(o),
      // ako je već mrak, a je sadašnji trenutak, pa se ne ide unazad
      prvi = Math.abs(a - okvirNoci().mrak) < 6e4 ? a - rub : +a,
      zadnji = +b + rub,
      iznad = t => altU(o, new Date(t))[0] > min,
      // trenutak prelaska preko praga, u sekundu
      prag = (dole, gore) => {
        while (Math.abs(gore - dole) > 1e3) {
          const s = (dole + gore) / 2;
          if (iznad(s)) gore = s;
          else dole = s;
        }
        return gore;
      };
    let od = null,
      do_ = null,
      pre = null;
    for (let t = prvi; ; t = Math.min(t + 6e5, zadnji)) {
      const sada = iznad(t);
      if (sada && od === null) od = pre === null ? t : prag(pre, t);
      if (sada) do_ = t;
      else if (do_ !== null && do_ === pre) do_ = prag(t, pre);
      if (t >= zadnji) break;
      pre = t;
    }
    return (
      od !== null && {
        od: new Date(od),
        do_: new Date(do_),
        vrh: najviseNocu(o),
        odP: od === prvi,
        doK: zadnji - do_ < 6e5,
        odMraka: iznad(Math.min(prvi, +okvirNoci().mrak)), // već se videlo kad je pao mrak
      }
    );
  }

  const opseg = w =>
    'vidi se ' +
    (w.odP
      ? w.doK
        ? w.odMraka
          ? 'cele noći'
          : 'do zore'
        : 'do ' + hm(w.do_)
      : 'od ' + hm(w.od) + (w.doK ? ' do zore' : ' do ' + hm(w.do_)));
  // „najviše“ je najveća visina, a „najbolje“ (samo za zvezde) računa i veče i mesečinu
  const najviseU = w => `Najviše oko ${hm(w.vrh[2])}, ${gdeJe(w.vrh[1], w.vrh[0])}`;

  async function oblaci() {
    // prognoza oblačnosti po satu za okolinu mesta; važi sat vremena
    const mesto = `latitude=${S.mesto.la.toFixed(1)}&longitude=${S.mesto.lo.toFixed(1)}`,
      c = mem.get('oblaci');
    if (c?.mesto === mesto && Math.abs(Date.now() - c.kad) < 36e5) return c;
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?${mesto}&hourly=cloud_cover&forecast_days=3&timeformat=unixtime`,
      { signal: AbortSignal.timeout?.(8000) }
    );
    if (!r.ok) throw 0;
    const { time, cloud_cover } = (await r.json()).hourly,
      n = { mesto, kad: Date.now(), sati: time.map((t, i) => [t * 1e3, cloud_cover[i]]) };
    mem.set('oblaci', n);
    return n;
  }

  function oNebu(sati, a, b) {
    // rečenica o oblacima između a i b, ili ništa ako prognoza ne pokriva celu noć
    a = +a;
    b = +b;
    const l = sati.filter(([t]) => t + 36e5 > a && t < b),
      n = l.length;
    if (!n || l[0][0] > a || l[n - 1][0] + 36e5 < b || l.some(x => !Number.isFinite(x[1]))) return '';
    const od = i => Math.max(a, l[i][0]),
      do_ = j => Math.min(b, l[j][0] + 36e5),
      sr = (i, j) => l.slice(i, j + 1).reduce((s, x) => s + x[1], 0) / (j - i + 1),
      p = sr(0, n - 1),
      rec = p <= 30 ? 'Vedro' : p <= 70 ? 'Promenljivo' : 'Oblačno';
    let naj = null;
    for (let i = 0; i < n; i++) {
      let j = i;
      while (j < n && do_(j) - od(i) < 72e5) j++;
      if (j < n && (!naj || sr(i, j) < naj[2])) naj = [i, j, sr(i, j)];
    }
    if (!naj) return rec + '.';
    let [i, j, m] = naj;
    while (i > 0 && l[i - 1][1] <= m + 10) i--;
    while (j < n - 1 && l[j + 1][1] <= m + 10) j++; // period se širi dok je nebo skoro isto toliko vedro
    return i === 0 && j === n - 1
      ? rec + ' cele noći.'
      : `${rec}, najvedrije od ${hm(new Date(od(i)))} do ${hm(new Date(do_(j)))}.`;
  }

  const naSat = (naj, r) => naj / r ** (6.5 - Math.min(6.5, S.gust));

  // Roj čiji je maksimum najviše 3,5 dana od ove noći. Broj na sat = ZHR · sin(visina radijanta) / r^(6,5 - S.gust), samo u noći maksimuma.
  // shortcut: ne računa pad van maksimuma ni mesečinu; ako budu trebale i susedne noći, dodati ih
  function meteori(a, b) {
    const sr = (+a + +b) / 2,
      duz = d => A.SunPosition(d).elon - (d.getFullYear() - 2000) * 0.01397; // dužina Sunca svedena na J2000
    for (const [ime, l, zhr, r, ra, de, k] of METEORI) {
      let t = sr;
      if (Math.abs(raz(l, duz(new Date(t)))) > 5) continue;
      for (let i = 0; i < 4; i++) t += (raz(l, duz(new Date(t))) / 0.9856) * 864e5;
      if (Math.abs(t - sr) > 3.5 * 864e5) continue;
      const o = { e: eqV(ra, de) },
        tacke = [],
        m = { ime, k, zhr, r, max: new Date(t), noc: Math.abs(t - sr) < 432e5, naj: 0, broj: () => naSat(m.naj, r) }; // naj: pod savršenim nebom
      if (m.noc)
        for (let x = +a; x <= +b; x += 6e5) {
          const d = new Date(x);
          if (visinaSunca(d) < -12)
            tacke.push([
              d,
              zhr * Math.sin(Math.max(0, altU(o, d)[0]) * R),
            ]);
        }
      for (const [d, n] of tacke) m.naj = Math.max(m.naj, n);
      for (const [d, n] of tacke)
        if (n >= m.naj * 0.75) {
          m.od ??= d;
          m.do_ = d;
        }
      return m;
    }
  }

  // ---------- događaji ----------
  // broj meteora zavisi od izabranog neba, pa se računa pri svakom čitanju
  const dogadjajRoja = ({ t, kraj, id, ime, naj, r, od }) => ({
    t,
    kraj,
    id,
    ime,
    naj,
    r,
    od,
    broj: () => naSat(naj, r),
    get tekst() {
      return `Kod tebe do oko ${Math.round(naSat(naj, r))} na sat, najbolje od ${hm(od)} do ${hm(kraj)}.`;
    },
  });

  // Događaji narednih godinu dana za izabrano mesto. Računa se u delovima, da mapa za to vreme ne stane.
  // t je trenutak koji mapa pokaže, a posle kraja se događaj više ne nudi.
  async function izracunajDogadjaje(sad) {
    const od = new Date(+sad - 864e5), // i ono što još traje
      do_ = +sad + 366 * 864e5,
      l = [];
    let p = performance.now();
    const predah = async () => {
      if (performance.now() - p < 6) return;
      await new Promise(r => setTimeout(r, 10)); // da pokret na ekranu ne trza
      p = performance.now();
    };
    // trenutak najbliži vrhuncu u kom je telo iznad horizonta
    const vidi = (o, a, b, vrh) => {
      let naj = null;
      for (const t of [+vrh, ...Array.from({ length: 60 }, (_, i) => +a + ((b - a) * i) / 59)])
        if ((!naj || Math.abs(t - vrh) < Math.abs(naj - vrh)) && altU(o, new Date(t))[0] > 1)
          naj = new Date(t);
      return naj;
    };

    for (let e = A.SearchLocalSolarEclipse(od, posm); +e.peak.time.date < do_; ) {
      const a = e.partial_begin.time.date,
        b = e.partial_end.time.date,
        vrh = e.peak.time.date,
        t = vidi(telo.Sun, a, b, vrh);
      if (t)
        l.push({
          t,
          kraj: b,
          id: 'Sun',
          ime: 'Pomračenje Sunca',
          tekst: `Traje od ${hm(a)} do ${hm(b)}. ${
            +t === +vrh
              ? `Najviše u ${hm(vrh)}, kad Mesec zaklanja ${Math.round(e.obscuration * 100)}% Sunca.`
              : `Odavde se vidi samo deo, najbolje u ${hm(t)}.`
          } Gledaj samo kroz zaštitne naočare za pomračenje!`,
        });
      e = A.NextLocalSolarEclipse(e.peak.time, posm);
      await predah();
    }

    for (let e = A.SearchLunarEclipse(od); +e.peak.date < do_; e = A.NextLunarEclipse(e.peak)) {
      const vrh = e.peak.date,
        pola = (e.sd_partial || e.sd_penum) * 6e4,
        a = new Date(+vrh - pola),
        b = new Date(+vrh + pola),
        t = vidi(telo.Moon, a, b, vrh);
      await predah();
      if (!t) continue;
      const deo =
        e.kind === 'penumbral'
          ? 'Mesec prolazi samo kroz polusenku i jedva primetno potamni.'
          : e.kind === 'total'
          ? `Ceo je u Zemljinoj senci od ${hm(new Date(+vrh - e.sd_total * 6e4))} do ${hm(
              new Date(+vrh + e.sd_total * 6e4)
            )}, pa ume da bude crvenkast.`
          : `Zemljina senka pokriva najviše ${Math.round(e.obscuration * 100)}% Meseca.`;
      l.push({
        t,
        kraj: b,
        id: 'Moon',
        ime: e.kind === 'penumbral' ? 'Pomračenje Meseca u polusenci' : 'Pomračenje Meseca',
        tekst: `Traje od ${hm(a)} do ${hm(b)}. ${deo}${+t === +vrh ? '' : ' Odavde se vidi samo deo.'}`,
      });
    }

    for (const k of ['Mars', 'Jupiter', 'Saturn']) {
      // Najbliži je do deset dana pre ili posle dana kad je naspram Sunca, jer putanje nisu krugovi.
      const au = x => {
        const v = A.GeoVector(k, new Date(x), true);
        return Math.hypot(v.x, v.y, v.z);
      };
      let naj = 0;
      for (let x = +od - 15 * 864e5; naj < +od; x = naj + 30 * 864e5) {
        const op = +A.SearchRelativeLongitude(k, 0, new Date(x)).date;
        let a = op - 15 * 864e5,
          b = op + 15 * 864e5;
        while (b - a > 6e4) {
          const d = (b - a) / 3;
          if (au(a + d) < au(b - d)) b -= d;
          else a += d;
        }
        naj = a;
      }
      const t = A.SearchHourAngle(k, posm, 0, new Date(naj - 432e5)).time.date;
      if (+t < do_)
        l.push({
          t,
          kraj: new Date(+t + 432e5),
          id: k,
          ime: telo[k].ime + ' najbliži Zemlji',
          tekst: `Ovih dana je na ${daljina(telo[k], t).tekst}, sija najjače i vidi se cele noći.`,
        });
      await predah();
    }

    for (const [ime, duz, , , , , k] of METEORI) {
      const vrh = A.SearchSunLongitude((duz + (sad.getFullYear() - 2000) * 0.01397) % 360, od, 370)?.date;
      if (!vrh || +vrh > do_) continue;
      const podne = new Date(+vrh - 432e5);
      podne.setHours(12, 0, 0, 0); // iza ovog podneva je noć najbliža maksimumu
      const nn = noc(podne),
        m = nn && meteori(...nn);
      await predah();
      if (m?.ime !== ime || !(m.naj >= 1)) continue;
      l.push(
        dogadjajRoja({
          t: new Date((+m.od + +m.do_) / 2),
          kraj: m.do_,
          id: 's.' + k,
          ime: 'Meteori: ' + ime,
          naj: m.naj,
          r: m.r,
          od: m.od,
        })
      );
    }

    // Bliski susreti: na svakih 6 h se traže parovi koji su blizu, pa se na 15 minuta gleda kad su oba na tamnom nebu.
    const tela = ['Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'],
      susreti = {};
    for (let x = Math.floor(+od / 36e5) * 36e5; x < do_; x += 216e5) {
      const v = tela.map(k => A.GeoVector(k, new Date(x), false));
      for (let i = 0; i < tela.length; i++)
        for (let j = i + 1; j < tela.length; j++) {
          const [granica, rezerva] = i ? [2, 0.6] : [4, 5]; // Mesec se za 6 h pomeri 3 do 4 stepena, a mesto promeni još do 1
          if (A.AngleBetween(v[i], v[j]) > granica + rezerva) continue;
          for (let h = 0; h < 24; h++) {
            const t = new Date(x + h * 9e5);
            if (visinaSunca(t) > -6) continue;
            const par = [telo[tela[i]], telo[tela[j]]],
              [visina, az] = altU(par[1], t);
            if (Math.min(visina, altU(par[0], t)[0]) < 8) continue;
            const [q, w] = par.map(o => A.Equator(o.body, t, posm, true, true).vec),
              ugao = A.AngleBetween(q, w);
            if (ugao > granica) continue;
            const grupa = (susreti[i + '-' + j] ??= []),
              s = grupa[grupa.length - 1],
              nov = { t, ugao, visina, az, par, zadnji: +t };
            if (!s || +t - s.zadnji > 10 * 864e5) grupa.push(nov);
            else if (ugao < s.ugao) grupa[grupa.length - 1] = nov;
            else s.zadnji = +t;
          }
          await predah();
        }
      await predah();
    }
    for (const s of Object.values(susreti).flat())
      l.push({
        t: s.t,
        kraj: new Date(+s.t + 36e5),
        id: s.par[1].id,
        ime: `${s.par[0].ime} i ${s.par[1].ime} blizu`,
        tekst: `Razmak je samo ${br(s.ugao, 1)}°, ${gdeJe(s.az, s.visina)}.`,
      });
    return l.sort((a, b) => a.t - b.t);
  }

  // datumi se čuvaju kao tekst, a broj meteora se ne čuva
  function procitajDogadjaj(e) {
    const d = { ...e, t: new Date(e.t), kraj: new Date(e.kraj) };
    return e.naj ? dogadjajRoja({ ...d, od: new Date(e.od) }) : d;
  }

  let dogK = '',
    dogP = null;
  // Račun traje nekoliko sekundi, pa se za taj dan i mesto čuva i u telefonu. Sati u tekstu su po zoni telefona.
  async function dogadjaji() {
    const sad = new Date(),
      zona = Intl.DateTimeFormat().resolvedOptions().timeZone,
      k = [S.mesto.la, S.mesto.lo, sad.toDateString(), zona].join();
    if (k !== dogK) {
      dogK = k;
      const cuvano = mem.get('dogadjaji');
      dogP =
        cuvano?.k === k
          ? Promise.resolve(cuvano.l.map(procitajDogadjaj))
          : izracunajDogadjaje(sad).then(l => {
              mem.set('dogadjaji', { k, l });
              return l;
            });
    }
    return samoVidljivi(await dogP).filter(e => e.kraj > new Date());
  }

  // meteori kojih je pod izabranim nebom manje od jednog na sat se ne nude
  const samoVidljivi = l => l.filter(e => !e.broj || e.broj() >= 1);

  // uvek u odnosu na pravi današnji dan, i kad mapa pokazuje drugo vreme
  function kadDogadjaj(t) {
    const dan = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5,
      n = dan(t) - dan(new Date());
    if (n === 0) return (t.getHours() >= 17 ? 'Večeras u ' : 'Danas u ') + hm(t);
    if (n === 1) return 'Sutra u ' + hm(t);
    const za = new Intl.RelativeTimeFormat('sr-Latn', { numeric: 'always' });
    return `${cap(dat(t))}, ${
      n < 45 ? za.format(n, 'day') : za.format(Math.round(n / 30.4), 'month')
    }`;
  }

  function redDogadjaja(e, i) {
    const datum = kadDogadjaj(e.t),
      sat = hm(e.t);
    return odeljak(
      `<b>${esc(e.ime)}</b><small>${esc(datum)}</small>`,
      `<p>${(datum + e.tekst).includes(sat) ? '' : `U ${sat}. `}${esc(
        e.tekst
      )}</p><div class="redd"><button class="dug g" data-dog="${i}">Pokaži na nebu</button></div>`,
      false,
      e.t - Date.now() < 864e5 ? ' dog uskoro' : ' dog'
    );
  }

  function veziDogadjaje(el, l) {
    el.querySelectorAll('[data-dog]').forEach(
      b =>
        (b.onclick = () => {
          const e = l[+b.dataset.dog],
            pomak = S.pomak;
          postaviVreme(e.t);
          izaberi(poId[e.id], true, el.closest('.list'));
          Object.assign(spisak, { pomak, izDogadjaja: true }); // strelica vraća i vreme koje je bilo pre događaja
        })
    );
  }

  // Sunce kasni ili žuri za satom telefona više od 2,5 h samo kad je izabrano mesto daleko od telefona
  const tudjSat = d =>
    Math.abs(S.mesto.lo / 15 + d.getTimezoneOffset() / 60) % 24 > 2.5
      ? ' Sati su po satu tvog telefona.'
      : '';

  async function sviDogadjaji() {
    otvori('lDog');
    const el = $('dogadjaji');
    el.innerHTML = '<p class="tih">Računam događaje...</p>';
    el.scrollTop = 0;
    const l = await dogadjaji();
    let mesec = '',
      h = `<p class="tih">Narednih godinu dana, za mesto: ${esc(S.mesto.ime)}.${tudjSat(new Date())}</p>`;
    l.forEach((e, i) => {
      const m = e.t.toLocaleDateString('sr-Latn-RS', { month: 'long', year: 'numeric' });
      if (m !== mesec) h += `<h3>${esc(cap(m))}</h3>`;
      mesec = m;
      h += redDogadjaja(e, i);
    });
    el.innerHTML = h;
    veziDogadjaje(el, l);
  }

  $('dogNazad').onclick = () => $('bVece').click();

  // ---------- preporuke ----------
  // Najslabiji sjaj koji se na toj visini vidi golim okom. Uz pun Mesec nebo je svetlije za oko 2 magnitude, a nisko smeta vazduh.
  // shortcut: gruba procena, ne zavisi od ugla do Meseca; za tačnije vidi Krisciunas i Schaefer
  const granicaNeba = (visina, mesecina) =>
    Math.min(S.gust, 6.5 - 2 * mesecina) - 0.25 * (1 / Math.sin(Math.max(5, visina) * R) - 1);

  const ZA_VECERAS =
    'Ori UMa Cas Tau Gem Leo Cyg Lyr Sco Peg Boo Per Aur Aql Vir Her And UMi CMa Del CrB Dra Cep Ari Sgr'.split(
      ' '
    );

  // Šta gledati između a i b, od najlakšeg ka najtežem. Ocena „m“ je koliko je objekat sjajniji od granice neba.
  function preporuke(a, b) {
    const veceU11 = new Date(a).setHours(23, 0, 0, 0),
      ve = Math.min(+b, Math.max(+a + 144e5, veceU11)), // do kada traje veče, posle je „kasnije noćas“
      M = prozor(telo.Moon, a, b),
      os = A.Illumination('Moon', a).phase_fraction,
      mesecina = t => (M && t >= M.od && t <= M.do_ ? os : 0),
      oko = [],
      kasnije = [],
      dvogled = [],
      tamnije = [];
    for (const k of ['Moon', 'Venus', 'Jupiter', 'Mars', 'Saturn', 'Mercury', 'Uranus', 'Neptune']) {
      const o = telo[k],
        w = k === 'Moon' ? M : prozor(o, a, b);
      if (!w) continue;
      const visina = w.vrh[2] < a ? altU(o, a)[0] : w.vrh[0]; // ako je vrh prošao, računa se koliko je sada visoko
      const x = {
        o,
        m: granicaNeba(visina, 0) - o.mag + 1.5,
        tekst: w.vrh[2] < vreme() ? cap(opseg(w)) : najviseU(w), // kad je vrh prošao, važno je još samo do kada
      };
      (w.od > ve ? kasnije : k === 'Uranus' || k === 'Neptune' ? dvogled : oko).push(x);
    }
    if (N) {
      const mreza = [];
      for (let t = +a; t <= ve; t += 12e5) {
        const d = new Date(t);
        mreza.push([d, A.Rotation_EQJ_HOR(d, posm).rot, mesecina(d)]);
      }
      const najboljeU = n => `Najbolje oko ${hm(n[3])}, ${gdeJe(n[2], n[1])}`;
      // najbolji trenutak večeri: [granica, visina, azimut, vreme]
      const najbolje = (o, min) => {
        let n = null;
        for (const [d, r, s] of mreza) {
          const v = obrt(r, o.e),
            h = altOd(v),
            g = granicaNeba(h, s);
          if (h > min && (!n || g > n[0] + 0.02)) n = [g, h, azOd(v), d];
        }
        return n;
      };
      const zv = O.filter(o => o.vrsta === 'zvezda'),
        dodajOko = (o, mag, min, bonus) => {
          const n = najbolje(o, min);
          if (!n || n[0] - mag < 0.3) return false;
          oko.push({
            o,
            m: n[0] - mag + bonus,
            tekst: najboljeU(n),
          });
          return true;
        };
      for (const k of ZA_VECERAS) {
        // sazvežđe se prepozna kad se vide četiri najsjajnije zvezde; lako se nađe, zato ima prednost nad jednom zvezdom
        const m = zv
          .filter(o => o.k === k)
          .map(o => o.mag)
          .sort((x, y) => x - y);
        dodajOko(poId['s.' + k], m[Math.min(3, m.length - 1)], 25, 1.5);
      }
      const ima = new Set();
      for (const o of zv)
        if (o.mag < 1.4 && !ima.has(o.k) && dodajOko(o, o.mag, 15, -1.5)) ima.add(o.k);
      const vlasici = dodajOko(poId.M45, 2.4, 20, 1);
      const d = O.filter(o => o.vrsta === 'duboko' && !(vlasici && o.id === 'M45'))
        .map(o => [o, najbolje(o, 20)])
        .filter(x => x[1])
        .sort((x, y) => x[0].tamno - y[0].tamno || x[0].mag - y[0].mag);
      for (const [o, n] of d)
        (o.tamno <= S.gust ? dvogled : tamnije).push({ o, tekst: najboljeU(n) });
    }
    oko.sort((x, y) => y.m - x.m);
    const k = Math.min(5, oko.filter(x => x.m > 2).length);
    return {
      lakse: oko.slice(0, k),
      teze: oko.slice(k, k + 7),
      dvogled: dvogled.slice(0, 6),
      tamnije: tamnije.slice(0, 5),
      kasnije,
      mesec: !M
        ? 'Mesec se noćas ne vidi, pa je nebo tamnije.'
        : M.od > ve
        ? `Mesec izlazi oko ${hm(izlaz(telo.Moon, 1, a) ?? M.od)}, dotle je tamnije.`
        : os < 0.25
        ? 'Mesec je tanak i skoro ne smeta.'
        : M.do_ - a < 72e5
        ? `Mesec zalazi oko ${hm(izlaz(telo.Moon, -1, a) ?? M.do_)}, posle je tamnije.`
        : `Mesec osvetljen ${Math.round(os * 100)}% sakriva slabije zvezde.`,
      smeta: !!M && os > 0.5 && M.od < ve - 36e5 && M.do_ - a > 72e5,
      os,
    };
  }

  // nebo: rečenica o oblacima, prazna ako prognoze nema
  const ocenaNoci = (nebo, smeta) =>
    nebo.startsWith('Oblačno')
      ? 'Slaba noć za posmatranje'
      : nebo.startsWith('Promenljivo')
      ? 'Vredi pokušati između oblaka'
      : smeta
      ? 'Noć za Mesec i planete'
      : nebo
      ? 'Odlična noć za posmatranje'
      : 'Tamna noć, ako bude vedro';

  // ---------- red u „Večeras“ ----------
  const TELA = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Moon']; // redosled u t-likovi-2.webp

  // osenčeni deo Meseca preko slike, dok se ne nacrta pravi: pola kruga i pola elipse, osvetljena strana je desno dok raste
  function senkaMeseca(t) {
    const k = 1 - 2 * A.Illumination('Moon', t).phase_fraction,
      raste = A.MoonPhase(t) < 180 ? 0 : 1;
    return `<svg viewBox="-.19 -.19 2.38 2.38" aria-hidden="true"><path transform="rotate(${
      raste * 180
    } 1 1)" fill="rgb(0 0 0 / .9)" d="M1 0A1 1 0 0 0 1 2A${Math.abs(k).toFixed(3)} 1 0 0 ${k > 0 ? 0 : 1} 1 0"/></svg>`;
  }

  // Mesec u spisku izgleda kao prvi kadar onog sa kartice. Svetlo i reljef su prepisani iz planete3d.js,
  // jer pravljenje 3D crtača zaustavi sve na pola sekunde, a ovde je potrebna samo jedna mirna slika.
  async function osencenMesec(t) {
    const im = new Image();
    im.src = 't-mesec.webp';
    await im.decode();
    const sirina = 1024, // umanjena karta: brže je, a rub nije zrnast
      visina = 512,
      karta = document.createElement('canvas');
    karta.width = sirina;
    karta.height = visina;
    const g = karta.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, sirina, visina);
    const tlo = g.getImageData(0, 0, sirina, visina).data,
      n = 200,
      r = n * 0.42,
      c = document.createElement('canvas'),
      { ug, okret: o, svetlo } = mesecNaKartici(t, 0),
      nagib = 6 * R,
      // ose Meseca gledano sa Zemlje: nagib slike, pa libracija
      osa = (x, y, z) => [o[0] * x + o[3] * y + o[6] * z, o[1] * x + o[4] * y + o[7] * z, o[2] * x + o[5] * y + o[8] * z],
      X = osa(Math.cos(nagib), -Math.sin(nagib), 0),
      Y = osa(Math.sin(nagib), Math.cos(nagib), 0),
      Z = osa(0, 0, 1),
      puta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      meko = (a, b, x) => {
        const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return u * u * (3 - 2 * u);
      },
      tacka = (u, v) =>
        ((((Math.floor(u * sirina) % sirina) + sirina) % sirina) + Math.max(0, Math.min(visina - 1, Math.floor(v * visina))) * sirina) * 4,
      sivo = i => (0.3 * tlo[i] + 0.59 * tlo[i + 1] + 0.11 * tlo[i + 2]) / 255;
    c.width = c.height = n;
    const x = c.getContext('2d'),
      slika = x.createImageData(n, n);
    for (let j = 0; j < n; j++) {
      if (j % 25 === 0) await new Promise(r => setTimeout(r)); // u delovima, da mapa ne stane
      for (let i = 0; i < n; i++) {
        const px = (i + 0.5 - n / 2) / r,
          py = (n / 2 - j - 0.5) / r,
          d = Math.hypot(px, py);
        if (d > 1 + 1 / r) continue;
        const N = [px, py, Math.sqrt(Math.max(0, 1 - d * d))],
          u = Math.atan2(puta(X, N), puta(Z, N)) / (2 * Math.PI) + 0.5 - ug / 256,
          v = 0.5 - Math.asin(Math.max(-1, Math.min(1, puta(Y, N)))) / Math.PI,
          k = tacka(u, v),
          z = sivo(k),
          zx = sivo(tacka(u + 0.0026, v)) - z,
          zy = sivo(tacka(u, v + 0.0026)) - z,
          I = [Y[1] * N[2] - Y[2] * N[1], Y[2] * N[0] - Y[0] * N[2], Y[0] * N[1] - Y[1] * N[0]],
          duz = Math.hypot(...I) || 1,
          jace = 2.2 * meko(0, 0.35, N[2]);
        I.forEach((_, q) => (I[q] /= duz));
        const J = [N[1] * I[2] - N[2] * I[1], N[2] * I[0] - N[0] * I[2], N[0] * I[1] - N[1] * I[0]],
          Q = N.map((w, q) => w - (I[q] * zx - J[q] * zy) * jace),
          sija = (Math.max(0, puta(Q, svetlo)) / Math.hypot(...Q)) * meko(-0.12, 0.22, puta(N, svetlo)),
          jacina = (0.055 + 1.18 * sija) * (1 - 0.22 * (1 - N[2]) ** 5),
          m = (i + j * n) * 4;
        for (const [q, boja] of [1, 0.985, 0.96].entries()) slika.data[m + q] = (tlo[k + q] / 255) ** 1.35 * 1.5 * boja * jacina * 255;
        slika.data[m + 3] = 255 * Math.min(1, (1 - d) * r + 0.5);
      }
    }
    x.putImageData(slika, 0, 0);
    return c;
  }

  let mesecSada = {}; // jedna slika važi sat vremena
  function slikaMeseca() {
    const sat = Math.floor(vreme() / 36e5);
    if (mesecSada.sat !== sat) mesecSada = { sat, slika: osencenMesec(+vreme()) };
    return mesecSada.slika;
  }

  // platno je preko slike sa senkom, koja ostaje ako karta Meseca ne može da se učita
  function nacrtajMesec(el) {
    el.querySelectorAll('[data-mesec]').forEach(p =>
      slikaMeseca()
        .then(c => p.getContext('2d').drawImage(c, 0, 0))
        .catch(() => (mesecSada = {}))
    );
  }

  function slicica(o, t, px = 156) {
    const i = TELA.indexOf(o.id),
      slika = KATALOG[o.id]?.slika;
    return i >= 0
      ? `<span class="slicica telo-s" style="background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 100}%">${
          o.id === 'Moon' ? senkaMeseca(t) + '<canvas data-mesec width="200" height="200"></canvas>' : ''
        }</span>`
      : slika
      ? `<span class="slicica"><img src="${slika}" alt="" loading="lazy" /></span>`
      : o.vrsta === 'sazvezdje'
      ? `<span class="slicica"><canvas data-saz="${o.k}" width="${px}" height="${px}"></canvas></span>`
      : `<span class="slicica zvezda" style="--z:${PAL.plavo.zv[o.boja ?? 1]}"></span>`;
  }

  // Cela noć, od zalaska do izlaska Sunca; gde Sunce ne zalazi, od mraka do zore.
  // Pamti se do zore (gde je nema, jedan minut) ili promene mesta, zajedno sa najvišim tačkama (`vrhovi`) i vidljivošću (`prozori`).
  let okvir = {};
  function okvirNoci() {
    const t = +vreme();
    if (okvir.mesto !== posm || !(t >= okvir.od && t <= okvir.do_)) {
      const n = izracunajOkvir();
      okvir = { mesto: posm, noc: n, od: t, do_: n?.zoraPrava ? +n.b : t + 6e4 };
    }
    return okvir.noc;
  }

  function izracunajOkvir() {
    const nn = noc();
    if (!nn) return null;
    const [a, b] = nn,
      zora = A.SearchRiseSet('Sun', posm, 1, b, 1)?.date ?? b,
      juce = new Date(+b - 864e5),
      // u polarnoj noći Sunce ne zalazi, pa noć počinje kad padne mrak
      vecer = (A.SearchRiseSet('Sun', posm, -1, juce, 1) ?? A.SearchAltitude('Sun', posm, -1, juce, 1, -6))?.date,
      zalazak = vecer && vecer < a ? vecer : a;
    return { b, zora, zalazak, mrak: noc(zalazak)?.[0] ?? a, vrhovi: new Map(), prozori: new Map(), zoraPrava: b - a !== 432e5 };
  }

  // sazvežđa na sličicama crta deo „Svemir“, koji se učitava posle mape
  const nacrtajSazvezdja = el =>
    el.querySelectorAll('[data-saz]').forEach(c => window.__deca.sazv(c, c.dataset.saz, 1, 0, '#c9d3ea'));

  const imeNeba = g => (g < 3.3 ? 'Centar grada' : g < 4.5 ? 'Grad' : g < 6 ? 'Selo' : 'Planina');

  // Dok se odgovor čeka, na mestu teksta stoje blede trake, ali tek posle 150 ms. Novi sadržaj se ukaže ispod njih.
  async function uzKostur(el, obecanje, html) {
    el.classList.add('ceka');
    const kost = document.createElement('i'),
      t = setTimeout(() => el.append(kost), 150);
    kost.className = 'kost';
    kost.innerHTML = '<u></u><u></u>';
    const x = await obecanje;
    clearTimeout(t);
    const vidi = kost.isConnected;
    el.classList.remove('ceka');
    el.innerHTML = html(x);
    if (vidi && !mirno) {
      el.append(kost);
      kost.animate({ opacity: [1, 0] }, { duration: 180, fill: 'forwards' }).onfinish = () => kost.remove();
    }
    return x;
  }

  let listaT = 0;
  // sve: odmah otvoreno i ono iza „Prikaži još“, kad se spisak samo osvežava
  function veceras(sve = false) {
    clearTimeout(listaT);
    const el = $('veceras'),
      nn = noc(),
      dog =
        '<div class="nasl"><h3>Sledeći događaj</h3><button class="urec" data-svi>Svi događaji</button></div><div id="sledeci">Računam događaje...</div>';
    const veziSledeci = mt => {
      el.querySelector('[data-svi]').onclick = sviDogadjaji;
      const red = $('sledeci'),
        roj = $('roj');
      uzKostur(red, dogadjaji(), l =>
        l.length ? redDogadjaja(l[0], 0) : '<p class="tih">Narednih godinu dana nema većih događaja.</p>'
      ).then(l => {
        // isti roj ne stoji i kao događaj i kao odeljak „Meteori“
        if (mt && l[0]?.ime === 'Meteori: ' + mt.ime && Math.abs(l[0].t - mt.max) < 3456e5) roj.remove();
        veziDogadjaje(red, l);
      });
    };
    if (!nn) {
      el.innerHTML = '<p>Sa ove lokacije noć trenutno nije dovoljno tamna.</p>' + dog;
      veziSledeci();
      return;
    }
    const [a, b] = nn,
      sad = vreme(),
      mm = a > sad ? `mračno od ${hm(a)} do ${hm(b)}` : `mračno do ${hm(b)}`,
      p = preporuke(a, b),
      { zora, zalazak, mrak } = okvirNoci(),
      gdeU = d => (((d - zalazak) / (zora - zalazak)) * 100).toFixed(1),
      traka = o => {
        const w = prozor(o, mrak < a ? mrak : a, b);
        return `<span class="noc">${
          w ? `<s style="left:${gdeU(w.od)}%;right:${(100 - gdeU(w.do_)).toFixed(1)}%"></s>` : ''
        }${sad > zalazak && sad < zora ? `<u style="left:${gdeU(sad)}%"></u>` : ''}</span>`;
      },
      red = ({ o, tekst }) =>
        `<button class="vred" data-id="${esc(o.id)}">${slicica(o, sad)}<span><b>${esc(o.ime)}</b><small>${esc(
          tekst
        )}</small></span>${traka(o)}</button>`,
      prolaz = (id, ime, tekst) =>
        `<button class="vred" data-id="${id}">${slicica(poId[id], sad)}<span><b>${esc(ime)}</b><small>${esc(
          cap(tekst)
        )}</small></span></button>`,
      deo = (naslov, tekst, l) =>
        l.length ? `<h3>${naslov}</h3>${tekst && `<p class="tih">${tekst}</p>`}${l.map(red).join('')}` : '';

    const pl = prelazi().filter(p => p.od.t < +b),
      sl = prelazi()[0],
      stanica =
        '<h3>Svemirska stanica</h3>' +
        (pl.length
          ? pl.map(p => prolaz('mss', 'Prelazi ' + kad(new Date(p.od.t)), opisPrelaza(p))).join('')
          : sl
          ? prolaz('mss', 'Noćas ne prelazi', 'sledeći put ' + kad(new Date(sl.od.t)))
          : `<p class="tih">${bezPutanje() || 'Narednih dana nema prelaza koji se lepo vide.'}</p>`);
    const mt = meteori(a, b),
      roj = mt
        ? '<div id="roj"><h3>Meteori</h3>' +
          prolaz(
            's.' + mt.k,
            mt.ime,
            `najviše ih je ${mt.max.getDate()}. ${MES[mt.max.getMonth()]} oko ${hm(mt.max)}, ${
              !mt.noc
                ? `do ${mt.zhr} na sat pod savršenim nebom`
                : mt.broj() < 1
                ? 'ali kod tebe ih se skoro ne vidi'
                : `kod tebe do oko ${
                    mt.broj() < 20 ? Math.round(mt.broj()) : Math.round(mt.broj() / 5) * 5
                  } na sat. Najbolje od ${hm(mt.od)} do ${hm(mt.do_)}`
            }${p.smeta ? '. Ove noći smeta Mesec, pa ih je manje' : ''}`
          ) +
          '</div>'
        : '';
    el.innerHTML = `<h3 id="ocena">${ocenaNoci(
      '',
      p.smeta
    )}</h3><p class="tih"><button id="veceMesto" class="urec" aria-label="${esc(S.mesto.ime)}, promeni mesto">${esc(S.mesto.ime)}</button>, ${
      S.pomak ? `${a.getDate()}. ${MES[a.getMonth()]}, ` : ''
    }${mm}.${tudjSat(a)}</p><p class="tih" id="smeta">Čekam prognozu oblaka...</p>${p.lakse.length ? '<h3>Počni od ovoga</h3>' : ''}<p class="tih">Računato za: ${imeNeba(
      S.gust
    )}. <button id="veceNebo" class="urec" aria-label="Promeni odakle gledaš">Promeni</button></p>` +
      p.lakse.map(red).join('') +
      dog +
      (pl.length ? stanica : '') +
      `<div id="veceJos"${sve ? '' : ' hidden'}>` +
      (mt?.noc ? roj : '') +
      deo('Uz malo traženja', 'Skloni se od svetla i sačekaj desetak minuta da se oči naviknu.', p.teze) +
      (p.dvogled.length || p.tamnije.length
        ? (deo('Za dvogled', 'Dovoljan je i najobičniji dvogled.', p.dvogled) || '<h3>Za dvogled</h3>') +
          (p.tamnije.length
            ? `<p class="tih">Za tamnije nebo: ${esc(p.tamnije.map(x => x.o.ime).join(', '))}.</p>`
            : '')
        : '') +
      deo('Kasnije noćas', '', p.kasnije) +
      (pl.length ? '' : stanica) +
      (mt && !mt.noc ? roj : '') +
      '</div><div class="redd"><button id="veceSve" class="dug" aria-controls="veceJos"></button></div>';
    vezi(el);
    nacrtajSazvezdja(el);
    nacrtajMesec(el);
    veziSledeci(mt);
    $('veceNebo').onclick = propusteno;
    // dugme je uvek na kraju spiska: otvoreno je ispod svega, a kad se skupi, ostane na ekranu
    const jos = $('veceJos'),
      pisiSve = () => {
        $('veceSve').textContent = jos.hidden ? 'Prikaži još' : 'Prikaži manje';
        $('veceSve').setAttribute('aria-expanded', !jos.hidden);
      };
    pisiSve();
    $('veceSve').onclick = () => {
      jos.hidden = !jos.hidden;
      pisiSve();
    };
    // jedan red: ono što te noći više smeta, oblaci ili Mesec
    const ocena = $('ocena'),
      prognoza = oblaci().then(
        c => oNebu(c.sati, a, b), // prazno je za noć dalju od prognoze
        () => null
      );
    uzKostur($('smeta'), prognoza, nebo => {
      if (nebo === null) return p.smeta ? p.mesec : 'Bez interneta nema prognoze oblaka.';
      ocena.textContent = ocenaNoci(nebo, p.smeta);
      return !nebo || (p.smeta && nebo.startsWith('Vedro')) ? p.mesec : nebo;
    });
    $('veceMesto').onclick = () => {
      $('bJos').click();
      $('lJos').querySelector('.telo').scrollTop = $('hLok').offsetTop - 90; // ispod zaglavlja
    };
  }

  // Posle pokretanja, malo po malo, unapred računa ono što „Večeras“ traži, da se otvori bez čekanja.
  function pripremi() {
    const n = okvirNoci(),
      posao = [prelazi, ...(n ? TELA.slice(1).map(k => () => prozor(telo[k], n.mrak, n.b)) : []), () => slikaMeseca().catch(() => (mesecSada = {})), dogadjaji],
      sledeci = () => {
        posao.shift()();
        if (posao.length) setTimeout(sledeci, 50);
      };
    sledeci();
  }

  // ---------- podešavanja ----------
  function pisiTle() {
    const s = sat ? starost(Date.now()) : 99,
      n = Math.round(s);
    $('tleSad').textContent = `Podaci o putanji svemirske stanice su stari ${
      s < 1 ? 'manje od jednog dana' : br(n) + (n % 10 === 1 && n % 100 !== 11 ? ' dan' : ' dana')
    }. ${s > 10 ? 'Vreme prelaza može da odstupi, osveži ih.' : 'Dovoljno su sveži.'}`;
  }

  function pisiPod() {
    $('lokSad').textContent = `${S.mesto.ime} (${br(Math.abs(S.mesto.la), 2)}° ${
      S.mesto.la < 0 ? 'j' : 's'
    }. š., ${br(Math.abs(S.mesto.lo), 2)}° ${
      S.mesto.lo < 0 ? 'z' : 'i'
    }. d.). Sva vremena su po satu telefona.`;
    pisiTle();
    gradovi();
  }

  const opisGustine = g =>
    g < 4.5
      ? 'Kao iz grada, samo sjajnije zvezde.'
      : g < 6
      ? 'Kao iz predgrađa ili sela.'
      : 'Kao sa planine, sve što oko može da vidi.';

  function mesto(ime, la, lo) {
    prekiniLokaciju(); // ručno izabran grad je važniji od odgovora koji još nije stigao
    S.mesto = { ime, la, lo };
    mem.set('mesto', S.mesto);
    novoMesto();
    visine.clear();
    vazni.clear();
    prelaziK = '';
    postaviVreme(S.pomak ? vreme() : null);
    if (!$('lJos').hidden) pisiPod();
    // lokacija može da stigne i dok je otvoreno nešto drugo
    if (!$('lVece').hidden) veceras(!$('veceJos')?.hidden);
    if (!$('lDog').hidden) sviDogadjaji();
  }

  function gradovi() {
    const x = $('grad').value,
      q = prost(x),
      el = $('gradovi'), // decimale i sa tačkom i sa zarezom; samo „43,89“ je jedan broj, ne dva
      k = (
        x.match(/^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*(?:[,;]?\s|;)\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/) ||
        x.match(/^\s*(-?\d{1,2}\.\d+),(-?\d{1,3}(?:\.\d+)?)\s*$/)
      )
        ?.slice(1)
        .map(s => +s.replace(',', '.'));
    if (k && Math.abs(k[0]) <= 90 && Math.abs(k[1]) <= 180) {
      el.innerHTML = '<button class="stav"><b>Koristi ove koordinate</b></button>';
      el.firstChild.onclick = () => {
        $('grad').value = '';
        mesto('Moje mesto', ...k);
      };
      return;
    }
    const l = q
      ? GRADOVI.filter(
          c =>
            prost(c[0])
              .split(' ')
              .some(w => w.startsWith(q)) || prost(c[0]).startsWith(q)
        ).slice(0, 6)
      : [];
    el.innerHTML =
      l.map((c, i) => `<button class="stav" data-i="${i}"><b>${c[0]}</b></button>`).join('') ||
      (q ? '<p class="tih">Tog grada nema na spisku. Upiši koordinate, npr. 43.89, 20.35.</p>' : '');
    el.querySelectorAll('[data-i]').forEach(
      b =>
        (b.onclick = () => {
          const c = l[+b.dataset.i];
          $('grad').value = '';
          mesto(...c);
        })
    );
  }

  $('grad').oninput = gradovi;

  const TRAZIM = 'Tražim lokaciju...';
  let trazenje = null; // traženje koje traje; dok traje, drugi dodir ne radi ništa
  const stanjeGps = n => ($('gps').dataset.st = n); // 0 miruje, 1 traži, 2 našao

  function prekiniLokaciju() {
    if (!trazenje) return;
    trazenje = null;
    stanjeGps(0);
    if ($('traka').querySelector('p').textContent === TRAZIM) skloniPoruku();
  }

  // uPoruci: pozvano iz prve poruke, koja svoje dugme skloni čim se dodirne, pa tok piše u poruci
  function gps(uPoruci) {
    if (trazenje) return;
    const ovo = (trazenje = {}); // zakasneo odgovor prekinutog traženja se zanemaruje
    stanjeGps(1);
    if (uPoruci) poruka(TRAZIM, [], true);
    const lose = () => {
      if (trazenje !== ovo) return;
      prekiniLokaciju();
      poruka('Lokacija ovde nije dostupna. Izaberi grad sa spiska.', [
        [
          'Izaberi grad',
          () => {
            otvori('lJos');
            pisiPod();
            $('grad').focus();
          },
        ],
      ]);
    };
    if (!navigator.geolocation) return lose();
    navigator.geolocation.getCurrentPosition(
      p => {
        if (trazenje !== ovo) return;
        const { latitude: la, longitude: lo } = p.coords,
          c = GRADOVI.map(c => [c, Math.hypot(c[1] - la, (c[2] - lo) * Math.cos(la * R))]).sort(
            (x, y) => x[1] - y[1]
          )[0];
        mesto(c[1] < 0.15 ? c[0][0] : 'Moja lokacija', la, lo);
        const javi = () => poruka('Nebo je sada tačno za tvoju lokaciju.');
        if ($('lJos').hidden) return javi();
        // kvačica se vidi na tren, pa se „Još“ zatvori ako je i dalje otvoreno
        trazenje = ovo;
        $('gps').querySelector('b').textContent = S.mesto.ime;
        stanjeGps(2);
        setTimeout(() => {
          if (trazenje !== ovo) return; // za to vreme je izabran drugi grad
          prekiniLokaciju();
          if (!$('lJos').hidden) zatvori();
          javi();
        }, 700);
      },
      lose,
      { timeout: 12000, maximumAge: 6e5 }
    );
  }

  $('gps').onclick = () => gps();
  $('tleOk').onclick = () => {
    const o = tleIz($('tle').value);
    if (o) {
      $('tle').value = '';
      pisiTle();
    } else
      $('tleSad').textContent =
        'To nisu ispravni ili noviji podaci o stanici. Kopiraj sve redove sa CelesTraka.';
  };

  $('linije').onclick = () => {
    S.linije = !S.linije;
    mem.set('linije', S.linije);
    $('linije').setAttribute('aria-pressed', S.linije);
  };

  $('crveno').onclick = () => {
    S.crveno = !S.crveno;
    mem.set('crveno', S.crveno);
    boje();
    if (!$('kartica').hidden) pisiKarticu();
    poruka(
      S.crveno
        ? 'Crveni režim je uključen. Crvena svetlost najmanje smeta očima koje su se navikle na mrak.'
        : 'Crveni režim je isključen.'
    );
  };

  let porT;

  function skloniPoruku() {
    $('traka').hidden = true;
    S.poravnanje = null;
    prljavo = true;
  } // krstić bez dugmeta „Poravnaj“ nema smisla

  // drzi: true ostaje dok se ne odgovori, 'prst' ne nestaje sama, ali može da se skloni prstom
  function poruka(t, dug = [], drzi) {
    skloniPoruku();
    smiriPoruku(drzi);
    const el = $('traka');
    el.hidden = false;
    el.querySelector('p').textContent = t;
    const r = el.querySelector('.redd');
    r.replaceChildren(
      ...dug.map(([n, f], i) => {
        const b = document.createElement('button');
        b.className = 'dug' + (i ? '' : ' g');
        b.textContent = n;
        b.onclick = () => {
          el.hidden = true;
          prljavo = true;
          f();
        };
        return b;
      })
    );
    rokPoruke();
  }

  // ---------- poruka se sklanja prstom ----------
  // Levo ili desno. Ne važi za poruke koje moraju da ostanu (drzi je true). Bez opacity, jer bi ugasio staklo.
  const por = { x: 0, v: 0, kadar: 0, prst: null, drzi: false, pusten: -1e9 };

  function rokPoruke() {
    clearTimeout(porT);
    if (!por.drzi)
      porT = setTimeout(() => ($('traka').hidden = true), $('traka').querySelector('button') ? 12000 : 5000);
  }

  function pomeriPoruku(x) {
    por.x = x;
    $('traka').style.transform = x ? `translateX(${x}px) rotate(${x / 60}deg)` : '';
  }

  // nova poruka koristi isti element, pa prekida pokret prethodne
  function smiriPoruku(drzi) {
    cancelAnimationFrame(por.kadar);
    por.v = 0;
    por.prst = null;
    por.drzi = drzi;
    pomeriPoruku(0);
  }

  // smer: 1 ili -1 odleti sa ekrana, 0 vrati na mesto
  function pustiPoruku(smer) {
    const el = $('traka');
    let pre = performance.now();
    const korak = t => {
      if (el.hidden) return smiriPoruku(por.drzi);
      let { x } = por;
      for (let d = Math.min(40, t - pre); d > 0; d -= 4) {
        const h = Math.min(4, d);
        por.v += (smer ? smer * 0.004 : -0.00032 * x - 0.03 * por.v) * h;
        x += por.v * h;
      }
      pre = Math.max(pre, t);
      pomeriPoruku(x);
      const r = el.getBoundingClientRect();
      if (smer && (mirno || r.left > innerWidth || r.right < 0)) {
        skloniPoruku();
        return smiriPoruku();
      }
      if (!smer && (mirno || (Math.abs(x) < 0.4 && Math.abs(por.v) < 0.02))) {
        smiriPoruku(por.drzi);
        return rokPoruke();
      }
      por.kadar = requestAnimationFrame(korak);
    };
    mirno ? korak(pre) : (por.kadar = requestAnimationFrame(korak));
  }

  {
    const el = $('traka');
    el.addEventListener('pointerdown', e => {
      if (por.drzi === true || por.prst || e.button) return;
      cancelAnimationFrame(por.kadar); // uhvaćena u pokretu
      clearTimeout(porT);
      por.v = 0;
      por.prst = { id: e.pointerId, od: e.clientX - por.x, x: e.clientX, t: e.timeStamp, vuce: por.x !== 0 };
    });
    el.addEventListener('pointermove', e => {
      const p = por.prst;
      if (p?.id !== e.pointerId) return;
      if (!p.vuce) {
        if (Math.abs(e.clientX - p.od) < 8) return; // još može da bude običan dodir na dugme
        p.vuce = true;
        p.od = p.x = e.clientX;
      }
      if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      por.v = por.v * 0.4 + ((e.clientX - p.x) / Math.max(4, e.timeStamp - p.t)) * 0.6;
      p.x = e.clientX;
      p.t = e.timeStamp;
      pomeriPoruku(e.clientX - p.od);
    });
    const pusti = e => {
      const p = por.prst;
      if (p?.id !== e.pointerId) return;
      por.prst = null;
      if (!p.vuce) return rokPoruke();
      por.pusten = e.timeStamp;
      if (e.type === 'pointercancel' || e.timeStamp - p.t > 80) por.v = 0; // prst je stao pre puštanja
      const kraj = por.x + por.v * 200;
      pustiPoruku(e.type === 'pointerup' && Math.abs(kraj) > el.offsetWidth * 0.4 ? Math.sign(kraj) : 0);
    };
    // na celoj strani, jer miš može da se pusti i pored poruke
    addEventListener('pointerup', pusti);
    addEventListener('pointercancel', pusti);
    // posle prevlačenja koje je krenulo sa dugmeta stigne i click
    el.addEventListener('click', e => e.timeStamp - por.pusten < 500 && e.stopPropagation(), true);
  }

  // ---------- praćenje telefona ----------
  let sirovo = null,
    yaw = null,
    dAlt = 0,
    poravnato = false,
    apsolutno = false,
    cekaj = null,
    budan = null,
    mereno = null,
    pokret,
    odKad = 0,
    odSmer = 0;
  const DRZI = 'Drži telefon položeno, kao kompas, dok se ne pojavi poruka.',
    OSMICA = 'Kompas još nije tačan. Opiši telefonom osmicu u vazduhu, pa ga opet drži položeno.';

  function odstupanje(la, lo) {
    // magnetna deklinacija iz mreže 10° x 10°
    if (!N) return 0;
    const y = (la + 90) / 10,
      x = ((((lo + 180) % 360) + 360) % 360) / 10,
      i = Math.min(17, Math.floor(y)),
      j = Math.min(35, Math.floor(x)),
      v = (a, b) => N.dec[a * 37 + b],
      b0 = v(i, j);
    const n = (a, b) => b0 + raz(v(a, b), b0),
      fy = y - i,
      fx = x - j;
    return (
      (n(i, j) * (1 - fx) + n(i, j + 1) * fx) * (1 - fy) +
      (n(i + 1, j) * (1 - fx) + n(i + 1, j + 1) * fx) * fy
    );
  }

  // Iz uglova telefona u ose ekrana, u sistemu istok-sever-gore
  function oseTelefona(al, be, ga, ug) {
    const [cA, sA, cB, sB, cG, sG] = [
      Math.cos(al * R),
      Math.sin(al * R),
      Math.cos(be * R),
      Math.sin(be * R),
      Math.cos(ga * R),
      Math.sin(ga * R),
    ];
    const X = [cA * cG - sA * sB * sG, cG * sA + cA * sB * sG, -cB * sG],
      Y = [-cB * sA, cA * cB, sB],
      Z = [cG * sA * sB + cA * sG, sA * sG - cA * cG * sB, cB * cG],
      c = Math.cos(ug * R),
      s = Math.sin(ug * R);
    return {
      f: Z.map(q => -q),
      r: X.map((q, i) => q * c - Y[i] * s),
      u: Y.map((q, i) => q * c + X[i] * s),
      vrh: Y,
    };
  }

  const uHor = (v, ps) => {
    const c = Math.cos(ps * R),
      s = Math.sin(ps * R),
      e = v[0] * c + v[1] * s,
      n = -v[0] * s + v[1] * c;
    return [n, -e, v[2]];
  };

  function senzor(e) {
    if (e.alpha == null && e.beta == null) return;
    if (e.type === 'deviceorientation' && apsolutno) return;
    if (e.type === 'deviceorientationabsolute') apsolutno = true;
    const o = oseTelefona(
      e.alpha || 0,
      e.beta || 0,
      e.gamma || 0,
      screen.orientation?.angle ?? window.orientation ?? 0
    );
    sirovo = o;
    mereno = e;
    if (poravnato) return;
    const dek = odstupanje(S.mesto.la, S.mesto.lo);
    let tacan = true,
      spreman = false,
      bezKompasa = false;
    if (e.webkitCompassHeading != null) {
      // Smer kompasa je pouzdan dok je telefon položen; dalje ga vodi žiroskop.
      const polozen = e.beta > -25 && e.beta < 62 && Math.hypot(o.vrh[0], o.vrh[1]) > 0.45,
        sad = performance.now();
      tacan = e.webkitCompassAccuracy >= 0 && e.webkitCompassAccuracy <= 30; // stepeni; podesiti prema ispisu sa pravog iPhone-a
      if (polozen && e.webkitCompassHeading >= 0 && (tacan || cekaj)) {
        const c = e.webkitCompassHeading + dek - Math.atan2(o.vrh[0], o.vrh[1]) / R;
        if (yaw === null || !tacan || Math.abs(raz(c, odSmer)) > 5) {
          odSmer = c;
          odKad = sad;
        }
        yaw = yaw === null ? c : yaw + raz(c, yaw) * (cekaj ? 0.2 : 0.02);
        spreman = sad - odKad > 1500 && Math.abs(raz(c, yaw)) < 1;
      } else odKad = sad;
    } else if (e.absolute || apsolutno) {
      yaw = dek;
      spreman = true;
    } else bezKompasa = performance.now() - odKad > 1e4;
    const tr = $('traka');
    if (!cekaj || (!tr.hidden && tr.querySelector('button'))) return; // poruku sa dugmadima ne diramo
    if (bezKompasa) {
      cekaj = null;
      return poruka(
        'Ovaj telefon ne javlja gde je sever. Poravnaj mapu po nečemu što vidiš na nebu.',
        [
          ['Poravnaj', () => poravnaj()],
          ['Kasnije', () => {}],
        ],
        true
      );
    }
    if (spreman) {
      cekaj = null;
      return poruka('Spremno. Podigni telefon ka nebu.');
    }
    const t = tacan ? cekaj : OSMICA;
    if (tr.hidden || tr.querySelector('p').textContent !== t) poruka(t, [], true);
  }

  // Koliko se pogled u ovoj slici približi telefonu. One Euro filter (Casiez i drugi, 2012): mirna ruka se jače ublažava, a brz pokret skoro nimalo.
  // Uz kameru ostaje staro ublažavanje, jer i njena slika kasni.
  let brzina = [0, 0, 0]; // stepeni u sekundi, po osama

  function udeo(f, r, u, dt) {
    const a = hz => 1 - Math.exp((-2 * Math.PI * hz * dt) / 1000),
      x = [cross(P.f, f), cross(P.r, r), cross(P.u, u)],
      q = a(2);
    brzina = brzina.map((v, i) => v + (((x[0][i] + x[1][i] + x[2][i]) / 2 / R / dt) * 1000 - v) * q);
    return S.kam ? 1 - Math.exp(-dt / 38.7) : a(1 + 0.2 * Math.hypot(...brzina));
  }

  function glatko(dt) {
    if (!sirovo) return;
    let f = uHor(sirovo.f, yaw || 0),
      r = uHor(sirovo.r, yaw || 0),
      u = uHor(sirovo.u, yaw || 0);
    if (dAlt) {
      const os = norm(cross(f, [0, 0, 1])),
        k = dAlt * R,
        c = Math.cos(k),
        s = Math.sin(k),
        o = v => {
          const x = cross(os, v),
            d = dot(os, v) * (1 - c);
          return v.map((q, i) => q * c + x[i] * s + os[i] * d);
        };
      if (Math.hypot(f[0], f[1]) > 0.05) {
        f = o(f);
        r = o(r);
        u = o(u);
      }
    }
    const k = udeo(f, r, u, dt),
      nf = norm(P.f.map((x, i) => x + (f[i] - x) * k));
    let nr = P.r.map((x, i) => x + (r[i] - x) * k);
    const d = dot(nr, nf);
    nr = norm(nr.map((x, i) => x - nf[i] * d));
    P = { f: nf, r: nr, u: cross(nr, nf) };
    S.az = azOd(nf);
    S.alt = altOd(nf);
    // sirove vrednosti senzora, uključuju se u podešavanjima
    $('mere').hidden = !S.mere;
    if (!S.mere) return;
    const b = x => (x == null ? '-' : x.toFixed(1)),
      m = mereno;
    $('mere').textContent = `alpha ${b(m.alpha)}  beta ${b(m.beta)}  gamma ${b(m.gamma)}\nkompas ${b(
      m.webkitCompassHeading
    )}  tačnost ${b(m.webkitCompassAccuracy)}\nyaw ${b(yaw)}  dAlt ${b(dAlt)}\nazimut ${b(S.az)}  visina ${b(
      S.alt
    )}\n${poravnato ? 'poravnato' : cekaj ? 'čeka kompas' : 'spremno'}\nekran ${
      screen.height
    }  strana ${innerHeight}`;
  }

  const NEMA =
    'Praćenje telefona ovde nije dostupno. Otvori stranicu na telefonu, u Safariju ili Chrome-u. Nebo i dalje možeš da pomeraš prstom.';
  // iPhone pamti odgovor dok se aplikacija ne zatvori, a stranica ne može da ga poništi ni osvežavanjem.
  // Android ne pita za dozvolu, samo vrati „odbijeno“; Brave tako radi uvek.
  function bezDozvole() {
    if (!/Android/.test(navigator.userAgent))
      return poruka(
        `Bez dozvole za pokret mapa ne može da prati telefon, a iPhone ne pita ponovo dok ne zatvoriš ${
          navigator.standalone ? 'ovu aplikaciju' : 'pregledač'
        }. U spisku otvorenih aplikacija prevuci ${
          navigator.standalone ? 'je' : 'ga'
        } nagore, otvori ponovo, pa dodirni Prati i Dozvoli.`,
        [['U redu', () => {}]],
        'prst'
      );
    poruka(
      `${
        navigator.brave ? 'Brave' : 'Ovaj pregledač'
      } blokira senzore pokreta, pa mapa ne može da prati telefon. ${
        navigator.brave
          ? 'Otvori je u Chrome-u.'
          : 'Dozvoli ih u podešavanjima sajta, levo od adrese, pa osveži stranicu.'
      } Nebo i dalje možeš da pomeraš prstom.`,
      [['U redu', () => {}]],
      'prst'
    );
  }

  function neGasiEkran() {
    navigator.wakeLock?.request('screen').then(
      w => {
        budan?.release();
        budan = w;
        if (S.prati) return;
        w.release(); // praćenje je ugašeno dok je telefon odgovarao
        budan = null;
      },
      () => {}
    );
  }

  async function ukljuciPracenje() {
    try {
      if (typeof DeviceOrientationEvent === 'undefined') return poruka(NEMA);
      if (
        DeviceOrientationEvent.requestPermission &&
        (await DeviceOrientationEvent.requestPermission()) !== 'granted'
      )
        return bezDozvole();
    } catch {
      return poruka(NEMA);
    }
    sirovo = null;
    yaw = null;
    dAlt = 0;
    poravnato = false;
    apsolutno = false;
    cekaj = DRZI;
    odKad = performance.now();
    addEventListener('deviceorientationabsolute', senzor);
    addEventListener('deviceorientation', senzor);
    poruka(DRZI, [], true);
    clearTimeout(pokret);
    pokret = setTimeout(() => {
      if (!sirovo) {
        iskljuciPracenje();
        return poruka(NEMA);
      }
      let_ = null;
      S.prati = true;
      mirOd = performance.now() + 2000;
      if (S.fov > 70) S.fov = 60;
      $('prati').setAttribute('aria-pressed', true);
      prljavo = true;
      neGasiEkran();
      if (S.cilj && !$('kartica').hidden) pisiKarticu();
    }, 1200);
  }

  function iskljuciPracenje() {
    clearTimeout(pokret);
    pokret = null; // pokret postoji dok praćenje radi ili se uključuje
    removeEventListener('deviceorientationabsolute', senzor);
    removeEventListener('deviceorientation', senzor);
    S.prati = false;
    S.poravnanje = null;
    cekaj = null;
    $('traka').hidden = $('mere').hidden = true;
    $('prati').setAttribute('aria-pressed', false);
    budan?.release?.();
    budan = null;
    if (S.kam) kamera(false);
    granica();
    prljavo = true;
  }

  // „Svemir“ prekriva nebo: senzori rade dalje, da poravnanje ostane, a uključivanje koje je u toku se prekida.
  function pauzirajPracenje() {
    if (!S.prati) return iskljuciPracenje();
    if (S.kam) kamera(false);
    skloniPoruku();
  }

  $('prati').onclick = () => {
    zatvori();
    S.prati ? iskljuciPracenje() : ukljuciPracenje();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !pokret) return; // važi i dok misija prstom drži praćenje na pauzi
    const b = poravnato;
    poravnato = false;
    yaw = null;
    dAlt = 0;
    cekaj = b
      ? 'Poravnanje je izgubljeno dok je aplikacija bila u pozadini. Položi telefon na trenutak, pa poravnaj ponovo.'
      : DRZI;
    poruka(cekaj, [], true);
    neGasiEkran();
  });

  function poravnaj(o) {
    if (!S.prati) {
      zatvori();
      return poruka('Prvo uključi praćenje, pa izaberi nešto što vidiš na nebu.', [
        ['Uključi praćenje', ukljuciPracenje],
      ]);
    }
    if (!o) {
      // ponudi najsjajnije što je sada na nebu; danju se golim okom vide samo Mesec i Venera
      zatvori();
      racunaj(vreme());
      const l = [
        telo.Moon,
        telo.Venus,
        ...(sunAlt > -4
          ? []
          : [telo.Jupiter, telo.Mars, telo.Saturn, ...O.filter(x => x.vrsta === 'zvezda' && x.mag < 1)]),
      ]
        .filter(x => altOd(horOd(x)) > 8)
        .slice(0, 4);
      if (!l.length)
        return poruka('Sada na nebu nema ničega dovoljno sjajnog za poravnanje. Probaj kad padne mrak.');
      return poruka(
        'Šta sigurno prepoznaješ na nebu?',
        [...l.map(x => [x.ime, () => poravnaj(x)]), ['Odustani', () => {}]],
        true
      );
    }
    S.pomak = 0;
    pisiSat();
    S.cilj = o;
    $('kartica').hidden = true;
    poruka(
      `Drži telefon tako da krstić na ekranu pokrije ${
        o.id === 'Moon' ? 'Mesec' : o.ime + ' (objekat na pravom nebu)'
      }. Smiri ruku, pa dodirni Poravnaj.`,
      [
        [
          'Poravnaj',
          () => {
            const h = horOd(o);
            racunaj(vreme());
            const f = uHor(sirovo.f, yaw || 0),
              da = altOd(h) - altOd(f),
              dz = raz(azOd(h), azOd(f));
            S.poravnanje = null;
            if (Math.abs(da) > 20)
              return poruka(
                `${o.ime} je ${Math.round(altOd(h))}° iznad horizonta, a telefon pokazuje ${Math.round(
                  altOd(f)
                )}°. Proveri da li gledaš u pravi objekat.`,
                [['Probaj ponovo', () => poravnaj(o)]]
              );
            yaw = (yaw || 0) + dz;
            dAlt = da;
            poravnato = true;
            cekaj = null;
            poruka(`Poravnato. Ispravka je bila ${Math.round(Math.abs(dz))}°.`);
          },
        ],
        [
          'Odustani',
          () => {
            S.poravnanje = null;
          },
        ],
      ],
      true
    );
    S.poravnanje = o;
  }

  $('porav').onclick = () => poravnaj();
  const pisiMere = () => {
    $('merenja').setAttribute('aria-checked', S.mere);
  };

  pisiMere();
  $('merenja').onclick = () => {
    S.mere = !S.mere;
    mem.set('mere', S.mere);
    pisiMere();
  };

  // Kamera po dužoj strani hvata oko 69° (izmereno sa snimaka ekrana); u stereografskoj projekciji mape tome je najbliže 74.
  // shortcut: na samom vrhu i dnu ekrana ostaje do 2°; ako smeta, dok radi kamera crtati u projekciji objektiva
  function ugaoKamere() {
    const f = Math.max(W, H) / 2 / (2 * Math.tan((74 * R) / 4));
    S.fov = (4 * Math.atan(Math.min(W, H) / 4 / f)) / R;
  }

  async function kamera(da) {
    const v = $('kamera'),
      d = $('kam');
    v.srcObject?.getTracks().forEach(t => t.stop());
    v.srcObject = null;
    v.hidden = true;
    S.kam = false;
    d.disabled = true;
    if (da)
      try {
        const s = (v.srcObject = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          })),
          t = s.getVideoTracks()[0];
        t.onmute = t.onended = proveriKameru;
        v.hidden = false;
        await v.play();
        if (!pokret || S.pauza) throw 0; // u međuvremenu je ugašeno praćenje ili otvoren „Svemir“
        S.kam = true;
        zatvori();
        if (S.pomak) postaviVreme(null);
        ugaoKamere();
        proveriKameru();
      } catch {
        v.srcObject?.getTracks().forEach(t => t.stop());
        v.srcObject = null;
        v.hidden = true;
        if (pokret && !S.pauza) {
          zatvori();
          poruka('Kamera ovde nije dostupna ili nije dozvoljena.');
        }
      }
    d.disabled = false;
    d.setAttribute('aria-checked', S.kam);
    prljavo = true;
  }

  // Telefon ume da prekine kameru bez greške (poziv, druga aplikacija). Slika tada ostane crna, pa se vraća nacrtano nebo.
  let kamT;

  function proveriKameru() {
    clearTimeout(kamT);
    kamT = setTimeout(() => {
      if (!S.kam || document.hidden) return;
      const v = $('kamera'),
        t = v.srcObject.getVideoTracks()[0];
      if (v.paused) v.play().catch(() => {});
      if (t.readyState === 'ended' || t.muted || !v.videoWidth) {
        kamera(false);
        poruka('Telefon je prekinuo kameru.', [['Uključi ponovo', () => kamera(true)]], true);
      }
    }, 1500);
  }

  document.addEventListener('visibilitychange', proveriKameru);
  $('kam').onclick = async () => {
    const da = !S.kam;
    if (da && !S.prati) {
      await ukljuciPracenje();
      if (!pokret) return;
    }
    kamera(da);
  }; // bez praćenja se mapa ne pomera sa slikom

  // prvi put ikonica za linije kratko kaže šta je
  function natpisLinija() {
    if (mem.get('vidLinije') || !$('deca').hidden || document.querySelector('.list:not([hidden])')) return;
    mem.set('vidLinije', true);
    const n = document.createElement('span');
    n.className = 'nat';
    n.textContent = 'Sazvežđa';
    $('linije').append(n);
    setTimeout(() => n.remove(), 3200);
  }

  // ---------- početak ----------
  document.addEventListener('touchstart', () => {}, { passive: true }); // bez ovoga iPhone ne prikazuje :active
  boje();
  velicina();
  racunaj(vreme());
  {
    const l = ['Venus', 'Jupiter', 'Moon', 'Saturn', 'Mars'].map(k => telo[k]).filter(o => altOd(o.h) > 6);
    if (l[0]) {
      S.az = azOd(l[0].h);
      S.alt = Math.max(20, Math.min(60, altOd(l[0].h)));
    }
  }

  pisiSat();
  setInterval(() => {
    pisiSat();
    if (S.cilj && !$('kartica').hidden) {
      const p = $('kartica').querySelector('.gde');
      if (p) p.textContent = gdeTekst(S.cilj);
    }
  }, 5000);
  requestAnimationFrame(petlja);
  fetch('zvezde.json')
    .then(r => {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then(j => {
      podaciStigli(j);
      prljavo = true;
      $('linije').setAttribute('aria-pressed', S.linije); // ikonica se iscrta zajedno sa linijama na nebu
      setTimeout(natpisLinija, 900);
      setTimeout(pripremi, 1800);
    })
    .catch(() =>
      poruka(
        'Zvezde nisu učitane. Proveri internet i osveži stranicu.',
        [['Osveži', () => location.reload()]],
        true
      )
    );
  // platno ne čeka slova samo, pa se nebo nacrta ponovo kad stignu
  document.fonts?.load('500 16px "Public Sans"', 'Ačš').then(() => (prljavo = true));
  if (!mem.get('mesto'))
    poruka(
      `Ovo je nebo iznad grada ${S.mesto.ime}. Gde si ti?`,
      [
        ['Moja lokacija', () => gps(true)],
        [
          'Drugi grad',
          () => {
            otvori('lJos');
            pisiPod();
            $('grad').focus();
          },
        ],
      ],
      true
    );
  osveziTle();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) osveziTle();
  });

  window.__nebo = {
    poruka,
    get N() {
      return N;
    },
    mem,
    esc,
    cap,
    dat,
    hm,
    prost,
    podnaslov,
    slicica,
    autorSlike,
    otvori,
    mirno,
    meko,
    iskljuciPracenje,
    pauzirajPracenje,
    zatvori,
    osvezi: () => (prljavo = true),
    S,
    nisan: () => nisan, // za probe
    poId,
    telo,
    mss,
    stanicaKm,
    prelazi,
    vreme,
    daljina,
    postaviVreme,
    izaberi,
    izSpiska: () => spisak?.p, // spisak iz kog je otvorena kartica
    oznaci,
    ispisi,
    oNebu,
    prozor,
    dovoljnoVisoko,
    altU,
    kad,
    azimut: o => azOd(horOd(o)),
    ugaoDo: o => Math.acos(Math.max(-1, Math.min(1, dot(horOd(o), P.f)))) / R, // od sredine ekrana, u stepenima
    cekaKompas: () => !!cekaj,
    ukljuciPracenje,
    preporuke,
    noc,
    izracunajDogadjaje: async sad => samoVidljivi(await izracunajDogadjaje(sad)),
  };
}
