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
addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') izadji(); else if (e.key === 'ArrowRight') q('[data-d]')?.click(); else if (e.key === 'ArrowLeft') q('[data-l]')?.click() });
const slusaj = k => SNIMCI[k] ? `<button class="db b" data-z="${esc(k)}">Slušaj</button>` : '';
function vezZvuk(r = el) { r.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { if (zvuk && !zvuk.paused) { zvuk.pause(); b.textContent = 'Slušaj'; return } zvuk = new Audio(SNIMCI[b.dataset.z]); b.textContent = 'Stani'; zvuk.onended = zvuk.onerror = () => b.textContent = 'Slušaj'; zvuk.play().catch(() => b.textContent = 'Slušaj') }) }

function pocetna() {
  const z = X.mem.get('zvezdice', 0);
  okvir(`<div class="dstr"><div class="dpoc"><h1>Svemir za decu</h1>
    <button class="dkar" data-k="p" style="background:#d63a1e"><b>Planete</b><span>Obiđi ih redom i zavrti svaku</span><canvas></canvas></button>
    <button class="dkar" data-k="s" style="background:#17307a"><b>Priče</b><span>Ko živi među zvezdama?</span><canvas></canvas></button>
    <button class="dkar" data-k="k" style="background:#0b6660"><b>Kviz</b><span>${z ? `Imaš ${z} ${z % 10 === 1 && z % 100 !== 11 ? 'zvezdicu' : z % 10 > 1 && z % 10 < 5 && (z % 100 < 10 || z % 100 > 20) ? 'zvezdice' : 'zvezdica'}` : 'Skupi svih osam zvezdica'}</span><canvas></canvas></button></div></div>`);
  const c = [...el.querySelectorAll('canvas')].map(c => platno(c, 190)); let a = 0;
  petlja((t, d) => { a += d * .012; planeta(c[0], 'saturn', a, .84); sazv(c[1], 'Ori', 1, t); planeta(c[2], 'zemlja', a, .8) });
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
window.__deca = {udji, planete, prica, price, kviz, D_KVIZ};
}
