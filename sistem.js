// Živi Sunčev sistem (od 1.32): pravi položaji, daljine i veličine, od Vojadžera do satelita planeta.
// Dužine su u AJ, u ekliptičkom sistemu J2000 (z ka severu). Projekcija je paralelna, pa razmera važi na celom ekranu.
{
  const A = Astronomy,
    X = window.__nebo,
    D = window.__deca,
    pi = Math.PI,
    R = pi / 180,
    AJ = 149597870.7,
    GM = 0.01720209895 ** 2, // Sunce, AJ³ po danu na kvadrat
    GMP = { zemlja: 403503.2, jupiter: 126712764 }, // km³ po sekundi na kvadrat, sa satelitima
    BRZ = AJ / 86400; // AJ po danu u km/s
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    puta = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    zbir = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    mnozi = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    duz = a => Math.hypot(a[0], a[1], a[2]),
    norm = a => mnozi(a, 1 / duz(a)),
    ogr = (x, a, b) => Math.max(a, Math.min(b, x)),
    glatko = x => x * x * (3 - 2 * x),
    // v okrenut oko jedinične ose p za ugao u
    okreni = (v, p, u) =>
      zbir(zbir(mnozi(v, Math.cos(u)), puta(p, v), Math.sin(u)), p, dot(p, v) * (1 - Math.cos(u)));
  const ZAPIS = [0, 1, 2, 3, 4].map(n => new Intl.NumberFormat('sr-Latn-RS', { maximumFractionDigits: n })), // jednom, jer je pravljenje sporo
    br = (x, n = 0) => ZAPIS[n].format(x);

  // ---------- putanje ----------
  const CE = Math.cos(23.4392911 * R),
    SE = Math.sin(23.4392911 * R),
    ekl = (x, y, z) => [x, y * CE + z * SE, z * CE - y * SE]; // iz ekvatorskog u ekliptički sistem

  // P ka najbližoj tački, Q napred po putanji
  function putanja({ a, q, e, i, om, w }) {
    const [ci, si, co, so, cw, sw] = [i, om, w].flatMap(x => [Math.cos(x * R), Math.sin(x * R)]);
    return {
      a: a ?? q / (1 - e),
      e,
      P: [co * cw - so * sw * ci, so * cw + co * sw * ci, sw * si],
      Q: [-co * sw - so * cw * ci, -so * sw + co * cw * ci, cw * si],
    };
  }

  // trenutna putanja iz položaja i brzine
  function putanjaIz(r, v, gm) {
    const h = puta(r, v),
      d = duz(r),
      z = zbir(mnozi(puta(v, h), 1 / gm), r, -1 / d),
      e = duz(z),
      a = 1 / (2 / d - dot(v, v) / gm),
      P = e > 1e-7 ? mnozi(z, 1 / e) : mnozi(r, 1 / d),
      Q = puta(norm(h), P);
    return { a, e, P, Q, E: Math.atan2(dot(r, Q) / Math.sqrt(1 - e * e), dot(r, P) + a * e) };
  }

  // Keplerova jednačina; kod hiperbole je E hiperbolička anomalija
  function anomalija(e, M) {
    if (e < 1) {
      M = M - 2 * pi * Math.round(M / (2 * pi));
      let E = e > 0.8 ? pi * Math.sign(M) : M + e * Math.sin(M);
      for (let i = 0; i < 30; i++) {
        const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        E -= d;
        if (Math.abs(d) < 1e-12) break;
      }
      return E;
    }
    let E = Math.asinh(M / e);
    for (let i = 0; i < 60; i++) {
      const d = (e * Math.sinh(E) - E - M) / (e * Math.cosh(E) - 1);
      E -= ogr(d, -1, 1);
      if (Math.abs(d) < 1e-12) break;
    }
    return E;
  }

  function naPutanji({ a, e, P, Q }, E) {
    const x = e < 1 ? a * (Math.cos(E) - e) : a * (Math.cosh(E) - e),
      y = e < 1 ? a * Math.sqrt(1 - e * e) * Math.sin(E) : -a * Math.sqrt(e * e - 1) * Math.sinh(E);
    return [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y];
  }

  // Tačke putanje su gušće što su bliže telu, pa linija prolazi tačno kroz njega i pri najvećem zumu.
  const TAC = 170;
  function tackePutanje(o) {
    const l = [],
      kraj = o.e < 1 ? 0 : Math.acosh((450 / -o.a + 1) / o.e),
      pre = o.e < 1 ? pi : Math.max(0, kraj + o.E),
      posle = o.e < 1 ? pi : Math.max(0, kraj - o.E);
    for (let j = -TAC; j <= TAC; j++)
      l.push(naPutanji(o, o.E + (j < 0 ? -pre : posle) * Math.abs(j / TAC) ** 3.5));
    return l;
  }

  // ---------- tela ----------
  const T = {};
  for (const [k, ime, vrsta, km, boja, oko, opis, izgled] of SISTEM)
    T[k] = {
      k,
      ime,
      vrsta,
      km,
      r: km / AJ,
      boja,
      oko,
      opis,
      izgled,
      p: [0, 0, 0],
    };
  for (const t of Object.values(T)) t.oko = T[t.oko] || null; // Haron je na spisku pre Plutona
  const SVA = Object.values(T),
    TELO = {
      sunce: 'Sun',
      merkur: 'Mercury',
      venera: 'Venus',
      zemlja: 'Earth',
      mars: 'Mars',
      jupiter: 'Jupiter',
      saturn: 'Saturn',
      uran: 'Uranus',
      neptun: 'Neptune',
      pluton: 'Pluto',
      mesec: 'Moon',
    },
    PLANETE = Object.keys(TELO).slice(1, 10),
    GALILEJ = { io: 'io', evropa: 'europa', ganimed: 'ganymede', kalisto: 'callisto' },
    lopta = t => t.k in TELO || !!t.izgled; // da li izbliza ima izgled, inače ostaje tačka
  let B = null, // sistem.json
    rojevi = [];

  let stize = null;
  const ucitaj = () =>
    (stize ??= fetch('sistem.json')
      .then(r => {
        if (!r.ok) throw Error(r.status);
        return r.json();
      })
      .then(j => {
        for (const [k, s] of Object.entries(j.sateliti)) {
          const o = putanja({ ...s, a: s.a / AJ });
          T[k].o = { ...o, m: s.m * R, n: s.n * R, P0: o.P, Q0: o.Q, osa: s.osa, brzOse: s.brzOse * R };
        }
        for (const [k, s] of Object.entries(j.tela)) {
          T[k].putanje = [{ od: -Infinity, ...s }, ...(s.kasnije || [])].map(s => {
            const o = putanja(s);
            return { ...o, od: s.od, tp: s.tp, n: Math.sqrt(GM / Math.abs(o.a) ** 3) };
          });
        }
        rojevi = [
          ['#b9ab98', j.pojas],
          ['#c79a78', j.trojanci],
          ['#8fa6c9', j.kajper],
        ].map(([boja, l]) => {
          const n = l.length / 6,
            put = [];
          for (let i = 0; i < n; i++) {
            const [a, e, ...u] = l.slice(i * 6, i * 6 + 6),
              o = putanja({ a: a / 1e3, e: e / 1e3, i: u[0] / 10, om: u[1] / 10, w: u[2] / 10 });
            put.push({ ...o, m: (u[3] / 10) * R, n: Math.sqrt(GM / o.a ** 3) });
          }
          return { boja, put, p: new Float32Array(n * 3) };
        });
        B = j;
      })
      .catch(e => {
        stize = null; // sledeće otvaranje pokušava ponovo
        throw e;
      }));

  // položaji svih tela za trenutak t (ms)
  function izracunaj(t) {
    const datum = new Date(t),
      dan = t / 864e5 + 2440587.5 + 69.2 / 86400 - B.epoha;
    for (const k of PLANETE) {
      const s = A.HelioState(TELO[k], datum),
        v = ekl(s.vx, s.vy, s.vz);
      T[k].p = ekl(s.x, s.y, s.z);
      T[k].o = putanjaIz(T[k].p, v, GM);
    }
    const uKm = 86400 ** 2 / AJ ** 3,
      oko = (k, s, gm) => {
        T[k].rel = ekl(s.x, s.y, s.z);
        const o = (T[k].o = putanjaIz(T[k].rel, ekl(s.vx, s.vy, s.vz), gm * uKm));
        o.ug = Math.sqrt((gm * uKm) / o.a ** 3);
      };
    oko('mesec', A.GeoMoonState(datum), GMP.zemlja);
    const jm = A.JupiterMoons(datum);
    for (const k in GALILEJ) oko(k, jm[GALILEJ[k]], GMP.jupiter);
    const st = X.stanicaKm(datum);
    T.stanica.rel = null;
    if (st) {
      const v = A.RotateVector(
        A.Rotation_EQD_EQJ(datum),
        new A.Vector(st.x / AJ, st.y / AJ, st.z / AJ, A.MakeTime(datum))
      );
      T.stanica.rel = ekl(v.x, v.y, v.z);
    }
    for (const t of SVA) {
      if (t.putanje) t.o = t.putanje.findLast(o => dan >= o.od);
      const o = t.o;
      if (o?.osa) {
        // ravan putanje se polako zaokreće oko ose planete
        o.P = okreni(o.P0, o.osa, o.brzOse * dan);
        o.Q = okreni(o.Q0, o.osa, o.brzOse * dan);
      }
      if (o?.n) {
        o.E = anomalija(o.e, t.oko ? o.m + o.n * dan : o.n * (dan - o.tp));
        t[t.oko ? 'rel' : 'p'] = naPutanji(o, o.E);
      }
    }
    for (const t of SVA) if (t.oko) t.p = t.rel ? zbir(t.oko.p, t.rel) : t.oko.p;
    if (Math.abs(dan - (izracunaj.roj ?? 1e9)) > 0.05) {
      izracunaj.roj = dan;
      for (const r of rojevi)
        r.put.forEach((o, i) => r.p.set(naPutanji(o, anomalija(o.e, o.m + o.n * dan)), i * 3));
    }
  }

  // ---------- tekst ----------
  const kilometri = d => {
    const km = d * AJ;
    if (km < 1e6) return br(km < 1e4 ? Math.round(km) : Math.round(km / 100) * 100) + ' km';
    if (km < 1e9) return br(km / 1e6, km < 1e7 ? 1 : 0) + ' mil. km';
    return br(km / 1e9, 2) + ' mlrd. km';
  };
  const svetlost = d => {
    const s = d * 499.004784;
    if (s < 1) return br(s * 1000) + ' ms';
    if (s < 60) return br(s, 1) + ' s';
    const m = Math.round(s / 60);
    return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  };
  const trajanje = dana => {
    if (dana < 2) return br(dana * 24, 1) + ' h';
    if (dana < 1000) return br(dana, dana < 100 ? 1 : 0) + ' dana';
    const g = dana / 365.25;
    return (g > 1000 ? 'oko ' + br(Math.round(g / 100) * 100) : br(g, g < 100 ? 1 : 0)) + ' god.';
  };

  // srednje trajanje kruga u danima; trenutna putanja planete ili Meseca daje malo drugačiji broj
  const KRUG = { mesec: 27.3217, io: 1.7691, evropa: 3.5512, ganimed: 7.1546, kalisto: 16.689 },
    krug = t => KRUG[t.k] || (PLANETE.includes(t.k) && A.PlanetOrbitalPeriod(TELO[t.k]));

  const GEN = {
    zemlja: 'Zemlje',
    mars: 'Marsa',
    jupiter: 'Jupitera',
    saturn: 'Saturna',
    uran: 'Urana',
    neptun: 'Neptuna',
    pluton: 'Plutona',
  };

  // red koji se uvek vidi, u dva dela da se na uskom ekranu prelomi između njih
  function glavno(t) {
    if (t.oko && !t.rel) return ['Položaj je poznat samo mesec dana unapred', '']; // stanica
    if (t === T.stanica) return [kilometri(duz(t.rel) - t.oko.r) + ' iznad tla', ''];
    const d = duz(t === T.zemlja ? t.p : zbir(t.p, T.zemlja.p, -1));
    return [`${kilometri(d)} od ${t === T.zemlja ? 'Sunca' : 'nas'},`, 'svetlost stiže za ' + svetlost(d)];
  }

  // Kad je kometa najbliže Suncu: naredni prolazak posle prikazanog datuma, a za one koje se ne vraćaju jedini.
  // Planete svaki krug malo promene, pa je mesec pouzdan samo za prolazak iz podataka.
  function najblizeSuncu({ tp, n, e }, t) {
    const krug = (2 * pi) / n,
      dan = t / DAN + 2440587.5 - B.epoha,
      k = e < 1 && krug < 200 * 365 ? Math.max(0, Math.ceil((dan - tp) / krug)) : 0,
      d = new Date((B.epoha + tp + k * krug - 2440587.5) * DAN);
    if (k) return `oko ${d.getFullYear()}.`;
    return `${d.toLocaleDateString('sr-Latn-RS', { month: 'long' })} ${d.getFullYear()}.`;
  }

  // ostali podaci, uz „Više“; vreme je ono koje je izabrano prstenom
  function podaci(t, vreme) {
    if (t.oko && !t.rel) return [];
    const l = [];
    if (t.oko && t.oko !== T.zemlja) l.push(['Od ' + GEN[t.oko.k], kilometri(duz(t.rel))]);
    else if (!t.oko && t !== T.sunce) l.push(['Od Sunca', br(duz(t.p), 2) + ' AJ']);
    if (t.o) {
      const { a } = t.o,
        gm = t.o.n ? t.o.n ** 2 * Math.abs(a) ** 3 : t.oko ? (GMP[t.oko.k] * 86400 ** 2) / AJ ** 3 : GM;
      l.push(['Brzina', br(Math.sqrt(gm * (2 / duz(t.oko ? t.rel : t.p) - 1 / a)) * BRZ, 1) + ' km/s']);
      if (a > 0 && a < 2000) l.push(['Jedan krug', trajanje(krug(t) || (2 * pi) / Math.sqrt(gm / a ** 3))]);
    }
    if (t.vrsta === 'kometa') l.push(['Najbliže Suncu', najblizeSuncu(t.o, vreme)]);
    if (t.km)
      l.push(['Prečnik', (t.vrsta === 'kometa' ? 'oko ' : '') + br(2 * t.km, t.km < 1 ? 2 : 0) + ' km']);
    return l;
  }

  // ---------- prikaz ----------
  const RAST = 'cubic-bezier(.24,.86,.22,1)',
    PANEL = 260, // ms, promena visine panela
    PODLOGA = '#0a0d13',
    GRUPE = ['Planete', 'Sateliti', 'Mala tela', 'Letelice'];

  // Putanja je tanka bela linija, a iza tela je svetao trag u njegovoj boji koji se gubi, pa se vidi kuda ide.
  function staza(g, l, boja, jaka, Dp, W, H) {
    const m = 40 * Dp,
      deo = (od, do_, al) => {
        g.globalAlpha = al;
        g.beginPath();
        let spojen = false;
        for (let i = od; i < do_; i++) {
          const s = seci(l[i], l[i + 1], -m, -m, W + m, H + m);
          if (!s) {
            spojen = false;
            continue;
          }
          if (!spojen || s[4]) g.moveTo(s[0], s[1]);
          g.lineTo(s[2], s[3]);
          spojen = !s[5];
        }
        g.stroke();
      };
    g.lineWidth = Dp * (jaka ? 1.8 : 1.15);
    g.strokeStyle = '#fff';
    deo(0, 2 * TAC, jaka ? 0.3 : 0.14);
    g.strokeStyle = boja;
    g.lineWidth = Dp * (jaka ? 2.4 : 1.7);
    // tačke su gušće uz telo: poslednja trećina je oko petine kruga
    const OD = Math.round(TAC * 0.3),
      N = 10;
    for (let s = 0; s < N; s++)
      deo(OD + Math.round(((TAC - OD) * s) / N), OD + Math.round(((TAC - OD) * (s + 1)) / N), (jaka ? 0.95 : 0.75) * ((s + 1) / N) ** 1.5);
    g.globalAlpha = 1;
  }

  const POZ = { psi: -0.6, nagib: 0.8 }; // ostaje zapamćeno dok je aplikacija otvorena
  const DAN = 864e5,
    POCETAK = Date.UTC(2025, 0, 1), // ranije putanje letelica ne važe
    KRAJ = Date.UTC(2100, 0, 1),
    MES = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];

  // „za 3 meseca“, „pre 2 godine“
  const mn = (n, a, b, c) =>
    n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
  const razmak = dana => {
    const a = Math.abs(dana);
    return (
      (dana > 0 ? 'za ' : 'pre ') +
      (a < 45
        ? mn(a, 'dan', 'dana', 'dana')
        : a < 700
        ? mn(Math.round(a / 30.4), 'mesec', 'meseca', 'meseci')
        : mn(Math.round(a / 365.25), 'godinu', 'godine', 'godina'))
    );
  };

  // crtice na prstenu: prvi u mesecu, i svaki peti dan
  function crticeDatuma(od, do_) {
    const l = [{ v: Date.now() / DAN, t: -1, z: true }]; // danas
    const d = new Date(od * DAN);
    d.setHours(0, 0, 0, 0);
    for (; d <= do_ * DAN; d.setDate(d.getDate() + 1)) {
      const n = d.getDate(),
        m = d.getMonth();
      if (n === 1) l.push({ v: d / DAN, t: 2, l: m ? MES[m] : String(d.getFullYear()) });
      else if (n % 5 === 1 && n < 30) l.push({ v: d / DAN, t: n === 16 ? 1 : 0 });
    }
    return l;
  }

  // sličice su u t-tela-2.webp, pet u redu
  const SLICICE =
      'sunce merkur venera zemlja mars jupiter saturn uran neptun mesec fobos dejmos io evropa ganimed kalisto mimas enkelad tetida diona reja titan japet'.split(
        ' '
      ),
    ZNAK = {
      kometa:
        '<svg viewBox="0 0 44 44"><path d="M11 33L39 5 17 38z" fill="#bfeaff" opacity=".28"/><path d="M12 33L29 9 16 37z" fill="#bfeaff" opacity=".5"/><circle cx="13.500" cy="34" r="4.600" fill="#eefaff"/></svg>',
      letelica:
        '<svg viewBox="0 0 44 44" fill="none" stroke="#ffe08a" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><path d="M17 27l-5-5 10-10 5 5M12 22c-4 6 4 14 10 10M27 17l10-6M22 32l4 5M30 24l5 2"/><circle cx="22" cy="22" r="3.200" fill="#ffe08a"/></svg>',
      sve: '<svg viewBox="0 0 44 44" fill="none" stroke="#fff"><circle cx="22" cy="22" r="4.500" fill="#ffd76a" stroke="none"/><ellipse cx="22" cy="22" rx="11" ry="6" stroke-opacity=".7" stroke-width="1.600"/><ellipse cx="22" cy="22" rx="20" ry="12" stroke-opacity=".4" stroke-width="1.600"/></svg>',
    };
  const znak = t => {
    const i = SLICICE.indexOf(t.k);
    return i >= 0
      ? `<i class="te" style="background-image:url(t-tela-2.webp);background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 25}%"></i>`
      : ZNAK[t.vrsta]
      ? `<i class="te">${ZNAK[t.vrsta]}</i>`
      : `<i class="te kug${t.vrsta === 'asteroid' ? ' sit' : ''}" style="--k:${t.boja}"></i>`;
  };

  // vreme koje je na mapi neba, u granicama prstena; sistem uvek kreće od njega
  const pomakNeba = () =>
    Math.abs(X.S.pomak) < 3e4 ? 0 : ogr(Date.now() + X.S.pomak, POCETAK, KRAJ) - Date.now();

  // mesto: telo i približenje na koje se vraća sa neba.
  // Kartica sa početne strane preraste u ceo ekran: stara strana ostaje ispod dok traje prelaz.
  function otvori(mesto) {
    const el = document.getElementById('deca'),
      stara = !X.mirno && el.querySelector('.dstr:has(.dpc)'),
      kar = stara && el.querySelector('[data-k=u]').getBoundingClientRect(),
      skrol = stara && stara.scrollTop;
    D.okvir(
      `<div class="dsis"><canvas tabindex="0" role="application" aria-label="Sunčev sistem. Prevuci da okreneš, raširi prste ili pritisni plus i minus da približiš. Tela su i na spisku."></canvas>
      <button class="svreme" aria-expanded="false"><i class="staklo"></i><b><span></span><span></span><span></span></b><small></small>${D.ik('M7 10l5 5 5-5')}</button>
      <div class="srazm"><small hidden>Površina je ilustracija</small><span aria-hidden="true"></span><i></i></div>
      <div class="szum"><button data-plus aria-label="Približi"><i class="staklo"></i>${D.ik(
        'M12 5v14M5 12h14'
      )}</button><button data-minus aria-label="Udalji"><i class="staklo"></i>${D.ik('M5 12h14')}</button></div>
      <button class="sdanas ne" data-danas><i class="staklo"></i><span>Danas</span></button>
      <div class="sdole"><i class="staklo"></i>
        <div class="srn"><div><h2>Sunčev sistem</h2><em></em></div><button data-sve>${D.ik('M4 6h16M4 12h16M4 18h10')}Spisak</button></div>
        <div class="stel"><div class="sred"><span></span><span></span></div><p></p><dl></dl><div class="sdug"></div></div>
        <div class="prs" data-dan role="slider" tabindex="0" aria-label="Datum" hidden></div>
      </div>
      <div class="ssve" role="dialog" aria-label="Spisak tela" hidden>
        <div class="stra"><i class="staklo"></i><div>${D.ik(
          'M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 1 0 0-13M16 16l4.500 4.500'
        )}<input type="text" name="search-telo" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Traži telo" aria-label="Traži telo"><button data-zsve aria-label="Zatvori spisak">${D.ik(
          'M5 9l7 7 7-7'
        )}</button></div>
          <div class="izbor" role="group" aria-label="Vrsta tela" style="--i:0"><span class="ozn"></span>${GRUPE.map(
            g => `<button class="dug">${g}</button>`
          ).join('')}</div></div>
        <div class="slista"></div>
      </div></div>`,
      () => (sve.hidden ? nazad() : zatvoriSpisak())
    );
    const q = s => document.querySelector('#deca ' + s),
      dsis = q('.dsis'),
      c = q('canvas'),
      g = c.getContext('2d'),
      sve = q('.ssve'),
      info = q('.sdole'),
      opis = q('.sdole p'),
      datum = q('.svreme'),
      prsD = q('[data-dan]'),
      lista = q('.slista'),
      polje_ = q('.stra input'),
      izbor = q('.ssve .izbor');
    let telo = null, // izabrano telo; null je ceo sistem
      vise = false, // opis i ostali podaci o telu su otvoreni
      sredina = T.sunce, // oko čega se okreće pogled
      Rv = 0.04, // pola vidljive širine, u AJ
      put = null, // let do drugog tela
      uvod = null, // pomeraj Sunca od kartice do sredine ekrana, dok kartica raste
      zamah = [0, 0],
      pomak = pomakNeba(), // razlika od pravog vremena, ms
      prePomak = pomak,
      preT = 0,
      brzina = 0, // koliko puta vreme sada teče brže od pravog, dok ga vodi prsten
      povratak = null,
      prljavo = true,
      zadnjiCrtez = 0,
      zadnjiRacun = 0,
      zadnjiTekst = 0,
      Dp = 1,
      polje = [0, 0, 1], // sredina slobodnog dela platna i pola njegove manje strane
      klizi = null, // polje ide ka novoj sredini, jer je panel promenio visinu
      pogoci = [],
      zaklonjeno = [], // mesta pod dugmadi, gde natpisi ne idu
      ucitava = false,
      pozajmljena = false; // izbliza se vidi telo sa tuđom slikom
    const izreza = r => {
      const o = el.getBoundingClientRect();
      return `inset(${r.top - o.top}px ${o.right - r.right}px ${o.bottom - r.bottom}px ${r.left - o.left}px round 26px)`;
    };
    if (stara) {
      stara.inert = true;
      el.append(stara);
      stara.scrollTop = skrol;
      dsis.animate([{ clipPath: izreza(kar) }, { clipPath: 'inset(0 0 0 0 round 0px)' }], {
        duration: 460,
        easing: RAST,
      }).onfinish = () => stara.remove();
      info.animate([{ transform: 'translateY(115%)' }, { transform: 'none' }], {
        duration: 360,
        delay: 140,
        easing: 'cubic-bezier(.22,.8,.24,1)',
        fill: 'backwards',
      });
    }

    // nazad u karticu: poslednja slika se skupi i izbledi preko početne strane
    function nazad() {
      D.pocetna();
      if (X.mirno) return;
      dsis.inert = true;
      dsis.classList.add('ode');
      el.append(dsis);
      const o = { duration: 360, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' };
      dsis.animate({ opacity: [1, 1, 0] }, { ...o, easing: 'linear' });
      dsis.animate(
        [{ clipPath: 'inset(0 0 0 0 round 0px)' }, { clipPath: izreza(q('[data-k=u]').getBoundingClientRect()) }],
        o
      ).onfinish = () => dsis.remove();
    }

    const sada = () => Date.now() + pomak;
    // satelit koji po kadru pređe veliki deo kruga ne crta se, a pogled umesto njega prati planetu
    const prebrzo = t =>
      !!t.oko && (t === T.stanica ? brzina > 0 : (t.o.n || t.o.ug) * brzina * 1.93e-7 > 0.45);

    // Kad se dovoljno udaljiš, pogled sam klizne sa satelita na planetu, a sa planete na Sunce.
    function teziste(t, r) {
      if (t === T.sunce) return [0, 0, 0];
      const x = glatko(
        ogr(Math.log(r / (1.4 * duz(t.oko ? t.rel || [1e-4, 0, 0] : t.p))) / Math.log(4), 0, 1)
      );
      if (!x) return t.p;
      const u = teziste(t.oko || T.sunce, r);
      return zbir(mnozi(t.p, 1 - x), u, x);
    }

    const blizu = t => {
        if (t === T.stanica) return 14000 / AJ;
        if (!lopta(t)) return t.oko ? duz(t.rel) * 1.3 : 0.05;
        return t.r * (t.k === 'saturn' ? 6 : 5);
      },
      daleko = t => Math.max(t.r * 60, 1.3 * duz(t.oko ? t.rel : t.p)),
      najblize = t => {
        if (t === T.stanica) return 2500 / AJ;
        if (!lopta(t)) return t.oko ? 3000 / AJ : 0.001;
        return t.r * (t.k === 'saturn' ? 2.6 : t.k === 'uran' ? 2.3 : 1.3);
      };

    // Let po putanji koja se prvo udalji pa približi (van Vejk i Nij, 2003), da se vidi kuda se ide.
    // Pri zumiranju kreće odmah (naglo), jer prati prste.
    function leti(t, r, naglo) {
      if (prebrzo(t)) {
        r = Math.max(r, t.rel ? 1.3 * duz(t.rel) : blizu(t));
        t = t.oko;
      }
      // stanica je pola vremena iza Zemlje, zato se pogled usput okrene na njenu stranu
      const s = t === T.stanica && t !== sredina && t.rel && norm(t.rel),
        novi = s && [Math.atan2(s[0], -s[1]) - 0.3, Math.acos(s[2])];
      if (X.mirno) {
        if (novi) [POZ.psi, POZ.nagib] = novi;
        sredina = t;
        Rv = r;
        prljavo = true;
        return;
      }
      const RO = 1.42,
        c0 = put ? put.c : teziste(sredina, Rv),
        w0 = Rv,
        odst = zbir(c0, teziste(t, r), -1), // od cilja, jer se i on pomera
        u1 = duz(odst);
      let duzina, gde;
      if (u1 < Math.min(w0, r) * 1e-3) {
        const k = Math.log(r / w0);
        duzina = Math.abs(k) / RO;
        gde = x => [x, w0 * Math.exp(k * x)];
      } else {
        const b = (w, s) => (r * r - w0 * w0 + s * RO ** 4 * u1 * u1) / (2 * w * RO * RO * u1),
          r0 = -Math.asinh(b(w0, 1)),
          r1 = -Math.asinh(b(r, -1));
        duzina = (r1 - r0) / RO;
        gde = x => {
          const s = RO * x * duzina + r0;
          return [
            ((w0 / RO ** 2) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0))) / u1,
            (w0 * Math.cosh(r0)) / Math.cosh(s),
          ];
        };
      }
      sredina = t;
      const okret = novi && [Math.asin(Math.sin((novi[0] - POZ.psi) / 2)) * 2, novi[1] - POZ.nagib];
      put = {
        okret,
        ugao: [POZ.psi, POZ.nagib],
        odst,
        c: c0,
        gde,
        r,
        x: 0,
        tok: naglo ? x => 1 - (1 - x) ** 3 : glatko,
        traje: ogr(duzina * 230, 500, naglo ? 800 : 3600),
      };
    }

    function izaberi(t, r) {
      telo = t;
      vise = false;
      if (t) X.mem.set('vidSistem', true);
      leti(
        t || T.sunce,
        r ??
          (t
            ? ['patuljasta', 'letelica', 'kometa', 'asteroid'].includes(t.vrsta) && !t.oko
              ? daleko(t)
              : blizu(t)
            : 33)
      );
      const izmena = () => {
        sakrijPrsten();
        pisi();
      };
      if (sve.hidden) presloziPanel(izmena);
      else izmena(); // panel se ne vidi od spiska
      zatvoriSpisak();
    }

    function zum(k) {
      const r = ogr((put ? put.r : Rv) * k, najblize(sredina), 450);
      if (put) return leti(sredina, r, true); // prsti prekidaju let
      Rv = r;
      prljavo = true;
    }

    // ---------- panel ispod slike ----------
    // Panel odmah dobije novu visinu, pa sa dugmadima iznad sebe dođe na mesto od tamo gde je bio.
    let pokretP = [];
    function presloziPanel(izmena) {
      const delovi = [info, ...['.szum', '.srazm', '.sdanas'].map(q)],
        vrh = () => delovi.map(e => e.getBoundingClientRect().top),
        pre = vrh();
      izmena();
      pokretP.forEach(a => a.cancel());
      pokretP = [];
      if (!B) return;
      velicina();
      if (X.mirno) return;
      const posle = vrh();
      pokretP = delovi.map((e, i) =>
        e.animate([{ transform: `translateY(${pre[i] - posle[i]}px)` }, { transform: 'none' }], {
          duration: PANEL,
          easing: 'cubic-bezier(.22,.8,.24,1)',
        })
      );
      pokretP[0].onfinish = velicina; // mesta dugmadi za natpise, kad stanu
    }

    // uz prsten su samo naslov i on, a opis i ostali podaci tek uz „Više“
    function pisiPanel() {
      q('.stel').hidden = !prsD.hidden;
      q('.sred').hidden = !telo;
      opis.hidden = telo ? !vise : !opis.textContent;
      q('.sdole dl').hidden = !vise;
      datum.setAttribute('aria-expanded', !prsD.hidden);
      const b = q('[data-vise]');
      if (!b) return;
      b.setAttribute('aria-expanded', vise);
      b.firstChild.textContent = vise ? 'Manje' : 'Više';
    }

    function postaviVise(da) {
      presloziPanel(() => {
        vise = da;
        pisiPanel();
      });
      if (vise && !X.mirno) for (const e of [opis, q('.sdole dl')]) e.animate({ opacity: [0, 1] }, 260);
    }

    function sakrijPrsten() {
      if (prsD.hidden) return;
      kDan.zavrsi();
      prsD.hidden = true;
    }

    datum.onclick = () => {
      if (!B) return;
      presloziPanel(() => {
        if (prsD.hidden) prsD.hidden = false;
        else sakrijPrsten();
        pisiPanel();
      });
    };

    // povlačenje prstom: nagore otvara opis, nadole ga skuplja
    let hvat = null;
    info.onpointerdown = e => {
      hvat = e.pointerType !== 'mouse' && telo && prsD.hidden ? e.clientY : null;
    };
    info.onpointermove = e => {
      if (hvat === null || Math.abs(e.clientY - hvat) < 24) return;
      const gore = e.clientY < hvat;
      hvat = null;
      if (gore !== vise) postaviVise(gore);
    };
    info.onpointerup = info.onpointercancel = () => (hvat = null);

    function pisi() {
      const nebo = telo && (TELO[telo.k] || (telo === T.stanica && 'mss'));
      const ime = info.querySelector('h2');
      ime.textContent = telo ? telo.ime : 'Sunčev sistem';
      ime.classList.toggle('dugo', ime.textContent.length > 13);
      info.querySelector('em').textContent = telo ? SISTEM_VRSTE[telo.vrsta][0] : '';
      // objašnjenje samo dok se prvi put ne izabere telo
      opis.textContent = telo
        ? telo.opis
        : X.mem.get('vidSistem')
        ? ''
        : 'Razdaljine i veličine su prave, zato su planete izdaleka samo tačke. Dodirni telo da odeš do njega.';
      info.querySelector('.sdug').innerHTML = `${telo?.o ? '<button data-p></button>' : ''}${
        nebo && X.poId[nebo] ? '<button data-g>Na nebu</button>' : ''
      }${telo ? `<button data-vise><span></span>${D.ik('M7 14l5-5 5 5')}</button>` : ''}`;
      pisiPanel();
      if (telo && !X.mirno) for (const e of info.querySelectorAll('h2,em,.sdug')) e.animate({ opacity: [0, 1] }, 320);
      if (telo) q('[data-vise]').onclick = () => postaviVise(!vise);
      if (nebo && X.poId[nebo])
        info.querySelector('[data-g]').onclick = () => {
          X.postaviVreme(povratak || !pomak ? null : new Date(sada())); // nebo za isti trenutak
          const m = { telo: telo.k, r: put ? put.r : Rv, vise };
          D.naNebo(nebo, () => otvori(m));
        };
      pisiBrojeve(1);
      prljavo = true;
    }

    // dan, mesec i godina imaju stalno mesto, pa se ništa ne pomera dok se prsten vrti
    let pisanPomak = pomak; // po njemu se zna smer okretanja
    function pisiDatum() {
      const skok = Math.sign(pomak - pisanPomak);
      pisanPomak = pomak;
      const d = new Date(sada()),
        dana = Math.round(pomak / DAN);
      [d.getDate() + '.', MES[d.getMonth()], d.getFullYear() + '.'].forEach((s, i) => {
        X.ispisi(q('.svreme b').children[i], s, skok, false, 0, true);
      });
      const s = dana ? razmak(dana) : (pomak ? '' : 'uživo, ') + X.hm(d);
      if (q('.svreme small').textContent !== s) q('.svreme small').textContent = s;
      q('.sdanas').classList.toggle('ne', !pomak || !!povratak);
    }

    // skok: izabrano je drugo telo, pa se glavni red okrene u nov
    function pisiBrojeve(skok) {
      zadnjiTekst = performance.now();
      pisiDatum();
      const dl = info.querySelector('dl'),
        l = telo ? podaci(telo, sada()) : [];
      if (telo) glavno(telo).forEach((s, i) => X.ispisi(q('.sred').children[i], s, skok, true, i * 40));
      while (dl.children.length > l.length) dl.lastChild.remove();
      l.forEach(([ime, tekst], i) => {
        if (!dl.children[i]) dl.insertAdjacentHTML('beforeend', '<div><dt></dt><dd></dd></div>');
        const [dt, dd] = dl.children[i].children;
        if (dt.textContent !== ime) dt.textContent = ime;
        if (dd.textContent !== tekst) dd.textContent = tekst;
      });
      if (!telo) return;
      const p = info.querySelector('[data-p]');
      if (!p) return;
      p.disabled = prebrzo(telo); // dok se prsten vrti, satelit je prebrz za praćenje
      const prilazi = Rv > Math.sqrt(blizu(telo) * daleko(telo));
      p.textContent = prilazi ? 'Priđi bliže' : 'Vidi putanju';
      p.onclick = () => leti(telo, prilazi ? blizu(telo) : daleko(telo));
    }

    // ---------- spisak ----------
    let pokretS = [],
      koja = 0; // izabrana grupa
    const izPanela = () => {
      const a = info.getBoundingClientRect(),
        b = sve.getBoundingClientRect();
      return `inset(${Math.max(0, a.top - b.top)}px ${Math.max(0, b.right - a.right)}px ${Math.max(
        0,
        b.bottom - a.bottom
      )}px ${Math.max(0, a.left - b.left)}px round 28px)`;
    };
    const ima = t => !t.oko || t.rel || t.vrsta === 'satelit'; // stanica se zna samo mesec dana
    const ploca = t =>
        `<button data-t="${t.k}"${t === telo ? ' aria-current="true"' : ''}>${znak(t)}${t.ime}</button>`,
      redT = t =>
        `<button class="sredt" data-t="${t.k}"${t === telo ? ' aria-current="true"' : ''}>${znak(t)}<span><b>${
          t.ime
        }</b><small>${t.opis}</small></span>${
          t === T.zemlja ? '' : `<em>${kilometri(duz(zbir(t.p, T.zemlja.p, -1))).replace(/ (?=km)/, '\u00a0')}</em>`
        }</button>`,
      grupa = (ime, l, f, kl = '') =>
        l.length
          ? `<h3>${ime}</h3>${f === ploca ? `<div class="splo ${kl}">${l.map(f).join('')}</div>` : l.map(f).join('')}`
          : '';

    function pisiSpisak() {
      const u = X.prost(polje_.value),
        vrsta = v => SVA.filter(t => t.vrsta === v && ima(t));
      izbor.classList.toggle('ne', !!u);
      let h;
      if (u) {
        const kljuc = t => X.prost(`${t.ime} ${t.oko ? `${t.oko.ime} ${GEN[t.oko.k]}` : ''} ${SISTEM_VRSTE[t.vrsta].join(' ')}${t.vrsta === 'satelit' ? ' mesec meseci' : ''}`),
          prvo = t => !X.prost(t.ime).startsWith(u),
          l = SVA.filter(t => ima(t) && (kljuc(t).startsWith(u) || kljuc(t).includes(' ' + u))).sort(
            (a, b) => prvo(a) - prvo(b)
          );
        h = l.length ? l.map(redT).join('') : '<p>Nema takvog tela. Probaj Titan, Halej ili Vojadžer.</p>';
      } else if (koja === 0)
        h =
          grupa('Sunce i planete', [T.sunce, ...vrsta('planeta')], ploca) +
          `<button class="sredt" data-t=""${telo ? '' : ' aria-current="true"'}><i class="te">${
            ZNAK.sve
          }</i><span><b>Ceo sistem</b><small>Sve odjednom, iz daljine</small></span></button>` +
          grupa('Patuljaste planete', vrsta('patuljasta'), redT);
      else if (koja === 1)
        h = Object.keys(GEN)
          .map(k =>
            grupa(
              'Oko ' + GEN[k],
              vrsta('satelit').filter(t => t.oko.k === k),
              ploca,
              'c4'
            )
          )
          .join('');
      else if (koja === 2) h = grupa('Komete', vrsta('kometa'), redT) + grupa('Asteroidi', vrsta('asteroid'), redT);
      else
        h =
          grupa(
            'Daleko u svemiru',
            vrsta('letelica').filter(t => !t.oko),
            redT
          ) +
          grupa(
            'Oko Zemlje',
            vrsta('letelica').filter(t => t.oko),
            redT
          );
      lista.innerHTML = h;
      lista.scrollTop = 0;
    }

    function otvoriSpisak() {
      koja = { satelit: 1, kometa: 2, asteroid: 2, letelica: 3 }[telo?.vrsta] ?? 0;
      polje_.value = '';
      prekiniSpisak();
      sve.hidden = false;
      X.oznaci(izbor, koja);
      pisiSpisak();
      const s = lista.querySelector('[aria-current]');
      if (telo && s && s.offsetTop + s.offsetHeight > lista.clientHeight) lista.scrollTop = s.offsetTop - 220;
      if (X.mirno) return;
      pokretS = [
        sve.animate([{ clipPath: izPanela() }, { clipPath: 'inset(0 0 0 0 round 28px)' }], { duration: 400, easing: RAST }),
        ...[...sve.children].map(e =>
          e.animate({ opacity: [0, 1] }, { duration: 200, delay: 70, fill: 'backwards' })
        ),
      ];
    }

    const prekiniSpisak = () => {
      pokretS.forEach(a => a.cancel());
      pokretS = [];
      sve.classList.remove('ode');
    };

    // hidden se menja odmah, a na ekranu ostaje dok se ne vrati u panel
    function zatvoriSpisak() {
      if (sve.hidden) return;
      polje_.blur();
      const sad = getComputedStyle(sve).clipPath;
      prekiniSpisak();
      if (X.mirno) return (sve.hidden = true);
      sve.classList.add('ode');
      sve.hidden = true;
      pokretS = [
        sve.animate(
          [{ clipPath: sad === 'none' ? 'inset(0px 0px 0px 0px round 28px)' : sad }, { clipPath: izPanela() }],
          { duration: 320, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }
        ),
        sve.animate({ opacity: [1, 1, 0] }, { duration: 320, fill: 'forwards' }),
        ...[...sve.children].map(e => e.animate({ opacity: [1, 0] }, { duration: 140, fill: 'forwards' })),
      ];
      pokretS[0].onfinish = prekiniSpisak;
    }

    // novi spisak uđe sa strane sa koje je izabrana kartica
    let pokretK = [];
    function smerKartica(smer) {
      pokretK.forEach(a => a.cancel());
      pokretK = [];
      if (!smer || X.mirno) return;
      pokretK = [...lista.children].map(e =>
        e.animate(
          { translate: [`${smer * 24}px 0`, '0 0'], opacity: [0, 1] },
          { duration: 200, easing: 'cubic-bezier(.22,.8,.24,1)' }
        )
      );
    }

    q('[data-sve]').onclick = () => B && otvoriSpisak();
    q('[data-zsve]').onclick = zatvoriSpisak;
    polje_.oninput = pisiSpisak;
    polje_.onkeydown = e => e.key === 'Enter' && lista.querySelector('button')?.click();
    izbor.querySelectorAll('button').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i === koja && !polje_.value) return;
          const smer = Math.sign(i - koja);
          koja = i;
          polje_.value = '';
          X.oznaci(izbor, i);
          pisiSpisak();
          smerKartica(smer);
        })
    );
    lista.onclick = e => {
      const b = e.target.closest('[data-t]');
      if (b) izaberi(T[b.dataset.t] || null);
    };

    // ---------- datum ----------
    const kDan = prsten(prsD, {
      min: POCETAK / DAN,
      max: KRAJ / DAN,
      px: 1.6,
      kor: 1,
      crtice: crticeDatuma,
      povrs: () => [78, 90, 122, 0.34],
      zaok: v => {
        const s = Date.now() / DAN; // ceo broj dana od sada, pa doba dana ostaje isto
        return s + Math.round(v - s);
      },
      cit: () => sada() / DAN,
      post: v => {
        povratak = null;
        pomak = v * DAN - Date.now();
        if (Math.abs(pomak) < 2000) pomak = 0; // opet uživo
        prljavo = true;
      },
      aria: v => [
        Math.round(v),
        new Date(v * DAN).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' }),
      ],
    });
    prsD.setAttribute('aria-valuemin', POCETAK / DAN);
    prsD.setAttribute('aria-valuemax', KRAJ / DAN);
    q('[data-danas]').onclick = () => {
      kDan.stani();
      if (X.mirno) {
        pomak = 0;
        kDan.osvezi();
      } else povratak = { od: pomak, x: 0 };
      prljavo = true;
      pisiDatum();
    };

    // ---------- prsti, točkić i tastatura ----------
    const prsti = new Map();
    let pocetak = null,
      pomeren = 0; // kad je prst poslednji put pomeren
    const okreni = (dx, dy) => {
      POZ.psi -= dx * 0.0065;
      POZ.nagib = ogr(POZ.nagib - dy * 0.0065, 0, pi);
      prljavo = true;
    };
    c.onpointerdown = e => {
      c.setPointerCapture(e.pointerId);
      prsti.set(e.pointerId, [e.clientX, e.clientY]);
      zamah = [0, 0];
      pocetak = prsti.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    };
    c.onpointermove = e => {
      const p = prsti.get(e.pointerId);
      if (!p) return;
      const n = [e.clientX, e.clientY];
      if (prsti.size === 1) {
        if (pocetak && Math.hypot(n[0] - pocetak.x, n[1] - pocetak.y) > 8) pocetak = null;
        if (!pocetak) {
          okreni(n[0] - p[0], n[1] - p[1]);
          zamah = [n[0] - p[0], n[1] - p[1]];
          pomeren = e.timeStamp;
        }
      } else {
        const drugi = [...prsti].find(([id]) => id !== e.pointerId)[1],
          pre = [p[0] - drugi[0], p[1] - drugi[1]],
          posle = [n[0] - drugi[0], n[1] - drugi[1]];
        zum(Math.hypot(...pre) / Math.max(1, Math.hypot(...posle)));
        const ugao = Math.atan2(pre[0] * posle[1] - pre[1] * posle[0], pre[0] * posle[0] + pre[1] * posle[1]);
        POZ.psi += POZ.nagib < pi / 2 ? ugao : -ugao; // odozdo se vidi kao u ogledalu
      }
      prsti.set(e.pointerId, n);
    };
    const pusti = e => {
      prsti.delete(e.pointerId);
      if (pocetak && e.type === 'pointerup' && e.timeStamp - pocetak.t < 500) dodir(e.clientX, e.clientY);
      pocetak = null;
      if (prsti.size || X.mirno || e.timeStamp - pomeren > 60) zamah = [0, 0];
    };
    c.onpointerup = c.onpointercancel = pusti;
    c.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        zum(Math.exp(ogr(e.deltaY, -120, 120) * 0.0022));
      },
      { passive: false }
    );
    c.onkeydown = e => {
      const s = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
      if (s) okreni(...s);
      else if (e.key === '+' || e.key === '=') zum(0.8);
      else if (e.key === '-') zum(1.25);
      else return;
      e.preventDefault();
    };
    for (const [d, k] of [
      ['plus', 0.4],
      ['minus', 2.5],
    ])
      q(`[data-${d}]`).onclick = () =>
        leti(sredina, ogr((put ? put.r : Rv) * k, najblize(sredina), 450), true);

    function dodir(x, y) {
      if (!sve.hidden) return zatvoriSpisak();
      const o = c.getBoundingClientRect();
      let naj = null,
        m = 30;
      for (const [t, a, b, r] of pogoci) {
        const d = Math.hypot(a / Dp - (x - o.left), b / Dp - (y - o.top)) - Math.min(r / Dp, 60);
        if (d < m) {
          m = d;
          naj = t;
        }
      }
      if (!naj) return;
      if (naj !== telo) izaberi(naj);
      else if (!prsD.hidden) datum.click(); // već izabrano telo samo skloni prsten
    }

    // ---------- crtanje ----------
    const zvezde = Object.values(X.poId)
      .filter(o => o.vrsta === 'zvezda' && o.e)
      .map(o => [ekl(...o.e), o.mag]);
    const sirine = {};

    function crtaj(t) {
      const W = c.width,
        H = c.height,
        centar = put ? put.c : teziste(sredina, Rv),
        px = polje[2] / Rv,
        ud = uvod ? 1 - (1 - uvod.x) ** 3 : 1, // dok kartica raste, Sunce ide od njenog mesta do sredine
        [cx, cy] = uvod ? [0, 1].map(i => uvod.od[i] + (polje[i] - uvod.od[i]) * ud) : polje,
        [cp, sp, cn, sn] = [Math.cos(POZ.psi), Math.sin(POZ.psi), Math.cos(POZ.nagib), Math.sin(POZ.nagib)],
        desno = [cp, sp, 0],
        gore = [-sp * cn, cp * cn, sn],
        nama = [sp * sn, -cp * sn, cn], // iz ekrana ka oku
        uPogled = v => [dot(v, desno), dot(v, gore), dot(v, nama)],
        ekr = p => {
          const d = zbir(p, centar, -1);
          return [cx + dot(d, desno) * px, cy - dot(d, gore) * px, dot(d, nama) * px];
        };
      g.globalAlpha = 1;
      g.fillStyle = PODLOGA;
      g.fillRect(0, 0, W, H);

      // prave zvezde, samo kao pozadina
      const f = Math.max(W, H) * 0.7;
      g.fillStyle = '#dfe8ff';
      for (const [e, mag] of zvezde) {
        const z = -dot(e, nama);
        if (z < 0.25) continue;
        const x = cx + (dot(e, desno) / z) * f,
          y = cy - (dot(e, gore) / z) * f;
        if (x < 0 || y < 0 || x > W || y > H) continue;
        const s = Dp * ogr(1.9 - mag * 0.28, 0.7, 2.3);
        g.globalAlpha = ogr(0.75 - mag * 0.13, 0.14, 0.8);
        g.fillRect(x - s / 2, y - s / 2, s, s);
      }

      // rojevi pravih asteroida
      for (const r of rojevi) {
        const s = Dp * (Rv < 0.3 ? 1.6 : 1.15);
        g.fillStyle = r.boja;
        g.globalAlpha = ogr(0.2 + 1.6 / Rv, 0.32, 0.65);
        for (let i = 0; i < r.p.length; i += 3) {
          const [x, y] = ekr([r.p[i], r.p[i + 1], r.p[i + 2]]);
          if (x > 0 && y > 0 && x < W && y < H) g.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }

      // putanje
      for (const o of SVA) {
        if (!o.o) continue;
        const vel = Math.abs(o.o.a) * px;
        if (
          o.oko
            ? vel < 9 * Dp || vel > W * 60
            : !(PLANETE.includes(o.k) || o === telo) || (vel < 9 * Dp && o !== telo)
        )
          continue;
        if (o.vrsta === 'satelit' && vel < o.oko.r * px * 1.05) continue;
        crtajPutanju(o, ekr, W, H);
      }

      // tela, od najdaljeg ka najbližem
      const vidljiva = [];
      for (const o of SVA) {
        if (o.oko) {
          if (!o.rel) continue;
          const vel = duz(o.rel) * px;
          if (o === T.stanica ? T.zemlja.r * px < 14 * Dp : vel < Math.max(o.oko.r * px, 4 * Dp) + 6 * Dp)
            continue;
          if (prebrzo(o)) continue;
        }
        const [x, y, dub] = ekr(o.p),
          pravi = o.r * px,
          r = Math.max(pravi, Dp * { zvezda: 5, planeta: 3.6, patuljasta: 2.6 }[o.vrsta] || Dp * 2.2);
        if (x < -r * 3 || y < -r * 3 || x > W + r * 3 || y > H + r * 3) {
          if (o.vrsta !== 'zvezda') continue;
        }
        vidljiva.push({ o, x, y, dub, r, pravi });
      }
      vidljiva.sort((a, b) => a.dub - b.dub);
      pogoci = [];
      ucitava = false;
      pozajmljena = false;
      for (const v of vidljiva) {
        crtajTelo(v, uPogled, t);
        pogoci.push([v.o, v.x, v.y, v.r]);
      }
      natpisi(vidljiva);
      lenjir(px);
      const napomena = q('.srazm small');
      if (napomena.hidden === pozajmljena) {
        napomena.hidden = !pozajmljena;
        velicina(); // natpisi tela se sklanjaju i od napomene
      }
    }

    function crtajPutanju(o, ekr, W, H) {
      const pom = o.oko ? o.oko.p : null,
        jaka = o === telo && o.r * polje[2] < 14 * Dp * Rv; // izbliza bi svetla linija smetala
      staza(
        g,
        tackePutanje(o.o).map(p => ekr(pom ? zbir(p, pom) : p)),
        o.boja,
        jaka,
        Dp,
        W,
        H
      );
    }

    function sjaj(x, y, r, boja, al) {
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, boja);
      s.addColorStop(1, 'transparent');
      g.globalAlpha = al;
      g.fillStyle = s;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }

    function crtajTelo({ o, x, y, r, pravi }, uPogled, t) {
      if (o === T.sunce) sjaj(x, y, Math.max(34 * Dp, r * 2.6), 'rgba(255,196,84,.75)', 0.8);
      if (o.vrsta === 'kometa') rep(o, x, y, uPogled);
      if (pravi > 2.4 * Dp && lopta(o) && window.P3) {
        g.globalAlpha = 1;
        if (o.izgled) {
          const [slika, nijansa = [1, 1, 1], atm = 0] = o.izgled;
          P3.dodaj(o.k, [0, 0, 0, slika === o.k ? 0 : 1.7, nijansa, atm, null, 0, 1, slika]);
        }
        const s = P3.crtaj(
          g,
          o.k,
          x,
          y,
          pravi,
          o === T.zemlja ? -130 : 0,
          t,
          null,
          uPogled(o === T.sunce ? [0, 0, 1] : norm(mnozi(o.p, -1))),
          osnova(o).flatMap(uPogled)
        );
        if (s === 1) {
          if (o.izgled && o.izgled[0] !== o.k && pravi > 14 * Dp) pozajmljena = true;
          return;
        }
        if (s === 0) ucitava = true;
      }
      if (o !== T.sunce && o.vrsta !== 'letelica') sjaj(x, y, r * 2.6, o.boja, 0.35);
      g.globalAlpha = 1;
      g.fillStyle = o.boja;
      g.beginPath();
      if (o.vrsta === 'letelica') {
        const s = 3.4 * Dp;
        g.moveTo(x, y - s);
        g.lineTo(x + s, y);
        g.lineTo(x, y + s);
        g.lineTo(x - s, y);
      } else g.arc(x, y, r, 0, 7);
      g.fill();
    }

    // Tri ose tela: 90° istočno, severni pol i početni meridijan. Okretanje je pravo, a sateliti planeti uvek pokazuju istu stranu.
    function osnova(o) {
      let pol, nula;
      if (TELO[o.k]) {
        const mir = brzina > 86400 * 5 && !o.oko ? 0 : sada(), // pri velikoj brzini bi šare samo treperile
          s = A.RotationAxis(TELO[o.k], new Date(mir)),
          w = s.spin * R,
          ra = s.ra * 15 * R,
          sever = [s.north.x, s.north.y, s.north.z],
          cvor = [-Math.sin(ra), Math.cos(ra), 0];
        nula = ekl(...zbir(mnozi(cvor, Math.cos(w)), puta(sever, cvor), Math.sin(w)));
        pol = ekl(...sever);
      } else if (o.oko) {
        pol = norm(puta(o.o.P, o.o.Q));
        const ka = mnozi(o.rel, -1);
        nula = norm(zbir(ka, pol, -dot(ka, pol)));
      } else {
        pol = [0, 0, 1];
        nula = [1, 0, 0];
      }
      return [puta(pol, nula), pol, nula];
    }

    function rep(o, x, y, uPogled) {
      const d = duz(o.p);
      if (d > 4) return;
      const v = uPogled(norm(o.p)),
        l = Math.max((polje[2] / Rv) * Math.min(0.6, 0.22 / d), 30 * Dp),
        ex = x + v[0] * l,
        ey = y - v[1] * l,
        n = Math.hypot(ex - x, ey - y) || 1,
        s = Math.min(l * 0.13, 60 * Dp),
        nx = (-(ey - y) / n) * s,
        ny = ((ex - x) / n) * s,
        b = g.createLinearGradient(x, y, ex, ey);
      b.addColorStop(0, o.boja);
      b.addColorStop(1, 'transparent');
      g.globalAlpha = ogr(1.3 - d * 0.28, 0.15, 0.85);
      g.fillStyle = b;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(ex + nx, ey + ny);
      g.lineTo(ex - nx, ey - ny);
      g.fill();
    }

    const RED = ['zvezda', 'planeta', 'patuljasta', 'satelit', 'kometa', 'letelica', 'asteroid'];
    function natpisi(l) {
      const zauzeto = [...zaklonjeno];
      g.textAlign = 'center';
      g.lineJoin = 'round';
      l = [...l].sort(
        (a, b) =>
          (b.o === telo) - (a.o === telo) ||
          RED.indexOf(a.o.vrsta) - RED.indexOf(b.o.vrsta) ||
          duz(b.o.p) - duz(a.o.p)
      );
      for (const { o, x, y, r } of l) {
        const v = (o.vrsta === 'planeta' || o.vrsta === 'zvezda' || o === telo ? 15 : 12.5) * Dp;
        g.font = `600 ${v}px "Public Sans",sans-serif`;
        const w = (sirine[o.k + v] ??= g.measureText(o.ime).width) / 2 + 3 * Dp,
          yy = y + r + v,
          xx = ogr(x, w + 2 * Dp, c.width - w - 2 * Dp),
          okvir = [xx - w, yy - v, xx + w, yy + 3 * Dp];
        if (o === telo) {
          g.globalAlpha = 0.9;
          g.strokeStyle = '#d4f25a';
          g.lineWidth = 1.6 * Dp;
          g.beginPath();
          g.arc(x, y, r + 6 * Dp, 0, 7);
          if (r < 14 * Dp) g.stroke();
        } else if (
          r > polje[2] * 0.6 ||
          zauzeto.some(z => okvir[0] < z[2] && okvir[2] > z[0] && okvir[1] < z[3] && okvir[3] > z[1])
        )
          continue;
        zauzeto.push(okvir);
        g.globalAlpha = o === telo || o.vrsta === 'planeta' || o.vrsta === 'zvezda' ? 1 : 0.8;
        g.lineWidth = 3 * Dp;
        g.strokeStyle = 'rgba(10,13,19,.8)';
        g.strokeText(o.ime, xx, yy);
        g.fillStyle = o === telo || o.vrsta === 'zvezda' ? '#fff' : '#c6cddb';
        g.fillText(o.ime, xx, yy);
      }
    }

    // najveći okrugao broj koji staje u stotinak tačaka
    function lenjir(px) {
      const staje = (110 * Dp) / px,
        uAj = staje > 0.2,
        n = uAj ? staje : staje * AJ,
        d = 10 ** Math.floor(Math.log10(n)),
        k = [5, 2, 1].find(x => x * d <= n) * d;
      q('.srazm span').textContent = uAj
        ? br(k, 1) + ' AJ'
        : k >= 1e6
        ? `${br(k / 1e6)} mil. km`
        : br(k) + ' km';
      q('.srazm i').style.width = ((uAj ? k : k / AJ) * px) / Dp + 'px';
    }

    function velicina() {
      if (!c.isConnected || dsis.inert) return mera.disconnect(); // strana je zatvorena ili se upravo vraća u karticu
      const o = c.getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio || 1),
        w = Math.round(o.width * d),
        h = Math.round(o.height * d),
        drugoPlatno = c.width !== w || c.height !== h;
      Dp = d;
      if (drugoPlatno) {
        c.width = w;
        c.height = h;
      }
      // offset, a ne getBoundingClientRect, jer panel pri otvaranju klizi odozdo
      const levo = info.offsetLeft,
        desno = levo + info.offsetWidth,
        sa = info.offsetWidth < o.width * 0.7, // položen telefon i računar: tekst je sa strane
        [x0, x1, y0, y1] = sa
          ? [desno, o.width, 0, o.height]
          : [0, o.width, datum.offsetTop + datum.offsetHeight, info.offsetTop];
      c.parentNode.style.setProperty('--dole', (sa ? 10 : o.height - y1) + 'px');
      c.parentNode.style.setProperty('--levo', x0 + 'px');
      zaklonjeno = ['.srazm', '.szum', '.svreme', '.sdanas', '[data-n]', '[data-x]'].map(s => {
        const e = q(s).getBoundingClientRect();
        return [e.left - o.left, e.top - o.top, e.right - o.left, e.bottom - o.top].map(x => x * d);
      });
      const novo = [((x0 + x1) / 2) * d, ((y0 + y1) / 2) * d, (Math.min(x1 - x0, y1 - y0) / 2) * d * 0.92];
      if (drugoPlatno || X.mirno) {
        polje = novo;
        klizi = null;
      } else if (novo.some((v, i) => v !== (klizi?.cilj ?? polje)[i])) klizi = { od: polje, cilj: novo, x: 0 };
      prljavo = true;
    }
    const mera = new ResizeObserver(velicina);
    mera.observe(c);
    mera.observe(info);

    function kadar(t, d) {
      if (!B) return;
      if (povratak) {
        povratak.x = Math.min(1, povratak.x + d / 900);
        pomak = povratak.od * (1 - glatko(povratak.x));
        if (povratak.x === 1) {
          povratak = null;
          pomak = 0;
          zadnjiTekst = 0;
        }
        kDan.osvezi();
      }
      if (klizi) {
        klizi.x = Math.min(1, klizi.x + d / PANEL);
        const { od, cilj, x } = klizi;
        polje = cilj.map((v, i) => v - (v - od[i]) * (1 - x) ** 3);
        if (x === 1) klizi = null;
        prljavo = true;
      }
      if (uvod) {
        uvod.x += d / 460;
        if (uvod.x >= 1) uvod = null;
        prljavo = true;
      }
      // kad prsten stane brzina se gubi postepeno, da se satelit ne bi javljao i nestajao
      const proteklo = Math.max(1, t - preT), // d je ograničen, a ovde treba pravo vreme
        v = Math.abs(pomak - prePomak) / proteklo;
      preT = t;
      if (v) pisiDatum();
      prePomak = pomak;
      brzina = Math.max(v, brzina * Math.exp(-proteklo / 60));
      if (brzina < 100) brzina = 0;
      const krece = brzina || povratak;
      if (!prsti.size && Math.hypot(...zamah) > 0.2) {
        okreni(...zamah);
        zamah = zamah.map(x => x * 0.94 ** (d / 16));
      }
      if (
        !(
          krece ||
          put ||
          prljavo ||
          ucitava ||
          t - zadnjiCrtez > (T.sunce.r / Rv > 0.05 && sredina === T.sunce ? 40 : 250)
        )
      )
        return;
      if (krece || t - zadnjiRacun > 240) {
        izracunaj(sada());
        zadnjiRacun = t;
        if (telo?.oko && telo.rel && sredina !== (prebrzo(telo) ? telo.oko : telo))
          leti(telo, prebrzo(telo) ? Rv : blizu(telo));
      }
      if (put) {
        put.x = Math.min(1, put.x + d / put.traje);
        const [f, w] = put.gde(put.tok(put.x)),
          kraj = teziste(sredina, put.r);
        Rv = put.x === 1 ? put.r : w;
        put.c = zbir(kraj, put.odst, 1 - f);
        if (put.okret) {
          POZ.psi = put.ugao[0] + put.okret[0] * glatko(put.x);
          POZ.nagib = put.ugao[1] + put.okret[1] * glatko(put.x);
        }
        if (put.x === 1) put = null;
      }
      prljavo = false;
      zadnjiCrtez = t;
      crtaj(t);
      if (t - zadnjiTekst > 400) pisiBrojeve();
    }

    const kreni = () => {
      izracunaj(sada());
      if (mesto) {
        telo = T[mesto.telo];
        vise = mesto.vise;
        sredina = telo.oko && !telo.rel ? telo.oko : telo; // stanica se zna samo mesec dana
        Rv = Math.max(mesto.r, najblize(sredina));
      }
      pisi();
      velicina(); // tek kad panel ima svoju visinu
      if (kar) {
        // početni pogled je isti kao na kartici
        POZ.nagib = ogr(POZ.nagib, 0.35, 1.15);
        Rv = polje[2] / Dp / (kar.width * MALI.m);
        uvod = { x: 0, od: [(kar.left + kar.width * MALI.x) * Dp, (kar.top + kar.height * MALI.y) * Dp] };
      }
      if (!mesto) leti(T.sunce, 6.4);
      D.petlja(kadar, true);
      window.__sistem.proba = {
        T,
        izaberi,
        izracunaj,
        naEkranu: k =>
          pogoci
            .find(p => p[0].k === k)
            ?.slice(1, 3)
            .map(x => x / Dp),
        stanje: () => ({
          psi: POZ.psi,
          Rv,
          telo: telo?.k,
          pomak,
          brzina,
          put: !!put,
          px: polje[2] / Rv,
          polje,
          Dp,
        }),
        dubina: k =>
          dot(T[k].rel, [
            Math.sin(POZ.psi) * Math.sin(POZ.nagib),
            -Math.cos(POZ.psi) * Math.sin(POZ.nagib),
            Math.cos(POZ.nagib),
          ]),
        gledaj: (psi, nagib) => Object.assign(POZ, { psi, nagib }),
        postavi: x => {
          povratak = null;
          pomak = prePomak = x - Date.now();
          kDan.osvezi();
          izracunaj(x);
          prljavo = true;
        },
      };
    };
    if (B) kreni();
    else
      ucitaj()
        .then(() => c.isConnected && kreni())
        .catch(
          () => (opis.textContent = 'Podaci nisu učitani. Proveri internet, pa pokušaj ponovo.')
        );
  }

  // deo duži unutar pravougaonika; platno loše crta tačke koje su milionima tačaka daleko
  function seci([ax, ay], [bx, by], x0, y0, x1, y1) {
    let a = 0,
      b = 1;
    const dx = bx - ax,
      dy = by - ay;
    for (const [p, r] of [
      [-dx, ax - x0],
      [dx, x1 - ax],
      [-dy, ay - y0],
      [dy, y1 - ay],
    ]) {
      if (p === 0) {
        if (r < 0) return null;
        continue;
      }
      const t = r / p;
      if (p < 0) a = Math.max(a, t);
      else b = Math.min(b, t);
      if (a > b) return null;
    }
    return [ax + dx * a, ay + dy * a, ax + dx * b, ay + dy * b, a > 0, b < 1];
  }

  // Kartica na početnoj strani: prave putanje i mesta, od Merkura do Jupitera, a pogled se polako okreće.
  const MALI = { x: 0.62, y: 0.42, m: 0.094 }; // mesto Sunca i veličina jedne AJ, u delovima kartice
  function mali(k) {
    ucitaj().catch(() => {}); // da ceo sistem bude spreman kad se kartica dodirne
    const tela = PLANETE.slice(0, 5).map(p => {
        const s = A.HelioState(TELO[p], new Date(Date.now() + pomakNeba())),
          o = putanjaIz(ekl(s.x, s.y, s.z), ekl(s.vx, s.vy, s.vz), GM);
        return { boja: T[p].boja, l: tackePutanje(o) };
      }),
      g = k.getContext('2d'),
      W = k.width,
      H = k.height,
      d = W / k.clientWidth,
      m = W * MALI.m,
      [x0, y0] = [W * MALI.x, H * MALI.y];
    return dt => {
      if (!X.mirno) POZ.psi += dt * 0.00005;
      const nag = ogr(POZ.nagib, 0.35, 1.15),
        [cp, sp, cn] = [Math.cos(POZ.psi), Math.sin(POZ.psi), Math.cos(nag)],
        sn = Math.sin(nag),
        ekr = p => [x0 + (p[0] * cp + p[1] * sp) * m, y0 - (-p[0] * sp * cn + p[1] * cp * cn + p[2] * sn) * m];
      g.clearRect(0, 0, W, H);
      const s = g.createRadialGradient(x0, y0, 0, x0, y0, 34 * d);
      s.addColorStop(0, 'rgba(255,214,120,.75)');
      s.addColorStop(0.3, 'rgba(255,190,90,.22)');
      s.addColorStop(1, 'rgba(255,170,70,0)');
      g.fillStyle = s;
      g.fillRect(x0 - 34 * d, y0 - 34 * d, 68 * d, 68 * d);
      const krug = ([x, y], r, boja) => {
        g.fillStyle = boja;
        g.beginPath();
        g.arc(x, y, r * d, 0, 7);
        g.fill();
      };
      krug([x0, y0], 5, '#ffe3a0');
      for (const { boja, l } of tela) {
        const e = l.map(ekr);
        staza(g, e, boja, false, d, W, H);
        krug(e[TAC], 3.6, boja);
      }
    };
  }

  window.__sistem = { otvori, mali, svetlost };
}
