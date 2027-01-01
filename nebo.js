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
      raspon:
        o.body === 'Moon'
          ? `od ${km(min).replace(' km', '')} do ${km(max)}`
          : `od ${br(min, 2)} do ${br(max, 2)} AJ, ${S.pomak ? 'tada' : 'sada'} ${br(sad, 2)}`,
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
      linS: 'rgba(122,224,169,.95)',
      saz: 'rgba(214,220,232,.78)',
      ime: '#eef0f4',
      tlo: '#07090d',
      str: '#c9ced8',
      cilj: '#4fce8a',
      mw: '190,196,210',
      dub: '#b9c0cc',
    },
    crveno: {
      zv: ['#ff5a48', '#ff5a48', '#ff6a58', '#ff6a58', '#ff5040', '#ff4030'],
      lin: 'rgba(200,40,30,.42)',
      linS: 'rgba(255,90,70,.95)',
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
      if (S.linije || izb)
        for (const [k, ls] of Object.entries(N.linije)) {
          if (!S.linije && k !== izb) continue;
          g.strokeStyle = k === izb ? pal.linS : pal.lin;
          g.lineWidth = k === izb ? 1.8 : 1.1;
          g.beginPath();
          for (const l of ls) {
            let q = null;
            for (const v of l) {
              const p = pe(v);
              if (p && q && (naEkranu(p, 200) || naEkranu(q, 200))) {
                // linija ne dodiruje zvezde, da se one bolje vide
                const x = p[0] - q[0],
                  y = p[1] - q[1],
                  s = Math.min(0.2, 5 / (Math.hypot(x, y) || 1));
                g.moveTo(q[0] + x * s, q[1] + y * s);
                g.lineTo(p[0] - x * s, p[1] - y * s);
              }
              q = p;
            }
          }
          if (k === izb) {
            g.globalAlpha = 0.2;
            g.lineWidth = 8;
            g.stroke();
            g.globalAlpha = 1;
            g.lineWidth = 1.8;
          }
          g.stroke();
        }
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
    // magline i jata
    for (const o of O)
      if (o.vrsta === 'duboko' && (S.linije || S.cilj === o)) {
        const h = horOd(o),
          p = pr(h);
        if (h[2] < 0 || !naEkranu(p)) continue;
        g.strokeStyle = pal.dub;
        g.lineWidth = 1.2;
        g.setLineDash([2, 3]);
        g.beginPath();
        g.arc(p[0], p[1], 8, 0, 7);
        g.stroke();
        g.setLineDash([]);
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
                '700 15px -apple-system,system-ui,sans-serif'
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
              Neptune: '#8fb0ff',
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
    const F1 = '500 16px -apple-system,system-ui,sans-serif',
      F2 = 'italic 500 18px Alegreya,Georgia,serif';
    if (S.cilj) znak();
    const krije = o => S.misija?.krije(o);
    for (const [o, p, r] of imena)
      if (o.h[2] > -0.01 && (S.linije || o === S.cilj) && !krije(o))
        natpis(o === mss ? 'MSS' : o.ime, p[0] + r + 6, p[1], pal.ime, '700 17px -apple-system,system-ui,sans-serif');
    if (N && S.linije) {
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
        const b =
          naEkranu(p, 30) && natpis(o.ime, p[0], p[1], o === S.cilj ? pal.linS : pal.saz, F2, 'center');
        if (b) pogoci.push([(b[0] + b[2]) / 2, p[1], o, 6]);
      }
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
          (i % 2 ? '500 15px' : '700 18px') + ' -apple-system,system-ui,sans-serif',
          'center'
        );
    }
  }

  function znak() {
    const h = horOd(S.cilj),
      p = pr(h),
      m = 46,
      gd = 90,
      dd = SIROKO.matches ? H - 60 : Math.min(H - 60, H - $('dole').offsetHeight - 30);
    g.strokeStyle = g.fillStyle = pal.cilj;
    g.lineWidth = 2.2;
    if (p && p[0] > m / 2 && p[0] < W - m / 2 && p[1] > gd && p[1] < dd) {
      if (S.cilj.vrsta === 'sazvezdje') return;
      const r = 19 + (mirno ? 0 : Math.sin(performance.now() / 350) * 2);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(p[0], p[1], r, (i * Math.PI) / 2 + 0.35, (i * Math.PI) / 2 + 1.22);
        g.stroke();
      }
      return;
    }
    if ((S.cilj === mss && h[2] <= 0) || !$('vreme').hidden) return;
    // strelica ka objektu van ekrana
    const x = dot(h, P.r),
      y = -dot(h, P.u),
      u = Math.atan2(y, x),
      cx = W / 2,
      cy = (gd + dd) / 2,
      a = W / 2 - m,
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
    const st = Math.round(Math.acos(Math.max(-1, Math.min(1, dot(h, P.f)))) / R);
    natpis(
      `${S.cilj === mss ? 'MSS' : S.cilj.ime}, još ${st}°`,
      cx,
      cy + (Math.sin(u) > 0.3 && k < 60 ? -40 : S.cilj === mss ? 42 : 0),
      pal.cilj,
      '700 19px -apple-system,system-ui,sans-serif',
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
  let bilo = [S.az, S.alt, S.fov],
    mrda = 0;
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
    // dok se nebo pomera, dugmad izblede, a vrate se kad stane; uz „Prati“ tek iznad 12° u sekundi, da ne trepere od ruke
    const brz = Math.hypot(raz(S.az, bilo[0]) * Math.cos(S.alt * R), S.alt - bilo[1], S.fov - bilo[2]) / dt;
    bilo = [S.az, S.alt, S.fov];
    if (!let_ && !mirno && brz > (S.prati ? 0.012 : 0)) mrda = t + 300;
    kod.toggleAttribute('data-mrda', t < mrda);
    const gc = S.proba ?? S.gust;
    if (gustP !== gc) {
      gustP = mirno || Math.abs(gc - gustP) < 0.01 ? gc : gustP + (gc - gustP) * 0.15;
      prljavo = true;
    }
    const zivo = S.cilj && !mirno;
    if (prljavo || S.prati || t - zadnji > (zivo ? 60 : mss.h[2] > 0 ? 200 : 1000)) {
      const izmena = prljavo;
      prljavo = false;
      zadnji = t;
      crtaj(vreme(), izmena);
    }
  }

  function leti(h) {
    inA = inH = 0;
    const az = azOd(h),
      alt = Math.max(-20, Math.min(88, altOd(h)));
    // objekat ide na sredinu slobodnog dela ekrana, iznad kartice
    const slob = SIROKO.matches ? H / 2 : (80 + H - $('dole').offsetHeight) / 2,
      c = Math.max(-45, alt - (2 * Math.atan((H / 2 - slob) / 2 / F)) / R);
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
    if (n) return izaberi(n, false);
    if ($('kartica').hidden) izaberi(null);
    for (const id of ['kartica', 'vreme', 'propust']) if (!$(id).hidden) spusti($(id));
  }

  // ---------- paneli ----------
  // Spisak ili kartica ide za prstom, a posle puštanja nastavlja njegovom brzinom i opruga ga otvori ili zatvori.
  // Nov dodir ga hvata usred pokreta. Panel je „hidden“ tek kad izađe sa ekrana.
  const paneli = new Map(
    [...document.querySelectorAll('.list,#propust,#vreme,#kartica')].map(p => [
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

  const zatvoriPanel = p =>
    p.id === 'kartica' ? izaberi(null) : p.id === 'vreme' ? prikaziVreme(false, true) : zatvori();

  function opruga(p, dole) {
    const s = paneli.get(p),
      kraj = doIvice(p),
      cilj = dole ? kraj + 80 : 0, // cilj je malo ispod ivice, da panel ne uspori pre nego što izađe
      W0 = 0.018,
      Z = 0.85;
    stani(p);
    s.dole = dole;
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
        if (dole) zatvoriPanel(p);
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

  const spusti = p => opruga(p, true);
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
        if (p.contains(document.activeElement)) {
          // Polje u panelu već čeka tastaturu. Da krene ispod ekrana, iPhone bi pogurao celu stranicu da ga pokaže.
          if (!mirno) p.animate({ opacity: [0, 1] }, 180);
        } else if (!mirno) pomeri(p, doIvice(p));
        opruga(p, false);
      } else vrati(p);
    }
  });
  for (const p of paneli.keys()) otvaranje.observe(p, { attributeFilter: ['hidden'] });

  // otpor preko ivice: što se dalje vuče, panel sve manje popušta
  const OTPOR = 120,
    guma = x => (x * OTPOR) / (OTPOR - x),
    izGume = y => (y * OTPOR) / (OTPOR + y);
  let hvat = null;
  for (const [p, s] of paneli) {
    p.addEventListener(
      'touchstart',
      e => {
        if (e.touches.length > 1 || e.target.closest('input,textarea')) return;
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
    if (ima && document.activeElement.closest('.telo'))
      document.activeElement.scrollIntoView({ block: 'nearest' });
  }
  vv?.addEventListener('resize', tastatura);
  vv?.addEventListener('scroll', tastatura);

  // ---------- kartica ----------
  const izlaz = (o, smer) => {
    let b = o.body;
    if (o.e) {
      A.DefineStar('Star1', ((o.ra + 360) % 360) / 15, o.de, 1000);
      b = 'Star1';
    }
    const r = A.SearchRiseSet(b, posm, smer, vreme(), 1.1);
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
      ? `Sazvežđe, ${o.lat}`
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
      : [o.body ?? KATALOG[o.id]?.naziv, /^M\d+$/.test(o.id) && o.id]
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

  let spisak = null; // spisak iz kog je kartica otvorena, za povratak

  function izaberi(o, idi = true, iz = null) {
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
    pisiKarticu();
    k.hidden = false;
    vrati(k);
    k.scrollTop = 0;
    if (idi && !S.prati) {
      const p = o === mss && o.h[2] <= 0 && prelazi()[0];
      leti(p ? horV(p.vrh.az, p.vrh.alt) : horOd(o));
    }
  }

  function naSpisak() {
    const { p, skrol, pomak, izDogadjaja } = spisak;
    otvori(p.id);
    racunaj(vreme());
    if (S.pomak !== pomak) {
      // vreme promenjeno na kartici („Pokaži tada“) menja i ono što piše na spisku, a događaj vraća ranije vreme
      if (izDogadjaja) postaviVreme(pomak ? new Date(Date.now() + pomak) : null);
      else p.id === 'lVece' ? veceras() : trazi();
    }
    p.querySelector('.telo').scrollTop = skrol;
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

  function pisiKarticu() {
    const o = S.cilj;
    if (!o) return;
    const iznad = gore(o),
      kat = KATALOG[o.id] ?? {},
      red = [],
      dug = [],
      planeta = D_PLANETE.find(p => p[5] === o.id),
      zaDecu = planeta ? planeta[6][new Date().getDate() % planeta[6].length] : kat.deca; // svaki dan druga
    if (o !== mss) {
      const iz = izlaz(o, 1),
        za = izlaz(o, -1),
        v = najvise(o);
      if (iznad && za) red.push(['Zalazi', kad(za)]);
      else if (iznad && !iz && !za) red.push(['Zalazi', 'nikad, vidi se cele noći']);
      if (v.alt > 0) {
        red.push(['Najviše', `${kad(v.t)}, ${Math.round(v.alt)}°`]);
        if (!iznad) dug.push(['v', 'Pokaži tada', v.t]);
      }
      if (o.body) {
        const d = daljina(o, vreme());
        red.push([S.pomak ? 'Tada daleko' : 'Sada daleko', `${d.tekst}, ${d.smer}`]);
        red.push(['Menja se', d.raspon, d.deo]);
      }
      if (o.ly) red.push(['Udaljenost', sgod(o.ly)]);
      if (kat.precnik) red.push(['Prečnik', kat.precnik]);
      if (o.mag !== undefined) red.push(['Sjaj', `${br(o.mag, 1)} mag, ${opisSjaja(o)}`]);
      if (o.vrsta === 'sazvezdje' && N) {
        const z = O.find(x => x.vrsta === 'zvezda' && x.k === o.k);
        if (z) red.push(['Najsjajnija zvezda', z.ime]);
      }
    } else if (iznad)
      red.push(
        ['Udaljenost', br(Math.round(mss.km)) + ' km'],
        [
          'Vidljivost',
          mss.sunce
            ? sunAlt < -5
              ? 'obasjana je, trebalo bi da se vidi'
              : 'nebo je još presvetlo'
            : 'u Zemljinoj je senci',
        ]
      );
    if (o === mss) red.push(['Dužina', kat.precnik]);
    const naziv = o.vrsta !== 'sazvezdje' && svetski(o);
    if (naziv && naziv !== o.ime) red.push(['Međunarodni naziv', naziv]);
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
    if (S.prati && iznad && o !== mss && o.vrsta !== 'sunce' && o.vrsta !== 'sazvezdje')
      dug.push(['p', 'Poravnaj po ovome']);
    dug.push(['d', 'U dnevnik']);
    $(
      'kartica'
    ).innerHTML = `<button class="x" aria-label="Zatvori karticu"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>${
      spisak
        ? `<button class="nazad" aria-label="Nazad na spisak: ${spisak.p.getAttribute(
            'aria-label'
          )}"><svg class="i" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>`
        : ''
    }${
      kat.slika
        ? `<button class="lik foto" aria-expanded="false" aria-label="Uvećaj sliku"><img src="${kat.slika}" alt="" /></button>`
        : o.vrsta === 'zvezda'
        ? `<i class="lik boja" style="--z:${PAL.plavo.zv[o.boja]}"></i>`
        : ''
    }<h2>${esc(o.ime)}</h2><p class="pod">${esc(podnaslov(o))}</p><p class="gde">${esc(
      gdeTekst(o)
    )}</p><div class="redd">${dug
      .map(([k, t]) => `<button class="dug${k === 'd' ? '' : ' g'}" data-k="${k}">${t}</button>`)
      .join('')}</div>${pre}${o.opis ? `<p class="opis">${esc(o.opis)}</p>` : ''}${
      zaDecu ? `<p class="deci"><b>Zanimljivost za decu</b>${esc(zaDecu)}</p>` : ''
    }<dl>${red
      .map(
        ([a, b, deo]) =>
          `<dt>${esc(a)}</dt><dd>${esc(b)}${
            deo === undefined ? '' : `<i class="skala" style="--p:${Math.round(deo * 100)}%"></i>`
          }</dd>`
      )
      .join('')}</dl>${
      kat.slika
        ? `<p class="pod autor">Slika: ${esc(kat.autor)}${
            kat.autor.includes('NOIRLab') ? ', CC BY 4.0' : ''
          }</p>`
        : ''
    }`;
    const k = $('kartica'),
      foto = k.querySelector('.foto');
    if (foto)
      foto.onclick = () => {
        const velika = foto.getAttribute('aria-expanded') !== 'true';
        foto.setAttribute('aria-expanded', velika);
        foto.setAttribute('aria-label', velika ? 'Umanji sliku' : 'Uvećaj sliku');
      };
    k.querySelector('.x').onclick = () => spusti(k);
    if (spisak) k.querySelector('.nazad').onclick = naSpisak;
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
    }[o.id];
    if (lik && window.P3 && !S.crveno) {
      // mala 3D slika na kartici
      const c = document.createElement('canvas'),
        n = (c.width = c.height = 300),
        x = c.getContext('2d');
      c.className = 'lik';
      c.setAttribute('aria-hidden', 'true');
      k.querySelector('h2').before(c);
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
        if (k.hidden || (mirno && gotovo && lik === 'mesec')) return;
        ug += 0.018 * d;
        const m = lik === 'mesec' ? mesecNaKartici(t0, mirno ? 0 : performance.now() - p0) : { ug };
        x.clearRect(0, 0, n, n);
        gotovo =
          window.P3?.crtaj(
            x,
            lik,
            n / 2,
            n / 2,
            n * (lik === 'saturn' ? 0.215 : lik === 'uran' ? 0.24 : lik === 'sunce' ? 0.3 : 0.42),
            m.ug,
            performance.now(),
            m.okret,
            m.svetlo
          ) === 1;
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
  // pozadina klizača: dan, sumrak i noć za izabrani datum i mesto
  let danK = '';
  function bojiDan(d) {
    const k = [d.toDateString(), S.mesto.la, S.mesto.lo, S.crveno].join();
    if (k === danK) return;
    danK = k;
    const [noc, sumrak, dan] = S.crveno
        ? ['#240403', '#6b170e', '#c04030']
        : ['#0b1232', '#4d5fb0', '#a3c8f6'],
      tacke = [];
    for (let i = 0; i <= 48; i++) {
      const h = visinaSunca(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, i * 30));
      // 14px: dokle stiže sredina dugmeta na krajevima klizača
      tacke.push(`${h > -0.83 ? dan : h > -12 ? sumrak : noc} calc(14px + (100% - 28px) * ${i / 48})`);
    }
    $('minut').style.setProperty('--dan', `linear-gradient(90deg, ${tacke.join()})`);
  }

  function pisiSat() {
    const d = vreme(),
      z = Math.abs(S.pomak) < 3e4,
      datum = dat(d) + (d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}.`);
    $('satV').textContent = (z ? 'Sada, ' : datum + ', ') + hm(d);
    $('sat').toggleAttribute('data-tada', !z);
    $('satG').textContent = S.mesto.ime + (sunAlt > -4 ? (sunAlt > -0.83 ? ', dan' : ', sumrak') : '');
    $('datum').textContent = datum;
    $('datS').textContent = hm(d) + (tece ? `, ${BRZINE[korak][0]} u sekundi` : '');
    if (!$('vreme').hidden) bojiDan(d);
    $('minut').setAttribute('aria-valuetext', hm(d));
    if (document.activeElement !== $('minut')) $('minut').value = d.getHours() * 60 + d.getMinutes();
    $('sada').hidden = z;
    if (!$('propust').hidden) pisiPropust();
  }

  function postaviVreme(d) {
    teci(0);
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
    for (const b of document.querySelectorAll('.pusti [data-smer]')) {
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
    if (t - pisano > 200) {
      pisano = t;
      pisiSat();
    }
  }

  document.querySelectorAll('.pusti [data-smer]').forEach(
    b =>
      (b.onclick = () => {
        const s = +b.dataset.smer;
        if (tece === s) return teci(0);
        $('minut').blur(); // inače se klizač ne bi pomerao, vidi pisiSat()
        postaviVreme(vreme()); // gasi kameru
        teci(s);
      })
  );
  $('brzina').onclick = () => {
    korak = (korak + 1) % BRZINE.length;
    mem.set('brzina', korak);
    pisiBrzinu();
  };
  $('skok').onclick = e => {
    const h = e.target.closest('[data-h]')?.dataset.h;
    if (h) postaviVreme(new Date(vreme().getTime() + h * 36e5));
  };
  pisiBrzinu();

  $('sat').onclick = () => {
    zatvori();
    const v = $('vreme');
    if (v.hidden) prikaziVreme(true);
    else paneli.get(v).dole ? vrati(v) : spusti(v);
  };

  $('minut').oninput = e => {
    const d = vreme();
    d.setHours(0, +e.target.value, 0, 0);
    postaviVreme(d);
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

  $('sada').onclick = () => postaviVreme(null);

  // ---------- listovi ----------
  function zatvori() {
    document.querySelectorAll('.list,#propust').forEach(l => (l.hidden = true));
    S.proba = null;
    prljavo = true;
    if (staroVreme !== null) {
      const p = staroVreme;
      staroVreme = null;
      postaviVreme(p ? new Date(Date.now() + p) : null);
    }
  }

  function otvori(id) {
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
    if (spisak && !$('kartica').hidden) {
      naSpisak();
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
    otvori('lTrazi');
    racunaj(vreme());
    trazi();
    $('upit').focus();
  };

  $('bVece').onclick = () => {
    otvori('lVece');
    racunaj(vreme());
    veceras();
  };

  $('bJos').onclick = () => {
    otvori('lJos');
    pisiPod();
  };

  const stavka = (id, ime, tekst) =>
    `<button class="stav" data-id="${esc(id)}"><b>${esc(ime)}</b><span>${esc(cap(tekst))}</span></button>`;
  const vezi = el =>
    el
      .querySelectorAll('[data-id]')
      .forEach(b => (b.onclick = () => izaberi(poId[b.dataset.id], true, el.closest('.list'))));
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
        .filter(Boolean);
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

  function pisiPropust() {
    const b = $('propN');
    let t,
      n = '',
      f = null;
    $('propG').setAttribute('aria-valuetext', opisGustine(S.proba ?? S.gust));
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
      const g = S.proba ?? S.gust,
        [vidi, sve] = prebroj(g),
        nema = okruglo(sve - vidi);
      t = `${g < 4.5 ? 'Iz grada' : g < 6 ? 'Iz predgrađa ili sela' : 'Sa planine'} vidiš oko ${br(
        okruglo(vidi)
      )} zvezda. ${nema ? `Propuštaš oko ${br(nema)}.` : 'Ne propuštaš ništa.'}`;
    }
    if ($('propTekst').textContent !== t) $('propTekst').textContent = t;
    b.hidden = !f;
    b.textContent = n;
    b.onclick = f;
  }

  function propusteno() {
    otvori('propust');
    $('propG').value = S.proba = S.gust;
    racunaj(vreme());
    pisiPropust();
  }

  $('propG').oninput = e => {
    S.proba = +e.target.value;
    prljavo = true;
    propT ||= setTimeout(() => {
      propT = 0;
      pisiPropust();
    }, 250);
  };

  $('propMoje').onclick = () => {
    S.gust = S.proba;
    mem.set('gust', S.gust);
    zatvori();
    poruka('Sačuvano. Mapa sada pokazuje nebo kakvo imaš.');
  };

  $('propust').querySelector('.x').onclick = () => spusti($('propust'));
  $('gustProp').onclick = propusteno;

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

  function prozor(o, a, b, min) {
    let od = null,
      do_ = null,
      vrh = [-90];
    for (let t = +a; t <= +b; t += 6e5) {
      const [h, az] = altU(o, new Date(t));
      if (h > min) {
        od ??= new Date(t);
        do_ = new Date(t);
      }
      if (h > vrh[0]) vrh = [h, az, new Date(t)];
    }
    return od && { od, do_, vrh, odP: +od === +a, doK: +b - +do_ < 6e5 };
  }

  const kadSe = w =>
    (w.odP
      ? w.doK
        ? 'cele noći'
        : 'do ' + hm(w.do_)
      : 'od ' + hm(w.od) + (w.doK ? ' do zore' : ' do ' + hm(w.do_))) +
    `. Najbolje oko ${hm(w.vrh[2])}, ${gdeJe(w.vrh[1], w.vrh[0])}`;

  async function oblaci() {
    // prognoza oblačnosti po satu za okolinu mesta; važi sat vremena
    const mesto = `latitude=${S.mesto.la.toFixed(1)}&longitude=${S.mesto.lo.toFixed(1)}`,
      c = mem.get('oblaci');
    if (c?.mesto === mesto && Math.abs(Date.now() - c.kad) < 36e5) return c;
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?${mesto}&hourly=cloud_cover&forecast_days=3&timeformat=unixtime`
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
        m = { ime, k, zhr, max: new Date(t), noc: Math.abs(t - sr) < 432e5, broj: 0 };
      if (m.noc)
        for (let x = +a; x <= +b; x += 6e5) {
          const d = new Date(x);
          if (visinaSunca(d) < -12)
            tacke.push([
              d,
              (zhr * Math.sin(Math.max(0, altU(o, d)[0]) * R)) / r ** (6.5 - Math.min(6.5, S.gust)),
            ]);
        }
      for (const [d, n] of tacke) m.broj = Math.max(m.broj, n);
      for (const [d, n] of tacke)
        if (n >= m.broj * 0.75) {
          m.od ??= d;
          m.do_ = d;
        }
      return m;
    }
  }

  // ---------- događaji ----------
  // Događaji narednih godinu dana za izabrano mesto. Računa se u delovima, da mapa za to vreme ne stane.
  // t je trenutak koji mapa pokaže, a posle kraja se događaj više ne nudi.
  async function izracunajDogadjaje(sad) {
    const od = new Date(+sad - 864e5), // i ono što još traje
      do_ = +sad + 366 * 864e5,
      l = [];
    let p = performance.now();
    const predah = async () => {
      if (performance.now() - p < 12) return;
      await new Promise(r => setTimeout(r));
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
      if (m?.ime !== ime || !(m.broj >= 1)) continue;
      l.push({
        t: new Date((+m.od + +m.do_) / 2),
        kraj: m.do_,
        id: 's.' + k,
        ime: 'Meteori: ' + ime,
        tekst: `Kod tebe do oko ${Math.round(m.broj)} na sat, najbolje od ${hm(m.od)} do ${hm(m.do_)}.`,
      });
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

  let dogK = '',
    dogP = null;
  async function dogadjaji() {
    const sad = new Date(),
      k = [S.mesto.la, S.mesto.lo, S.gust, sad.toDateString()].join();
    if (k !== dogK) {
      dogK = k;
      dogP = izracunajDogadjaje(sad);
    }
    return (await dogP).filter(e => e.kraj > new Date());
  }

  // uvek u odnosu na pravi današnji dan, i kad mapa pokazuje drugo vreme
  function kadDogadjaj(t) {
    const dan = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5,
      n = dan(t) - dan(new Date());
    if (n === 0) return (t.getHours() >= 17 ? 'Večeras u ' : 'Danas u ') + hm(t);
    if (n === 1) return 'Sutra u ' + hm(t);
    const za = new Intl.RelativeTimeFormat('sr-Latn', { numeric: 'always' });
    return `${cap(dat(t))} u ${hm(t)}, ${
      n < 45 ? za.format(n, 'day') : za.format(Math.round(n / 30.4), 'month')
    }`;
  }

  const redDogadjaja = (e, i) =>
    `<button class="stav${e.t - Date.now() < 864e5 ? ' uskoro' : ''}" data-dog="${i}"><b>${esc(
      e.ime
    )}</b><span>${esc(kadDogadjaj(e.t))}. ${esc(e.tekst)}</span></button>`;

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
      h = `<p class="tih">Narednih godinu dana, za mesto: ${esc(
        S.mesto.ime
      )}. Dodirni događaj da vidiš nebo u tom trenutku.${tudjSat(new Date())}</p>`;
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
  const BOJE = ['Plavičasta', 'Plavobela', 'Bela', 'Žućkasta', 'Narandžasta', 'Crvenkasta'];

  // Šta gledati između a i b, od najlakšeg ka najtežem. Ocena „m“ je koliko je objekat sjajniji od granice neba.
  function preporuke(a, b) {
    const veceU11 = new Date(a).setHours(23, 0, 0, 0),
      ve = Math.min(+b, Math.max(+a + 144e5, veceU11)), // do kada traje veče, posle je „kasnije noćas“
      M = prozor(telo.Moon, a, b, 2),
      os = A.Illumination('Moon', a).phase_fraction,
      mesecina = t => (M && t >= M.od && t <= M.do_ ? os : 0),
      oko = [],
      kasnije = [],
      dvogled = [],
      tamnije = [];
    for (const k of ['Moon', 'Venus', 'Jupiter', 'Mars', 'Saturn', 'Mercury', 'Uranus', 'Neptune']) {
      const o = telo[k],
        rub = k === 'Venus' || k === 'Mercury',
        w =
          k === 'Moon'
            ? M
            : prozor(o, rub ? new Date(+a - 9e5) : a, rub ? new Date(+b + 9e5) : b, k === 'Mercury' ? 3 : 8);
      if (!w) continue;
      const x = {
        o,
        m: granicaNeba(w.vrh[0], 0) - o.mag + 1.5,
        tekst: `${
          k === 'Moon' ? `${cap(faza(a))}, osvetljeno ${Math.round(os * 100)}%` : KATALOG[k].trag
        }. ${cap(kadSe(w))}`,
      };
      (w.od > ve ? kasnije : k === 'Uranus' || k === 'Neptune' ? dvogled : oko).push(x);
    }
    if (N) {
      const mreza = [];
      for (let t = +a; t <= ve; t += 12e5) {
        const d = new Date(t);
        mreza.push([d, A.Rotation_EQJ_HOR(d, posm).rot, mesecina(d)]);
      }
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
        dodajOko = (o, mag, min, bonus, trag) => {
          const n = najbolje(o, min);
          if (!n || n[0] - mag < 0.3) return false;
          oko.push({
            o,
            m: n[0] - mag + bonus,
            tekst: `${trag}. Najbolje oko ${hm(n[3])}, ${gdeJe(n[2], n[1])}`,
          });
          return true;
        };
      for (const k of ZA_VECERAS) {
        // sazvežđe se prepozna kad se vide četiri najsjajnije zvezde; lako se nađe, zato ima prednost nad jednom zvezdom
        const m = zv
          .filter(o => o.k === k)
          .map(o => o.mag)
          .sort((x, y) => x - y);
        dodajOko(poId['s.' + k], m[Math.min(3, m.length - 1)], 25, 1.5, KATALOG['s.' + k].trag);
      }
      const ima = new Set();
      for (const o of zv)
        if (o.mag < 1.4 && !ima.has(o.k) && dodajOko(o, o.mag, 15, -1.5, BOJE[o.boja] + ' zvezda'))
          ima.add(o.k);
      const vlasici = dodajOko(poId.M45, 2.4, 20, 1, 'Mala gusta grupa zvezda, kao sitna kola');
      const d = O.filter(o => o.vrsta === 'duboko' && !(vlasici && o.id === 'M45'))
        .map(o => [o, najbolje(o, 20)])
        .filter(x => x[1])
        .sort((x, y) => x[0].tamno - y[0].tamno || x[0].mag - y[0].mag);
      for (const [o, n] of d)
        (o.tamno <= S.gust ? dvogled : tamnije).push({
          o,
          tekst: `${KATALOG[o.id].tip}. Najbolje oko ${hm(n[3])}, ${gdeJe(n[2], n[1])}`,
        });
    }
    oko.sort((x, y) => y.m - x.m);
    const k = Math.min(6, oko.filter(x => x.m > 2).length);
    return {
      lakse: oko.slice(0, k),
      teze: oko.slice(k, k + 6),
      dvogled: dvogled.slice(0, 6),
      tamnije: tamnije.slice(0, 5),
      kasnije,
      mesec: !M
        ? 'Mesec se noćas ne vidi, pa je nebo tamnije.'
        : M.od > ve
        ? `Mesec izlazi tek oko ${hm(M.od)}, do tada je nebo tamnije.`
        : os < 0.25
        ? 'Mesec je tanak i skoro ne smeta.'
        : M.do_ - a < 72e5
        ? `Mesec zalazi oko ${hm(M.do_)}, posle toga je nebo tamnije.`
        : `Mesec je osvetljen ${Math.round(os * 100)}%, pa se slabije zvezde teže vide.`,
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
      ? 'Noć za Mesec, planete i sjajne zvezde'
      : nebo
      ? 'Odlična noć za posmatranje'
      : 'Tamna noć, ako bude vedro';

  function veceras() {
    const el = $('veceras'),
      nn = noc(),
      dog =
        '<h3>Sledeći događaj</h3><div id="sledeci"><p class="tih">Računam događaje...</p></div><div class="redd"><button class="dug" data-svi>Svi događaji</button></div>';
    const veziSledeci = () => {
      el.querySelector('[data-svi]').onclick = sviDogadjaji;
      const red = $('sledeci');
      dogadjaji().then(l => {
        red.innerHTML = l.length
          ? redDogadjaja(l[0], 0)
          : '<p class="tih">Narednih godinu dana nema većih događaja.</p>';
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
      mm = a > sad ? `Dovoljno mračno od ${hm(a)} do ${hm(b)}` : `Mračno je do ${hm(b)}`,
      p = preporuke(a, b),
      red = x => stavka(x.o.id, x.o.ime, x.tekst),
      deo = (naslov, tekst, l) =>
        l.length ? `<h3>${naslov}</h3><p class="tih">${tekst}</p>${l.map(red).join('')}` : '';

    const pl = prelazi().filter(p => p.od.t < +b),
      sl = prelazi()[0],
      stanica =
        '<h3>Svemirska stanica</h3>' +
        (pl.length
          ? pl.map(p => stavka('mss', 'Prelazi ' + kad(new Date(p.od.t)), opisPrelaza(p))).join('')
          : sl
          ? stavka('mss', 'Noćas ne prelazi', 'sledeći put ' + kad(new Date(sl.od.t)))
          : `<p class="tih">${bezPutanje() || 'Narednih dana nema prelaza koji se lepo vide.'}</p>`);
    const mt = meteori(a, b),
      roj = mt
        ? '<h3>Meteori</h3>' +
          stavka(
            's.' + mt.k,
            mt.ime,
            `najviše ih je ${mt.max.getDate()}. ${MES[mt.max.getMonth()]} oko ${hm(mt.max)}, ${
              !mt.noc
                ? `do ${mt.zhr} na sat pod savršenim nebom`
                : mt.broj < 1
                ? 'ali kod tebe ih se skoro ne vidi'
                : `kod tebe do oko ${
                    mt.broj < 20 ? Math.round(mt.broj) : Math.round(mt.broj / 5) * 5
                  } na sat. Najbolje od ${hm(mt.od)} do ${hm(mt.do_)}`
            }${p.smeta ? '. Ove noći smeta Mesec, pa ih je manje' : ''}`
          )
        : '';
    const mesta = [
      [4, 'Grad'],
      [5.5, 'Selo'],
      [6.5, 'Planina'],
    ];
    el.innerHTML = `<div class="noc"><h3 id="ocena">${ocenaNoci(
      '',
      p.smeta
    )}</h3><p id="oblaci" hidden></p><p class="tih">${esc(S.mesto.ime)}, ${esc(dat(a))}. ${mm}.${tudjSat(
      a
    )}</p><p class="tih">${
      p.mesec
    }</p><p class="tih izvor" id="oblI">Oblaci: čekam prognozu sa interneta.</p></div>
      <p style="margin-top: 16px">Odakle gledaš?</p><div class="izbor" role="group" aria-label="Odakle gledaš">${mesta
        .map(
          ([g, ime]) =>
            `<button class="dug" data-g="${g}" aria-pressed="${
              opisGustine(g) === opisGustine(S.gust)
            }">${ime}</button>`
        )
        .join('')}</div>${
      deo('Počni od ovoga', 'Najlakše je na vrhu. Ne treba ti ništa osim očiju.', p.lakse) +
      (pl.length ? stanica : '') +
      (mt?.noc ? roj : '') +
      deo('Uz malo traženja', 'Skloni se od svetla i sačekaj desetak minuta da se oči naviknu.', p.teze) +
      (p.dvogled.length || p.tamnije.length
        ? (deo('Za dvogled', 'Dovoljan je i najobičniji dvogled.', p.dvogled) || '<h3>Za dvogled</h3>') +
          (p.tamnije.length
            ? `<p class="tih">Za tamnije nebo: ${esc(p.tamnije.map(x => x.o.ime).join(', '))}.</p>`
            : '')
        : '') +
      '<div class="redd"><button class="dug" data-prop>Šta propuštam</button><button class="dug" data-dnev>Moj dnevnik</button></div>' +
      deo('Kasnije noćas', 'Za one koji ostaju budni ili ustaju pre zore.', p.kasnije) +
      dog +
      (pl.length ? '' : stanica) +
      (mt && !mt.noc ? roj : '')
    }<p class="tih izvor">Položaje, sate i sjaj računa telefon, i bez interneta. Sa interneta stižu samo oblaci i putanja stanice. Koliko je svetla oko tebe telefon ne zna, zato biraš odakle gledaš.</p>`;
    vezi(el);
    const pn = $('oblaci'),
      iz = $('oblI');
    oblaci()
      .then(c => {
        pn.textContent = oNebu(c.sati, a, b);
        pn.hidden = !pn.textContent;
        $('ocena').textContent = ocenaNoci(pn.textContent, p.smeta);
        iz.textContent = pn.hidden
          ? 'Oblaci: prognoza postoji samo za naredna dva dana.'
          : `Oblaci: sa interneta, osveženo u ${hm(new Date(c.kad))}.`;
      })
      .catch(() => (iz.textContent = 'Oblaci: nema interneta, pa prognoza nije poznata.'));
    el.querySelector('[data-prop]').onclick = propusteno;
    el.querySelector('[data-dnev]').onclick = () => window.__dnevnik.otvori();
    el.querySelectorAll('[data-g]').forEach(
      b =>
        (b.onclick = () => {
          S.gust = +b.dataset.g;
          mem.set('gust', S.gust);
          veceras();
        })
    );
    veziSledeci();
  }

  // ---------- podešavanja ----------
  function pisiTle() {
    const s = sat ? starost(Date.now()) : 99,
      n = Math.round(s);
    $('tleSad').textContent = `Podaci o putanji su stari ${
      s < 1 ? 'manje od jednog dana' : br(n) + (n % 10 === 1 && n % 100 !== 11 ? ' dan' : ' dana')
    }. ${s > 10 ? 'Vreme prelaza može da odstupi, osveži ih.' : 'Dovoljno su sveži.'}`;
  }

  function pisiPod() {
    $('lokSad').textContent = `${S.mesto.ime} (${br(Math.abs(S.mesto.la), 2)}° ${
      S.mesto.la < 0 ? 'j' : 's'
    }. š., ${br(Math.abs(S.mesto.lo), 2)}° ${
      S.mesto.lo < 0 ? 'z' : 'i'
    }. d.). Sva vremena su po satu telefona.`;
    $('gust').value = S.gust;
    gustina();
    pisiTle();
    gradovi();
  }

  const opisGustine = g =>
    g < 4.5
      ? 'Kao iz grada, samo sjajnije zvezde.'
      : g < 6
      ? 'Kao iz predgrađa ili sela.'
      : 'Kao sa planine, sve što oko može da vidi.';

  function gustina() {
    const t = ($('gustT').textContent = opisGustine(S.gust));
    $('gust').setAttribute('aria-valuetext', t);
  }

  $('gust').oninput = e => {
    S.gust = +e.target.value;
    mem.set('gust', S.gust);
    gustina();
    prljavo = true;
  };

  function mesto(ime, la, lo) {
    S.mesto = { ime, la, lo };
    mem.set('mesto', S.mesto);
    novoMesto();
    prelaziK = '';
    postaviVreme(S.pomak ? vreme() : null);
    if (!$('lJos').hidden) pisiPod();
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

  function gps() {
    const pre = S.mesto; // ako se mesto u međuvremenu izabere ručno, zakasneo odgovor se zanemaruje
    const lose = () =>
      S.mesto === pre &&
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
    if (!navigator.geolocation) return lose();
    navigator.geolocation.getCurrentPosition(
      p => {
        if (S.mesto !== pre) return;
        const { latitude: la, longitude: lo } = p.coords,
          c = GRADOVI.map(c => [c, Math.hypot(c[1] - la, (c[2] - lo) * Math.cos(la * R))]).sort(
            (x, y) => x[1] - y[1]
          )[0];
        mesto(c[1] < 0.15 ? c[0][0] : 'Moja lokacija', la, lo);
        zatvori();
        poruka('Nebo je sada tačno za tvoju lokaciju.');
      },
      lose,
      { timeout: 12000, maximumAge: 6e5 }
    );
  }

  $('gps').onclick = gps;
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
    prljavo = true;
    poruka(S.linije ? 'Linije i imena su uključeni.' : 'Linije i imena su sklonjeni.');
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

  function poruka(t, dug = [], drzi) {
    skloniPoruku();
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
    clearTimeout(porT);
    if (!drzi) porT = setTimeout(() => (el.hidden = true), dug.length ? 12000 : 5000);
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
        true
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
      true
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

  $('prati').onclick = () => {
    zatvori();
    S.prati ? iskljuciPracenje() : ukljuciPracenje();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !S.prati) return;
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
    $('merenja').textContent = S.mere ? 'Sakrij merenja' : 'Prikaži merenja';
    $('merenja').setAttribute('aria-pressed', S.mere);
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
        if (!pokret) throw 0;
        S.kam = true;
        zatvori();
        if (S.pomak) postaviVreme(null);
        ugaoKamere();
        proveriKameru();
      } catch {
        v.srcObject?.getTracks().forEach(t => t.stop());
        v.srcObject = null;
        v.hidden = true;
        if (pokret) {
          zatvori();
          poruka('Kamera ovde nije dostupna ili nije dozvoljena.');
        }
      }
    d.disabled = false;
    d.textContent = S.kam ? 'Isključi kameru' : 'Uključi kameru';
    d.setAttribute('aria-pressed', S.kam);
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

  // ---------- početak ----------
  document.addEventListener('touchstart', () => {}, { passive: true }); // bez ovoga iPhone ne prikazuje :active
  $('linije').setAttribute('aria-pressed', S.linije);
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
    })
    .catch(() =>
      poruka(
        'Zvezde nisu učitane. Proveri internet i osveži stranicu.',
        [['Osveži', () => location.reload()]],
        true
      )
    );
  document.fonts?.ready.then(() => (prljavo = true));
  if (!mem.get('mesto'))
    poruka(
      `Ovo je nebo iznad grada ${S.mesto.ime}. Gde si ti?`,
      [
        ['Moja lokacija', gps],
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
    podnaslov,
    otvori,
    mirno,
    meko,
    iskljuciPracenje,
    zatvori,
    osvezi: () => (prljavo = true),
    S,
    poId,
    telo,
    mss,
    stanicaKm,
    prelazi,
    vreme,
    daljina,
    postaviVreme,
    izaberi,
    oNebu,
    prozor,
    altU,
    kad,
    azimut: o => azOd(horOd(o)),
    ugaoDo: o => Math.acos(Math.max(-1, Math.min(1, dot(horOd(o), P.f)))) / R, // od sredine ekrana, u stepenima
    cekaKompas: () => !!cekaj,
    ukljuciPracenje,
    preporuke,
    noc,
    izracunajDogadjaje,
  };
}
