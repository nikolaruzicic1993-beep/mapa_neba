// Dečje misije: pronađi nešto na nebu, telefonom ili prstom na mapi, i osvoji nalepnicu.
// Nalepnice ostaju u telefonu (ključ „nebo.nalepnice“: oznaka misije i kada je osvojena).
{
  const X = window.__nebo,
    D = window.__deca,
    { S, esc } = X,
    $ = id => document.getElementById(id),
    el = $('deca'),
    q = s => el.querySelector(s);

  // slika: p planeta, s sazvežđe, i fotografija, z zvezda; „ids“ su objekti koji se priznaju
  // senka: šta stoji dok nalepnica nije osvojena, kad bi slika bila samo krug
  const MISIJE = [
    {
      k: 'mesec',
      ime: 'Mesec',
      ids: ['Moon'],
      slika: 'p:mesec',
      senka: 'srp',
      boja: '#343b57',
      trag: 'Nekad je okrugao kao lopta, a nekad tanak kao banana.',
      nagrada: 'Dvanaest ljudi je hodalo po Mesecu. Možda ćeš jednom i ti!',
    },
    {
      k: 'zvezda',
      ime: 'Najsjajnija zvezda',
      ids: 'zvezda',
      slika: 'z',
      boja: '#6b1d52',
      trag: 'Planete sijaju mirno, a zvezde trepere. Koja treperi najjače?',
      nagrada: 'Zvezde trepere zato što njihova svetlost prolazi kroz vazduh, a on se stalno kreće.',
    },
    {
      k: 'planeta',
      ime: 'Bilo koja planeta',
      ids: ['Venus', 'Jupiter', 'Mars', 'Saturn', 'Mercury'],
      slika: 'p:neptun',
      senka: 'pitanje',
      boja: '#14532d',
      trag: 'Liči na sjajnu zvezdu, ali ne treperi. Nađi bilo koju!',
      nagrada: 'Reč planeta znači lutalica, jer planete polako putuju među zvezdama.',
    },
    {
      k: 'kola',
      ime: 'Veliki medved',
      ids: ['s.UMa'],
      slika: 's:UMa',
      boja: '#17307a',
      trag: 'Traži velika kola: četiri zvezde su kola, a tri su drška.',
      nagrada: 'Kod nas Velika kola nikad ne zalaze. U proleće su uveče visoko iznad glave, a u jesen nisko na severu.',
    },
    {
      k: 'severnjaca',
      ime: 'Severnjača',
      ids: ['z.Polaris'],
      slika: 's:UMi',
      boja: '#0b6660',
      trag: 'Na samom je vrhu repa Malog medveda, uvek na severu.',
      nagrada: 'Celo nebo se okreće, a ona stoji. Zato su mornari po njoj nalazili put kući.',
    },
    {
      k: 'kasiopeja',
      ime: 'Kasiopeja',
      ids: ['s.Cas'],
      slika: 's:Cas',
      boja: '#8f2f6b',
      trag: 'Pet zvezda koje pišu slovo W ili slovo M.',
      nagrada: 'Kasiopeja je bila kraljica iz priče. Na nebu sedi na svom prestolu.',
    },
    {
      k: 'orion',
      ime: 'Orion',
      ids: ['s.Ori'],
      slika: 's:Ori',
      boja: '#33278f',
      trag: 'Tri zvezde u nizu su njegov pojas. Vidi se zimi.',
      nagrada: 'Orion je lovac, a za njim preko neba trče dva psa, Veliki i Mali.',
    },
    {
      k: 'lav',
      ime: 'Lav',
      ids: ['s.Leo'],
      slika: 's:Leo',
      boja: '#a35a12',
      trag: 'Griva mu liči na znak pitanja okrenut naopako. Vidi se u proleće.',
      nagrada: 'Najsjajnija zvezda u Lavu zove se Regul, što znači mali kralj.',
    },
    {
      k: 'labud',
      ime: 'Labud',
      ids: ['s.Cyg'],
      slika: 's:Cyg',
      boja: '#0c4f8c',
      trag: 'Veliki krst, a zapravo ptica raširenih krila. Vidi se leti i u jesen.',
      nagrada: 'Labud leti tačno duž Mlečnog puta, naše velike galaksije.',
    },
    {
      k: 'vlasici',
      ime: 'Vlašići',
      ids: ['M45'],
      slika: 'i:g-m45.webp',
      boja: '#1c37a8',
      trag: 'Mala gusta grupa zvezda blizu Bika, kao sićušna kola.',
      nagrada: 'Te zvezde su sestre, rođene su zajedno. Ima ih preko hiljadu!',
    },
    {
      k: 'venera',
      ime: 'Venera',
      ids: ['Venus'],
      slika: 'p:venera',
      boja: '#a35a12',
      trag: 'Najsjajnija je od svih tačaka. Traži je posle zalaska ili pre izlaska Sunca.',
      nagrada: 'Nekad su ljudi mislili da su to dve zvezde, pa je zovu i Zornjača i Večernjača.',
    },
    {
      k: 'mars',
      ime: 'Mars',
      ids: ['Mars'],
      slika: 'p:mars',
      boja: '#8f2f14',
      trag: 'Traži crvenkastu tačku koja ne treperi.',
      nagrada: 'Po Marsu se upravo sada vozi robot koji su poslali ljudi sa Zemlje.',
    },
    {
      k: 'jupiter',
      ime: 'Jupiter',
      ids: ['Jupiter'],
      slika: 'p:jupiter',
      boja: '#8a4a24',
      trag: 'Veoma sjajna bela tačka koja ne treperi.',
      nagrada: 'Kroz dvogled pored njega možeš da vidiš čak četiri meseca!',
    },
    {
      k: 'saturn',
      ime: 'Saturn',
      ids: ['Saturn'],
      slika: 'p:saturn',
      boja: '#7a5a1c',
      trag: 'Mirna žućkasta tačka. Prstenovi se vide samo kroz teleskop.',
      nagrada: 'Saturnovi prstenovi su široki, ali toliko tanki da se ponekad skoro i ne vide.',
    },
    {
      k: 'stanica',
      ime: 'Svemirska stanica',
      ids: ['mss'],
      slika: 'i:g-stanica.webp',
      boja: '#343b57',
      trag: 'Sjajna tačka koja brzo i tiho pređe preko neba, bez treptanja kao kod aviona.',
      nagrada: 'U toj tački upravo sada žive ljudi! Mahni im.',
    },
  ];

  const osvojene = () => {
    const n = X.mem.get('nalepnice', {});
    return n && typeof n === 'object' ? n : {};
  };

  // najsjajnija zvezda koja je u tom trenutku dovoljno visoko
  const najsjajnija = t => {
    let n = null;
    for (const o of Object.values(X.poId))
      if (o.vrsta === 'zvezda' && o.mag < 2 && (!n || o.mag < n.mag) && X.altU(o, t)[0] > X.dovoljnoVisoko(o)) n = o;
    return n && n.id;
  };

  // Može li misija noćas: ids šta se traži, sada da li je već na tamnom nebu, od od kada, t kad da mapa pokaže, tekst za dete
  function stanje(m) {
    const ne = tekst => ({ ids: [], tekst });
    const nn = X.noc();
    if (!X.N) return ne('Zvezde se još učitavaju');
    if (!nn) return ne('Ovde noćas ne pada mrak');
    const [a, b] = nn,
      sad = X.vreme(),
      mrak = a <= sad,
      kada = d => `Vidi se od ${X.hm(d)}`;
    if (m.ids === 'zvezda') {
      const t = mrak ? sad : new Date(+a + 36e5),
        id = najsjajnija(t);
      return id
        ? { ids: [id], sada: mrak, od: +a, t, tekst: mrak ? 'Može sada' : kada(a) }
        : ne('Ovih noći se ne vidi');
    }
    if (m.k === 'stanica') {
      const p = X.prelazi()[0];
      if (!p) return ne('Ovih dana ne prelazi');
      const sada = p.od.t <= +sad;
      return {
        ids: m.ids,
        sada,
        od: p.od.t,
        t: new Date(p.vrh.t),
        tekst: sada ? 'Može sada' : X.cap(X.kad(new Date(p.od.t))),
      };
    }
    let naj = null;
    for (const id of m.ids) {
      const w = X.prozor(X.poId[id], a, b);
      if (!w) continue;
      if (!naj || w.od < naj.w.od) naj = { ids: [id, ...(naj?.ids ?? [])], w };
      else naj.ids.push(id);
    }
    if (!naj) {
      const nisko = m.ids.some(id => X.altU(X.poId[id], mrak ? sad : a)[0] > 0);
      return ne(nisko ? 'Noćas je prenisko' : 'Ovih noći se ne vidi');
    }
    const { w } = naj,
      sada = mrak && w.odP,
      zaSat = +w.od + 36e5;
    return {
      ids: naj.ids,
      sada,
      od: +w.od,
      t: sada ? sad : new Date(w.vrh[2] > w.od ? Math.min(+w.vrh[2], zaSat) : zaSat), // vrh je možda već prošao
      tekst: sada ? 'Može sada' : kada(w.od),
    };
  }

  // misije su uvek za pravo sadašnje nebo, a vreme izabrano na mapi se ne dira
  function stanjeSada(m) {
    const { pomak } = S;
    S.pomak = 0;
    try {
      return stanje(m);
    } finally {
      S.pomak = pomak;
    }
  }

  // ---------- nalepnice ----------
  const zvezdaP = new Path2D('M12 2l3 6.6 7.1.8-5.3 4.8 1.5 7L12 17.6 5.7 21.2l1.5-7L1.9 9.4l7.1-.8z');
  const nalepnica = (m, ima, nova) =>
    `<span class="nal${ima ? ' ima' : ''}${nova ? ' nova' : ''}" style="--k:${m.boja}">${
      m.slika[0] === 'i'
        ? `<img src="${m.slika.slice(2)}" alt="" />`
        : `<canvas data-slika="${(!ima && m.senka) || m.slika}"${
            m.slika[0] === 'p' && !m.senka ? ' class="siva"' : ''
          }></canvas>`
    }</span>`;

  // tanak Mesec
  const srp = new Path2D('M14.6 3.4a8.8 8.8 0 1 0 6 11.6a7.6 7.6 0 1 1-6-11.6z');

  // slike planeta stižu malo kasnije, zato se crta dok sve ne uspe
  function crtajNalepnice() {
    let l = [...el.querySelectorAll('[data-slika]')];
    for (const c of l) D.platno(c, c.clientWidth || 96);
    D.petlja(() => {
      l = l.filter(c => {
        const [v, k] = c.dataset.slika.split(':');
        if (v === 'p') return D.planeta(c, k, 20, 0.86, 0) === false;
        if (v === 's') {
          D.sazv(c, k, 1, 0);
          return !X.N;
        }
        const g = c.getContext('2d'),
          s = c.width / 24;
        g.setTransform(s, 0, 0, s, 0, 0);
        g.fillStyle = '#ffcf33';
        if (v === 'pitanje') {
          g.font = '700 16px "Public Sans",sans-serif';
          g.textAlign = 'center';
          g.fillText('?', 12, 17.7);
        } else g.fill(v === 'srp' ? srp : zvezdaP);
        return false;
      });
      if (!l.length) D.stop();
    }, true);
  }

  // ---------- strane ----------
  function album() {
    const ima = osvojene(),
      st = MISIJE.map(stanjeSada),
      n = MISIJE.filter(m => ima[m.k]).length,
      // sledeća je ona koja najpre može, među jednakima ona koja je ranije u albumu
      sledeca = MISIJE.reduce(
        (n, m, i) => (!ima[m.k] && st[i].ids.length && (n < 0 || st[i].od < st[n].od) ? i : n),
        -1
      );
    D.okvir(
      `<div class="dstr"><div class="dpoc dmis"><h1>Misije</h1>
      <p>${
        n === MISIJE.length
          ? 'Svih petnaest! Celo nebo je tvoje.'
          : 'Pronađi ih na nebu i skupi sve nalepnice.'
      }</p>
      <div class="dnap" role="progressbar" aria-label="Osvojene nalepnice" aria-valuemin="0" aria-valuemax="${
        MISIJE.length
      }" aria-valuenow="${n}"><i style="width:${(n / MISIJE.length) * 100}%"></i><b>${n} od ${
        MISIJE.length
      }</b></div>
      ${
        sledeca >= 0
          ? `<button class="db g" data-m="${sledeca}">Kreni: ${esc(
              MISIJE[sledeca].ime
            )}</button>`
          : ''
      }
      <div class="dalb">${MISIJE.map(
        (m, i) =>
          `<button class="lop" data-m="${i}">${nalepnica(m, ima[m.k])}<b>${esc(m.ime)}</b><small>${
            ima[m.k] ? 'Pronađeno' : st[i].tekst
          }</small></button>`
      ).join('')}</div></div></div>`,
      D.pocetna
    );
    crtajNalepnice();
    el.querySelectorAll('[data-m]').forEach(b => (b.onclick = () => zadatak(MISIJE[b.dataset.m])));
  }

  // telefon ima senzore pokreta; na računaru misija ide samo na mapi
  const imaSenzore = typeof DeviceOrientationEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches;

  function zadatak(m) {
    const st = stanjeSada(m),
      kad = osvojene()[m.k],
      moze = st.ids.length > 0,
      tel = moze && imaSenzore;
    D.okvir(
      `<div class="dstr"><div class="dkviz kraj dzad"><h2>${kad ? '' : 'Pronađi: '}${esc(
        m.ime
      )}</h2>${nalepnica(m, kad)}<p>${esc(kad ? m.nagrada : m.trag)}</p><p class="dkad">${
        kad ? `Nalepnica je tvoja od ${new Date(kad).toLocaleDateString('sr-Latn-RS')}` : esc(st.tekst) + '.'
      }${!kad && !moze ? ' Probaj neku drugu misiju.' : ''}</p>
      <div class="dred">${
        tel && st.sada
          ? '<button class="db g" data-tel>Uperi telefon u nebo</button>'
          : ''
      }${moze ? `<button class="db${tel && st.sada ? '' : ' g'}" data-mapa>Traži prstom na mapi</button>` : ''}</div>${
        tel
          ? `<p class="dsit">${
              st.sada
                ? 'Napolje idi sa nekim odraslim.'
                : 'Kad padne mrak, možeš da tražiš i telefonom na pravom nebu.'
            }</p>`
          : ''
      }</div></div>`,
      album
    );
    crtajNalepnice();
    const t = q('[data-tel]'),
      p = q('[data-mapa]');
    if (t) t.onclick = () => kreni(m, st, true);
    if (p) p.onclick = () => kreni(m, st, false);
  }

  function slavi(m, prvi, telefonom) {
    const n = Object.keys(osvojene()).length;
    D.okvir(
      `<div class="dstr"><div class="dkviz kraj dzad" aria-live="polite"><h2>${
        prvi && n === MISIJE.length ? 'Svih petnaest!' : 'Bravo!'
      }</h2>${nalepnica(m, true, true)}<p><b>${esc(m.ime)}${
        prvi ? ', nova nalepnica!' : ', opet pronađeno!'
      }</b></p><p>${esc(
        m.nagrada
      )}</p><div class="dred"><button class="db g" data-sve>Moje nalepnice</button>${
        telefonom ? '<button class="db" data-dnev>U dnevnik</button>' : ''
      }</div></div></div>`,
      album
    );
    crtajNalepnice();
    q('[data-sve]').onclick = album;
    if (telefonom)
      q('[data-dnev]').onclick = () => {
        q('[data-x]').click();
        window.__dnevnik.nov(telefonom, true);
      };
  }

  // ---------- misija na mapi ----------
  const traka = $('misija');

  function kreni(m, st, telefonom) {
    q('[data-x]').click(); // izlaz na mapu
    const pre = { pomak: S.pomak, linije: S.linije, prati: S.prati, fov: S.fov },
      objekti = st.ids.map(id => X.poId[id]),
      velik = objekti[0].vrsta === 'sazvezdje',
      zove = m.ids === 'zvezda' || m.ids.length > 1 ? o => `${m.ime}: ${o.ime}` : o => o.ime;
    let uSredini = 0,
      cekaDo = 0,
      pomoc = false;

    const pisi = (naslov, tekst, dugmad) => {
      traka.querySelector('p').innerHTML = `<b>${esc(naslov)}</b> ${esc(tekst)}`;
      traka.querySelector('.redd').replaceChildren(
        ...dugmad.map(([ime, f], i) => {
          const b = document.createElement('button');
          b.className = i ? 'dug' : 'dug g';
          b.textContent = ime;
          b.onclick = f;
          return b;
        })
      );
    };
    const zadato = poruka =>
      pisi(
        `Pronađi: ${m.ime}.`,
        poruka ??
          m.trag +
            (telefonom
              ? ' Uperi telefon u nebo i polako se okreći.'
              : ' Pomeraj nebo prstom i dodirni kad nađeš.') +
            (st.sada ? '' : ` Mapa pokazuje nebo u ${X.hm(st.t)}.`),
        [
          ...(pomoc
            ? []
            : [
                [
                  'Pomoć',
                  () => {
                    pomoc = true;
                    S.cilj = objekti[0];
                    zadato('Prati strelicu.');
                  },
                ],
              ]),
          ['Odustani', odustani],
        ]
      );

    // vraća mapu kakva je bila
    function kraj() {
      if (S.misija !== ja) return;
      S.misija = null;
      clearInterval(sat);
      S.cilj = null;
      S.linije = pre.linije;
      traka.hidden = true;
      delete document.documentElement.dataset.misija;
      if (pre.prati) {
        S.prati = true;
        S.fov = pre.fov;
      } else if (telefonom) X.iskljuciPracenje();
      X.postaviVreme(pre.pomak ? new Date(Date.now() + pre.pomak) : null);
    }
    function odustani() {
      kraj();
      D.udji(album);
    }
    function uspeh(o) {
      const l = osvojene(),
        prvi = !l[m.k],
        uzivo = telefonom && S.prati ? o : null;
      if (prvi) X.mem.set('nalepnice', { ...l, [m.k]: Date.now() });
      kraj();
      D.udji(() => slavi(m, prvi, uzivo));
    }

    const ja = {
      // dok se traži prstom, ime na mapi bi odalo odgovor
      krije: o => !S.prati && st.ids.includes(o.id),
      dodir(o) {
        const n = objekti.find(x => x === o || (velik && o.vrsta === 'zvezda' && x.k === o.k));
        if (n) uspeh(n);
        else zadato(`To je ${o.ime}. Traži dalje! ${m.trag}`);
      },
      kraj,
      odustani,
    };

    S.misija = ja;
    S.linije = true;
    document.documentElement.dataset.misija = '';
    traka.hidden = false;
    X.postaviVreme(telefonom || st.sada ? null : st.t);
    if (!telefonom) {
      S.prati = false; // samo pauza: senzori rade dalje, pa poravnanje ostaje
      // kreće sa druge strane neba, da ima šta da se traži
      S.az = (X.azimut(objekti[0]) + 110) % 360;
      S.alt = 35;
      S.fov = 75;
      X.osvezi();
    } else if (!S.prati) X.ukljuciPracenje();
    zadato();

    const sat = setInterval(() => {
      if (!S.prati || X.cekaKompas() || Date.now() < cekaDo) return (uSredini = 0);
      const o = objekti.find(o => X.ugaoDo(o) < (velik ? 14 : 10)); // kompas greši nekoliko stepeni, a prst se trese
      uSredini = o ? uSredini + 1 : 0;
      if (uSredini < 6) return;
      cekaDo = Infinity;
      pisi(`Pravo ispred tebe: ${zove(o)}!`, 'Vidiš li to i na pravom nebu?', [
        ['Vidim!', () => uspeh(o)],
        [
          'Ne vidim',
          () => {
            cekaDo = Date.now() + 8000;
            zadato('Možda smeta oblak, zgrada ili svetlo. Pomeri se malo, pa probaj opet.');
          },
        ],
      ]);
    }, 250);
  }

  window.__misije = { album, MISIJE, stanje, osvojene };
}
