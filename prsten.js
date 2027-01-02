// Prsten umesto klizača: površina valjka koja se vrti ispod nepomične crte u sredini.
// Uhvaćena crtica ostaje pod prstom, a kad se pusti, prsten nastavi istom brzinom i stane za najviše 1,5 s.
//
// o.cit() daje trenutnu vrednost, o.post(v, cilj) je upisuje (cilj postoji samo kad je dodirnuto mesto sa strane), o.px je koliko tačaka zauzima jedinica, o.kor korak strelica.
// o.min i o.max su krajevi sa mekim otporom; bez njih prsten nema kraj.
// o.crtice(od, do) vraća { v, t, l, z }: t je dužina (2, 1, 0, a -1 se ne vidi), l natpis, z važna tačka na kojoj prsten rado stane.
// o.zaok(v) zaokružuje, o.povrs(v) je boja [r, g, b, providnost], o.tacke su ukras [v, y, poluprečnik, sjaj],
// o.aria(v) je [broj, tekst] za čitač ekrana.
{
  const MIRNO = matchMedia('(prefers-reduced-motion:reduce)').matches,
    TELO = 54, // visina valjka, ispod su natpisi
    ogr = (x, a, b) => Math.max(a, Math.min(b, x)),
    svi = [];

  window.prsten = (el, o) => {
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d'),
      LO = o.min === undefined ? -Infinity : o.min * o.px,
      HI = o.max === undefined ? Infinity : o.max * o.px;
    el.append(cv);

    let u = o.cit() * o.px, // položaj u tačkama
      v = 0, // tačaka u sekundi
      rezim = 'miran', // ruka, klizi, opruga, uvod
      cilj = 0,
      put = 0,
      traje = 0,
      proslo = 0,
      krutost = 0,
      pritisak = 0, // 0-1, dok je prst na prstenu crta malo poraste
      kadar = 0,
      pre = 0,
      uPre = u,
      W = 0,
      R = 180;
    const sjaj = new Map(); // crtice koje su upravo prošle ispod crte

    // dužina po obodu za tačku ekrana udaljenu x od sredine
    const luk = x => {
      const g = 0.88 * R,
        a = Math.abs(x);
      return Math.sign(x) * (a < g ? R * Math.asin(a / R) : R * Math.asin(0.88) + a - g);
    };
    // otpor preko krajeva, i obrnuto
    const guma = x =>
      x < LO ? LO - 70 * (1 - Math.exp((x - LO) / 110)) : x > HI ? HI + 70 * (1 - Math.exp((HI - x) / 110)) : x;
    const izGume = x =>
      x < LO
        ? LO + 110 * Math.log(Math.max(0.02, 1 + (x - LO) / 70))
        : x > HI
        ? HI - 110 * Math.log(Math.max(0.02, 1 - (x - HI) / 70))
        : x;

    // gde prsten sme da stane: na važnoj tački ako je blizu, inače na zaokruženoj vrednosti
    const mesto = x => {
      x = ogr(x, LO, HI);
      const blizu = o
        .crtice((x - 14) / o.px, (x + 14) / o.px)
        .filter(t => t.z && Math.abs(t.v * o.px - x) < 14)
        .sort((a, b) => Math.abs(a.v * o.px - x) - Math.abs(b.v * o.px - x))[0];
      return blizu ? blizu.v * o.px : ogr(o.zaok(x / o.px) * o.px, LO, HI);
    };

    let skok = false; // dodirnuto je mesto sa strane, prsten ide do njega
    const javi = () => o.post(ogr(u, LO, HI) / o.px, skok ? cilj / o.px : undefined);

    // uvod samo pomera sliku, pa prst i strelice kreću od prave vrednosti
    const prekiniUvod = () => {
      if (rezim !== 'uvod') return;
      rezim = 'miran';
      u = o.cit() * o.px;
    };

    function kreni() {
      if (kadar) return;
      pre = performance.now();
      kadar = requestAnimationFrame(korak);
    }

    function korak(t) {
      kadar = 0;
      const proteklo = Math.max(0.001, (t - pre) / 1000),
        dt = Math.min(0.04, proteklo); // opruga ne podnosi velike korake
      pre = t;
      if (!el.isConnected || el.closest('[hidden]')) {
        // prozor je zatvoren dok se prsten vrteo
        rezim = 'miran';
        v = pritisak = 0;
        return;
      }
      if (rezim === 'klizi') {
        proslo += proteklo;
        const q = Math.max(0, 1 - proslo / traje);
        u = cilj - put * q ** 3.2;
        if (!q) rezim = 'miran';
        javi();
      } else if (rezim === 'opruga') {
        for (let i = 0; i < 4; i++) {
          const h = dt / 4;
          v += (krutost * krutost * (cilj - u) - 2 * krutost * v) * h;
          u += v * h;
        }
        if (MIRNO || (Math.abs(cilj - u) < 0.12 && Math.abs(v) < 3)) {
          u = cilj;
          v = 0;
          rezim = 'miran';
        }
        javi();
      } else if (rezim === 'uvod') {
        proslo += proteklo;
        const q = ogr(proslo / 1.3, 0, 1);
        u = o.cit() * o.px;
        u += (u - 60 < LO ? 60 : -60) * Math.sin(Math.PI * q) ** 2;
        if (q === 1) rezim = 'miran';
      } else if (rezim === 'miran') u = o.cit() * o.px;
      const cp = rezim === 'ruka' ? 1 : 0;
      pritisak = MIRNO || Math.abs(cp - pritisak) < 0.01 ? cp : pritisak + (cp - pritisak) * (1 - Math.exp(-dt * 14));
      for (const [k, s] of sjaj) s < 0.02 ? sjaj.delete(k) : sjaj.set(k, s * Math.exp(-dt * 5.5));
      if (W) crtaj();
      uPre = u;
      if (rezim !== 'miran' || sjaj.size || pritisak !== cp) kreni();
      pre = t; // kreni() računa od sada, pa bi se vreme ovog crtanja izgubilo i prsten bi stao kasnije
    }

    function crtaj() {
      const m = W / 2,
        crveno = document.documentElement.hasAttribute('data-crveno'),
        bela = crveno ? '255,106,88' : '255,255,255';
      c.clearRect(0, 0, W, 92);
      // telo valjka: svetlo u sredini, tone ka ivicama
      for (let x = 0; x < W; x += 3) {
        const n = (x + 1.5 - m) / R;
        let [r, g, b, a] = o.povrs((u + R * Math.asin(n)) / o.px);
        if (crveno) {
          r = (r + g + b) / 3;
          g = r * 0.16;
          b = r * 0.12;
        }
        a *= Math.max(0, 1 - n * n) ** 0.75 * (1 + 0.35 * pritisak);
        c.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`;
        c.fillRect(x, 0, 3, TELO);
      }
      const senka = c.createLinearGradient(0, 0, 0, TELO);
      senka.addColorStop(0, 'rgba(0,0,0,.34)');
      senka.addColorStop(0.28, 'rgba(0,0,0,0)');
      senka.addColorStop(0.72, 'rgba(0,0,0,0)');
      senka.addColorStop(1, 'rgba(0,0,0,.34)');
      c.fillStyle = senka;
      c.fillRect(0, 0, W, TELO);
      for (const [tv, y, pr, s] of o.tacke ?? []) {
        const a = (tv * o.px - u) / R;
        if (Math.abs(a) > 1.3) continue;
        const q = Math.cos(a);
        c.fillStyle = `rgba(${bela},${s * q ** 1.3})`;
        c.beginPath();
        c.ellipse(m + R * Math.sin(a), y, pr * q, pr, 0, 0, 7);
        c.fill();
      }
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      const od = Math.min(u, uPre),
        do_ = Math.max(u, uPre);
      for (const t of o.crtice((u - 1.36 * R) / o.px, (u + 1.36 * R) / o.px)) {
        const tu = t.v * o.px,
          a = (tu - u) / R;
        if (t.t < 0 || Math.abs(a) > 1.36) continue;
        if (!MIRNO && od !== do_ && do_ - od < 300 && tu >= od && tu <= do_) sjaj.set(t.v, 1);
        const q = Math.cos(a),
          s = sjaj.get(t.v) ?? 0,
          x = m + R * Math.sin(a),
          h = [13, 20, 28][t.t],
          w = (t.t === 2 ? 2.2 : 1.6) * Math.max(0.35, q);
        c.fillStyle = `rgba(${bela},${Math.min(1, [0.4, 0.62, 0.95][t.t] * q ** 1.7 + s * 0.6 * q)})`;
        c.fillRect(x - w / 2, (TELO - h) / 2 - s * 2, w, h + s * 4);
        if (!t.l) continue;
        const bl = Math.exp(-a * a * 26); // koliko je natpis blizu sredine
        c.save();
        c.translate(x, 78);
        c.scale(q * (1 + 0.1 * bl), 1 + 0.1 * bl);
        c.font = `${bl > 0.4 ? 600 : 500} 14px "Public Sans",-apple-system,system-ui,sans-serif`;
        c.fillStyle = crveno
          ? `rgba(${bela},${q * q * (0.75 + 0.25 * bl)})`
          : `rgba(${(213 + 42 * bl) | 0},${(218 + 37 * bl) | 0},${(228 + 27 * bl) | 0},${q * q})`;
        c.fillText(t.l, 0, 0);
        c.restore();
      }
      c.fillStyle = crveno ? '#ff4a36' : '#d4f25a';
      c.fillRect(m - 1.5, 3 - pritisak * 2, 3, TELO - 6 + pritisak * 4);
      const [broj, tekst] = o.aria(rezim === 'uvod' ? o.cit() : ogr(u, LO, HI) / o.px);
      el.setAttribute('aria-valuenow', broj);
      el.setAttribute('aria-valuetext', tekst);
    }

    // ---------- prst i tastatura ----------
    let prst = null;
    const naX = e => e.clientX - el.getBoundingClientRect().left - W / 2;

    el.addEventListener('pointerdown', e => {
      if (prst) return;
      prekiniUvod();
      el.setPointerCapture(e.pointerId);
      const x = naX(e);
      prst = {
        id: e.pointerId,
        x,
        t: e.timeStamp,
        hvat: izGume(u) + luk(x),
        pomak: 0,
        zaustavio: rezim !== 'miran',
        trag: [[e.timeStamp, u]],
      };
      rezim = 'ruka';
      skok = false;
      v = 0;
      kreni();
    });

    el.addEventListener('pointermove', e => {
      if (e.pointerId !== prst?.id) return;
      const x = naX(e);
      prst.pomak = Math.max(prst.pomak, Math.abs(x - prst.x));
      u = guma(prst.hvat - luk(x));
      prst.trag.push([e.timeStamp, u]);
      while (prst.trag.length > 2 && e.timeStamp - prst.trag[0][0] > 90) prst.trag.shift();
      javi();
      kreni();
    });

    const pusti = e => {
      if (e.pointerId !== prst?.id) return;
      const { trag, pomak, t, zaustavio } = prst,
        [t0, u0] = trag[0],
        [t1, u1] = trag[trag.length - 1];
      prst = null;
      if (pomak < 6 && e.timeStamp - t < 350) {
        // dodir sa strane dovrti do tog mesta, a dodir prstena koji se vrti samo ga zaustavi
        cilj = mesto(zaustavio ? u : u + luk(naX(e)));
        skok = !zaustavio;
        v = 0;
        krutost = 9;
        rezim = 'opruga';
        return kreni();
      }
      v = t1 > t0 && e.timeStamp - t1 < 70 ? ogr(((u1 - u0) / (t1 - t0)) * 1000, -5200, 5200) : 0;
      cilj = mesto(u + v * 0.44);
      put = cilj - u;
      // početna brzina krive je put * 3.2 / traje, pa trajanje sledi iz brzine prsta
      traje = v ? (put / v) * 3.2 : 0;
      proslo = 0;
      krutost = 15;
      rezim = !MIRNO && Math.abs(v) > 60 && traje > 0.5 && traje <= 1.45 ? 'klizi' : 'opruga';
      kreni();
    };
    el.addEventListener('pointerup', pusti);
    el.addEventListener('pointercancel', pusti);

    el.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key],
        kraj = { Home: LO, End: HI }[e.key];
      if (!d && !Number.isFinite(kraj)) return;
      e.preventDefault();
      prekiniUvod();
      const od = rezim === 'opruga' ? cilj / o.px : o.cit();
      cilj = d ? ogr(o.zaok(od + d * o.kor) * o.px, LO, HI) : kraj;
      krutost = 16;
      skok = false;
      rezim = 'opruga';
      kreni();
    });

    new ResizeObserver(() => {
      const d = Math.min(3, devicePixelRatio || 1);
      W = el.clientWidth;
      if (!W) return;
      cv.width = W * d;
      cv.height = 92 * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      R = W * 0.53;
      if (rezim === 'miran') uPre = u = o.cit() * o.px; // dok je bio sakriven nije pratio vrednost
      crtaj();
    }).observe(el);

    const ja = {
      // sam se malo zavrti i vrati, vrednost se ne menja
      zavrti() {
        if (MIRNO || rezim !== 'miran') return;
        rezim = 'uvod';
        proslo = -0.35; // dok se prozor otvori
        kreni();
      },
      osvezi: kreni, // vrednost ili boje su promenjene sa strane
      // prsten se sklanja: ako se još vrti, stane na najbližoj celoj vrednosti
      zavrsi() {
        if (rezim !== 'miran' && rezim !== 'uvod') {
          u = ogr(o.zaok(u / o.px) * o.px, LO, HI);
          skok = false;
          javi();
        }
        rezim = 'miran';
        v = 0;
      },
      // vrednost je promenjena dugmetom dok se prsten još vrteo
      stani() {
        if (rezim !== 'ruka') rezim = 'miran';
        v = 0;
        kreni();
      },
    };
    svi.push(ja);
    return (el.prsten = ja);
  };

  // slova i boje se menjaju bez promene vrednosti
  const sve = () => svi.forEach(p => p.osvezi());
  new MutationObserver(sve).observe(document.documentElement, { attributeFilter: ['data-crveno'] });
  document.fonts?.load('600 14px "Public Sans"', 'Ačš 12').then(sve);
}
