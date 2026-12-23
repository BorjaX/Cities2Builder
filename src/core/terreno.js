// Terreno: rejilla de alturas (m sobre el mar) de N x N puntos que cubre el mapa. h < 0 = agua.
import { smooth, lerp, clamp } from './geo.js';
export const LADO = 14336, MEDIO = 7168, N = 1025, PASO = LADO / (N - 1);
function ruido2(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
}
export function fbm(seed, oct = 4) { const r = ruido2(seed); return (x, y) => { let s = 0, a = .5, t = 0; for (let i = 0; i < oct; i++) { s += a * r(x, y); t += a; a *= .5; x = x * 2.03 + 17; y = y * 2.03 + 31; } return s / t; }; }
// Formas del mapa inventado «Ría de Alba»
export const costaY = x => -4430 + 330 * Math.sin(x / 1900 + .9) + 130 * Math.sin(x / 760 + 2) + 380 * smooth(4300, 6600, Math.abs(x));
export const rioX = y => 900 + 900 * Math.sin((y + 2500) / 2600) + 230 * Math.sin(y / 1150 + 1);
export const rioMedio = y => 78 + 62 * smooth(1500, -4300, y);
const pendRio = y => { const d = (rioX(y + 5) - rioX(y - 5)) / 10; return 1 / Math.hypot(1, d); };
export const distRio = (x, y) => Math.abs(x - rioX(y)) * pendRio(y) - rioMedio(y);
export function alturaAlba(seed) {
  const f = fbm(seed, 5), g = fbm(seed + 7, 3);
  return (x, y) => {
    const dc = y - costaY(x), dr = distRio(x, y);
    const lomas = 150 * smooth(2600, 6800, y + .35 * Math.abs(x + 1500)) * smooth(300, 2600, dr) + 190 * smooth(-4300, -7000, x) * smooth(-3300, -500, y);
    let h = 9 + clamp(dc, 0, 9000) * .0032 + lomas * (.35 + 1.1 * f(x / 1700 + 9, y / 1700 + 3)) + 7 * (f(x / 620, y / 620) - .5) + 2 * (g(x / 160, y / 160) - .5);
    const perfil = d => d > 0 ? 1.6 + Math.min(d, 140) * .055 + Math.max(0, d - 140) * .12 : d * .055;
    h = Math.min(h, perfil(dc) + (dc > 0 ? 1.5 * (g(x / 90, y / 90) - .5) : 0));
    const pr = d => d > 0 ? 2.6 + d * .07 : Math.max(-9, d * .16);
    h = Math.min(h, pr(dr));
    return dc < 0 ? Math.max(h, -70) : h;
  };
}
// ---------- esquemas de los mapas del juego base (data/mapas.json): agua y cuatro grados de montaña en 200 x 200
export const MAPAS = new Map(); export const cargarMapas = j => { for (const m of j.mapas) MAPAS.set(m.id, m); return j; };
export function esquema(m) { if (m._c) return m._c; const a = new Uint8Array(40000); let k = 0; for (const [, l, n] of m.rle.matchAll(/([A-F])(\d*)/g)) { const v = l.charCodeAt(0) - 65; for (let r = +n || 1; r--;) a[k++] = v; } return m._c = a; }
export const aMundo = p => [(p[0] / 200 - .5) * LADO, (.5 - p[1] / 200) * LADO];
function alturasEsquema(m, out) { // distancia con signo a la orilla + montaña suavizada
  const C = esquema(m), n = 200, D = new Float32Array(n * n), M = new Float32Array(n * n), px = LADO / n, G = 1e6; for (const agua of [0, 1]) { const d = new Float32Array(n * n); for (let i = 0; i < n * n; i++) d[i] = ((C[i] === 0 ? 1 : 0) === agua) ? G : 0; const p = (i, x, y, w) => { if (x >= 0 && y >= 0 && x < n && y < n) { const v = d[y * n + x] + w; if (v < d[i]) d[i] = v; } }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; p(i, x - 1, y, 1); p(i, x, y - 1, 1); p(i, x - 1, y - 1, 1.41); p(i, x + 1, y - 1, 1.41); } for (let y = n - 1; y >= 0; y--) for (let x = n - 1; x >= 0; x--) { const i = y * n + x; p(i, x + 1, y, 1); p(i, x, y + 1, 1); p(i, x + 1, y + 1, 1.41); p(i, x - 1, y + 1, 1.41); } for (let i = 0; i < n * n; i++) if (d[i] > 0) D[i] = (Math.min(d[i], 400) - .5) * (agua ? -1 : 1); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, k = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const X = clamp(x + a, 0, n - 1), Y = clamp(y + b, 0, n - 1); s += Math.max(0, C[Y * n + X] - 1); k++; } M[y * n + x] = s / k; }
  const f = fbm(m.id.length * 31 + 7, 4), g = fbm(m.id.length * 17 + 3, 3), bi = (A, u, v) => { const a = clamp(Math.floor(u), 0, n - 2), b = clamp(Math.floor(v), 0, n - 2), p = clamp(u - a, 0, 1), q = clamp(v - b, 0, 1), i = b * n + a; return lerp(lerp(A[i], A[i + 1], p), lerp(A[i + n], A[i + n + 1], p), q); }, su = t => t * t * (3 - 2 * t);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / (N - 1) * n - .5, v = (1 - j / (N - 1)) * n - .5, d = bi(D, u, v) * px, q = bi(M, u, v), x = -MEDIO + i * PASO, y = -MEDIO + j * PASO; let h; if (d < 0) h = Math.max(-45, d * .06 - .3); else { const llano = 1.6 + Math.min(d, 160) * .05 + Math.min(Math.max(0, d - 160), 2500) * .0025 + 3 * (f(x / 800, y / 800) - .5) * Math.min(1, d / 200), k = Math.floor(q), al = [0, 5, 48, 125, 215, 215], mo = lerp(al[k], al[k + 1], su(q - k)); h = llano + mo * (.7 + .65 * g(x / 420, y / 420)) * Math.min(1, d / 90); } out[j * N + i] = h; } }
export class Terreno {
  constructor(def) {
    this.def = def; this.a = new Float32Array(N * N);
    if (def.tipo === 'alba') { const h = alturaAlba(def.seed); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.a[j * N + i] = h(-MEDIO + i * PASO, -MEDIO + j * PASO); }
    else if (def.tipo === 'base') alturasEsquema(MAPAS.get(def.mapa), this.a);
    else if (def.tipo === 'llano') this.a.fill(def.h ?? 20);
    else if (def.tipo === 'mapa') { // alturas propias: 16 bits en base64, fila 0 = norte
      const s = atob(def.datos), n = def.n, esc = def.escala / 65535, v = (i, j) => { const k = (clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)) * 2; return (s.charCodeAt(k) | s.charCodeAt(k + 1) << 8) * esc - def.mar; };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / (N - 1) * (n - 1), y = (1 - j / (N - 1)) * (n - 1), a = Math.floor(x), b = Math.floor(y); this.a[j * N + i] = lerp(lerp(v(a, b), v(a + 1, b), x - a), lerp(v(a, b + 1), v(a + 1, b + 1), x - a), y - b); }
    }
  }
  h(x, y) {
    const u = clamp((x + MEDIO) / PASO, 0, N - 1.001), v = clamp((y + MEDIO) / PASO, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i, A = this.a;
    return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + N] * (1 - a) + A[k + N + 1] * a) * b;
  }
  agua(x, y) { return this.h(x, y) < .4; }
  pend(x, y, d = 14) { return Math.hypot(this.h(x + d, y) - this.h(x - d, y), this.h(x, y + d) - this.h(x, y - d)) / (2 * d); }
}

// Compara un mapa de alturas real con el esquema: busca el nivel del mar que mejor reproduce la costa y dice cuánto coinciden
export function calibra(v, w, h, m) { const C = esquema(m), q = new Float32Array(40000); for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) q[y * 200 + x] = v[Math.min(h - 1, Math.floor((y + .5) / 200 * h)) * w + Math.min(w - 1, Math.floor((x + .5) / 200 * w))]; const o = [...q].sort((a, b) => a - b); let mj = { iou: -1, t: 0 }; for (let k = 1; k < 90; k++) { const t = o[Math.floor(k / 90 * 39999)] + 1e-6; let i = 0, u = 0; for (let e = 0; e < 40000; e++) { const a = q[e] < t, b = C[e] === 0; if (a && b) i++; if (a || b) u++; } const r = u ? i / u : 0; if (r > mj.iou) mj = { iou: r, t }; } return mj; }
