// Dnevnik posmatranja: spisak zapisa i njihovo pisanje. Sve ostaje u telefonu (localStorage, ključ „nebo.dnevnik“).
{
  const X = window.__nebo,
    { esc, S } = X,
    $ = id => document.getElementById(id),
    telo = $('dnevnik'),
    forma = $('zapis');
  const STATUS = { nadjeno: 'Pronađeno', posmatrano: 'Posmatrano', snimljeno: 'Fotografisano' };

  const citaj = () => {
    const l = X.mem.get('dnevnik', []);
    return Array.isArray(l) ? l : [];
  };

  // mem.set ćuti kad upis ne uspe, a ovde korisnik mora da sazna da zapis nije sačuvan
  function upisi(l) {
    X.mem.set('dnevnik', l);
    return JSON.stringify(citaj()) === JSON.stringify(l);
  }

  // vrednost za polje „datetime-local“, po satu telefona
  const zaPolje = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

  function otvori() {
    X.otvori('lDnev');
    const l = citaj().sort((a, b) => b.t - a.t || b.id - a.id),
      razlicitih = new Set(l.map(z => z.o)).size;
    let mesec = '',
      h = l.length
        ? `<p class="tih">Zapisa: ${l.length}. Različitih objekata: ${razlicitih}.</p>`
        : '<p>Ovde se čuva sve što pronađeš na nebu.</p><p class="tih">Dodirni planetu, zvezdu ili sazvežđe na mapi, pa na kartici izaberi <b>U dnevnik</b>.</p><div class="redd"><button class="dug g" data-vece>Šta mogu da vidim večeras?</button></div>';
    for (const z of l) {
      const d = new Date(z.t),
        m = d.toLocaleDateString('sr-Latn-RS', { month: 'long', year: 'numeric' });
      if (m !== mesec) h += `<h3>${esc(X.cap(m))}</h3>`;
      mesec = m;
      h += `<button class="stav" data-z="${esc(z.id)}"><b>${esc(z.ime)}${
        STATUS[z.status] ? `<i class="znacka">${STATUS[z.status]}</i>` : ''
      }</b><span>${esc(z.tip)}. ${esc(X.cap(X.dat(d)))} u ${X.hm(d)}${
        z.mesto ? ', ' + esc(z.mesto) : ''
      }</span>${z.beleska ? `<span class="bel">${esc(z.beleska)}</span>` : ''}</button>`;
    }
    telo.innerHTML =
      h +
      `<p class="tih izvor" style="margin-top: 20px">Dnevnik postoji samo u ovom telefonu, ne šalje se nikuda.${
        matchMedia('(display-mode: standalone)').matches || navigator.standalone
          ? ''
          : ' Dodaj aplikaciju na početni ekran i piši u njoj, jer Safari ume da obriše podatke sajta koji nedelju dana ne otvoriš.'
      }</p>`;
    telo
      .querySelectorAll('[data-z]')
      .forEach(b => (b.onclick = () => pisi(citaj().find(z => String(z.id) === b.dataset.z))));
    const v = telo.querySelector('[data-vece]');
    if (v) v.onclick = () => $('bVece').click();
  }

  // nov zapis o objektu sa kartice
  const ima = id => citaj().some(z => z.o === id);

  // uzivo: viđeno je upravo sada, pa se ne gleda vreme izabrano na mapi
  function nov(o, uzivo) {
    const sad = Date.now(),
      saKartice = !$('kartica').hidden && { iz: X.izSpiska() };
    pisi({
      o: o.id,
      ime: o.ime,
      tip: X.podnaslov(o),
      t: uzivo ? sad : Math.min(sad, X.vreme().getTime()), // budućnost može da se gleda na mapi, ali ne i da se zapiše
      mesto: X.mem.get('mesto') ? S.mesto.ime : '',
      status: 'posmatrano',
      beleska: '',
    }, saKartice);
  }

  // saKartice: posle upisa se vraća na karticu sa koje je zapis otvoren
  function pisi(z, saKartice) {
    if (!z) return otvori();
    X.otvori('lZapis');
    $('zapIme').textContent = z.ime;
    let status = z.status;
    forma.scrollTop = 0;
    forma.innerHTML = `<p class="tih">${esc(z.tip)}</p>
      <div class="izbor" role="group" aria-label="Šta je urađeno">${Object.entries(STATUS)
        .map(([k, t]) => `<button class="dug" data-s="${k}">${t}</button>`)
        .join('')}<span class="ozn"></span></div>
      <label>Kada<input class="polje" type="datetime-local" id="zapKad" value="${zaPolje(z.t)}" /></label>
      <label>Gde<input class="polje" type="text" id="zapGde" name="search-posmatranje" maxlength="80" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Nije obavezno" value="${esc(
        z.mesto
      )}" /></label>
      <label>Beleška<textarea class="polje" id="zapBel" name="search-beleska" maxlength="2000" autocomplete="off" placeholder="Kako je izgledalo? Ko je bio sa tobom?">${esc(
        z.beleska
      )}</textarea></label>
      <p id="zapGr" role="alert" hidden></p>
      <div class="redd"><button class="dug g" data-cuvaj>Sačuvaj</button>${
        z.id
          ? '<button class="dug" data-tada>Pokaži nebo tada</button></div><button class="dug" data-brisi><span>Obriši</span><i></i><span aria-hidden="true">Obriši</span></button>'
          : '</div>'
      }`;
    const dugmad = forma.querySelectorAll('[data-s]'),
      oznaci = () => X.oznaci(forma.querySelector('.izbor'), Object.keys(STATUS).indexOf(status));
    oznaci();
    dugmad.forEach(
      b =>
        (b.onclick = () => {
          status = status === b.dataset.s ? '' : b.dataset.s;
          oznaci();
        })
    );
    const greska = t => {
      $('zapGr').textContent = t;
      $('zapGr').hidden = false;
    };
    // čita zapise neposredno pre upisa, da se ne izgubi ono što je dodato u drugom prozoru
    const sacuvaj = izmena => {
      const ok = upisi(izmena(citaj()));
      if (!ok) greska('Nije sačuvano. Telefon nema mesta ili je uključeno privatno pregledanje.');
      return ok;
    };
    forma.querySelector('[data-cuvaj]').onclick = () => {
      const t = new Date($('zapKad').value).getTime();
      if (!Number.isFinite(t)) return greska('Upiši datum i vreme.');
      const n = {
        ...z,
        id: z.id ?? Date.now(),
        t,
        mesto: $('zapGde').value.trim(),
        beleska: $('zapBel').value.trim(),
        status,
      };
      if (!sacuvaj(l => [...l.filter(x => x.id !== n.id), n])) return;
      if (z.id) return otvori();
      navigator.storage?.persist?.().catch(() => {}); // da pregledač ne briše podatke kad mu ponestane mesta
      if (saKartice) {
        X.izaberi(X.poId[z.o], false, saKartice.iz);
        // plus se pretopi u kvačicu pošto kartica stigne
        const d = $('kartica').querySelector('[data-k=d]');
        d.classList.remove('da');
        return setTimeout(() => d.classList.add('da'), X.mirno ? 0 : 350);
      }
      X.zatvori();
      X.poruka(`${z.ime}: sačuvano u dnevnik.`, [['Otvori dnevnik', otvori]]);
    };
    $('zapNazad').onclick = () => {
      if (z.id) otvori();
      else X.izaberi(X.poId[z.o], !saKartice, saKartice.iz);
    };
    if (!z.id) return;
    forma.querySelector('[data-tada]').onclick = () => {
      X.postaviVreme(new Date(z.t));
      if (X.poId[z.o]) X.izaberi(X.poId[z.o]);
      else X.zatvori();
    };
    drziZaBrisanje(forma.querySelector('[data-brisi]'), () => sacuvaj(l => l.filter(x => x.id !== z.id)) && otvori());
  }

  // Posle držanja je ispod prsta već nešto drugo, pa podizanje prsta ne sme to da pritisne.
  function bezKlika() {
    const guta = e => {
        e.stopPropagation();
        e.preventDefault();
      },
      kraj = () => removeEventListener('click', guta, true);
    addEventListener('click', guta, true);
    addEventListener('pointerup', () => setTimeout(kraj, 400), { once: true });
    addEventListener('pointerdown', kraj, { once: true, capture: true });
  }

  // Dugme se puni dok se drži i briše tek kad se napuni; kad se pusti ranije, isprazni se. Tastatura i čitač ekrana
  // pošalju samo click, bez prsta, pa se za njih pritisne dvaput.
  function drziZaBrisanje(b, obrisi) {
    const [dole, popuna, gore] = b.children;
    let p = 0, // koliko je puno, od 0 do 1
      drzi = null, // gde je prst spušten
      pusten = -1e9,
      kadar = 0,
      pre = 0,
      natpis = 0,
      siguran = false;
    const tekst = t => (dole.textContent = gore.textContent = t),
      crtaj = () => {
        const v = X.mirno ? +!!drzi : p;
        popuna.style.transform = `scaleX(${v})`;
        gore.style.clipPath = `inset(0 ${100 - v * 100}% 0 0)`;
      };
    const korak = t => {
      kadar = 0;
      if (!b.isConnected || b.closest('[hidden]')) return; // strana je zatvorena usred držanja
      const d = Math.min(50, t - pre);
      pre = t;
      p = Math.max(0, Math.min(1, p + (drzi ? d / 900 : -d / 200)));
      if (p === 1) {
        drzi = null;
        bezKlika();
        obrisi(); // ako upis ne uspe, dugme ostaje i isprazni se
      }
      crtaj();
      if (drzi || p) kadar = requestAnimationFrame(korak);
    };
    const kreni = () => {
      if (kadar) return;
      pre = performance.now();
      kadar = requestAnimationFrame(korak);
    };
    const pusti = e => {
      if (!drzi) return;
      drzi = null;
      pusten = e.timeStamp;
      kreni();
      tekst('Drži da obrišeš');
      natpis = setTimeout(tekst, 1600, 'Obriši');
    };
    b.onpointerdown = e => {
      if (e.button || !e.isPrimary) return;
      clearTimeout(natpis);
      tekst('Obriši');
      siguran = false;
      drzi = [e.clientX, e.clientY];
      kreni();
    };
    b.onpointermove = e => {
      if (drzi && Math.hypot(e.clientX - drzi[0], e.clientY - drzi[1]) > 10) pusti(e);
    };
    b.onpointerup = b.onpointercancel = b.onpointerleave = pusti;
    b.oncontextmenu = e => e.preventDefault();
    b.onclick = e => {
      if (e.timeStamp - pusten < 500) return; // click posle prsta
      if (siguran) return obrisi();
      siguran = true;
      tekst('Pritisni opet da obrišeš');
    };
  }

  $('bDnev').onclick = otvori;
  window.__dnevnik = { otvori, nov, citaj, ima };
}
