// Mirna muzika u duhu starih sintisajzera. Svira je sam telefon, pa nema audio fajla ni tuđih prava.
{
  const X = window.__nebo,
    dug = document.getElementById('muzika'),
    Hz = n => 440 * 2 ** ((n - 69) / 12);
  // [bas, tonovi akorda], brojevi su MIDI note; osnovni tonalitet je d-mol
  const AKORDI = [
    [38, [57, 60, 64, 65]],
    [34, [57, 58, 62, 65]],
    [41, [57, 60, 64, 67]],
    [36, [55, 60, 62, 64]],
    [43, [58, 62, 65, 69]],
    [38, [57, 60, 62, 65]],
    [34, [58, 60, 62, 65]],
    [33, [57, 59, 62, 64]],
  ];

  const TRAJE = 11,
    SOLO = [[81, 77, 76], null, [79, 76, 72], null, [77, 74, 81], null, [74, 77, 82], [76, 74, 69]];

  function sklop(c) {
    // zajednički izlaz: suv zvuk, dvorana i odjek
    const glavni = c.createGain(),
      ulaz = c.createGain(),
      dvorana = c.createConvolver(),
      mokro = c.createGain(),
      odjek = c.createDelay(2),
      vraca = c.createGain();
    const n = c.sampleRate * 4,
      b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k);
      let y = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        y += (Math.random() * 2 - 1 - y) * (0.5 - 0.42 * u);
        d[i] = y * (1 - u) ** 2.6;
      }
    }
    dvorana.buffer = b;
    mokro.gain.value = 0.75;
    odjek.delayTime.value = TRAJE / 16;
    vraca.gain.value = 0.38;
    ulaz.connect(glavni);
    ulaz.connect(dvorana);
    dvorana.connect(mokro);
    mokro.connect(glavni);
    odjek.connect(vraca);
    vraca.connect(odjek);
    odjek.connect(ulaz);
    glavni.connect(c.destination);
    return { glavni, ulaz, odjek };
  }

  function ton(c, kuda, tip, f, t, { jako, ulazi, drzi, izlazi, raz = 0, treperi = 0 }) {
    const o = c.createOscillator(),
      g = c.createGain(),
      kraj = t + ulazi + drzi + izlazi;
    o.type = tip;
    o.frequency.value = f;
    o.detune.value = raz;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(jako, t + ulazi);
    g.gain.setValueAtTime(jako, t + ulazi + drzi);
    g.gain.linearRampToValueAtTime(0, kraj);
    if (treperi) {
      const l = c.createOscillator(),
        d = c.createGain();
      l.frequency.value = 4.6;
      d.gain.setValueAtTime(0, t);
      d.gain.linearRampToValueAtTime(treperi, t + ulazi + drzi);
      l.connect(d);
      d.connect(o.detune);
      l.start(t);
      l.stop(kraj);
    }
    o.connect(g);
    g.connect(kuda);
    o.start(t);
    o.stop(kraj);
  }

  function akord(c, s, i, t) {
    const [bas, tonovi] = AKORDI[i % 8],
      krug = Math.floor(i / 8),
      f = c.createBiquadFilter(),
      solo = krug % 2 && SOLO[i % 8];
    f.type = 'lowpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(260, t);
    f.frequency.linearRampToValueAtTime(1150, t + TRAJE * 0.55);
    f.frequency.linearRampToValueAtTime(300, t + TRAJE + 5);
    f.connect(s.ulaz);
    for (const n of tonovi)
      for (const raz of [-7, 6])
        ton(c, f, 'sawtooth', Hz(n), t, { jako: 0.028, ulazi: 4, drzi: TRAJE - 4, izlazi: 5, raz });
    ton(c, s.ulaz, 'triangle', Hz(bas), t, { jako: 0.09, ulazi: 2.5, drzi: TRAJE - 3, izlazi: 3.5 });
    // tihe iskre: svaki put drugačije, a u prvom i svakom četvrtom akordu ih nema
    if (i % 4)
      for (let k = 0; k < 16; k++)
        if (Math.random() < 0.6) {
          const n = tonovi[(k * 3 + i) % 4] + (Math.random() < 0.3 ? 24 : 12),
            p = c.createStereoPanner();
          p.pan.value = Math.sin(k * 1.3) * 0.6;
          p.connect(s.ulaz);
          p.connect(s.odjek);
          ton(c, p, 'sine', Hz(n), t + (k * TRAJE) / 16, {
            jako: 0.022 + 0.014 * Math.random(),
            ulazi: 0.02,
            drzi: 0,
            izlazi: 1.3,
          });
        }
    if (solo) {
      const l = c.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.value = 1500;
      l.connect(s.ulaz);
      l.connect(s.odjek);
      solo.forEach((n, k) =>
        ton(c, l, 'sawtooth', Hz(n), t + 1 + (k * TRAJE) / 4, {
          jako: 0.022,
          ulazi: 0.7,
          drzi: 1.3,
          izlazi: 1.8,
          treperi: 9,
        })
      );
    }
  }

  let c = null,
    s,
    tajmer = 0,
    i = 0,
    sled = 0,
    ugasi = 0,
    hoce = X.mem.get('muzika', true);
  const pisi = () => {
    dug.textContent = hoce ? 'Isključi muziku' : 'Uključi muziku';
    dug.setAttribute('aria-pressed', hoce);
  };

  const glasnoca = (v, za) => {
    const g = s.glavni.gain,
      t = c.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(v, t + za);
  };

  function sviraj() {
    if (!hoce || document.hidden) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!c) {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // iPhone: poštuje prekidač za tihi režim i ne prekida tuđu muziku
      c = new Ctx();
      s = sklop(c);
      s.glavni.gain.value = 0;
      sled = c.currentTime + 0.1;
    }
    clearTimeout(ugasi);
    if (c.state !== 'running') c.resume().catch(() => {});
    if (!tajmer) {
      glasnoca(0.7, 4);
      const red = () => {
        if (sled < c.currentTime + 2) {
          akord(c, s, i++, Math.max(sled, c.currentTime));
          sled += TRAJE;
        }
      };
      red();
      tajmer = setInterval(red, 1000);
    }
  }

  function stani(za) {
    if (!c || !tajmer) return;
    clearInterval(tajmer);
    tajmer = 0;
    glasnoca(0, za);
    ugasi = setTimeout(() => c.suspend(), za * 1000 + 100);
  }

  dug.onclick = () => {
    hoce = !hoce;
    X.mem.set('muzika', hoce);
    pisi();
    hoce ? sviraj() : stani(1);
  };

  pisi();

  // pregledač dozvoljava zvuk tek posle dodira; isti dodir nastavlja muziku i posle poziva
  for (const d of ['pointerup', 'keydown'])
    addEventListener(d, e => {
      if (!dug.contains(e.target) && (!tajmer || c.state !== 'running')) sviraj();
    });
  document.addEventListener('visibilitychange', () => (document.hidden ? stani(0.05) : c && sviraj()));
}
