// Deo „Svemir“ (do 1.31 „Za decu“): početna, šetnja kroz planete, priče o sazvežđima, kviz.
{
  const X = window.__nebo,
    el = document.getElementById('deca'),
    esc = X.esc,
    pi = Math.PI,
    q = (s, r = el) => r.querySelector(s);
  const ik = d => `<svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>`,
    NAZAD = ik('M15 5l-7 7 7 7'),
    DALJE = ik('M9 5l7 7-7 7'),
    ZATV = '<svg class="i dx" viewBox="0 0 24 24"><path pathLength="1" d="M7 7l10 10"/><path pathLength="1" d="M17 7L7 17"/></svg>';
  const ZV =
    '<path d="M12 2l3 6.600 7.100.8-5.300 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L1.900 9.400l7.100-.8z"/>';
  let anim = null,
    retko = null,
    zvuk = null;

  // ---------- crtanje planeta ----------
  const TW = 256,
    TH = 128;

  function sum(seme) {
    // glatki šum koji se spaja na ivicama
    const G = 128,
      t = new Float32Array(G * G);
    let a = seme * 7919 + 13;
    for (let i = 0; i < t.length; i++) {
      a = (a * 16807) % 2147483647;
      t[i] = a / 2147483647;
    }
    const v = (x, y, p) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        f = x - i,
        g = y - j,
        u = f * f * (3 - 2 * f),
        w = g * g * (3 - 2 * g),
        c = (m, n) => t[(((n % G) + G) % G) * G + (((m % p) + p) % p)];
      return (
        (c(i, j) * (1 - u) + c(i + 1, j) * u) * (1 - w) + (c(i, j + 1) * (1 - u) + c(i + 1, j + 1) * u) * w
      );
    };
    return (x, y, p = 4, o = 4) => {
      let s = 0,
        k = 0.5,
        z = 0;
      for (let i = 0; i < o; i++) {
        s += v((x / TW) * p, ((y / TH) * p) / 2 + i * 9, p) * k;
        z += k;
        k /= 2;
        p *= 2;
      }
      return s / z;
    };
  }

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
    mix = (a, b, t) => {
      t = Math.max(0, Math.min(1, t));
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    };
  const pruge = (l, t) => {
    const x = Math.max(0, Math.min(0.9999, t)) * (l.length - 1),
      i = Math.floor(x),
      f = x - i;
    return mix(l[i], l[i + 1], f * f * (3 - 2 * f));
  };

  const krateri = (n, s, rm) => {
    const l = [];
    let a = s;
    const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) l.push([r() * TW, (Math.acos(1 - 2 * r()) / pi) * TH, 1.5 + r() ** 3 * rm]);
    return l;
  };

  const razl = (x, y, a, b) => {
    let d = Math.abs(x - a);
    if (d > TW / 2) d = TW - d;
    return Math.hypot(d * Math.sin(((y + 0.5) / TH) * pi), y - b);
  };

  let kopno;
  const BOJI = {
    sunce(n) {
      const a = hex('#ff9d1c'),
        b = hex('#ffe45e');
      return (x, y) => mix(a, b, (n(x, y, 10) - 0.3) * 2.2);
    },
    merkur(n) {
      const k = krateri(70, 11, 9),
        a = hex('#7d7670'),
        b = hex('#c9bfb4');
      return (x, y) => krat(mix(a, b, n(x, y, 8) * 1.3 - 0.2), k, x, y);
    },
    mesec(n) {
      const k = krateri(55, 29, 8),
        a = hex('#8d8f98'),
        b = hex('#e4e2dc');
      return (x, y) => krat(mix(a, b, (n(x, y, 4, 3) - 0.38) * 4.5), k, x, y);
    },
    venera(n) {
      const a = hex('#d99a45'),
        b = hex('#fff0c2');
      return (x, y) => mix(a, b, n(x + y * 0.8, y * 2.6, 4) * 1.7 - 0.35);
    },
    zemlja(n) {
      kopno ??= Uint8Array.from(atob(D_KOPNO), c => c.charCodeAt(0));
      const m = sum(5),
        mo = hex('#1666b8'),
        pl = hex('#2f8fd6'),
        ze = hex('#3f9a4a'),
        pe = hex('#d9b46a'),
        be = hex('#ffffff');
      return (x, y) => {
        const la = Math.abs(90 - ((y + 0.5) / TH) * 180),
          i = y * TW + x,
          k = (kopno[i >> 3] >> (i & 7)) & 1;
        let c = k
          ? mix(ze, pe, (1 - Math.abs(la - 24) / 15) * 1.1 + m(x, y, 12) - 0.6)
          : mix(mo, pl, n(x, y, 6));
        if (la > 64) c = mix(c, be, k ? (la - 64) / 6 : (la - 74) / 7);
        return mix(c, be, (m(x + 40, y * 1.7, 7) - 0.57) * 5);
      };
    },
    mars(n) {
      const a = hex('#8f3a1c'),
        b = hex('#eb8a50'),
        be = hex('#fff4ea'),
        k = krateri(22, 5, 5);
      return (x, y) => {
        const c = krat(mix(a, b, (n(x, y, 5) - 0.28) * 2.1), k, x, y),
          t = y < 11 + n(x, y, 8) * 6 || y > TH - 9 - n(x, y, 8) * 5;
        return t ? be : c;
      };
    },
    jupiter(n) {
      const l = [
          '#a8785a',
          '#cda482',
          '#f3e2c7',
          '#b5673f',
          '#f7ead4',
          '#fff5e2',
          '#e9cfa8',
          '#b8663c',
          '#f1dfc2',
          '#c79a75',
          '#a87a5c',
        ].map(hex),
        r = hex('#cf4a28'),
        s = hex('#fbeeda');
      return (x, y) => {
        const d = Math.hypot((x - 92) / 17, (y - 80) / 8.5),
          c = pruge(l, (y + (n(x, y * 3, 8) - 0.5) * 9) / TH);
        return d < 1 ? mix(r, mix(r, s, 0.3), n(x, y, 16)) : d < 1.35 ? mix(s, c, (d - 1) / 0.35) : c;
      };
    },
    saturn(n) {
      const l = [
        '#b09258',
        '#d8bb7d',
        '#efd9a2',
        '#dcc083',
        '#f6e6b8',
        '#e3c88c',
        '#f0dcaa',
        '#cfae6d',
        '#ab8d55',
      ].map(hex);
      return (x, y) => pruge(l, (y + (n(x, y * 2, 4) - 0.5) * 3) / TH);
    },
    uran(n) {
      const a = hex('#8fe0e2'),
        b = hex('#d6fbf8');
      return (x, y) => mix(a, b, 1 - y / TH + (n(x, y * 2, 4) - 0.5) * 0.3);
    },
    neptun(n) {
      const a = hex('#79b4cd'),
        b = hex('#b2dcec'),
        be = hex('#f2faff'),
        t = hex('#5b98b3');
      return (x, y) => {
        const d = Math.hypot((x - 150) / 15, (y - 78) / 7);
        let c = mix(a, b, n(x, y * 2.5, 4) * 1.3 - 0.1);
        if (d < 1) c = mix(t, c, d * d);
        return mix(c, be, (n(x * 1 + 9, y * 5, 5) - 0.68) * 6);
      };
    },
  };

  function krat(c, l, x, y) {
    for (const [a, b, r] of l) {
      if (Math.abs(y - b) > r * 1.2) continue;
      const d = razl(x, y, a, b) / r;
      if (d < 0.8) c = mix(c, [70, 64, 62], 0.28);
      else if (d < 1.12) c = mix(c, [255, 250, 240], 0.3);
    }
    return c;
  }

  const teks = {}; // crtanje bez 3D-a, za telefone koji ga nemaju

  function tekstura(k) {
    if (teks[k]) return teks[k];
    const f = BOJI[k](sum(k.length * 3 + k.charCodeAt(1))),
      t = new Uint8ClampedArray(TW * TH * 3);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) t.set(f(x, y), (y * TW + x) * 3);
    return (teks[k] = t);
  }

  const mreze = {};

  function mreza(n) {
    // za svaku tačku lopte: mesto na teksturi i osvetljenje
    if (mreze[n]) return mreze[n];
    const r = n / 2,
      l = [],
      sv = [-0.48, -0.5, 0.72];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = (x + 0.5 - r) / r,
          b = (y + 0.5 - r) / r,
          d = a * a + b * b;
        if (d > 1) continue;
        const z = Math.sqrt(1 - d);
        l.push(
          (y * n + x) * 4,
          (Math.atan2(a, z) / 2 / pi + 1) * TW,
          Math.min(TH - 1, Math.floor((Math.acos(-b) / pi) * TH)),
          Math.max(0.16, Math.min(1.12, 0.2 + 1.05 * (a * sv[0] + b * sv[1] + z * sv[2]))),
          0.55 + 0.5 * z,
          Math.min(1, (1 - Math.sqrt(d)) * r)
        );
      }
    return (mreze[n] = l);
  }

  const NAGIB = Object.fromEntries(D_PLANETE.map(p => [p[0], p[3]])),
    pom = document.createElement('canvas');
  const SIRI = { sunce: 1.4, saturn: 2.3, uran: 2.06 }; // koliko prstenovi ili sjaj idu dalje od lopte
  const UDEO = { saturn: 0.62, uran: 0.55 }; // manja lopta, da prstenovi stanu

  function planeta(cv, k, ugao, deo = 0.7, vr = performance.now(), polozaj) {
    // deo: koliki deo platna zauzima lopta
    if (window.P3) {
      const g = cv.getContext('2d'),
        W = cv.width,
        z = ((W * deo) / 2) * (UDEO[k] || 1),
        R = deo > 1 ? z : Math.min(z, W / 2 / (SIRI[k] || 1.16));
      g.clearRect(0, 0, W, W);
      const i = P3.crtaj(g, k, W / 2, W / 2, R, ugao, vr, polozaj);
      if (i === 1) return true;
      if (i === 0) return false;
    }
    const W = cv.width,
      g = cv.getContext('2d'),
      Z = deo === 1 ? W / (SIRI[k] || 1.16) : W * deo * (k === 'saturn' ? 0.74 : 1),
      n = Math.round(Math.min(400, Z)),
      R = Z / 2,
      t = tekstura(k),
      l = mreza(n),
      okret = (((k === 'venera' ? ugao : -ugao) % TW) + TW) % TW; // isti smer kao u planete3d.js
    pom.width = pom.height = n;
    const x = pom.getContext('2d'),
      im = x.createImageData(n, n),
      d = im.data,
      su = k === 'sunce';
    for (let i = 0; i < l.length; i += 6) {
      const p = l[i],
        u = ((Math.floor(l[i + 1] + okret) % TW) + l[i + 2] * TW) * 3,
        s = su ? l[i + 4] + 0.12 : l[i + 3];
      d[p] = t[u] * s;
      d[p + 1] = t[u + 1] * s;
      d[p + 2] = t[u + 2] * s;
      d[p + 3] = 255 * l[i + 5];
    }
    x.putImageData(im, 0, 0);
    g.clearRect(0, 0, W, W);
    g.save();
    g.translate(W / 2, W / 2);
    if (su) {
      const s = g.createRadialGradient(0, 0, R * 0.9, 0, 0, W / 2);
      s.addColorStop(0, 'rgba(255,214,70,.75)');
      s.addColorStop(1, 'rgba(255,190,40,0)');
      g.fillStyle = s;
      g.fillRect(-W / 2, -W / 2, W, W);
    }
    g.rotate((NAGIB[k] * pi) / 180);
    const prs = (od, do_) => {
      if (k !== 'saturn') return;
      for (const [r, w, b] of [
        [1.36, 0.16, '#a88b54'],
        [1.6, 0.28, '#f0dba6'],
        [1.9, 0.2, '#d3b678'],
        [2.06, 0.06, '#b89a62'],
      ]) {
        g.strokeStyle = b;
        g.lineWidth = R * w;
        g.save();
        g.scale(1, 0.3);
        g.beginPath();
        g.arc(0, 0, R * r * 0.84, od, do_);
        g.stroke();
        g.restore();
      }
    };
    prs(pi, 2 * pi);
    g.drawImage(pom, -R, -R, Z, Z);
    prs(0, pi);
    g.restore();
  }

  // ---------- crtanje sazvežđa ----------
  function sazv(cv, k, koliko = 1, t = 0, boja = '#c9d3ea') {
    const N = X.N,
      g = cv.getContext('2d'),
      W = cv.width,
      H = cv.height,
      D = Math.min(3, devicePixelRatio || 1);
    g.clearRect(0, 0, W, H);
    if (!N) return;
    const L = N.linije[k],
      sve = L.flat(),
      c = [0, 1, 2].map(i => sve.reduce((s, v) => s + v[i], 0)),
      m = Math.hypot(...c),
      f = c.map(x => x / m),
      h = Math.hypot(f[0], f[1]),
      r = [f[1] / h, -f[0] / h, 0],
      u = [(-f[2] * f[0]) / h, (-f[2] * f[1]) / h, h];
    const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      p = v => {
        const z = 1 + dt(v, f);
        return [dt(v, r) / z, -dt(v, u) / z];
      },
      P = L.map(l => l.map(p)),
      A = P.flat(),
      xs = A.map(a => a[0]),
      ys = A.map(a => a[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      rub = Math.min(W, H) * 0.16,
      s = Math.min((W - 2 * rub) / (x1 - x0), (H - 2 * rub) / (y1 - y0)),
      E = a => [W / 2 + (a[0] - (x0 + x1) / 2) * s, H / 2 + (a[1] - (y0 + y1) / 2) * s];
    // sitne zvezde u pozadini
    g.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i < 70; i++) {
      const a = Math.sin(i * 127.1) * 43758.5,
        b = Math.abs(Math.sin(i * 311.7) * 24634.6) % 1;
      g.fillRect((Math.abs(a) % 1) * W, b * H, D * (1 + (i % 2) * 0.7), D * (1 + (i % 2) * 0.7));
    }
    let duz = 0;
    const seg = [];
    for (const l of P)
      for (let i = 1; i < l.length; i++) {
        const a = E(l[i - 1]),
          b = E(l[i]),
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        seg.push([a, b, d]);
        duz += d;
      }
    let ost = duz * koliko;
    g.strokeStyle = boja;
    g.lineWidth = 3.5 * D * Math.min(1, W / D / 220);
    g.lineCap = 'round';
    g.beginPath();
    for (const [a, b, d] of seg) {
      if (ost <= 0) break;
      const e = Math.min(1, ost / d);
      g.moveTo(...a);
      g.lineTo(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e);
      ost -= d;
    }
    g.save();
    g.globalAlpha = 0.22;
    g.lineWidth *= 4.2;
    g.stroke();
    g.restore();
    g.stroke();
    const vid = new Set();
    g.fillStyle = '#fff';
    P.forEach((l, i) =>
      l.forEach((a, j) => {
        const kl = L[i][j].map(z => z.toFixed(3)).join();
        if (vid.has(kl)) return;
        vid.add(kl);
        const [x, y] = E(a),
          M = sjajZv(L[i][j]),
          v =
            (Math.max(2.6, 8.5 - M * 1.5) + Math.sin(t / 420 + i + j * 1.7) * 0.7) *
            D *
            Math.min(1, W / D / 240);
        {
          const q = v * 4.6,
            s = g.createRadialGradient(x, y, 0, x, y, q);
          s.addColorStop(0, 'rgba(190,215,255,.62)');
          s.addColorStop(0.35, 'rgba(150,180,255,.2)');
          s.addColorStop(1, 'rgba(120,150,255,0)');
          g.fillStyle = s;
          g.fillRect(x - q, y - q, q * 2, q * 2);
          g.fillStyle = '#fff';
        }
        g.beginPath();
        for (let n = 0; n < 10; n++) {
          const o = (n * pi) / 5 - pi / 2,
            z = n % 2 ? v * 0.62 : v * 1.35;
          g.lineTo(x + Math.cos(o) * z, y + Math.sin(o) * z);
        }
        g.fill();
      })
    );
  }

  const sjajM = new Map();

  function sjajZv(v) {
    if (sjajM.has(v)) return sjajM.get(v);
    const N = X.N;
    let m = 4.5;
    for (let i = 0, j = 0; i < N.n && N.m[i] < 5.5; i++, j += 3)
      if (N.v[j] * v[0] + N.v[j + 1] * v[1] + N.v[j + 2] * v[2] > 0.99998) {
        m = N.m[i];
        break;
      }
    sjajM.set(v, m);
    return m;
  }

  const platno = (c, w, h = w) => {
    const D = Math.min(3, devicePixelRatio || 1);
    c.width = Math.round(w * D);
    c.height = Math.round(h * D);
    return c;
  };

  // Raspored je slučajan, sa prazninama i gušćim mestima. Većina zvezda je jedva vidljiva, a samo poneka sjajna ima odsjaj.
  const zvezdano = (() => {
    let u;
    return () => {
      if (u) return u;
      const c = document.createElement('canvas'),
        n = (c.width = c.height = 1600),
        g = c.getContext('2d');
      for (let i = 0; i < 620; i++) {
        const x = (0.02 + 0.96 * hes(i, 1)) * n, // dalje od ivice, da se odsjaj ne preseče
          y = (0.02 + 0.96 * hes(i, 2)) * n,
          m = hes(i, 3) ** 7, // sjaj: mnogo slabih, malo jakih
          boja = ['255,255,255', '205,222,255', '255,255,255', '255,232,204'][i % 4];
        g.globalAlpha = 1;
        if (m > 0.3) odsjaj(g, x, y, 5 + m * 17, boja, 0.22 * m);
        g.globalAlpha = Math.min(1, 0.14 + 0.36 * hes(i, 4) + 0.9 * m);
        g.fillStyle = `rgb(${boja})`;
        g.beginPath();
        g.arc(x, y, 0.9 + m * 1.9, 0, 7);
        g.fill();
      }
      return (u = `url(${c.toDataURL()})`);
    };
  })();
  // i: svaka strana gleda u drugi deo istog neba
  const svod = (b, i = 0) =>
    `background:${zvezdano()} ${-i * 290}px ${-i * 170}px/800px,radial-gradient(110% 56% at 50% 28%,color-mix(in srgb,${b} 34%,#11141b),#11141b 74%)`;

  // ---------- okvir ----------
  const stop = () => {
    cancelAnimationFrame(anim);
    clearInterval(retko);
    anim = null;
    zvuk?.pause();
    zvuk = null;
  };

  // Uz „Smanji kretanje“ se crta retko i bez pomeranja. Android to uključi i sam, npr. uz štednju baterije, zato se planete okreću i tada (uvek).
  const petlja = (f, uvek) => {
    stop();
    if (X.mirno && !uvek) {
      retko = setInterval(() => document.hidden || f(0, 0), 300);
      return f(0, 0);
    }
    let z = 0;
    const k = t => {
      anim = requestAnimationFrame(k);
      const d = z ? Math.min(60, t - z) : 16;
      z = t;
      f(t, d);
    };
    anim = requestAnimationFrame(k);
  };

  let prelaz = 0, // tajmer maske pri ulasku i izlasku
    skrol = 0; // dokle je početna bila skrolovana, da povratak bude na isto mesto

  function okvir(html, nazad) {
    stop();
    if (q('.dpc')) skrol = q('.dstr').scrollTop;
    el.innerHTML = `<div class="dnav">${
      nazad ? `<button data-n aria-label="Nazad"><i class="staklo"></i>${NAZAD}</button>` : '<span></span>'
    }<button data-x aria-label="Nazad na mapu neba"><i class="staklo"></i>${ZATV}</button></div>${html}`;
    if (nazad) q('[data-n]').onclick = nazad;
    q('[data-x]').onclick = izadji;
  }

  // strana: šta se prvo otvara, npr. misije posle osvojene nalepnice
  function udji(strana = pocetna) {
    X.S.misija?.kraj();
    X.pauzirajPracenje();
    X.zatvori();
    slikaU('g-put');
    slikaU('g-andromeda');
    slikaU('g-svemir');
    document.getElementById('kartica').hidden = true;
    document.getElementById('traka').hidden = true;
    X.S.cilj = null;
    X.S.pauza = true;
    skrol = 0;
    // otvara se krugom iz svog dugmeta; dok traje misija donje trake nema, pa ostaje poslednje mesto
    const r = document.getElementById('bDeca').getBoundingClientRect();
    if (r.width) {
      el.style.setProperty('--x', r.x + r.width / 2 + 'px');
      el.style.setProperty('--y', r.y + r.height / 2 + 'px');
    }
    el.hidden = false;
    // maska postoji samo dok traje prelaz, jer bi inače usporavala crtanje
    clearTimeout(prelaz);
    el.dataset.maska = 'ulaz';
    strana();
    prelaz = setTimeout(() => delete el.dataset.maska, 900);
  }

  function izadji() {
    stop();
    clearTimeout(prelaz);
    el.dataset.maska = 'izlaz';
    getComputedStyle(el).clipPath; // da prelaz krene od celog ekrana
    el.hidden = true;
    prelaz = setTimeout(() => {
      el.innerHTML = ''; // tek posle prelaza
      delete el.dataset.maska;
    }, 400);
    X.S.pauza = false;
    X.osvezi();
  }

  // nazad: strana „Svemira“ na koju vraća strelica sa kartice
  function naNebo(id, nazad) {
    izadji();
    const o = X.poId[id];
    if (o) X.izaberi(o, true, () => udji(nazad));
  }

  document.getElementById('bDeca').onclick = () => udji();

  // iPhone dugme utisne čim ga prst dotakne, i kad se strana samo skroluje. Zato se pritisak pokaže tek kad prst
  // miruje 90 ms, a čim skrol krene (pointercancel) nestane.
  let pritisak;
  const ceka = da => {
    clearTimeout(pritisak);
    el.toggleAttribute('data-ceka', da);
  };
  el.addEventListener('pointerdown', e => {
    ceka(e.pointerType === 'touch');
    pritisak = setTimeout(ceka, 90, false);
  });
  el.addEventListener('pointerup', () => ceka(false));
  el.addEventListener('pointercancel', () => ceka(true));

  addEventListener('keydown', e => {
    if (el.hidden) return;
    if (e.key === 'Escape') {
      (q('[data-n]') || q('[data-x]')).click();
      e.preventDefault(); // inače bi isti pritisak zatvorio dva ekrana, vidi CloseWatcher u nebo.js
    } else if (e.target.closest('.prs')) return; // prsten sam prima strelice
    else if (e.key === 'ArrowRight') q('[data-d]')?.click();
    else if (e.key === 'ArrowLeft') q('[data-l]')?.click();
  });

  const slusaj = k => (SNIMCI[k] ? `<button class="db" data-z="${esc(k)}">Slušaj</button>` : '');

  function vezZvuk(r = el) {
    r.querySelectorAll('[data-z]').forEach(
      b =>
        (b.onclick = () => {
          if (zvuk && !zvuk.paused) {
            zvuk.pause();
            b.textContent = 'Slušaj';
            return;
          }
          zvuk = new Audio(SNIMCI[b.dataset.z]);
          b.textContent = 'Stani';
          zvuk.onended = zvuk.onerror = () => (b.textContent = 'Slušaj');
          zvuk.play().catch(() => (b.textContent = 'Slušaj'));
        })
    );
  }

  function pocetna() {
    const naj = X.mem.get('kvizNaj', 0),
      nal = Object.keys(X.mem.get('nalepnice', {})).length,
      sve = __misije.MISIJE.length,
      kar = (k, ime, tekst, slika = '<canvas></canvas>') =>
        `<button class="dkar" data-k="${k}"><i>${slika}</i><b>${ime}</b><span>${tekst}</span></button>`;
    okvir(`<div class="dstr"><div class="dpoc dpc"><h1>Svemir</h1>
    ${kar('u', 'Sunčev sistem', 'Gde je ko baš sada?')}
    <h2 class="dza">Za mališane</h2>
    ${kar('p', 'Planete, Sunce i Mesec', 'Obiđi ih redom i zavrti svaku')}
    ${kar('v', 'Veličina', 'Koliko je svemir velik?')}
    ${kar('s', 'Priče', 'Ko živi među zvezdama?')}
    ${kar(
      'm',
      'Misije',
      nal ? `Nalepnice: ${nal}\u00a0od\u00a0${sve}` : 'Pronađi i osvoji nalepnice',
      `<svg viewBox="0 0 100 100" fill="none" stroke-width="9"><circle cx="50" cy="50" r="42" stroke="var(--raise)"/>${
        nal
          ? `<circle cx="50" cy="50" r="42" stroke="var(--accent)" stroke-linecap="round" pathLength="${sve}" stroke-dasharray="${nal} ${sve}" transform="rotate(-90 50 50)"/>`
          : ''
      }<path d="M50 29l6.200 13.300 14.600 1.800-10.800 10 2.800 14.400L50 61.400l-12.800 7.100 2.800-14.400-10.800-10 14.600-1.800z" fill="var(--ink)"/></svg>`
    )}
    ${kar(
      'k',
      'Kviz',
      naj ? `Najbolje: ${naj}\u00a0od\u00a08` : 'Skupi svih osam zvezdica'
    )}
    ${kar(
      'z',
      'Da li znaš?',
      'Zanimljivosti o zvezdama',
      '<svg viewBox="0 0 100 100" fill="none" stroke="var(--ink)" stroke-width="11" stroke-linecap="round"><path d="M30 34a20 20 0 1 1 30 17c-7 4-10 8-10 15"/><path d="M50 86h.01" stroke="var(--accent)" stroke-width="14"/></svg>'
    )}</div></div>`);
    q('.dstr').scrollTop = skrol;
    const [sis, pla, vel, pri, kvi] = [...el.querySelectorAll('canvas')].map(c =>
      platno(c, c.clientWidth, c.clientHeight)
    );
    const crtajSistem = __sistem.mali(sis);
    const odKad = X.mirno ? 0 : performance.now() + (el.dataset.maska === 'ulaz' ? 520 : 0);
    // crta se samo ono što je na ekranu, a ostalo jednom, da ne bude prazno kad se do njega dođe
    const vidljive = new Set(),
      nacrtane = new Set(),
      oko = new IntersectionObserver(
        l => l.forEach(x => vidljive[x.isIntersecting ? 'add' : 'delete'](x.target.dataset.k)),
        { root: q('.dstr'), rootMargin: '60px' }
      ),
      crtaj = (k, f) => {
        if ((vidljive.has(k) || !nacrtane.has(k)) && f() !== false) nacrtane.add(k);
      };
    el.querySelectorAll('.dkar').forEach(k => oko.observe(k));
    let a = 0;
    petlja((t, d) => {
      a += d * 0.012;
      crtaj('u', () => crtajSistem(d));
      // prvo 3D crtanje zastane i do pola sekunde, pa čeka da krug iz dugmeta stigne do kraja
      if (t < odKad) return;
      q('.dpc').dataset.slike = '';
      crtaj('p', () => planeta(pla, 'saturn', a, 0.9, t));
      crtaj('s', () => sazv(pri, 'Ori', 1, t));
      crtaj('v', () => {
        const g = vel.getContext('2d'),
          w = vel.width;
        g.clearRect(0, 0, w, w);
        galaksija(g, 'g-put', w / 2, w / 2, w * 0.62, t, 0.62, true);
      });
      crtaj('k', () => planeta(kvi, 'zemlja', a, 0.84, t));
    });
    q('[data-k=u]').onclick = () => __sistem.otvori();
    q('[data-k=m]').onclick = __misije.album;
    q('[data-k=v]').onclick = velicine;
    q('[data-k=p]').onclick = () => planete(0);
    q('[data-k=s]').onclick = price;
    q('[data-k=k]').onclick = kviz;
    q('[data-k=z]').onclick = znas;
  }

  // ---------- planete ----------
  // Dodir na zamišljenoj lopti (x udesno, y nagore, z ka nama); van lopte prelazi u blagu krivu, da okret ne preskoči.
  const naLopti = (x, y) => {
    const d = x * x + y * y,
      z = d < 0.5 ? Math.sqrt(1 - d) : 0.5 / Math.sqrt(d),
      l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l];
  };

  const okretOd = (a, b) => {
    const x = a[1] * b[2] - a[2] * b[1],
      y = a[2] * b[0] - a[0] * b[2],
      z = a[0] * b[1] - a[1] * b[0],
      s = Math.hypot(x, y, z),
      u = s && Math.atan2(s, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / s;
    return [x * u, y * u, z * u];
  };

  const matrica = ([x, y, z]) => {
    const u = Math.hypot(x, y, z);
    if (!u) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    x /= u;
    y /= u;
    z /= u;
    const c = Math.cos(u),
      s = Math.sin(u),
      t = 1 - c;
    return [
      t * x * x + c,
      t * x * y + s * z,
      t * x * z - s * y,
      t * x * y - s * z,
      t * y * y + c,
      t * y * z + s * x,
      t * x * z + s * y,
      t * y * z - s * x,
      t * z * z + c,
    ];
  };

  function planete(i0) {
    okvir(
      `<div class="dplan tam" tabindex="-1">${D_PLANETE.map(
        ([, ime, b, , id, cinj], i) => `<article class="dpl" style="${svod(
          b,
          i
        )}" aria-label="${ime}"><div><h2>${ime}</h2><button class="lop" aria-label="Zavrti: ${ime}"><canvas></canvas></button>
    <div class="dcin"><p aria-live="polite"></p><div class="dtac" aria-hidden="true">${'<i></i>'.repeat(
      cinj.length
    )}</div><div class="dred"><button class="db g" data-j>Reci mi još</button><span data-s></span></div></div>
    ${id ? `<button class="db" data-g="${id}">Gde je na nebu?</button>` : '<span class="db dpra"></span>'}</div></article>`
      ).join('')}</div>
    <div class="dstre"><button data-l aria-label="Prethodna">${NAZAD}</button><span></span><button data-d aria-label="Sledeća">${DALJE}</button></div>`,
      pocetna
    );
    const sk = q('.dplan'),
      kar = [...el.querySelectorAll('.dpl')],
      st = kar.map(() => ({ a: 0, v: 0.018, c: 0, o: matrica([0, 0, 0]), w: [0, 0, 0] }));
    let sad = -1; // a, v: sopstveno okretanje; o, w: okret i brzina od prsta
    const crtajPl = i =>
        planeta(q('canvas', kar[i]), D_PLANETE[i][0], st[i].a, undefined, undefined, st[i].o),
      okreni = (s, w) => {
        if (window.P3) s.o = P3.puta(matrica(w), s.o);
      };
    kar.forEach((e, i) => {
      const [k, , , , , cinj] = D_PLANETE[i],
        pisi = () => {
          q('p', e).textContent = cinj[st[i].c];
          e.querySelectorAll('.dtac i').forEach((x, j) => x.classList.toggle('ova', j === st[i].c));
          q('[data-s]', e).innerHTML = slusaj(k + '-' + (st[i].c + 1));
          vezZvuk(q('[data-s]', e));
        };
      pisi();
      q('[data-j]', e).onclick = () => {
        zvuk?.pause();
        st[i].c = (st[i].c + 1) % cinj.length;
        st[i].v += 0.12;
        pisi();
      };
      const s = st[i],
        lop = q('.lop', e);
      let x = 0,
        y = 0,
        t = 0,
        tacka,
        vukao = false; // tačka pod prstom ide za prstom, a posle puštanja planeta nastavlja istom brzinom
      const mesto = d => {
        const r = lop.getBoundingClientRect(),
          R = (r.width / 2) * (UDEO[k] || 1);
        return naLopti((d.clientX - r.left - r.width / 2) / R, (r.top + r.height / 2 - d.clientY) / R);
      };
      lop.onpointerdown = d => {
        if (!d.isPrimary) return;
        x = d.clientX;
        y = d.clientY;
        t = d.timeStamp;
        tacka = mesto(d);
        vukao = Math.hypot(...s.w) > 0.001;
        s.w = [0, 0, 0];
        s.v = 0;
        s.drzi = true;
        lop.setPointerCapture(d.pointerId);
      };
      lop.onpointermove = d => {
        if (!s.drzi || !d.isPrimary) return;
        const p = mesto(d),
          w = okretOd(tacka, p),
          dt = Math.max(4, d.timeStamp - t);
        if (!window.P3) s.a += ((w[1] * TW) / 2 / pi) * (k === 'venera' ? -1 : 1);
        okreni(s, w);
        s.w = s.w.map((v, j) => {
          const n = v * 0.4 + (w[j] / dt) * 0.6;
          return Math.max(-0.03, Math.min(0.03, n));
        });
        tacka = p;
        t = d.timeStamp;
        if (Math.hypot(d.clientX - x, d.clientY - y) > 8) vukao = true;
      };
      lop.onpointerup = lop.onpointercancel = d => {
        if (!d.isPrimary) return;
        s.drzi = false;
        if (!vukao || d.timeStamp - t > 80) s.w = [0, 0, 0];
      }; // prst je stao pre puštanja, pa staje i planeta
      lop.onclick = d => {
        if (vukao && d.detail) return;
        s.v = Math.min(1.1, s.v + 0.45);
      };
      const g = q('[data-g]', e);
      if (g) g.onclick = () => naNebo(g.dataset.g, () => planete(i));
    });
    const novi = i => {
      if (i === sad || !kar[i]) return;
      sad = i;
      zvuk?.pause();
      q('.dstre span').textContent = `${i + 1} od ${kar.length}`;
      q('[data-l]').disabled = !i;
      q('[data-d]').disabled = i === kar.length - 1;
      for (const j of [i, i - 1, i + 1])
        if (kar[j]) {
          const c = q('canvas', kar[j]);
          if (!c.dataset.v) {
            platno(c, q('.lop', kar[j]).clientWidth * 1.4);
            c.dataset.v = 1;
          }
        }
    };
    const idi = i => sk.scrollTo({ left: i * sk.clientWidth, behavior: X.mirno ? 'auto' : 'smooth' });
    q('[data-l]').onclick = () => idi(sad - 1);
    q('[data-d]').onclick = () => idi(sad + 1);
    sk.onscroll = () => novi(Math.round(sk.scrollLeft / sk.clientWidth));
    sk.scrollLeft = i0 * sk.clientWidth;
    novi(i0);
    petlja((t, d) => {
      const s = st[sad];
      if (!s.drzi) {
        s.v += (0.018 - s.v) * Math.min(1, d * 0.0014);
        s.a += s.v * d;
        if (d && Math.hypot(...s.w) > 1e-5) {
          okreni(
            s,
            s.w.map(v => v * d)
          );
          s.w = s.w.map(v => v * Math.exp(-d * 0.0013));
        }
      }
      crtajPl(sad);
      const x = sk.scrollLeft / sk.clientWidth,
        j = x > sad ? sad + 1 : sad - 1;
      if (Math.abs(x - sad) > 0.02 || !st[j]?.g) {
        const k = [sad - 1, sad + 1].find(i => st[i] && (!st[i].g || i === j));
        if (k !== undefined && crtajPl(k)) st[k].g = 1;
      }
    }, true);
  }

  // ---------- da li znaš ----------
  // Izmešane zanimljivosti iz kataloga. Mesto se pamti, pa se nijedna ne ponovi dok ne prođu sve.
  let cinjenice = [],
    koja = 0;
  function znas() {
    const ima = Object.keys(KATALOG).filter(id => KATALOG[id].deca && X.poId[id]);
    if (ima.length !== cinjenice.length) {
      // prvi put, ili su u međuvremenu stigle zvezde
      cinjenice = ima
        .map(id => [Math.random(), id])
        .sort((a, b) => a[0] - b[0])
        .map(x => x[1]);
      koja = 0;
    }
    okvir(
      `<div class="dplan tam"><article class="dpl dzn" style="${svod(
        '#5b7fd6'
      )}"><div><h2>Da li znaš?</h2><span class="dsl"></span><div class="dcin"><div aria-live="polite"><b></b><p></p></div><button class="db g" data-j>Još jedna</button></div><button class="db" data-g>Gde je na nebu?</button><small></small></div></article></div>`,
      pocetna
    );
    const pisi = () => {
      const o = X.poId[cinjenice[koja]],
        { deca, slika } = KATALOG[o.id],
        okv = q('.dsl');
      okv.innerHTML = X.slicica(o, X.vreme(), 480);
      okv.querySelectorAll('[data-saz]').forEach(c => sazv(c, c.dataset.saz));
      q('.dcin b').textContent = o.ime;
      q('.dcin p').textContent = deca;
      q('small').innerHTML = slika ? X.autorSlike(o) : '';
    };
    pisi();
    q('[data-j]').onclick = () => {
      koja = (koja + 1) % cinjenice.length;
      pisi();
    };
    q('[data-g]').onclick = () => naNebo(cinjenice[koja], znas);
  }

  // ---------- priče ----------
  function price() {
    okvir(
      `<div class="dstr"><div class="dpoc"><h1>Priče sa neba</h1><div class="dgrid">${D_PRICE.map(
        ([, , n], i) => `<button data-i="${i}"><canvas></canvas>${esc(n)}</button>`
      ).join('')}</div></div></div>`,
      pocetna
    );
    el.querySelectorAll('.dgrid button').forEach((b, i) => {
      const c = q('canvas', b),
        r = c.getBoundingClientRect();
      platno(c, r.width, r.height);
      sazv(c, D_PRICE[i][1], 1);
      b.onclick = () => prica(i);
    });
  }

  // Ništa ako je sazvežđe na nebu koje mapa pokazuje, inače kad se vidi.
  function kadSeVidi(o) {
    const t = X.vreme();
    if (X.altU(o, t)[0] > 10) return ''; // niže je deo sazvežđa ispod horizonta
    const nn = X.noc(),
      w = nn && X.prozor(o, ...nn);
    if (w) return `Vidi se ${X.kad(w.od).replace(' u ', ' od ')}.`;
    if (90 - Math.abs(X.S.mesto.la - o.de) < X.dovoljnoVisoko(o)) return 'Sa ove lokacije se ne vidi.';
    // mesec kad je najviše oko 22 h: Sunce je tada 150° zapadnije, a na 0° je 20. marta
    const dan = ((((o.ra - 150) % 360) + 360) % 360) / 0.9856,
      mesec = new Date(2001, 2, 20 + dan).toLocaleDateString('sr-Latn-RS', { month: 'long' });
    return `Najbolje se vidi u ${mesec.replace(/bar$/, 'br')}u.`;
  }

  function prica(i, s = 0) {
    const [k, sz, nas, boja, str] = D_PRICE[i];
    let kol = s / (str.length - 1);
    okvir(
      `<div class="dcit tam" style="${svod(boja, i)}"><canvas aria-hidden="true"></canvas><div><h2>${esc(
        nas
      )}</h2><p aria-live="polite"></p><div class="dred"></div></div></div><div class="dstre"><button data-l aria-label="Prethodna strana">${NAZAD}</button><span></span><button data-d aria-label="Sledeća strana">${DALJE}</button></div>`,
      price
    );
    const c = q('canvas'),
      vel = () => {
        const r = c.getBoundingClientRect();
        if (Math.round(r.height * Math.min(3, devicePixelRatio || 1)) !== c.height)
          platno(c, r.width, r.height);
      };
    const pisi = () => {
      const o = X.poId['s.' + sz],
        kad = s === str.length - 1 && o ? kadSeVidi(o) : '';
      zvuk?.pause();
      q('p').textContent = str[s];
      q('.dstre span').textContent = `${s + 1} od ${str.length}`;
      q('[data-l]').disabled = !s;
      q('[data-d]').disabled = s === str.length - 1;
      q('.dred').innerHTML =
        slusaj(k + '-' + (s + 1)) +
        (kad
          ? `<span class="dkad">${kad}</span>`
          : s === str.length - 1
          ? '<button class="db g" data-g>Pronađi na nebu</button>'
          : '');
      vezZvuk(q('.dred'));
      const g = q('[data-g]');
      if (g) g.onclick = () => naNebo('s.' + sz, () => prica(i, s));
      if (X.mirno) {
        c.height = 0;
        vel();
        sazv(c, sz, s / (str.length - 1));
      }
    };
    q('[data-l]').onclick = () => {
      if (s) {
        s--;
        pisi();
      }
    };
    q('[data-d]').onclick = () => {
      if (s < str.length - 1) {
        s++;
        pisi();
      }
    };
    c.style.minHeight = 0;
    pisi();
    petlja((t, d) => {
      vel();
      const cilj = s / (str.length - 1);
      kol += (cilj - kol) * Math.min(1, d * 0.003);
      sazv(c, sz, X.mirno ? cilj : kol, t);
    });
  }

  // ---------- koliko je svemir velik ----------
  const slike = {},
    slikaU = n => (slike[n] ??= Object.assign(new Image(), { src: n + '.webp' })),
    okej = i => i.complete && i.naturalWidth > 0;
  const glad = X.meko,
    hes = (i, k) => (Math.abs(Math.sin(i * 127.1 + k * 311.7)) * 43758.5453) % 1;
  const sjajU = {}; // sjaj se za svaku boju nacrta jednom, pa se samo uvećava

  function odsjaj(g, x, y, r, b, a = 1) {
    const s = (sjajU[b] ??= (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const h = c.getContext('2d'),
          q = h.createRadialGradient(128, 128, 0, 128, 128, 128);
        q.addColorStop(0, `rgba(${b},1)`);
        q.addColorStop(0.3, `rgba(${b},.38)`);
        q.addColorStop(1, `rgba(${b},0)`);
        h.fillStyle = q;
        h.fillRect(0, 0, 256, 256);
        return c;
      })()),
      p = g.globalAlpha;
    g.globalAlpha = p * a;
    g.drawImage(s, x - r, y - r, r * 2, r * 2);
    g.globalAlpha = p;
  }

  // Galaksija se okreće tako da joj kraci zaostaju, kao prave.
  function galaksija(g, n, x, y, R, t, ky = 0.62, nag = 0) {
    const s = slikaU(n),
      a = (-t / 90000) * 2 * pi;
    if (!okej(s)) return odsjaj(g, x, y, R * 0.5, '255,225,180', 0.7);
    g.save();
    g.translate(x, y);
    if (nag) g.rotate(nag === true ? -0.35 : nag);
    g.scale(1, ky);
    g.save();
    g.rotate(a);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(s, -R, -R, R * 2, R * 2);
    if (R > 90)
      for (let i = 0; i < 46; i++) {
        const r = R * (0.16 + 0.7 * hes(i, 1)),
          u = hes(i, 2) * 7,
          tr = 0.5 + 0.5 * Math.sin(t / 500 + i * 2.1),
          v = Math.min(9, R * 0.011) * (0.6 + tr);
        g.fillStyle = `rgba(${['190,215,255', '255,240,215', '255,190,205'][i % 3]},${0.25 + tr * 0.6})`;
        g.beginPath();
        g.ellipse(Math.cos(u) * r, Math.sin(u) * r, v * 0.5, v * 0.5, 0, 0, 7);
        g.fill();
      }
    g.restore();
    g.globalCompositeOperation = 'lighter';
    odsjaj(g, 0, 0, R * 0.34, '255,226,175', 0.55 + 0.06 * Math.sin(t / 900));
    g.restore();
  }

  const lin = (g, x0, y0, x1, y1, ...b) => {
    const q = g.createLinearGradient(x0, y0, x1, y1);
    b.forEach((c, i) => q.addColorStop(i / (b.length - 1), c));
    return q;
  };

  const D2 = {},
    putanja = d => (D2[d] ??= new Path2D(d));
  const LIK = {
    // crteži na mreži 700 x 700
    dete(g, t) {
      const ud = (x, y, x2, y2, w, b) => {
          g.strokeStyle = b;
          g.lineWidth = w;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x2, y2);
          g.stroke();
        },
        krug = (x, y, r, b) => {
          g.fillStyle = b;
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fill();
        },
        m = Math.sin(t / 260) * 26,
        KO = '#f3b98e',
        SE = '#dd9668',
        MA = '#e9a915';
      g.fillStyle = 'rgba(20,60,30,.22)';
      g.beginPath();
      g.ellipse(350, 684, 130, 14, 0, 0, 7);
      g.fill();
      // pantalone i patike
      g.fillStyle = lin(g, 280, 0, 420, 0, '#3d5cc9', '#2f4bb0', '#233a8f');
      g.fill(putanja('M280 430h140l-6 212h-58l-6-140-6 140h-58z'));
      g.fillStyle = '#5f7be0';
      g.fillRect(284, 628, 60, 14);
      g.fillRect(356, 628, 60, 14);
      g.strokeStyle = 'rgba(15,25,80,.35)';
      g.lineWidth = 4;
      g.stroke(putanja('M350 468v36M300 462q4 22 22 24M400 462q-4 22-22 24'));
      g.fillStyle = '#d63a1e';
      g.beginPath();
      g.roundRect(262, 640, 84, 42, [26, 14, 8, 8]);
      g.roundRect(354, 640, 84, 42, [14, 26, 8, 8]);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.roundRect(260, 672, 88, 12, 6);
      g.roundRect(352, 672, 88, 12, 6);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.stroke(putanja('M306 650l16 8M302 660l14 7M394 650l-16 8M398 660l-14 7'));
      // spuštena ruka, vrat, majica
      ud(276, 300, 232, 392, 32, KO);
      krug(227, 404, 21, KO);
      ud(227, 404, 240, 418, 13, KO);
      ud(290, 284, 262, 330, 50, MA);
      g.fillStyle = SE;
      g.beginPath();
      g.roundRect(326, 206, 48, 62, 18);
      g.fill();
      g.fillStyle = lin(g, 260, 0, 440, 0, '#ffdb5c', '#ffcf33', '#eeb01c');
      g.fill(putanja('M322 248q28 26 56 0 58 4 60 56l-6 146q-82 22-164 0l-6-146q2-52 60-56z'));
      g.strokeStyle = MA;
      g.lineWidth = 8;
      g.stroke(putanja('M322 249q28 27 56 0'));
      g.lineWidth = 6;
      g.stroke(putanja('M270 440q80 20 160 0'));
      g.fillStyle = '#d63a1e';
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const u = (i * pi) / 5 - pi / 2,
          r = i % 2 ? 18 : 38;
        g.lineTo(350 + Math.cos(u) * r, 354 + Math.sin(u) * r);
      }
      g.fill();
      // ruka koja maše
      ud(456 + m * 0.2, 238, 516 + m, 140, 32, KO);
      krug(520 + m, 126, 24, KO);
      for (const [x, y] of [
        [-20, -26],
        [-4, -34],
        [13, -32],
        [26, -20],
      ])
        ud(520 + m + x * 0.5, 126 + y * 0.5, 520 + m + x, 126 + y, 12, KO);
      ud(508 + m, 134, 492 + m, 126, 12, KO);
      ud(412, 286, 470 + m * 0.25, 218, 50, '#f3b91f');
      // glava
      krug(262, 154, 19, KO);
      krug(438, 154, 19, KO);
      krug(262, 155, 9, SE);
      krug(438, 155, 9, SE);
      g.fillStyle = lin(g, 270, 70, 430, 235, '#ffd9b8', '#f8c39b', '#e8a679');
      g.beginPath();
      g.ellipse(350, 148, 87, 85, 0, 0, 7);
      g.fill();
      g.fillStyle = lin(g, 260, 40, 440, 140, '#935f38', '#5a3420');
      g.fill(
        putanja('M260 146q-14-112 90-114 106 0 90 114-4-26-22-50-24 6-52-8 6 10 4 16-46-2-68-28-8 38-42 70z')
      );
      g.strokeStyle = 'rgba(255,205,150,.35)';
      g.lineWidth = 7;
      g.stroke(putanja('M296 66q26-20 58-18'));
      const tr = t % 3800 < 130 ? 0.12 : 1;
      for (const x of [318, 384]) {
        g.fillStyle = '#23183f';
        g.beginPath();
        g.ellipse(x, 156, 11, 14 * tr, 0, 0, 7);
        g.fill();
        if (tr === 1) krug(x + 4, 150, 4, '#fff');
      }
      g.strokeStyle = '#6b4128';
      g.lineWidth = 6;
      g.stroke(putanja('M304 130q13-9 27-3M371 127q14-6 27 3'));
      g.fillStyle = 'rgba(235,110,90,.38)';
      g.beginPath();
      g.ellipse(294, 184, 16, 10, 0, 0, 7);
      g.ellipse(408, 184, 16, 10, 0, 0, 7);
      g.fill();
      g.strokeStyle = SE;
      g.lineWidth = 5;
      g.stroke(putanja('M346 172q6 6 12 0'));
      g.fillStyle = '#8c2418';
      g.fill(putanja('M322 188q29 9 58 0-4 32-29 32t-29-32z'));
      g.fillStyle = '#fff';
      g.fill(putanja('M325 189q26 8 52 0l-2 8q-24 7-48 0z'));
      g.fillStyle = '#ee7a68';
      g.beginPath();
      g.ellipse(351, 213, 14, 6, 0, 0, 7);
      g.fill();
    },
    kit(g, t) {
      g.fillStyle = 'rgba(20,60,30,.2)';
      g.beginPath();
      g.ellipse(330, 660, 300, 16, 0, 0, 7);
      g.fill();
      g.save();
      g.translate(350, 380 + Math.sin(t / 900) * 9);
      g.rotate(Math.sin(t / 1300) * 0.02);
      g.translate(-350, -380);
      g.save();
      g.translate(560, 350);
      g.rotate(Math.sin(t / 420) * 0.1);
      g.translate(-560, -350);
      g.fillStyle = lin(g, 0, 220, 0, 460, '#5e97c9', '#2b5a8c');
      g.fill(putanja('M520 330q70-10 96-74 60 6 76 64-26 42-92 50 44 26 50 76-62 14-112-46-20-30-18-70z'));
      g.restore();
      g.fillStyle = lin(g, 0, 230, 0, 500, '#7db3df', '#3f7bb3', '#28588c');
      g.fill(putanja('M8 356q12-116 210-120 200 2 352 104l-10 74q-130 78-336 74Q22 470 8 356z'));
      g.fillStyle = lin(g, 0, 390, 0, 490, '#f3fafe', '#a9c9e2');
      g.fill(putanja('M12 378q130 46 344 32 40 44-68 74-120 12-196-14-70-24-80-92z'));
      g.strokeStyle = 'rgba(60,110,155,.55)';
      g.lineWidth = 3.5;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(40 + i * 9, 402 + i * 13);
        g.quadraticCurveTo(180, 424 + i * 11, 330 - i * 16, 420 + i * 11);
        g.stroke();
      }
      g.fillStyle = lin(g, 250, 420, 330, 540, '#3f7bb3', '#234d7c');
      g.save();
      g.translate(270, 424);
      g.rotate(Math.sin(t / 700) * 0.12);
      g.fill(putanja('M-30 0q40 96 118 116-2-66-40-116z'));
      g.restore();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(112, 350, 14, 0, 7);
      g.fill();
      g.fillStyle = '#10203c';
      g.beginPath();
      g.arc(109, 351, 9, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(106, 347, 3, 0, 7);
      g.fill();
      g.strokeStyle = '#1f4672';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(30, 372);
      g.quadraticCurveTo(80, 392, 140, 386);
      g.stroke();
      const f = (t / 2600) % 1;
      g.strokeStyle = `rgba(255,255,255,${0.85 * (1 - f)})`;
      g.lineCap = 'round';
      g.lineWidth = 12;
      for (const k of [-1, -0.35, 0.35, 1]) {
        g.beginPath();
        g.moveTo(196, 236 - f * 40);
        g.quadraticCurveTo(196 + k * 26, 150 - f * 60, 196 + k * (64 + f * 34), 178 - f * 40);
        g.stroke();
      }
      g.restore();
    },
    toranj(g, t) {
      g.fillStyle = 'rgba(20,60,30,.2)';
      g.beginPath();
      g.ellipse(350, 694, 110, 9, 0, 0, 7);
      g.fill();
      g.fillStyle = lin(g, 345, 0, 355, 0, '#ff6a4a', '#c22f14');
      g.fill(putanja('M346 6h8l4 180h-16z'));
      g.fillStyle = '#fff';
      for (const y of [44, 92, 140]) g.fillRect(345 - y / 60, y, 10 + y / 30, 22);
      const be = lin(g, 326, 0, 374, 0, '#aeb6c6', '#fbfcff', '#c6ccd8', '#8f98ab');
      g.fillStyle = be;
      g.fill(putanja('M336 270h28l4 226h-36z'));
      g.fill(putanja('M334 184h32v56h-32z'));
      g.fillStyle = lin(g, 330, 0, 450, 0, '#e8ebf2', '#a6aec0');
      g.fill(putanja('M352 486h14l84 208h-28z'));
      g.fillStyle = lin(g, 250, 0, 350, 0, '#c4cbd9', '#fbfcff');
      g.fill(putanja('M348 486h-14l-84 208h28z'));
      g.fillStyle = '#d5dae5';
      g.fill(putanja('M343 486h14v208h-14z'));
      g.fillStyle = lin(g, 290, 0, 410, 0, '#c8cfdd', '#ffffff', '#a4adbf');
      g.fill(putanja('M306 226h88l18 20-6 34-22 14h-68l-22-14-6-34z'));
      g.fillStyle = lin(g, 290, 0, 410, 0, '#163a66', '#6fb7ea', '#12305a');
      g.fill(putanja('M291 247h118l-3 18H294z'));
      if (t % 1600 < 800) odsjaj(g, 350, 8, 26, '255,60,40', 1);
    },
    planina(g) {
      g.fillStyle = lin(g, 0, 250, 0, 600, '#93a7c9', '#b9cbe2');
      g.fill(putanja('M-40 600L70 400l50 40 90-130 110 150 200-190 80 100 60-50 80 280z'));
      g.fillStyle = lin(g, 0, 120, 0, 600, '#7c88a8', '#5d6a8b', '#6f8397');
      g.fill(putanja('M-20 600L190 330l60 40 110-250 90 150 60-20 230 350z'));
      g.fillStyle = lin(g, 360, 120, 700, 600, '#4b567a', '#36415f', '#55667f');
      g.fill(putanja('M360 120l90 150 60-20 230 350H352l30-120-34-90 28-110z'));
      g.fillStyle = 'rgba(30,38,66,.35)';
      g.fill(putanja('M450 270l60-20 230 350H560l-60-150z'));
      g.fill(putanja('M250 370l40 90-30 140H60l130-270z'));
      g.fillStyle = lin(g, 290, 0, 450, 0, '#ffffff', '#ffffff', '#cddcf2');
      g.fill(putanja('M360 120l-76 172 30-16 14 44 30-52 22 66 26-64 20 40 24-40-4-10z'));
      g.fill(putanja('M190 330l-34 44 22-6 14 26 18-34 22 14-10-20z'));
      g.fill(putanja('M510 250l-24 10 14 34 14-20 16 30 6-18z'));
      g.fillStyle = 'rgba(120,150,205,.4)';
      g.fill(putanja('M360 120l16 130-6 32 10 52 26-64 20 40 24-40z'));
    },
  };

  const TLO = {
    dete: [1.313, 0.98, 0],
    kit: [30.4, 0.9, 1.2],
    toranj: [207, 0.992, 0],
    planina: [12900, 0.857, 0],
  }; // širina crteža u metrima, gde dodiruje tlo, visina iznad tla
  const AJ = 1.496e11,
    STAZE = [
      ['merkur', 0.387, 5, 4.1],
      ['venera', 0.723, 8, 1.6],
      ['zemlja', 1, 10, 1],
      ['mars', 1.524, 7, 0.53],
      ['jupiter', 5.2, 12, 0.19],
      ['saturn', 9.58, 10, 0.105],
      ['uran', 19.2, 8.5, 0.055],
      ['neptun', 30.07, 8.5, 0.036],
    ];
  const svemirU = {}; // slike koje se nacrtaju jednom, pa se samo uvećavaju i pomeraju
  const jednom = (k, n, f) =>
    (svemirU[k] ??= (() => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d');
      g.translate(n / 2, n / 2);
      f(g, n / 2);
      return c;
    })());
  const pojas = () =>
    jednom('pojas', 512, (g, R) => {
      g.fillStyle = '#c9b8a0';
      for (let k = 0; k < 260; k++) {
        const r = R * (0.72 + 0.27 * hes(k, 1)),
          v = hes(k, 2) * 7;
        g.globalAlpha = 0.25 + 0.75 * hes(k, 3);
        g.fillRect(Math.cos(v) * r, Math.sin(v) * r, 2.2, 2.2);
      }
    });
  const ort = () =>
    jednom('ort', 640, (g, R) => {
      g.fillStyle = '#cfe4ff';
      for (let k = 0; k < 900; k++) {
        const z = 2 * hes(k, 1) - 1,
          r = R * 0.98 * Math.sqrt(1 - z * z) * (0.72 + 0.28 * hes(k, 4)),
          v = hes(k, 2) * 6.283;
        g.globalAlpha = 0.2 + 0.6 * hes(k, 3);
        g.beginPath();
        g.arc(Math.cos(v) * r, Math.sin(v) * r, 1 + hes(k, 5), 0, 7);
        g.fill();
      }
    });
  const MI = [-0.3, 0.13],
    PRIV = [0.1, -0.03]; // gde su u Lanijakei Mlečni put i Veliki privlačnik, kao deo njene širine
  const lanijakea = () =>
    jednom('lanijakea', 900, (g, R) => {
      // pritoke od galaksija spajaju se u tokove koji teku ka Velikom privlačniku
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      const [px, py] = PRIV.map(v => v * 2 * R);
      odsjaj(g, px * 0.3, 0, R * 0.8, '80,80,230', 0.3);
      const tok = (x, y, mx, my, x2, y2, w, a, b, n, k) => {
        g.strokeStyle = lin(g, x, y, x2, y2, a, b);
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(mx, my, x2, y2);
        g.stroke();
        for (let i = 0; i < n; i++) {
          const u = hes(k * 31 + i, 5),
            z = 1 - u,
            sir = R * 0.07 * (z + 0.25);
          odsjaj(
            g,
            z * z * x + 2 * z * u * mx + u * u * x2 + (hes(k * 17 + i, 6) - 0.5) * sir,
            z * z * y + 2 * z * u * my + u * u * y2 + (hes(k * 13 + i, 7) - 0.5) * sir,
            2.5 + 6 * hes(k + i, 8) ** 2,
            i % 4 ? '185,200,255' : '255,215,170',
            0.9
          );
        }
      };
      [
        [MI[0] * 2 + 0.2, MI[1] * 2 - 0.02],
        [-0.32, -0.3],
        [0.02, -0.42],
        [0.52, -0.3],
        [0.62, 0.14],
        [0.22, 0.4],
      ].forEach(([hx, hy], h) => {
        hx *= R;
        hy *= R;
        const sm = Math.atan2(hy - py, hx - px);
        tok(
          hx,
          hy,
          (hx + px) / 2 - (hy - py) * 0.35,
          (hy + py) / 2 + (hx - px) * 0.35,
          px,
          py,
          5,
          'rgba(130,150,255,.4)',
          'rgba(255,214,170,.6)',
          26,
          h + 1
        );
        for (let i = 0; i < 9; i++) {
          const k = h * 9 + i,
            v = sm + (i / 8 - 0.5) * 2.7,
            d = R * (0.2 + 0.22 * hes(k, 2)),
            x = hx + Math.cos(v) * d,
            y = hy + Math.sin(v) * d * 0.85;
          tok(
            x,
            y,
            (x + hx) / 2 + Math.cos(sm) * d * 0.35,
            (y + hy) / 2 + Math.sin(sm) * d * 0.35,
            hx,
            hy,
            2,
            'rgba(90,110,255,0)',
            'rgba(125,150,255,.5)',
            13,
            k + 20
          );
        }
      });
      odsjaj(g, px, py, R * 0.13, '255,226,175', 0.8);
    });
  // daleka superjata, za prelaz ka celom svemiru; ivica se gubi
  const superjata = () =>
    jednom('superjata', 1100, (g, R) => {
      const s = lanijakea();
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 520; k++) {
        const x = (hes(k, 1) * 2 - 1) * R,
          y = (hes(k, 2) * 2 - 1) * R,
          r = Math.hypot(x, y) / R,
          e = (R / 11) * (1 + 1.1 * hes(k, 3));
        if (r > 0.98 || r < 0.075) continue;
        g.save();
        g.globalAlpha = (1 - glad(0.55, 0.98, r)) * (0.35 + 0.5 * hes(k, 4));
        g.translate(x, y);
        g.rotate(k * 1.7);
        g.drawImage(s, -e / 2, -e / 2, e, e);
        g.restore();
      }
    });
  // bezbroj slabijih zvezda oko Sunca, ravnomerno po lopti; nisu iz baze, samo popunjavaju
  const sitneZvezde = () =>
    jednom('sitne', 800, (g, R) => {
      for (let k = 0; k < 900; k++) {
        const z = 2 * hes(k, 1) - 1,
          r = R * 0.98 * Math.cbrt(hes(k, 3)) * Math.sqrt(1 - z * z),
          v = hes(k, 2) * 6.283;
        g.globalAlpha = 0.25 + 0.55 * hes(k, 4);
        odsjaj(
          g,
          Math.cos(v) * r,
          Math.sin(v) * r,
          2 + 3 * hes(k, 5),
          ['205,220,255', '255,244,225', '255,205,165'][k % 3]
        );
      }
    });
  const SVG_GOD = 9.461e15,
    POZNATE = [
      'Sirius',
      'Vega',
      'Arcturus',
      'Aldebaran',
      'Regulus',
      'Spica',
      'Polaris',
      'Antares',
      'Betelgeuse',
      'Rigel',
    ],
    CRVENE = ['z.Betelgeuse', 'z.Antares', 'z.Aldebaran', 'z.Arcturus', 'z.Gacrux'];

  function velicine() {
    window.P3?.ucitajSve(); // sve odmah, da učitavanje ne zapne usred prelaza
    const L = D_VELICINA,
      n = L.length,
      KY = 0.62,
      [MES, ZEM, SUN, KOM, ZVE, GAL, GRU, LAN, SVE] = [
        'mesec',
        'zemlja',
        'sunce',
        'komsija',
        'zvezde',
        'galaksija',
        'grupa',
        'lanijakea',
        'svemir',
      ].map(k => L.findIndex(l => l[0] === k)),
      G = L[GAL][2];
    let C;
    const mesta = t => {
      // gde je šta; Mlečni put se okreće, pa se Sunce kreće oko njegovog središta
      C = [[0, 0]];
      for (let i = 0; i < MES; i++) {
        const [e, d, v] = TLO[L[i][0]],
          x = i ? C[i - 1][0] + (L[i - 1][2] + L[i][2]) * 0.56 : 0;
        C[i] = [x, -(d - 0.5) * e - v];
      }
      for (let i = MES; i <= SUN; i++) C[i] = [C[i - 1][0] + (L[i - 1][2] + L[i][2]) * 0.56, 0];
      for (let i = SUN + 1; i <= ZVE; i++) C[i] = C[SUN];
      const k = L[KOM][2],
        u = 0.55 - (t / 90000) * 2 * pi,
        b = L[GRU][2],
        l = L[LAN][2];
      C[KOM] = [C[SUN][0] + 0.2 * k, C[SUN][1] - 0.16 * k];
      C[GAL] = [C[SUN][0] - Math.cos(u) * 0.27 * G, -Math.sin(u) * 0.27 * G * KY];
      C[GRU] = C[SVE] = [C[GAL][0] + 0.2 * b, C[GAL][1] - 0.12 * b];
      C[LAN] = [C[GRU][0] - MI[0] * l, C[GRU][1] - MI[1] * l];
    };
    okvir(
      `<div class="dvs"><canvas aria-hidden="true"></canvas><div class="dcin"><h2></h2><b></b><p aria-live="polite"></p><span data-s></span><div class="dvr"><button data-l aria-label="Manje">${NAZAD}</button><div class="prs" role="slider" tabindex="0" aria-label="Od deteta do celog svemira" aria-valuemin="1" aria-valuemax="${n}"><span aria-hidden="true"></span></div><button data-d aria-label="Veće">${DALJE}</button></div></div></div>`,
      pocetna
    );
    const c = q('canvas'),
      prsV = q('.prs');
    let u = 0,
      cilj = null,
      sad = -1,
      brz = 0,
      uPre = 0,
      tr = 0; // brz: koraka u ms pri prelazu; uPre, tr: za crtice zvezda
    const pisi = () => {
      const i = Math.round(u);
      q('[data-l]').disabled = u < 0.01;
      q('[data-d]').disabled = u > n - 1.01;
      if (i === sad) return;
      const prvi = sad < 0;
      sad = i;
      zvuk?.pause();
      q('.dvs h2').textContent = L[i][1];
      q('.prs span').textContent = `${i + 1} od ${n}`;
      q('.dvs b').textContent = L[i][3];
      q('.dvs p').textContent = L[i][4];
      q('[data-s]').innerHTML = slusaj('velicina-' + (i + 1));
      vezZvuk(q('[data-s]'));
      if (!prvi && !X.mirno)
        for (const e of el.querySelectorAll('.dvs h2,.dvs b,.dvs p'))
          e.animate?.(
            [
              { opacity: 0, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 320, easing: 'ease-out' }
          );
    };
    // Planete u Sunčevom sistemu su male: svaka ima svoju sličicu, a u jednom kadru se sa 3D platna obnovi samo jedna. Devet prebacivanja po kadru je na telefonu seckalo.
    const sl3 = {},
      SL = 160,
      RS = k => (k === 'saturn' ? 34 : k === 'uran' ? 38 : k === 'sunce' ? 45 : 60);
    let red = 0,
      kadar = 0;
    const obnovi = (k, t) => {
      const s = (sl3[k] ??= {
          c: Object.assign(document.createElement('canvas'), { width: SL, height: SL }),
          ok: 0,
        }),
        x = s.c.getContext('2d');
      if (!window.P3) return (s.ok = -1);
      x.clearRect(0, 0, SL, SL);
      s.ok = P3.crtaj(x, k, SL / 2, SL / 2, RS(k), t * (k === 'sunce' ? 0.003 : 0.01), t);
    };
    const malaPlaneta = (g, k, x, y, r, t) => {
      let s = sl3[k];
      if (!s || s.ok !== 1) {
        obnovi(k, t);
        s = sl3[k];
      }
      if (s.ok === 1) {
        const e = (SL * r) / RS(k);
        g.drawImage(s.c, x - e / 2, y - e / 2, e, e);
      } else if (s.ok < 0) {
        const e = 2 * r * (k === 'sunce' ? 1 / 0.6 : SIRI[k] || 1.16);
        g.drawImage(lopta(k), x - e / 2, y - e / 2, e, e);
      } else {
        g.fillStyle = k === 'sunce' ? '#fff0b0' : '#cfe0ff';
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
    };
    // Nebo iza svega je mutno, pa se crta malo i retko, a onda razvuče.
    const poz = document.createElement('canvas'),
      pozadina = (W, H, sv, al, t) => {
        const w = (poz.width = Math.ceil(W / 6)),
          h = (poz.height = Math.ceil(H / 6)),
          g = poz.getContext('2d');
        g.fillStyle = lin(
          g,
          0,
          0,
          0,
          h,
          ...[
            ['#3d97de', '#0a0d13'],
            ['#86c8f2', '#0d1017'],
            ['#d9f1fd', '#11141b'],
          ].map(([x, y]) => `rgb(${mix(hex(x), hex(y), sv).map(Math.round)})`)
        );
        g.fillRect(0, 0, w, h);
        if (al > 0) {
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = al;
          for (const [x, y, r, bo, z] of [
            [0.18, 0.25, 0.75, '92,104,138', 0.2],
            [0.85, 0.6, 0.7, '78,100,122', 0.16],
            [0.55, 0.95, 0.6, '104,98,126', 0.12],
          ])
            odsjaj(g, w * (x + 0.05 * Math.sin(t / 9000 + x * 9)), h * y, w * r, bo, z);
        }
      };
    const crt = (t = 5000) => {
      const D = Math.min(2, devicePixelRatio || 1),
        rc = c.getBoundingClientRect();
      if (Math.round(rc.width * D) !== c.width || Math.round(rc.height * D) !== c.height) {
        c.width = Math.round(rc.width * D);
        c.height = Math.round(rc.height * D);
        kadar = 0;
      }
      mesta(t);
      const W = c.width,
        H = c.height,
        g = c.getContext('2d'),
        i = Math.min(n - 2, Math.floor(u)),
        f = u - i,
        a = L[i][2],
        b = L[i + 1][2],
        s = a * (b / a) ** f,
        m = (s - a) / (b - a),
        cam = [0, 1].map(k => C[i][k] + (C[i + 1][k] - C[i][k]) * m),
        px = Math.min(W * 0.78, H * 0.74) / s,
        X_ = x => W / 2 + (x - cam[0]) * px,
        Y_ = y => H / 2 + (y - cam[1]) * px,
        Xk = k => X_(C[k][0]),
        Yk = k => Y_(C[k][1]);
      const natpis = (tx, x, y, al = 1, v = 16) => {
        if (al <= 0.01) return;
        g.save();
        g.globalAlpha = al;
        g.font = `700 ${v * D}px "Public Sans",sans-serif`;
        g.textAlign = 'center';
        g.shadowColor = '#000';
        g.shadowBlur = 6 * D;
        g.fillStyle = '#fff';
        g.fillText(tx, x, y);
        g.restore();
      };
      const oznaka = (tx, x, y, al) => {
        if (al <= 0.01) return;
        const pu = (t / 1800) % 1;
        g.strokeStyle = g.fillStyle = '#d4f25a';
        g.lineWidth = 2.5 * D;
        g.globalAlpha = al * (1 - pu);
        g.beginPath();
        g.arc(x, y, (5 + pu * 20) * D, 0, 7);
        g.stroke();
        g.globalAlpha = al;
        g.beginPath();
        g.arc(x, y, 4 * D, 0, 7);
        g.fill();
        natpis(tx, x, y - 19 * D, al);
        g.globalAlpha = 1;
      }; // „ovde smo“
      // pozadina: dnevno nebo, pa svemir
      const sv = glad(2.9, 3.6, u),
        alS = sv * (1 - glad(SVE - 0.9, SVE - 0.2, u) * 0.85),
        dol = H * 0.75 * glad(3.05, 3.65, u) ** 1.5;
      if (X.mirno || kadar++ % 6 === 0 || (sv > 0 && sv < 1)) pozadina(W, H, sv, alS, t);
      g.globalAlpha = 1;
      g.drawImage(poz, 0, 0, W, H);
      const ob = 1 - glad(2.95, 3.4, u);
      if (ob > 0) {
        g.globalAlpha = ob;
        odsjaj(g, W * 0.2, H * 0.2, W * 0.5, '255,246,200', 0.95);
        g.fillStyle = '#fffbe0';
        g.beginPath();
        g.arc(W * 0.2, H * 0.2, W * 0.055, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.75)';
        for (let k = 0; k < 6; k++) {
          const z = 0.6 + hes(k, 5) * 0.7,
            x = ((hes(k, 3) + t / (90000 + k * 14000)) % 1) * W * 1.5 - W * 0.25,
            y = H * (0.08 + hes(k, 4) * 0.42) + u * H * 0.1 + dol * 0.7;
          g.beginPath();
          for (const [dx, dy, r] of [
            [-0.11, 0.012, 0.034],
            [-0.055, -0.012, 0.05],
            [0.01, -0.026, 0.062],
            [0.075, -0.004, 0.046],
            [0.12, 0.014, 0.03],
          ]) {
            g.moveTo(x + dx * W * z + r * W * z, y + dy * W * z);
            g.arc(x + dx * W * z, y + dy * W * z, r * W * z, 0, 7);
          }
          g.fill();
        }
      }
      if (sv > 0) {
        // zvezde idu ka sredini dok se udaljavamo, a u brzom prelazu se izduže u crtice
        const dg = Math.hypot(W, H) * 0.5,
          r_ = z => (dg * 0.11) / (z * 0.92 + 0.08),
          hod = tr * 0.42 * 70;
        g.lineCap = 'round';
        for (let k = 0; k < 120; k++) {
          const z = (hes(k, 1) + u * 0.42) % 1,
            v = hes(k, 2) * 6.283,
            o = 0.4 + hes(k, 6) * 2.4,
            r = r_(z) * o,
            r2 = r_(Math.max(0, Math.min(1, z - hod))) * o,
            w = D * (0.7 + 1.1 * (1 - z)),
            co = Math.cos(v),
            si = Math.sin(v),
            bo = ['255,255,255', '188,210,255', '255,224,184'][k % 3];
          if (r > dg * 1.1 && r2 > dg * 1.1) continue;
          const al = alS * Math.sin(pi * z) ** 0.6 * (0.45 + 0.5 * Math.sin(t / 700 + k) ** 2);
          if (Math.abs(r2 - r) > 3 * D) {
            g.globalAlpha = al * 0.7;
            g.strokeStyle = `rgb(${bo})`;
            g.lineWidth = w * 1.3;
            g.beginPath();
            g.moveTo(W / 2 + co * r, H / 2 + si * r);
            g.lineTo(W / 2 + co * r2, H / 2 + si * r2);
            g.stroke();
          } else {
            g.globalAlpha = al;
            odsjaj(g, W / 2 + co * r, H / 2 + si * r, w * 2.6, bo);
          }
        }
      }
      g.globalAlpha = 1;
      const vid = v => Math.min(1, (v - 2) / 10, v > W * 2 ? Math.max(0, 1 - (v / W - 2) / 3) : 1);
      // tlo i prva četiri lika; pri poletanju tlo potone
      const tl = 1 - glad(3.25, 3.65, u);
      if (tl > 0) {
        g.save();
        g.translate(0, dol);
        const y0 = H / 2 - cam[1] * px,
          bre = (y, am, b1, b2, fa) => {
            g.fillStyle = lin(g, 0, y - am, 0, H, b1, b2);
            g.beginPath();
            g.moveTo(0, H);
            for (let x = 0; x <= W + 20; x += 20)
              g.lineTo(x, y - am * (0.5 + 0.5 * Math.sin((x / W) * 5 + fa + u * 1.3)));
            g.lineTo(W, H);
            g.fill();
          };
        g.globalAlpha = tl;
        bre(y0 - H * 0.015, H * 0.075, '#a9d8b4', '#7fc08a', 1);
        const red = [3, 2, 1, 0];
        for (const k of red) {
          const ime = L[k][0],
            [e] = TLO[ime],
            v = e * px;
          if (k === 3) {
            if (v > 3 && v < W * 40) {
              g.save();
              g.globalAlpha = tl * glad(1.9, 2.6, u);
              g.translate(Xk(k), Yk(k));
              g.scale(v / 700, v / 700);
              g.translate(-350, -350);
              LIK[ime](g, t);
              g.restore();
            }
            g.globalAlpha = tl;
            bre(y0 + H * 0.012, H * 0.012, '#6cc06f', '#2f8a4b', 2.6);
            continue;
          }
          if (v < 2.5 || v > W * 9) continue;
          g.save();
          g.globalAlpha = tl * vid(v * 0.8);
          g.translate(Xk(k), Yk(k));
          g.scale(v / 700, v / 700);
          g.translate(-350, -350);
          LIK[ime](g, t);
          g.restore();
        }
        g.restore();
        g.globalAlpha = 1;
      }
      // nebeska tela u pravoj razmeri
      const MALO = SUN + 0.35;
      for (let k = MES; k <= SUN; k++) {
        const v = L[k][2] * px,
          x = Xk(k),
          y = Yk(k);
        if (v < 2 || v > W * 5 || x + v < 0 || x - v > W || (k === SUN && u > MALO)) continue;
        g.globalAlpha = vid(v) * glad(3.1, 3.5, u);
        if (v < 60 * D) {
          malaPlaneta(g, L[k][0], x, y, v / 2, t);
          continue;
        }
        const i3 = window.P3 ? P3.crtaj(g, L[k][0], x, y, v / 2, t * 0.006, t) : -1;
        if (i3 < 0) {
          const e = v / (k === SUN ? 0.6 : 1);
          g.drawImage(lopta(L[k][0]), x - e / 2, y - e / 2, e, e);
        }
      }
      g.globalAlpha = 1;
      // Sunčev sistem
      const sx = Xk(SUN),
        sy = Yk(SUN),
        ns = AJ * 30.07 * px;
      if (u > SUN + 0.05 && ns > 7 * D) {
        const al = glad(SUN + 0.05, SUN + 0.7, u) * glad(7 * D, 40 * D, ns);
        const pl = STAZE.map(([k, aj, r, br], j) => {
          const R = aj * AJ * px,
            ug = j * 2.39 + 0.9 - (t / 9000) * br * 2 * pi;
          return {
            k,
            R,
            r: Math.min(r * D, R * 0.16),
            ug,
            al: al * glad(5 * D, 26 * D, R) * (1 - glad(W * 1.6, W * 3, R)),
          };
        }).filter(p => p.al > 0.01);
        const zaObn = u > MALO ? ['sunce', ...pl.map(p => p.k)] : [];
        if (zaObn.length) obnovi(zaObn[red++ % zaObn.length], t);
        for (const p of pl) {
          const z = p.k === 'zemlja';
          g.lineWidth = (z ? 1.8 : 1.1) * D;
          g.strokeStyle = z ? '#7fc4ff' : '#9fb3ee';
          g.globalAlpha = p.al * (z ? 0.55 : 0.3);
          g.beginPath();
          g.ellipse(sx, sy, p.R, p.R * KY, 0, 0, 7);
          g.stroke();
          for (let k = 0; k < 5; k++) {
            g.globalAlpha = p.al * (0.8 - k * 0.16);
            g.lineWidth = D * (2.6 - k * 0.4);
            g.beginPath();
            g.ellipse(sx, sy, p.R, p.R * KY, 0, p.ug + k * 0.14, p.ug + (k + 1) * 0.14);
            g.stroke();
          }
        }
        const po = AJ * 3.25 * px;
        if (po > 16 * D && po < W * 1.8) {
          g.save();
          g.globalAlpha = al * 0.55;
          g.translate(sx, sy);
          g.scale(1, KY);
          g.rotate(-t / 60000);
          g.drawImage(pojas(), -po, -po, po * 2, po * 2);
          g.restore();
        }
        const cr = p => {
          const x = sx + Math.cos(p.ug) * p.R,
            y = sy + Math.sin(p.ug) * p.R * KY;
          if (p.r < 1 || x < -40 || x > W + 40) return;
          g.globalAlpha = p.al;
          malaPlaneta(g, p.k, x, y, p.r * (p.k === 'saturn' || p.k === 'uran' ? 0.8 : 1), t);
          if (p.k === 'zemlja' && p.r > 6 * D) {
            const m = t / 900;
            g.fillStyle = '#e6e3da';
            g.beginPath();
            g.arc(x + Math.cos(m) * p.r * 2, y + Math.sin(m) * p.r * 2 * KY, p.r * 0.24, 0, 7);
            g.fill();
            natpis('Zemlja', x, y + p.r * 2 + 16 * D, p.al);
          }
        };
        pl.filter(p => Math.sin(p.ug) < 0).forEach(cr);
        if (u > MALO) {
          const Rs = Math.max((L[SUN][2] * px) / 2, Math.min(17 * D, ns * 0.1));
          g.globalAlpha = Math.min(1, al * 1.6);
          odsjaj(g, sx, sy, Rs * 4, '255,190,80', 0.6);
          malaPlaneta(g, 'sunce', sx, sy, Rs, t);
        }
        pl.filter(p => Math.sin(p.ug) >= 0).forEach(cr);
        g.globalAlpha = 1;
      }
      // Oblak kometa oko Sunca, u pravoj razmeri, pa Proksima i svetlost koja putuje do nje
      if (u > KOM - 0.9 && u < ZVE) {
        const v = L[KOM][2] * px,
          al = glad(KOM - 0.75, KOM - 0.2, u) * (1 - glad(KOM + 0.3, KOM + 0.7, u)),
          ro = 1.5e16 * px,
          aS = glad(KOM - 0.9, KOM - 0.45, u) * (1 - glad(ZVE - 0.35, ZVE - 0.1, u)),
          x = sx + v * 0.4,
          y = sy - v * 0.32,
          d = 1 + 0.05 * Math.sin(t / 500);
        const aO =
          glad(KOM - 0.5, KOM - 0.15, u) *
          (1 - glad(KOM + 0.35, KOM + 0.75, u)) *
          (1 - glad(W * 1.5, W * 3.5, ro));
        if (aO > 0.01) {
          g.save();
          g.translate(sx, sy);
          g.rotate(t / 90000);
          g.globalAlpha = aO * 0.75;
          g.drawImage(ort(), -ro, -ro, ro * 2, ro * 2);
          g.restore();
          natpis(
            'Oblak kometa',
            sx,
            sy + ro + 15 * D,
            aO * glad(24 * D, 44 * D, ro) * (1 - glad(H * 0.3, H * 0.5, ro)),
            13
          );
        }
        if (al > 0.01) {
          const p = (t / 4200) % 1,
            w = Math.min(1, p * 1.25),
            z = Math.max(0, w - 0.22),
            na = q => [sx + (x - sx) * q, sy + (y - sy) * q],
            [x1, y1] = na(z),
            [x2, y2] = na(w),
            ga = al * (1 - glad(0.85, 1, p));
          g.globalAlpha = al;
          g.strokeStyle = 'rgba(190,205,255,.35)';
          g.lineWidth = 1.5 * D;
          g.setLineDash([2 * D, 7 * D]);
          g.beginPath();
          g.moveTo(sx, sy);
          g.lineTo(x, y);
          g.stroke();
          g.setLineDash([]);
          g.globalAlpha = ga;
          g.globalCompositeOperation = 'lighter';
          g.strokeStyle = lin(g, x1, y1, x2 + 0.01, y2, 'rgba(255,236,170,0)', 'rgba(255,246,214,.95)');
          g.lineWidth = 3 * D;
          g.beginPath();
          g.moveTo(x1, y1);
          g.lineTo(x2, y2);
          g.stroke();
          odsjaj(g, x2, y2, 9 * D, '255,244,205');
          g.globalAlpha = al;
          odsjaj(g, x, y, (34 * D) / d, '255,80,50', 0.8);
          odsjaj(g, x, y, 9 * D, '255,225,200');
          g.globalCompositeOperation = 'source-over';
          const nt = al * (1 - glad(KOM + 0.1, KOM + 0.28, u));
          natpis('Proksima', x, y - 24 * D, nt);
          natpis(
            'svetlost: 4 godine',
            (sx + x) / 2 + 60 * D,
            (sy + y) / 2 + 18 * D,
            nt * glad(KOM - 0.3, KOM - 0.1, u),
            13
          );
        }
        if (aS > 0.01) {
          g.globalAlpha = aS;
          g.globalCompositeOperation = 'lighter';
          odsjaj(g, sx, sy, 40 * D * d, '255,205,95', 0.9);
          odsjaj(g, sx, sy, 11 * D, '255,255,235');
          g.globalCompositeOperation = 'source-over';
          natpis(
            u < KOM - 0.4 ? 'Sunčev sistem' : 'Sunce',
            sx,
            sy - 22 * D,
            aS * Math.min(1, Math.abs(u - KOM + 0.4) * 12) * (1 - glad(KOM + 0.5, KOM + 0.8, u))
          );
        }
        g.globalAlpha = 1;
      }
      // prave zvezde na pravim daljinama, iz iste baze kao mapa
      if (u > KOM + 0.1 && u < GAL - 0.1 && X.N) {
        const al = glad(KOM + 0.1, KOM + 0.55, u) * (1 - glad(GAL - 0.55, GAL - 0.15, u)),
          v = t / 45000,
          co = Math.cos(v),
          si = Math.sin(v),
          ozn = [],
          sit = 1.3e3 * SVG_GOD * px,
          vel = 1 - 0.45 * glad(KOM + 0.5, ZVE, u);
        g.globalCompositeOperation = 'lighter';
        if (sit < W * 4) {
          g.save();
          g.globalAlpha = al * (1 - glad(W * 1.2, W * 4, sit));
          g.translate(sx, sy);
          g.rotate(v);
          g.drawImage(sitneZvezde(), -sit, -sit, sit * 2, sit * 2);
          g.restore();
        }
        for (const o of zvezdeU()) {
          const r = o.ly * SVG_GOD * px,
            x = sx + (o.e[0] * co - o.e[1] * si) * r,
            y = sy - o.e[2] * r * 0.85 + (o.e[0] * si + o.e[1] * co) * r * 0.4;
          if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
          g.globalAlpha = al * glad(5 * D, 26 * D, r);
          odsjaj(
            g,
            x,
            y,
            Math.max(2.4, 7.4 - o.mag * 1.1) * D * vel,
            CRVENE.includes(o.id) ? '255,170,110' : o.mag % 0.3 < 0.15 ? '190,212,255' : '255,240,215'
          );
          if (o.p) ozn.push([o, x, y]);
        }
        g.globalCompositeOperation = 'source-over';
        const zau = [[sx, sy - 19 * D]];
        for (const [o, x, y] of ozn) {
          const r = Math.hypot(x - sx, y - sy),
            z = al * glad(W * 0.1, W * 0.16, r) * (1 - glad(W * 0.42, W * 0.5, r));
          if (
            z < 0.02 ||
            y > H - 20 * D ||
            zau.some(q => Math.abs(q[0] - x) < 76 * D && Math.abs(q[1] - y) < 20 * D)
          )
            continue;
          zau.push([x, y]);
          natpis(o.ime, x, y - 10 * D, z, 14);
        }
        oznaka('Sunce', sx, sy, al * glad(ZVE - 0.4, ZVE - 0.1, u) * (1 - glad(ZVE + 0.25, ZVE + 0.5, u)));
        g.globalAlpha = 1;
      }
      // Mlečni put i susedne galaksije
      if (u > GAL - 0.95 && u < LAN - 0.1) {
        const R = (G * px) / 2,
          gv = L[GRU][2] * px,
          um = Math.min(1, gv / (W * 0.74)),
          al = glad(GAL - 0.95, GAL - 0.35, u) * (1 - glad(LAN - 0.7, LAN - 0.25, u)),
          gx = Xk(GRU),
          gy = Yk(GRU),
          ga = glad(GAL + 0.2, GAL + 0.75, u) * al,
          im = glad(GRU - 0.45, GRU - 0.2, u) * (1 - glad(GRU + 0.12, GRU + 0.3, u));
        if (ga > 0) {
          g.globalAlpha = ga;
          g.globalCompositeOperation = 'lighter';
          for (let k = 0; k < 44; k++) {
            const v = hes(k, 1) * 7,
              z = gv * 0.5 * (0.2 + 0.85 * hes(k, 2)),
              x = gx + Math.cos(v) * z,
              y = gy + Math.sin(v) * z * 0.95;
            g.save();
            g.translate(x, y);
            g.rotate(hes(k, 4) * 3);
            g.scale(1, 0.35 + 0.6 * hes(k, 5));
            odsjaj(g, 0, 0, (4 + 8 * hes(k, 3)) * D * um, k % 3 ? '190,208,255' : '255,222,180', 0.85);
            g.restore();
          }
          g.globalCompositeOperation = 'source-over';
          const ax = gx + gv * 0.13,
            ay = gy - gv * 0.19;
          galaksija(g, 'g-andromeda', ax, ay, 66 * D * um, t * 0.8, 0.36, -0.6);
          galaksija(g, 'g-andromeda', gx + gv * 0.33, gy - gv * 0.03, 20 * D * um, t * 1.4, 0.8, 0.5);
          natpis('Andromeda', ax, ay + 48 * D * um, ga * um * im);
        }
        g.globalAlpha = al * (1 - glad(W * 0.9, W * 4, R));
        if (g.globalAlpha > 0.01) {
          const Rm = Math.max(R, 50 * D * um * glad(GAL, GAL + 0.5, u));
          galaksija(g, 'g-put', Xk(GAL), Yk(GAL), Rm, t, KY);
          natpis('Mlečni put', Xk(GAL), Yk(GAL) + 52 * D * um, ga * um * im);
          oznaka(
            'Ovde smo mi',
            sx,
            sy,
            glad(GAL - 0.4, GAL - 0.05, u) * (1 - glad(GAL + 0.15, GAL + 0.4, u))
          );
        }
        g.globalAlpha = 1;
      }
      // jata galaksija pored našeg, dok se ne ukaže cela Lanijakea
      if (u > GRU + 0.08 && u < LAN) {
        const gv = L[GRU][2] * px,
          x0 = Xk(GRU),
          y0 = Yk(GRU),
          al = glad(GRU + 0.08, GRU + 0.4, u) * (1 - glad(LAN - 0.4, LAN - 0.02, u));
        g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 150; k++) {
          const v = k * 2.4 + hes(k, 1),
            r = gv * (0.65 + 0.8 * Math.sqrt(k)),
            x = x0 + Math.cos(v) * r,
            y = y0 + Math.sin(v) * r;
          if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
          g.save();
          g.globalAlpha = al * (0.4 + 0.6 * hes(k, 3));
          g.translate(x, y);
          g.rotate(hes(k, 4) * 3);
          g.scale(1, 0.4 + 0.55 * hes(k, 5));
          odsjaj(
            g,
            0,
            0,
            Math.max((2.5 + 3 * hes(k, 6)) * D, gv * 0.06 * (0.5 + hes(k, 6))),
            k % 3 ? '190,208,255' : '255,222,180'
          );
          g.restore();
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }
      // Lanijakea, a zatim i susedna superjata
      if (u > LAN - 0.85 && u < SVE - 0.05) {
        const v = L[LAN][2] * px,
          x = Xk(LAN),
          y = Yk(LAN),
          al =
            glad(LAN - 0.85, LAN - 0.25, u) *
            (1 - glad(SVE - 0.5, SVE - 0.1, u)) *
            (1 - glad(W * 1.6, W * 5, v)) *
            glad(12 * D, 80 * D, v),
          s4 = lanijakea(),
          na = glad(LAN - 0.25, LAN - 0.03, u) * (1 - glad(LAN + 0.12, LAN + 0.3, u));
        g.globalCompositeOperation = 'lighter';
        const su = glad(LAN + 0.06, LAN + 0.4, u) * (1 - glad(SVE - 0.4, SVE - 0.1, u));
        if (su > 0.01) {
          const e = v * 11;
          g.save();
          g.globalAlpha = su;
          g.translate(x, y);
          g.rotate(t / 130000);
          g.drawImage(superjata(), -e, -e, e * 2, e * 2);
          g.restore();
        }
        g.globalAlpha = al;
        g.drawImage(s4, x - v / 2, y - v / 2, v, v);
        for (let k = 0; k < 14 && v < W * 3; k++) {
          const z = (t / 6000 + hes(k, 1)) % 1,
            ug = hes(k, 2) * 6.283,
            r = v * 0.42 * (1 - z) ** 1.4;
          g.globalAlpha = al * Math.sin(pi * z);
          odsjaj(
            g,
            x + PRIV[0] * v + Math.cos(ug) * r,
            y + PRIV[1] * v + Math.sin(ug) * r * 0.7,
            5 * D,
            '255,235,200'
          );
        }
        g.globalCompositeOperation = 'source-over';
        natpis('Veliki privlačnik', x + PRIV[0] * v, y + PRIV[1] * v - 26 * D, na, 14);
        oznaka('Mlečni put', x + MI[0] * v, y + MI[1] * v, na);
        g.globalAlpha = 1;
      }
      // ceo vidljivi svemir
      if (u > SVE - 0.75) {
        const v = L[SVE][2] * px,
          R = (v / 2) * (1 + 0.008 * Math.sin(t / 2200)),
          al = glad(SVE - 0.75, SVE - 0.2, u) * (1 - glad(W * 2, W * 9, v) * 0.8),
          x = Xk(SVE),
          y = Yk(SVE),
          s3 = slikaU('g-svemir');
        g.save();
        g.globalAlpha = al;
        odsjaj(g, x, y, R * 1.35, '122,136,176', 0.3);
        g.globalCompositeOperation = 'lighter';
        g.translate(x, y);
        g.rotate(t / 130000);
        if (okej(s3)) g.drawImage(s3, -R, -R, R * 2, R * 2);
        for (let k = 0; k < 60; k++) {
          const z = R * 0.93 * Math.sqrt(hes(k, 1)),
            w = hes(k, 2) * 7,
            tr = Math.max(0, Math.sin(t / 650 + k * 1.9));
          if (tr > 0.05) odsjaj(g, Math.cos(w) * z, Math.sin(w) * z, 9 * D * tr, '255,225,185', 0.85 * tr);
        }
        g.restore();
        oznaka('Negde ovde si ti', x, y, glad(SVE - 0.25, SVE - 0.03, u));
      }
    };
    const idi = i => {
      kVel.stani();
      cilj = Math.max(0, Math.min(n - 1, i));
      if (X.mirno) {
        u = cilj;
        cilj = null;
        kVel.osvezi();
        pisi();
        crt();
      }
    };
    q('[data-l]').onclick = () => idi(cilj !== null ? Math.ceil(cilj) - 1 : Math.ceil(u - 0.02) - 1);
    q('[data-d]').onclick = () => idi(cilj !== null ? Math.floor(cilj) + 1 : Math.floor(u + 0.02) + 1);
    const stani = () => {
      cilj = null;
      brz = 0;
    };
    const kVel = prsten(prsV, {
      min: 0,
      max: n - 1,
      px: 96,
      kor: 1,
      crtice: (od, do_) => {
        const l = [];
        for (let k = Math.max(0, Math.ceil(od * 4)); k <= Math.min((n - 1) * 4, do_ * 4); k++)
          l.push({ v: k / 4, t: k % 4 ? 0 : 2 });
        return l;
      },
      povrs: () => [78, 90, 122, 0.34],
      zaok: Math.round,
      cit: () => u,
      post: v => {
        stani();
        u = v;
        pisi();
        if (X.mirno) crt();
      },
      aria: v => [Math.round(v) + 1, L[Math.round(v)][1]],
    });
    prsV.addEventListener('pointerdown', stani);
    let pd = null,
      v = 0; // brzina prsta, u koracima po milisekundi
    c.onpointerdown = e => {
      pd = [e.clientX, u, e.timeStamp];
      v = 0;
      stani();
      kVel.stani();
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = e => {
      if (!pd) return;
      const pre = u;
      u = Math.max(0, Math.min(n - 1, pd[1] - (e.clientX - pd[0]) / 170));
      v = v * 0.4 + ((u - pre) / Math.max(4, e.timeStamp - pd[2])) * 0.6;
      pd[2] = e.timeStamp;
      kVel.osvezi();
      pisi();
      if (X.mirno) crt();
    };
    c.onpointerup = c.onpointercancel = e => {
      if (!pd) return;
      if (e.timeStamp - pd[2] > 80) v = 0; // prst je stao pre puštanja
      pd = null;
      idi(Math.round(u + v * 200));
      if (cilj !== null) brz = v;
    };
    pisi();
    petlja((t, d) => {
      if (cilj !== null)
        for (let o = d; o > 0; o -= 16) {
          const h = Math.min(16, o),
            w = 0.0036;
          brz += (w * w * (cilj - u) - 2 * w * brz) * h;
          brz = Math.max(-0.0016, Math.min(0.0016, brz));
          u += brz * h;
        } // opruga: meko kreće i meko staje, i kad se cilj promeni usput
      if (cilj !== null) {
        if (Math.abs(cilj - u) < 0.002 && Math.abs(brz) < 1e-5) {
          u = cilj;
          stani();
        }
        u = Math.max(0, Math.min(n - 1, u));
        kVel.osvezi();
        pisi();
      }
      if (d) {
        tr += (Math.max(-0.002, Math.min(0.002, (u - uPre) / d)) - tr) * Math.min(1, d / 80);
        uPre = u;
      }
      crt(t || 5000);
    });
  }

  let zveU;
  const zvezdeU = () =>
    (zveU ??= Object.values(X.poId)
      .filter(o => o.vrsta === 'zvezda' && o.ly)
      .map(o => ({ id: o.id, ime: o.ime, e: o.e, ly: o.ly, mag: o.mag, p: POZNATE.includes(o.lat) })));
  const lopte = {},
    lopta = k => {
      if (lopte[k]) return lopte[k];
      const c = document.createElement('canvas');
      c.width = c.height = 600;
      const p = window.P3;
      window.P3 = null;
      planeta(c, k, 60, k === 'sunce' ? 0.6 : 1);
      window.P3 = p;
      return (lopte[k] = c);
    };

  // ---------- kviz ----------
  const mesaj = l => {
    l = [...l];
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  };

  function kviz() {
    const sl = D_KVIZ.filter(p => p[4]),
      bez = D_KVIZ.filter(p => !p[4]),
      pit = mesaj([...mesaj(sl).slice(0, 4), ...mesaj(bez).slice(0, 4)]);
    let n = 0,
      tac = 0;
    const zvez = nova =>
      `<div class="dzv" role="img" aria-label="${tac} od ${pit.length} zvezdica">${pit
        .map(
          (_, i) =>
            `<svg viewBox="0 0 24 24" style="--i:${i}" class="${i < tac ? 'ima' : ''}${
              nova && i === tac - 1 ? ' nova' : ''
            }">${ZV}</svg>`
        )
        .join('')}</div>`;
    const pitanje = () => {
      const [p, t, x, obj, sli] = pit[n];
      okvir(
        `<div class="dstr"><div class="dkviz">${zvez()}<h2>${esc(p)}</h2>${
          sli ? '<canvas aria-hidden="true"></canvas>' : ''
        }<div class="dodg">${mesaj([t, ...x])
          .map(o => `<button>${esc(o)}</button>`)
          .join('')}</div><div class="obj" aria-live="polite"></div></div></div>`,
        pocetna
      );
      if (sli) {
        const c = q('canvas'),
          [v, k] = sli.split(':'),
          w = c.getBoundingClientRect().width;
        platno(c, w);
        c.style.background = v === 's' ? 'var(--panel)' : 'none';
        let a = 0;
        petlja((t, d) => {
          a += d * 0.018;
          v === 's' ? sazv(c, k, 1, t) : planeta(c, k, a, 0.92, t);
        });
      }
      // znak uz boju, jer se boje u crvenom režimu ne razlikuju
      const oceni = (b, kako, d) => {
        b.classList.add(kako);
        b.insertAdjacentHTML('beforeend', ik(d));
      };
      const bs = [...el.querySelectorAll('.dodg button')];
      bs.forEach(
        b =>
          (b.onclick = () => {
            const da = b.textContent === t;
            if (da) tac++;
            bs.forEach(o => {
              o.disabled = true;
              if (o.textContent === t) oceni(o, 'da', 'M5 12.5l4.500 4.500L19 7.500');
            });
            if (!da) oceni(b, 'ne', 'M7 7l10 10M17 7L7 17');
            q('.dzv').outerHTML = zvez(da);
            q('.obj').innerHTML = `<p><b>${da ? 'Bravo!' : 'Skoro!'}</b> ${esc(
              obj
            )}</p><button class="db g">${
              n < pit.length - 1 ? 'Dalje' : 'Kraj'
            }</button>`;
            const s = q('.obj button');
            s.onclick = () => {
              n++;
              n < pit.length ? pitanje() : kraj();
            };
            s.scrollIntoView({ block: 'nearest' });
            s.focus({ preventScroll: true });
          })
      );
    };
    const kraj = () => {
      X.mem.set('kvizNaj', Math.max(X.mem.get('kvizNaj', 0), tac));
      okvir(
        `<div class="dstr"><div class="dkviz kraj"><h2>${
          tac === 8 ? 'Svih osam! Pravi astronaut!' : tac > 5 ? 'Odlično, skoro sve!' : 'Lepo putovanje!'
        }</h2><canvas></canvas>${zvez()}<p>${
          tac > 5 ? 'Znaš baš mnogo o svemiru.' : 'Pogledaj planete i priče, pa probaj opet.'
        }</p><div class="dred"><button class="db g" data-o>Igraj ponovo</button><button class="db" data-p>Pogledaj planete</button></div></div></div>`,
        pocetna
      );
      const c = platno(q('canvas'), 230);
      let a = 0;
      petlja((t, d) => {
        a += d * 0.05;
        planeta(c, 'jupiter', a, 0.92, t);
      });
      q('[data-o]').onclick = kviz;
      q('[data-p]').onclick = () => planete(0);
    };
    pitanje();
  }

  window.__deca = { okvir, petlja, stop, ik, naNebo, pocetna, udji, planete, znas, velicine, planeta, sazv, platno };
}
