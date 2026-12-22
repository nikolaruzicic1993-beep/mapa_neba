// Svemir za decu: početna, šetnja kroz planete, priče o sazvežđima, kviz.
{
const X = window.__nebo, el = document.getElementById('deca'), esc = X.esc, pi = Math.PI, q = (s, r = el) => r.querySelector(s);
const ik = d => `<svg class="i" viewBox="0 0 24 24"><path d="${d}"/></svg>`, NAZAD = ik('M15 5l-7 7 7 7'), DALJE = ik('M9 5l7 7-7 7'), ZATV = ik('M6 6l12 12M18 6 6 18');
const ZV = '<path d="M12 2l3 6.600 7.100.8-5.300 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L1.900 9.400l7.100-.8z"/>';
let anim = null, zvuk = null;

// ---------- crtanje planeta ----------
const TW = 256, TH = 128;
function sum(seme) { // glatki šum koji se spaja na ivicama
  const G = 128, t = new Float32Array(G * G); let a = seme * 7919 + 13; for (let i = 0; i < t.length; i++) { a = (a * 16807) % 2147483647; t[i] = a / 2147483647 }
  const v = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), c = (m, n) => t[((n % G + G) % G) * G + ((m % p + p) % p)]; return (c(i, j) * (1 - u) + c(i + 1, j) * u) * (1 - w) + (c(i, j + 1) * (1 - u) + c(i + 1, j + 1) * u) * w };
  return (x, y, p = 4, o = 4) => { let s = 0, k = .5, z = 0; for (let i = 0; i < o; i++) { s += v(x / TW * p, y / TH * p / 2 + i * 9, p) * k; z += k; k /= 2; p *= 2 } return s / z };
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
const pruge = (l, t) => { const x = Math.max(0, Math.min(.9999, t)) * (l.length - 1), i = Math.floor(x), f = x - i; return mix(l[i], l[i + 1], f * f * (3 - 2 * f)) };
const krateri = (n, s, rm) => { const l = []; let a = s; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) l.push([r() * TW, Math.acos(1 - 2 * r()) / pi * TH, 1.5 + r() ** 3 * rm]); return l };
const razl = (x, y, a, b) => { let d = Math.abs(x - a); if (d > TW / 2) d = TW - d; return Math.hypot(d * Math.sin((y + .5) / TH * pi), y - b) };
let kopno;
const BOJI = {
  sunce(n) { const a = hex('#ff9d1c'), b = hex('#ffe45e'); return (x, y) => mix(a, b, (n(x, y, 10) - .3) * 2.2) },
  merkur(n) { const k = krateri(70, 11, 9), a = hex('#7d7670'), b = hex('#c9bfb4'); return (x, y) => krat(mix(a, b, n(x, y, 8) * 1.3 - .2), k, x, y) },
  mesec(n) { const k = krateri(55, 29, 8), a = hex('#8d8f98'), b = hex('#e4e2dc'); return (x, y) => krat(mix(a, b, (n(x, y, 4, 3) - .38) * 4.5), k, x, y) },
  venera(n) { const a = hex('#d99a45'), b = hex('#fff0c2'); return (x, y) => mix(a, b, n(x + y * .8, y * 2.6, 4) * 1.7 - .35) },
  zemlja(n) {
    kopno ??= Uint8Array.from(atob(D_KOPNO), c => c.charCodeAt(0)); const m = sum(5), mo = hex('#1666b8'), pl = hex('#2f8fd6'), ze = hex('#3f9a4a'), pe = hex('#d9b46a'), be = hex('#ffffff');
    return (x, y) => { const la = Math.abs(90 - (y + .5) / TH * 180), i = y * TW + x, k = kopno[i >> 3] >> (i & 7) & 1; let c = k ? mix(ze, pe, (1 - Math.abs(la - 24) / 15) * 1.1 + m(x, y, 12) - .6) : mix(mo, pl, n(x, y, 6)); if (la > 64) c = mix(c, be, k ? (la - 64) / 6 : (la - 74) / 7); return mix(c, be, (m(x + 40, y * 1.7, 7) - .57) * 5) };
  },
  mars(n) { const a = hex('#8f3a1c'), b = hex('#eb8a50'), be = hex('#fff4ea'), k = krateri(22, 5, 5); return (x, y) => { const c = krat(mix(a, b, (n(x, y, 5) - .28) * 2.1), k, x, y), t = y < 11 + n(x, y, 8) * 6 || y > TH - 9 - n(x, y, 8) * 5; return t ? be : c } },
  jupiter(n) { const l = ['#a8785a', '#cda482', '#f3e2c7', '#b5673f', '#f7ead4', '#fff5e2', '#e9cfa8', '#b8663c', '#f1dfc2', '#c79a75', '#a87a5c'].map(hex), r = hex('#cf4a28'), s = hex('#fbeeda'); return (x, y) => { const d = Math.hypot((x - 92) / 17, (y - 80) / 8.5), c = pruge(l, (y + (n(x, y * 3, 8) - .5) * 9) / TH); return d < 1 ? mix(r, mix(r, s, .3), n(x, y, 16)) : d < 1.35 ? mix(s, c, (d - 1) / .35) : c } },
  saturn(n) { const l = ['#b09258', '#d8bb7d', '#efd9a2', '#dcc083', '#f6e6b8', '#e3c88c', '#f0dcaa', '#cfae6d', '#ab8d55'].map(hex); return (x, y) => pruge(l, (y + (n(x, y * 2, 4) - .5) * 3) / TH) },
  uran(n) { const a = hex('#8fe0e2'), b = hex('#d6fbf8'); return (x, y) => mix(a, b, 1 - y / TH + (n(x, y * 2, 4) - .5) * .3) },
  neptun(n) { const a = hex('#2547cf'), b = hex('#5f93ff'), be = hex('#e8f1ff'), t = hex('#17308f'); return (x, y) => { const d = Math.hypot((x - 150) / 15, (y - 78) / 7); let c = mix(a, b, n(x, y * 2.5, 4) * 1.3 - .1); if (d < 1) c = mix(t, c, d * d); return mix(c, be, (n(x * 1 + 9, y * 5, 5) - .68) * 6) } }
};
function krat(c, l, x, y) { for (const [a, b, r] of l) { if (Math.abs(y - b) > r * 1.2) continue; const d = razl(x, y, a, b) / r; if (d < .8) c = mix(c, [70, 64, 62], .28); else if (d < 1.12) c = mix(c, [255, 250, 240], .3) } return c }
const teks = {};
function tekstura(k) { if (teks[k]) return teks[k]; const f = BOJI[k](sum(k.length * 3 + k.charCodeAt(1))), t = new Uint8ClampedArray(TW * TH * 3); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) t.set(f(x, y), (y * TW + x) * 3); return teks[k] = t }
const mreze = {};
function mreza(n) { // za svaku tačku lopte: mesto na teksturi i osvetljenje
  if (mreze[n]) return mreze[n]; const r = n / 2, l = [], sv = [-.48, -.5, .72];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x + .5 - r) / r, b = (y + .5 - r) / r, d = a * a + b * b; if (d > 1) continue; const z = Math.sqrt(1 - d); l.push((y * n + x) * 4, (Math.atan2(a, z) / 2 / pi + 1) * TW, Math.min(TH - 1, Math.floor(Math.acos(-b) / pi * TH)), Math.max(.16, Math.min(1.12, .2 + 1.05 * (a * sv[0] + b * sv[1] + z * sv[2]))), .55 + .5 * z, Math.min(1, (1 - Math.sqrt(d)) * r)) }
  return mreze[n] = l;
}
const NAGIB = Object.fromEntries(D_PLANETE.map(p => [p[0], p[4]])), pom = document.createElement('canvas');
function planeta(cv, k, ugao, deo = .7) { // deo: koliki deo platna zauzima lopta
  const W = cv.width, g = cv.getContext('2d'), Z = W * deo * (k === 'saturn' ? .74 : 1), n = Math.round(Math.min(400, Z)), R = Z / 2, t = tekstura(k), l = mreza(n);
  pom.width = pom.height = n; const x = pom.getContext('2d'), im = x.createImageData(n, n), d = im.data, su = k === 'sunce';
  for (let i = 0; i < l.length; i += 6) { const p = l[i], u = (Math.floor(l[i + 1] + ugao) % TW + l[i + 2] * TW) * 3, s = su ? l[i + 4] + .12 : l[i + 3]; d[p] = t[u] * s; d[p + 1] = t[u + 1] * s; d[p + 2] = t[u + 2] * s; d[p + 3] = 255 * l[i + 5] }
  x.putImageData(im, 0, 0); g.clearRect(0, 0, W, W); g.save(); g.translate(W / 2, W / 2);
  if (su) { const s = g.createRadialGradient(0, 0, R * .9, 0, 0, W / 2); s.addColorStop(0, 'rgba(255,214,70,.75)'); s.addColorStop(1, 'rgba(255,190,40,0)'); g.fillStyle = s; g.fillRect(-W / 2, -W / 2, W, W) }
  g.rotate(NAGIB[k] * pi / 180);
  const prs = (od, do_) => { if (k !== 'saturn') return; for (const [r, w, b] of [[1.36, .16, '#a88b54'], [1.6, .28, '#f0dba6'], [1.9, .2, '#d3b678'], [2.06, .06, '#b89a62']]) { g.strokeStyle = b; g.lineWidth = R * w; g.save(); g.scale(1, .3); g.beginPath(); g.arc(0, 0, R * r * .84, od, do_); g.stroke(); g.restore() } };
  prs(pi, 2 * pi); g.save(); g.rotate(0); g.drawImage(pom, -R, -R, Z, Z); g.restore(); prs(0, pi); g.restore();
}

// ---------- crtanje sazvežđa ----------
function sazv(cv, k, koliko = 1, t = 0, boja = '#ffcf33') {
  const N = X.N, g = cv.getContext('2d'), W = cv.width, H = cv.height, D = Math.min(3, devicePixelRatio || 1); g.clearRect(0, 0, W, H); if (!N) return;
  const L = N.linije[k], sve = L.flat(), c = [0, 1, 2].map(i => sve.reduce((s, v) => s + v[i], 0)), m = Math.hypot(...c), f = c.map(x => x / m), h = Math.hypot(f[0], f[1]), r = [f[1] / h, -f[0] / h, 0], u = [-f[2] * f[0] / h, -f[2] * f[1] / h, h];
  const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], p = v => { const z = 1 + dt(v, f); return [dt(v, r) / z, -dt(v, u) / z] }, P = L.map(l => l.map(p)), A = P.flat(), xs = A.map(a => a[0]), ys = A.map(a => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), rub = Math.min(W, H) * .16, s = Math.min((W - 2 * rub) / (x1 - x0), (H - 2 * rub) / (y1 - y0)), E = a => [W / 2 + (a[0] - (x0 + x1) / 2) * s, H / 2 + (a[1] - (y0 + y1) / 2) * s];
  // sitne zvezde u pozadini
  g.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 70; i++) { const a = Math.sin(i * 127.1) * 43758.5, b = Math.abs(Math.sin(i * 311.7) * 24634.6) % 1; g.fillRect((Math.abs(a) % 1) * W, b * H, D * (1 + i % 2 * .7), D * (1 + i % 2 * .7)) }
  let duz = 0; const seg = []; for (const l of P) for (let i = 1; i < l.length; i++) { const a = E(l[i - 1]), b = E(l[i]), d = Math.hypot(a[0] - b[0], a[1] - b[1]); seg.push([a, b, d]); duz += d }
  let ost = duz * koliko; g.strokeStyle = boja; g.lineWidth = 3.5 * D * Math.min(1, W / D / 220); g.lineCap = 'round'; g.beginPath(); for (const [a, b, d] of seg) { if (ost <= 0) break; const e = Math.min(1, ost / d); g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); ost -= d } g.stroke();
  const vid = new Set(); g.fillStyle = '#fff';
  P.forEach((l, i) => l.forEach((a, j) => { const kl = L[i][j].map(z => z.toFixed(3)).join(); if (vid.has(kl)) return; vid.add(kl); const [x, y] = E(a), M = sjajZv(L[i][j]), v = (Math.max(2.6, 8.5 - M * 1.5) + Math.sin(t / 420 + i + j * 1.7) * .7) * D * Math.min(1, W / D / 240); g.beginPath(); for (let n = 0; n < 10; n++) { const o = n * pi / 5 - pi / 2, z = n % 2 ? v * .62 : v * 1.35; g.lineTo(x + Math.cos(o) * z, y + Math.sin(o) * z) } g.fill() }));
}
const sjajM = new Map();
function sjajZv(v) { if (sjajM.has(v)) return sjajM.get(v); const N = X.N; let m = 4.5; for (let i = 0, j = 0; i < N.n && N.m[i] < 5.5; i++, j += 3) if (N.v[j] * v[0] + N.v[j + 1] * v[1] + N.v[j + 2] * v[2] > .99998) { m = N.m[i]; break } sjajM.set(v, m); return m }
const platno = (c, w, h = w) => { const D = Math.min(3, devicePixelRatio || 1); c.width = Math.round(w * D); c.height = Math.round(h * D); return c };

// ---------- okvir ----------
const stop = () => { cancelAnimationFrame(anim); anim = null; zvuk?.pause(); zvuk = null };
const petlja = f => { stop(); if (X.mirno) return f(0, 0); let z = 0; const k = t => { anim = requestAnimationFrame(k); const d = z ? Math.min(60, t - z) : 16; z = t; f(t, d) }; anim = requestAnimationFrame(k) };
function okvir(html, nazad) {
  stop(); el.innerHTML = `<div class="dnav">${nazad ? `<button data-n aria-label="Nazad">${NAZAD}</button>` : '<span></span>'}<button data-x aria-label="Izađi iz dečjeg dela">${ZATV}</button></div>${html}`;
  if (nazad) q('[data-n]').onclick = nazad; q('[data-x]').onclick = izadji;
}
function udji() { if (X.S.prati) X.iskljuciPracenje(); X.zatvori(); document.getElementById('kartica').hidden = true; document.getElementById('traka').hidden = true; X.S.cilj = null; X.S.pauza = true; el.hidden = false; pocetna() }
function izadji() { stop(); el.hidden = true; el.innerHTML = ''; X.S.pauza = false; X.osvezi() }
function naNebo(id) { izadji(); const o = X.poId[id]; if (o) X.izaberi(o) }
document.getElementById('bDeca').onclick = udji;
addEventListener('keydown', e => { if (el.hidden) return; if (e.target.id === 'dklizac' && e.key !== 'Escape') return; if (e.key === 'Escape') izadji(); else if (e.key === 'ArrowRight') q('[data-d]')?.click(); else if (e.key === 'ArrowLeft') q('[data-l]')?.click() });
const slusaj = k => SNIMCI[k] ? `<button class="db b" data-z="${esc(k)}">Slušaj</button>` : '';
function vezZvuk(r = el) { r.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { if (zvuk && !zvuk.paused) { zvuk.pause(); b.textContent = 'Slušaj'; return } zvuk = new Audio(SNIMCI[b.dataset.z]); b.textContent = 'Stani'; zvuk.onended = zvuk.onerror = () => b.textContent = 'Slušaj'; zvuk.play().catch(() => b.textContent = 'Slušaj') }) }

function pocetna() {
  const z = X.mem.get('zvezdice', 0);
  okvir(`<div class="dstr"><div class="dpoc"><h1>Svemir za decu</h1>
    <button class="dkar" data-k="p" style="background:#d63a1e"><b>Planete</b><span>Obiđi ih redom i zavrti svaku</span><canvas></canvas></button>
    <button class="dkar" data-k="s" style="background:#17307a"><b>Priče</b><span>Ko živi među zvezdama?</span><canvas></canvas></button>
    <button class="dkar" data-k="v" style="background:#6b1d52"><b>Veličina</b><span>Koliko je svemir velik?</span><canvas></canvas></button>
    <button class="dkar" data-k="k" style="background:#0b6660"><b>Kviz</b><span>${z ? `Imaš ${z} ${z % 10 === 1 && z % 100 !== 11 ? 'zvezdicu' : z % 10 > 1 && z % 10 < 5 && (z % 100 < 10 || z % 100 > 20) ? 'zvezdice' : 'zvezdica'}` : 'Skupi svih osam zvezdica'}</span><canvas></canvas></button></div></div>`);
  const c = [...el.querySelectorAll('canvas')].map(c => platno(c, 190)); let a = 0;
  petlja((t, d) => { a += d * .012; planeta(c[0], 'saturn', a, .84); sazv(c[1], 'Ori', 1, t); g2(c[2], slicica('galaksija'), t); planeta(c[3], 'zemlja', a, .8) });
  q('[data-k=v]').onclick = velicine;
  q('[data-k=p]').onclick = () => planete(0); q('[data-k=s]').onclick = price; q('[data-k=k]').onclick = kviz;
}

// ---------- planete ----------
const velicina = r => { const v = 60, [z, p] = r > 1 ? [v / r, v] : [v, v * r]; return `<div class="dvel" aria-hidden="true"><span>Zemlja</span><i style="width:${z}px;height:${z}px"></i><i style="width:${p}px;height:${p}px;background:#ffcf33"></i><span>` };
function planete(i0) {
  okvir(`<div class="dplan tam" tabindex="-1">${D_PLANETE.map(([k, ime, b, r, , id], i) => `<article class="dpl" style="background:${b}" aria-label="${ime}"><div><h2>${ime}</h2><button class="lop" aria-label="Zavrti: ${ime}"><canvas></canvas></button>
    <div class="dcin"><p aria-live="polite"></p><div class="dred"><button class="db" data-j>Reci mi još</button><span data-s></span></div></div>
    ${r === 1 ? '' : velicina(r) + ime + '</span></div>'}
    ${id ? `<button class="db o" data-g="${id}">Gde je na nebu?</button>` : ''}</div></article>`).join('')}</div>
    <div class="dstre"><button data-l aria-label="Prethodna">${NAZAD}</button><span></span><button data-d aria-label="Sledeća">${DALJE}</button></div>`, pocetna);
  const sk = q('.dplan'), kar = [...el.querySelectorAll('.dpl')], st = kar.map(() => ({a: 0, v: .018, c: 0})); let sad = -1;
  kar.forEach((e, i) => {
    const [k, , , , , , cinj] = D_PLANETE[i], pisi = () => { q('p', e).textContent = cinj[st[i].c]; q('[data-s]', e).innerHTML = slusaj(k + '-' + (st[i].c + 1)); vezZvuk(q('[data-s]', e)) }; pisi();
    q('[data-j]', e).onclick = () => { zvuk?.pause(); st[i].c = (st[i].c + 1) % cinj.length; st[i].v += .12; pisi() };
    q('.lop', e).onclick = () => { st[i].v = Math.min(1.1, st[i].v + .45); if (X.mirno) { st[i].a += 30; planeta(q('canvas', e), k, st[i].a) } };
    const g = q('[data-g]', e); if (g) g.onclick = () => naNebo(g.dataset.g);
  });
  const novi = i => { if (i === sad || !kar[i]) return; sad = i; zvuk?.pause(); q('.dstre span').textContent = `${i + 1} od ${kar.length}`; q('[data-l]').disabled = !i; q('[data-d]').disabled = i === kar.length - 1; for (const j of [i, i - 1, i + 1]) if (kar[j]) { const c = q('canvas', kar[j]); if (!c.dataset.v) { platno(c, q('.lop', kar[j]).clientWidth * 1.4); c.dataset.v = 1; planeta(c, D_PLANETE[j][0], 0) } } };
  const idi = i => sk.scrollTo({left: i * sk.clientWidth, behavior: X.mirno ? 'auto' : 'smooth'});
  q('[data-l]').onclick = () => idi(sad - 1); q('[data-d]').onclick = () => idi(sad + 1);
  sk.onscroll = () => novi(Math.round(sk.scrollLeft / sk.clientWidth)); sk.scrollLeft = i0 * sk.clientWidth; novi(i0);
  petlja((t, d) => { const s = st[sad]; s.v += (.018 - s.v) * Math.min(1, d * .0014); s.a += s.v * d; planeta(q('canvas', kar[sad]), D_PLANETE[sad][0], s.a) });
}

// ---------- priče ----------
function price() {
  okvir(`<div class="dstr"><div class="dpoc" style="gap:18px"><h2>Priče sa neba</h2><div class="dgrid">${D_PRICE.map(([k, , n, b], i) => `<button data-i="${i}" style="background:${b}"><canvas></canvas>${esc(n)}</button>`).join('')}</div></div></div>`, pocetna);
  el.querySelectorAll('.dgrid button').forEach((b, i) => { const c = q('canvas', b), r = c.getBoundingClientRect(); platno(c, r.width, r.height); sazv(c, D_PRICE[i][1], 1); b.onclick = () => prica(i) });
}
function prica(i) {
  const [k, sz, nas, boja, str] = D_PRICE[i]; let s = 0, kol = 0;
  okvir(`<div class="dcit tam" style="background:${boja}"><canvas aria-hidden="true"></canvas><div><h2>${esc(nas)}</h2><p aria-live="polite"></p><div class="dred"></div></div></div><div class="dstre"><button data-l aria-label="Prethodna strana">${NAZAD}</button><span></span><button data-d aria-label="Sledeća strana">${DALJE}</button></div>`, price);
  const c = q('canvas'), vel = () => { const r = c.getBoundingClientRect(); if (Math.round(r.height * Math.min(3, devicePixelRatio || 1)) !== c.height) platno(c, r.width, r.height) };
  const pisi = () => { zvuk?.pause(); q('p').textContent = str[s]; q('.dstre span').textContent = `${s + 1} od ${str.length}`; q('[data-l]').disabled = !s; q('[data-d]').disabled = s === str.length - 1; q('.dred').innerHTML = slusaj(k + '-' + (s + 1)) + (s === str.length - 1 ? '<button class="db" data-g>Pronađi na nebu</button>' : ''); vezZvuk(q('.dred')); const g = q('[data-g]'); if (g) g.onclick = () => naNebo('s.' + sz); if (X.mirno) { c.height = 0; vel(); sazv(c, sz, s / (str.length - 1)) } };
  q('[data-l]').onclick = () => { if (s) { s--; pisi() } }; q('[data-d]').onclick = () => { if (s < str.length - 1) { s++; pisi() } };
  c.style.minHeight = 0; pisi(); petlja((t, d) => { vel(); const cilj = s / (str.length - 1); kol += (cilj - kol) * Math.min(1, d * .003); sazv(c, sz, X.mirno ? cilj : kol, t) });
}

// ---------- koliko je svemir velik ----------
const g2 = (c, s, t) => { const g = c.getContext('2d'), W = c.width; g.clearRect(0, 0, W, W); g.save(); g.translate(W / 2, W / 2); g.scale(1, .7); g.rotate(t / 9000); g.drawImage(s, -W * .52, -W * .52, W * 1.04, W * 1.04); g.restore() };
const slk = {};
function slicica(k) { // crteži se prave jednom, na platnu 700 x 700; lik zauzima celu širinu osim gde piše drugačije
  if (slk[k]) return slk[k]; const c = document.createElement('canvas'), n = c.width = c.height = 700, g = c.getContext('2d'), h = n / 2; let a = 7; const rn = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const krug = (x, y, r, b) => { g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }, put = (d, b) => { g.fillStyle = b; g.fill(new Path2D(d)) }, sj = (x, y, r, b) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, b); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) };
  const spirala = (x, y, r, nag, kol, topla) => { g.save(); g.translate(x, y); g.rotate(nag); g.scale(1, topla ? .5 : 1); sj(0, 0, r, 'rgba(120,140,235,.34)'); for (let i = 0; i < kol; i++) { const t = Math.sqrt(rn()), u = t * 5.6 + (i % 4 > 1 ? pi : 0) + (rn() - .5) * (i % 2 ? .8 : 1.5), z = r * t * .97, w = rn(); g.fillStyle = w > .93 ? 'rgba(255,150,170,.8)' : w > .5 ? 'rgba(200,215,255,.6)' : 'rgba(255,240,215,.5)'; const e = r / 330 * (1 + rn() * 1.8); g.fillRect(Math.cos(u) * z, Math.sin(u) * z, e, e) } sj(0, 0, r * .3, 'rgba(255,232,180,1)'); g.restore() };
  if (k === 'dete') { put('M300 420h40l-6 250h-52zM360 420h40l18 250h-52z', '#2a3a8c'); put('M276 250q74-34 148 0l18 190h-184z', '#d63a1e'); put('M282 258l-92 110 28 26 84-84zM418 258l66-128 34 16-70 168z', '#f2b98f'); krug(350, 150, 82, '#f2b98f'); put('M264 146q-4-104 90-104 92 2 84 100-40-10-62-46-36 44-112 50z', '#5a3420'); krug(322, 160, 8, '#1b1440'); krug(380, 160, 8, '#1b1440'); g.strokeStyle = '#1b1440'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(350, 176, 26, .3, pi - .3); g.stroke(); put('M272 660h66v26h-76zM362 660h66l10 26h-76z', '#1b1440') }
  else if (k === 'kit') { put('M10 350q20-108 210-112 190 0 330 92 50-6 80-68 56 10 66 70-30 40-96 52 40 24 48 72-56 16-104-46-120 66-330 62Q30 462 10 350z', '#3f74a8'); put('M14 372q120 40 330 30 40 40-60 66-120 12-190-10-70-24-80-86z', '#c5dced'); g.strokeStyle = '#8fb3cf'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(60 + i * 8, 398 + i * 13); g.lineTo(300 - i * 12, 412 + i * 11); g.stroke() } put('M250 420q50 90 120 100-10-70-50-108z', '#2f5c8a'); krug(110, 344, 9, '#0d1c33') }
  else if (k === 'toranj') { put('M345 6h10l3 180h-16z', '#d63a1e'); put('M345 60h10v36h-10zM344 126h12v34h-12z', '#fff'); put('M334 186h32v300h-32z', '#e6e8ee'); put('M350 186h16v300h-16z', '#b9bfcc'); put('M300 236h100l14 24-14 34h-100l-14-34z', '#f7f8fb'); put('M288 254h124v16h-124z', '#2f5c8a'); put('M334 480h32l78 214h-26l-68-172-68 172h-26z', '#d5d9e2'); put('M342 480h16v214h-16z', '#aab1c0') }
  else if (k === 'planina') { put('M0 600 190 330l60 40 110-250 90 150 60-20 190 350z', '#6b7690'); put('M360 120 450 270l60-20 190 350h-300l20-230z', '#525c78'); put('M360 120l-72 164 30-14 24 34 26-40 30 34 24-24 28-4z', '#fff'); put('M0 600q180-40 360-10t340 10v110H0z', '#3f8f56') }
  else if (BOJI[k]) planeta(c, k, 60, k === 'sunce' ? .6 : 1);
  else if (k === 'staza' || k === 'sistem') { const au = k === 'staza' ? [1] : [.387, .723, 1, 1.524, 5.2, 9.58, 19.2, 30.07], m = au[au.length - 1], R = h - 14, bo = k === 'staza' ? ['#5fb0ff'] : ['#c9bfb4', '#fff0c2', '#5fb0ff', '#eb8a50', '#f3e2c7', '#efd9a2', '#a9f0ee', '#6f9cff']; au.forEach((x, i) => { g.strokeStyle = 'rgba(180,200,255,.5)'; g.lineWidth = 2.5; g.beginPath(); g.arc(h, h, R * x / m, 0, 7); g.stroke() }); au.forEach((x, i) => { const u = i * 2.4 - .7; krug(h + Math.cos(u) * R * x / m, h + Math.sin(u) * R * x / m, k === 'staza' ? 12 : i < 4 ? 3 : 10, bo[i]) }); sj(h, h, k === 'staza' ? 60 : 26, 'rgba(255,220,90,1)'); krug(h, h, k === 'staza' ? 7 : 4, '#fff3b0') }
  else if (k === 'komsija') { g.strokeStyle = 'rgba(180,200,255,.55)'; g.lineWidth = 3; g.setLineDash([4, 12]); g.beginPath(); g.moveTo(h, h); g.lineTo(h + 300, h - 140); g.stroke(); sj(h, h, 50, 'rgba(255,220,90,1)'); krug(h, h, 8, '#fff3b0'); sj(h + 300, h - 140, 46, 'rgba(255,90,60,1)'); krug(h + 300, h - 140, 7, '#ffd0c0'); g.fillStyle = '#fff'; g.font = '700 30px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.fillText('Sunce', h, h + 58); g.fillText('Proksima', h + 268, h - 82) }
  else if (k === 'galaksija') spirala(h, h, h - 4, 0, 9000);
  else if (k === 'grupa') { spirala(450, 470, 78, .6, 1500, 1); spirala(230, 220, 104, -.5, 2200, 1); spirala(150, 420, 40, 1, 500, 1); for (let i = 0; i < 26; i++) { const u = rn() * 7, z = 60 + rn() * 230; sj(h + Math.cos(u) * z, h + Math.sin(u) * z, 9 + rn() * 13, 'rgba(215,223,255,1)') } }
  else if (k === 'svemir') { const cv = Array.from({length: 90}, () => { const u = rn() * 7, z = Math.sqrt(rn()) * (h - 20); return [h + Math.cos(u) * z, h + Math.sin(u) * z] }); for (const [x, y] of cv) { sj(x, y, 26, 'rgba(150,130,255,.5)'); const bl = cv.map(b => [Math.hypot(b[0] - x, b[1] - y), b]).sort((p, q) => p[0] - q[0]).slice(1, 4); for (const [, b] of bl) for (let i = 0; i < 26; i++) { const t = rn(), e = 1 + rn() * 2.4; g.fillStyle = ['#ffe3bd', '#cdd9ff', '#ffc2d2', '#fff'][i % 4]; g.globalAlpha = .35 + rn() * .6; g.fillRect(x + (b[0] - x) * t + (rn() - .5) * 13, y + (b[1] - y) * t + (rn() - .5) * 13, e, e) } g.globalAlpha = 1 } g.strokeStyle = 'rgba(160,180,255,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(h, h, h - 4, 0, 7); g.stroke() }
  return slk[k] = c;
}
function velicine() {
  const L = D_VELICINA, n = L.length, C = [[0, 0]]; // mesta: mali stoji pored većeg, ili u njemu
  for (let i = 1; i < n; i++) { const [, , a, p] = L[i - 1], b = L[i][2], d = p ? [-p[0] * b, -p[1] * b] : i < 4 ? [(a + b) * .56, -(b * [0, .19, .5, .36][i] - a * [.5, .15, .5][i - 1])] : [(a + b) * .56, 0]; C.push([C[i - 1][0] + d[0], C[i - 1][1] + d[1]]) }
  okvir(`<div class="dvs"><canvas aria-hidden="true"></canvas><div class="dcin"><h2></h2><b></b><p aria-live="polite"></p><span data-s></span><div class="dvr"><button data-l aria-label="Manje">${NAZAD}</button><input id="dklizac" type="range" min="0" max="${(n - 1) * 100}" value="0" aria-label="Od deteta do celog svemira"><button data-d aria-label="Veće">${DALJE}</button></div></div></div>`, pocetna);
  const c = q('canvas'), kl = q('#dklizac'); let u = 0, cilj = null, sad = -1, W = 0, H = 0;
  const pisi = () => { const i = Math.round(u); q('[data-l]').disabled = u < .01; q('[data-d]').disabled = u > n - 1.01; if (i === sad) return; sad = i; zvuk?.pause(); q('.dvs h2').textContent = L[i][1]; q('.dvs b').textContent = L[i][5]; q('.dvs p').textContent = L[i][6]; q('[data-s]').innerHTML = slusaj('velicina-' + (i + 1)); vezZvuk(q('[data-s]')) };
  const crt = () => {
    const D = Math.min(3, devicePixelRatio || 1), r = c.getBoundingClientRect(); if (Math.round(r.width * D) !== c.width || Math.round(r.height * D) !== c.height) platno(c, r.width, r.height); W = c.width; H = c.height; const g = c.getContext('2d'), i = Math.min(n - 2, Math.floor(u)), f = u - i, a = L[i][2], b = L[i + 1][2], s = a * (b / a) ** f, m = (s - a) / (b - a), cam = [0, 1].map(k => C[i][k] + (C[i + 1][k] - C[i][k]) * m), px = Math.min(W * .78, H * .74) / s;
    g.fillStyle = `rgb(${mix(hex(L[i][4]), hex(L[i + 1][4]), f)})`; g.fillRect(0, 0, W, H);
    if (u > 3.2) { g.fillStyle = '#fff'; for (let k = 0; k < 110; k++) { g.globalAlpha = Math.min(1, (u - 3.2) * 2) * (.2 + (k % 5) * .1) * (u > 11.5 ? Math.max(0, 1 - (u - 11.5)) : 1); g.fillRect(((k * .7548776) % 1) * W, ((k * .5698403 + k * k * .0137) % 1) * H, D * (1 + k % 3 * .5), D * (1 + k % 3 * .5)) } }
    for (let k = n - 1; k >= 0; k--) { const v = L[k][2] * px; if (v < 2 || v > W * 14) continue; const sl = slicica(L[k][0]), e = v / (L[k][0] === 'sunce' ? .6 : L[k][0] === 'dete' ? .94 : L[k][0] === 'planina' ? .69 : 1), x = W / 2 + (C[k][0] - cam[0]) * px, y = H / 2 + (C[k][1] - cam[1]) * px; if (x + e / 2 < 0 || x - e / 2 > W || y + e / 2 < 0 || y - e / 2 > H) continue; g.globalAlpha = Math.min(1, (v - 2) / 10, v > W * 2 ? Math.max(0, 1 - (v / W - 2) / 3) : 1); g.drawImage(sl, x - e / 2, y - e / 2, e, e) }
    g.globalAlpha = 1;
  };
  const idi = i => { cilj = Math.max(0, Math.min(n - 1, i)); if (X.mirno) { u = cilj; cilj = null; kl.value = u * 100; pisi(); crt() } };
  q('[data-l]').onclick = () => idi(cilj !== null ? Math.ceil(cilj) - 1 : Math.ceil(u - .02) - 1); q('[data-d]').onclick = () => idi(cilj !== null ? Math.floor(cilj) + 1 : Math.floor(u + .02) + 1);
  kl.oninput = () => { cilj = null; u = +kl.value / 100; pisi(); if (X.mirno) crt() };
  let pd = null; c.onpointerdown = e => { pd = [e.clientX, u]; cilj = null; c.setPointerCapture(e.pointerId) }; c.onpointermove = e => { if (!pd) return; u = Math.max(0, Math.min(n - 1, pd[1] - (e.clientX - pd[0]) / 170)); kl.value = u * 100; pisi(); if (X.mirno) crt() }; c.onpointerup = c.onpointercancel = () => pd = null;
  pisi(); petlja((t, d) => { if (cilj !== null) { const z = cilj - u; if (Math.abs(z) < .003) { u = cilj; cilj = null } else u += Math.sign(z) * Math.min(Math.abs(z), Math.max(.0004, Math.min(.0011, Math.abs(z) * .003)) * d); kl.value = u * 100; pisi() } crt() });
  window.__deca.skoci = x => { u = x; cilj = null; kl.value = x * 100; pisi(); crt() };
}

// ---------- kviz ----------
const mesaj = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] } return l };
function kviz() {
  const sl = D_KVIZ.filter(p => p[4]), bez = D_KVIZ.filter(p => !p[4]), pit = mesaj([...mesaj(sl).slice(0, 4), ...mesaj(bez).slice(0, 4)]); let n = 0, tac = 0;
  const zvez = () => `<div class="dzv" role="img" aria-label="${tac} od ${pit.length} zvezdica">${pit.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < tac ? 'ima' : ''}">${ZV}</svg>`).join('')}</div>`;
  const pitanje = () => {
    const [p, t, x, obj, sli] = pit[n];
    okvir(`<div class="dstr"><div class="dkviz">${zvez()}<h2>${esc(p)}</h2>${sli ? '<canvas aria-hidden="true"></canvas>' : ''}<div class="dodg">${mesaj([t, ...x]).map(o => `<button>${esc(o)}</button>`).join('')}</div><div class="obj" aria-live="polite"></div></div></div>`, pocetna);
    if (sli) { const c = q('canvas'), [v, k] = sli.split(':'), w = c.getBoundingClientRect().width; platno(c, w); c.style.background = v === 's' ? '#17307a' : 'none'; let a = 0; petlja((t, d) => { a += d * .018; v === 's' ? sazv(c, k, 1, t) : planeta(c, k, a, .92) }) }
    const bs = [...el.querySelectorAll('.dodg button')]; bs.forEach(b => b.onclick = () => {
      const da = b.textContent === t; if (da) tac++; bs.forEach(o => { o.disabled = true; if (o.textContent === t) o.classList.add('da') }); if (!da) b.classList.add('ne');
      q('.dzv').outerHTML = zvez(); q('.obj').innerHTML = `<p><b>${da ? 'Bravo!' : 'Skoro!'}</b> ${esc(obj)}</p><button class="db" style="background:#1b1440;color:#fff;margin-top:10px">${n < pit.length - 1 ? 'Dalje' : 'Kraj'}</button>`;
      const s = q('.obj button'); s.onclick = () => { n++; n < pit.length ? pitanje() : kraj() }; s.scrollIntoView({block: 'nearest'}); s.focus({preventScroll: true});
    });
  };
  const kraj = () => { X.mem.set('zvezdice', X.mem.get('zvezdice', 0) + tac);
    okvir(`<div class="dstr"><div class="dkviz" style="justify-content:center"><h2 style="font-size:46px!important">${tac === 8 ? 'Svih osam! Pravi astronaut!' : tac > 4 ? 'Odlično, skoro sve!' : 'Lepo putovanje!'}</h2><canvas></canvas>${zvez()}<p>${tac > 4 ? 'Znaš baš mnogo o svemiru.' : 'Pogledaj planete i priče, pa probaj opet.'}</p><div class="dred"><button class="db" style="background:#1b1440;color:#fff" data-o>Igraj ponovo</button><button class="db b" data-p>Pogledaj planete</button></div></div></div>`, pocetna);
    const c = platno(q('canvas'), 230); let a = 0; petlja((t, d) => { a += d * .05; planeta(c, 'jupiter', a, .92) }); q('[data-o]').onclick = kviz; q('[data-p]').onclick = () => planete(0) };
  pitanje();
}
window.__deca = {udji, planete, prica, price, kviz, velicine, D_KVIZ};
}
