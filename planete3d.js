// 3D crtanje planeta (WebGL2): osvetljenje, atmosfera, oblaci, noćna svetla, reljef, prstenovi i živo Sunce.
// Teksture: Solar System Scope, CC BY 4.0, na osnovu NASA podataka.
// Pravi se tek kad prvi put zatreba, da ne usporava otvaranje mape.
const kadZatreba = () =>
  Object.defineProperty(window, 'P3', {
    configurable: true,
    get() {
      const v = napravi();
      Object.defineProperty(window, 'P3', { value: v, writable: true });
      return v;
    },
  });
kadZatreba();

function napravi() {
  const c = document.createElement('canvas');
  c.width = c.height = 300;
  const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D T, U;
uniform float S, rot, vr, rel, atmJ, px, zas;
uniform vec3 atm, L;
uniform int vrsta;
uniform mat3 M; // vrsta: 0 obična, 1 Zemlja, 2 Sunce, 3 Saturn, 4 gasna, 5 Uran
const float PI = 3.14159265;
float h(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float n(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y);
}

float fb(vec2 p){
  float s = 0., k = .5;
  for (int i = 0; i < 4; i++){
    s += n(p) * k;
    p = p * 2.03 + 7.1;
    k *= .5;
  }
  return s;
}

vec4 tx(sampler2D t, vec2 u){
  vec2 a = vec2(fract(u.x), u.y), b = vec2(fract(u.x + .5) - .5, u.y);
  vec2 dx = dFdx(a), dy = dFdy(a), ex = dFdx(b), ey = dFdy(b);
  bool k = abs(dx.x) + abs(dy.x) > abs(ex.x) + abs(ey.x);
  return textureGrad(t, a, k ? ex : dx, k ? ey : dy);
}

vec2 uvOd(vec3 q){
  return vec2(atan(q.x, q.z) / (2. * PI) + .5, .5 - asin(clamp(q.y, -1., 1.)) / PI);
}

vec4 prsten(float r){
  float u = (r - 1.235) / 1.04;
  if (u < 0. || u > 1.) return vec4(0.);
  vec4 k = texture(U, vec2(u, .5));
  k.a *= smoothstep(0., .02, u) * smoothstep(1., .985, u);
  return vec4(k.rgb * vec3(1.55, 1.42, 1.2), k.a);
}

float ln(float r, float c, float w, float f){
  return clamp((w - abs(r - c)) / f + .5, 0., 1.) * min(1., 2. * w / f);
}

vec4 tanki(float r, float f){
  return vec4(.74, .84, .9, ln(r, 2., .02, f) * .6 + (ln(r, 1.87, .009, f) + ln(r, 1.79, .009, f) + ln(r, 1.7, .009, f) + ln(r, 1.64, .009, f)) * .4);
} // Uranovi prstenovi
float mrlja(vec2 w, vec2 c, vec2 r){
  return smoothstep(1., 0., length((vec2(fract(w.x), w.y) - c) / r));
}

void main(){
  vec2 p = v * S;
  float r = length(p);
  vec4 b = vec4(0.);
  if (vrsta == 2) {
    float u = atan(p.y, p.x), t = vr * .00006;
    if (r < 1.02) {
      vec3 N = vec3(p, sqrt(max(0., 1. - r * r))), q = transpose(M) * N;
      vec2 w = uvOd(q);
      w.x += rot;
      vec2 d = vec2(fb(w * vec2(18., 9.) + t * 9.), fb(w * vec2(18., 9.) - t * 8. + 4.)) - .5;
      float a = tx(T, w + d * .022).g, e = tx(T, w * vec2(2., 1.) + d * .03 + vec2(t, 0.)).g, k = a * .72 + e * .38 + (fb(w * vec2(60., 30.) + d * 3. + t * 14.) - .5) * .34;
      vec3 col = mix(vec3(.72, .12, .01), vec3(1., .47, .05), smoothstep(.08, .5, k));
      col = mix(col, vec3(1., .86, .38), smoothstep(.42, .92, k));
      col = mix(col, vec3(1., .98, .86), smoothstep(.9, 1.25, k));
      col *= .62 + .55 * N.z;
      col += vec3(1., .42, .08) * pow(1. - N.z, 3.) * .75;
      b = vec4(min(col, 1.), 1.) * smoothstep(1. + px, 1. - px, r);
    }
    float zr = fb(vec2(u * 2.2, r * 1.2 - t * 14.)) * .7 + fb(vec2(u * 7., r * 2. - t * 26.)) * .5, x = max(r - 1., 0.), ko = exp(-x * 5.2) * (.55 + zr * .75) + exp(-x * 24.) * .7;
    ko *= smoothstep(S, 1.05, r);
    vec3 kc = mix(vec3(1., .36, .05), vec3(1., .83, .42), exp(-x * 7.)) * ko;
    float ka = clamp(ko, 0., 1.);
    b += vec4(kc, ka * .75) * (1. - b.a);
    o = vec4(min(b.rgb, 1.), min(b.a, 1.));
    return;
  }
  vec3 os = M[1];
  vec4 pn = vec4(0.);
  float pz = -9.;
  if (vrsta == 3 || vrsta == 5) {
    pz = -(p.x * os.x + p.y * os.y) / (abs(os.z) < 1e-3 ? 1e-3 : os.z);
    vec3 P = vec3(p, pz);
    float R = length(P), f = fwidth(R);
    pn = vrsta == 3 ? prsten(R) : tanki(R, f);
    float s = dot(P, L), se = s < 0. ? smoothstep(.94, 1.03, length(P - L * s)) : 1.;
    pn.rgb *= .1 + .95 * se;
    pn.rgb *= pn.a;
  }
  if (r < 1. + px) {
    vec3 N = vec3(p, sqrt(max(0., 1. - r * r))), q = transpose(M) * N;
    vec2 w = uvOd(q);
    w.x += rot;
    if (vrsta == 4) {
      float f = sin(w.y * 46. + 1.) * .5 + .5;
      w += vec2(sin(w.y * 90. + vr * .0005) * .0016, sin(w.x * 60. + w.y * 40. + vr * .0004) * .0011) * f;
    }
    vec3 k = tx(T, w).rgb, Q = N;
    if (rel > 0.) {
      float e = .0026;
      vec3 lu = vec3(.3, .59, .11);
      float z0 = dot(k, lu), zx = dot(tx(T, w + vec2(e, 0.)).rgb, lu) - z0, zy = dot(tx(T, w + vec2(0., e)).rgb, lu) - z0;
      vec3 I = normalize(cross(os, N) + 1e-5), J = cross(N, I);
      Q = normalize(N - (I * zx - J * zy) * rel * smoothstep(0., .35, N.z));
    }
    k = mix(vec3(dot(k, vec3(.3, .59, .11))), k, zas);
    if (vrsta == 4 && zas > 1.) k = mix(k, k * vec3(1.02, .58, .4), smoothstep(1., .5, length((vec2(fract(w.x), w.y) - vec2(.3643, .611)) / vec2(.027, .028))) * .75); // Crvena pega
    if (vrsta == 4 && zas < 1.) k *= vec3(1.48, 1.88, 1.98); // Neptun je bled i zelenkastoplav, samo malo plavlji od Urana (Irwin i saradnici, 2024)
    if (vrsta == 5) k *= mix(vec3(.94, .97, 1.), vec3(1.14, 1.1, 1.06), smoothstep(.2, .9, q.y)) * (1. + .025 * sin(q.y * 20.)); // svetliji pol
    // oblaci i pege, jači nego u stvarnosti: bez njih se na skoro jednobojnim planetama okretanje ne vidi
    if (vrsta == 3 || vrsta == 5 || (vrsta == 4 && zas <= 1.)) {
      float m = mrlja(w, vec2(.2, .36), vec2(.11, .035)) + mrlja(w, vec2(.47, .62), vec2(.13, .04)) + mrlja(w, vec2(.78, .42), vec2(.12, .035));
      k = vrsta == 4 ? k + m * .12 : k * (1. - m * .32);
    }
    float d = dot(Q, L), g = dot(N, L), dn = smoothstep(-.12, .22, g), sv = max(d, 0.) * dn;
    vec3 col;
    if (vrsta == 1) {
      vec2 wo = w + vec2(vr * .0000012, 0.);
      float ob = tx(U, wo).r, sn = tx(U, wo + vec2(.004, .003)).r;
      ob = smoothstep(.12, .92, ob);
      float vo = smoothstep(.02, .16, k.b - max(k.r, k.g));
      k = mix(k * 1.35, vec3(.03, .17, .42) + k * .55, vo);
      k *= 1. - .45 * smoothstep(.2, .9, sn) * (1. - ob);
      float sj = pow(max(dot(reflect(-L, N), vec3(0., 0., 1.)), 0.), 38.) * vo * (1. - ob);
      col = k * (.035 + 1.12 * sv) + vec3(1., .9, .7) * sj * .75;
      col = mix(col, vec3(.96, .98, 1.) * (.05 + 1.08 * max(g + .08, 0.)), ob * .93);
      col += vec3(1., .72, .32) * tx(U, w).g * 1.5 * smoothstep(.1, -.16, g) * (1. - ob * .7);
    } else {
      if (rel > 1.6) k = pow(k, vec3(1.35)) * 1.5 * atm;
      col = k * (.055 + 1.18 * sv);
    }
    if (vrsta == 3) {
      float t = -dot(N, os) / dot(L, os);
      if (t > 0.) col *= 1. - .72 * prsten(length(N + L * t)).a;
    }
    float fr = pow(1. - N.z, 2.6);
    col += atm * atmJ * fr * smoothstep(-.3, .55, g);
    col *= 1. - .22 * pow(1. - N.z, 5.) * (1. - min(atmJ, 1.));
    b = vec4(clamp(col, 0., 1.), 1.) * smoothstep(1. + px, 1. - px, r);
  }
  if (atmJ > 0. && r > .985) {
    float x = max(r - 1., 0.), g = dot(normalize(vec3(p, .12)), L), a = exp(-x * 24.) * atmJ * .75 * smoothstep(-.35, .75, g);
    b += vec4(atm * a, a * .55) * (1. - b.a);
  }
  if (pn.a > 0.) {
    float zs = r < 1. ? sqrt(1. - r * r) : -9.;
    b = pz > zs ? pn + b * (1. - pn.a) : b + pn * (1. - b.a);
  }
  o = b;
}`;
  const sh = (t, s) => {
    const x = gl.createShader(t);
    gl.shaderSource(x, s);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x));
    return x;
  };
  let pr,
    u = {};
  try {
    pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  } catch (e) {
    console.warn('3D planete:', e.message);
    return null;
  }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  for (const k of ['T', 'U', 'S', 'rot', 'vr', 'rel', 'atmJ', 'px', 'zas', 'atm', 'L', 'vrsta', 'M'])
    u[k] = gl.getUniformLocation(pr, k);
  gl.uniform1i(u.T, 0);
  gl.uniform1i(u.U, 1);
  let zivo = true,
    naj = 300;
  c.addEventListener('webglcontextlost', () => {
    zivo = false;
    kadZatreba();
  }); // telefon ume da oduzme 3D dok je aplikacija u pozadini; tada nov možda ne može odmah da se napravi
  // [vrsta, nagib ose, nagib ka nama, reljef, boja atmosfere, jačina, druga tekstura, početni okret, zasićenost, čija slika]; bez atmosfere je boja atmosfere nijansa tla
  const D = 1 / 256,
    P = {
      sunce: [2, 7, 0, 0, [1, 0.6, 0.2], 0],
      merkur: [0, 0, 4, 1.7, [1.35, 1.25, 1.14], 0],
      venera: [0, 3, 4, 0.5, [1, 0.86, 0.55], 0.75],
      zemlja: [1, 23, 12, 0, [0.32, 0.62, 1], 1.15, 't-oblaci.webp', 130],
      mesec: [0, 6, 0, 2.2, [1, 0.985, 0.96], 0, null, 0],
      mars: [0, 25, 8, 1.5, [1, 0.56, 0.36], 0.42],
      jupiter: [4, 3, 3, 0, [1, 0.86, 0.7], 0.34, null, 0, 1.4],
      saturn: [3, 20, 17, 0, [1, 0.9, 0.66], 0.28, 't-prsten.png'],
      uran: [5, -98, 15, 0, [0.62, 0.97, 1], 0.6],
      neptun: [4, 28, 8, 0, [0.58, 0.86, 1], 0.6, null, 0, 0.14],
    };
  const tek = {},
    SVETLO = [-0.55, 0.42, 0.72].map(v => v / Math.hypot(-0.55, 0.42, 0.72));
  function ucitaj(f, ivica) {
    if (tek[f]) return tek[f];
    const z = (tek[f] = { spreman: false });
    const im = new Image();
    im.onload = () => {
      z.t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, z.t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ivica ? gl.CLAMP_TO_EDGE : gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const e = gl.getExtension('EXT_texture_filter_anisotropic');
      if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      z.spreman = true;
    };
    im.onerror = () => (z.pao = true);
    im.src = f;
    return z;
  }
  const par = k => {
    const p = P[k];
    return [ucitaj('t-' + (p[9] || k) + '.webp'), p[6] ? ucitaj(p[6], k === 'saturn') : null];
  };
  const puta = (a, b) =>
    b.map((_, i) => {
      const r = i % 3,
        k = i - r;
      return a[r] * b[k] + a[r + 3] * b[k + 1] + a[r + 6] * b[k + 2];
    }); // matrice 3 x 3, po kolonama
  // Vraća 1 ako je nacrtano, 0 ako se slika još učitava, -1 ako ovde ne može.
  function crtaj(g, k, x, y, R, ugao, t = 0, okret, svetlo = SVETLO, ose) {
    // središte i poluprečnik u tačkama platna; okret: matrica okretanja prstom; svetlo: jedinični pravac ka Suncu; ose: prave ose tela umesto nagiba iz spiska (90° istočno, severni pol, nulti meridijan)
    const p = P[k];
    if (!zivo) return -1;
    const [a, b] = par(k);
    if (a.pao || b?.pao) return -1;
    if (!a.spreman || (b && !b.spreman)) return 0;
    const S = k === 'sunce' ? 1.75 : k === 'saturn' ? 2.32 : k === 'uran' ? 2.08 : p[5] ? 1.16 : 1.02,
      W = Math.max(2, Math.min(1100, Math.ceil(R * S * 2)));
    naj = Math.max(W, naj * 0.97);
    if (c.width < W || c.width > naj * 2 + 200) c.width = c.height = Math.ceil(naj / 100) * 100; // posle velike planete platno se smanji, jer se pri svakom prebacivanju kopira celo
    const cz = Math.cos((p[1] * Math.PI) / 180),
      sz = Math.sin((p[1] * Math.PI) / 180),
      cx = Math.cos((p[2] * Math.PI) / 180),
      sx = Math.sin((p[2] * Math.PI) / 180);
    gl.viewport(0, 0, W, W);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.t);
    if (b) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b.t);
    }
    gl.uniform1f(u.S, S);
    gl.uniform1f(u.rot, -(((ugao * (k === 'venera' ? -1 : 1) + (p[7] || 0)) * D) % 1));
    gl.uniform1f(u.vr, t % 1e7);
    gl.uniform1f(u.rel, p[3]);
    gl.uniform1f(u.atmJ, p[5]);
    gl.uniform1f(u.zas, p[8] || 1);
    gl.uniform1f(u.px, (S * 1.6) / W);
    gl.uniform3fv(u.atm, p[4]);
    gl.uniform3fv(u.L, svetlo);
    gl.uniform1i(u.vrsta, p[0]);
    // kolone: osa x, osa y (severni pol, nagnut udesno i ka nama), osa z
    const M = ose || [cz, -sz, 0, sz * cx, cz * cx, sx, -sz * sx, -cz * sx, cx];
    gl.uniformMatrix3fv(u.M, false, okret ? puta(okret, M) : M);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    g.drawImage(c, 0, c.height - W, W, W, x - R * S, y - R * S, R * S * 2, R * S * 2);
    return 1;
  }
  return { crtaj, puta, dodaj: (k, p) => (P[k] ??= p), ucitajSve: () => Object.keys(P).forEach(par) };
}
