// Geometría básica. Metros; x = este, y = norte; (0,0) = centro del mapa.
export const TAU = Math.PI * 2;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { // mulberry32
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.de = l => l[Math.floor(f() * l.length)];
  f.peso = o => { let t = 0; for (const k in o) t += o[k]; let r = f() * t; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
  return f;
}
export const semilla = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return { d: Math.hypot(px - ax - t * dx, py - ay - t * dy), t, x: ax + t * dx, y: ay + t * dy };
}
export function corte(a, b, c, d) { // intersección de segmentos: {t,u,x,y} o null
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], k = rx * sy - ry * sx;
  if (Math.abs(k) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { t, u, x: a[0] + rx * t, y: a[1] + ry * t };
}
export function dentro(px, py, pol) {
  let r = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const [xi, yi] = pol[i], [xj, yj] = pol[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) r = !r;
  }
  return r;
}
export const areaPol = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
export function centroide(p) {
  let s = 0, x = 0, y = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j][0] * p[i][1] - p[i][0] * p[j][1]; s += c; x += (p[j][0] + p[i][0]) * c; y += (p[j][1] + p[i][1]) * c; }
  if (Math.abs(s) < 1e-6) return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  return [x / (3 * s), y / (3 * s)];
}
export const caja = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; } return [a, b, c, d]; };
export const distBorde = (x, y, pol) => { let m = 1e9; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) m = Math.min(m, distSeg(x, y, pol[j][0], pol[j][1], pol[i][0], pol[i][1]).d); return m; };
// Rectángulo orientado: centro (x,y), eje u (ux,uy), semiancho hu (eje u) y hv (perpendicular)
export const rect = (x, y, ux, uy, hu, hv) => ({ x, y, ux, uy, hu, hv });
export const esquinas = r => { const { x, y, ux, uy, hu, hv } = r, vx = -uy, vy = ux; return [[x - ux * hu - vx * hv, y - uy * hu - vy * hv], [x + ux * hu - vx * hv, y + uy * hu - vy * hv], [x + ux * hu + vx * hv, y + uy * hu + vy * hv], [x - ux * hu + vx * hv, y - uy * hu + vy * hv]]; };
export function solapan(a, b, m = 0.2) { // SAT con margen de tolerancia m (metros)
  const dx = b.x - a.x, dy = b.y - a.y, c = Math.abs(a.ux * b.ux + a.uy * b.uy), s = Math.abs(a.ux * b.uy - a.uy * b.ux);
  if (Math.abs(dx * a.ux + dy * a.uy) >= a.hu + b.hu * c + b.hv * s - m) return false;
  if (Math.abs(-dx * a.uy + dy * a.ux) >= a.hv + b.hu * s + b.hv * c - m) return false;
  if (Math.abs(dx * b.ux + dy * b.uy) >= b.hu + a.hu * c + a.hv * s - m) return false;
  if (Math.abs(-dx * b.uy + dy * b.ux) >= b.hv + a.hu * s + a.hv * c - m) return false;
  return true;
}
export function circuloToca(r, x, y, rad, m = 0.2) {
  const dx = x - r.x, dy = y - r.y, u = Math.abs(dx * r.ux + dy * r.uy) - r.hu, v = Math.abs(-dx * r.uy + dy * r.ux) - r.hv;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) < rad - m;
}
// Curva «simple» del juego: inicio A, codo C, final B. Cúbica que coincide con el arco cuando |AC| = |CB|.
export function curva(A, C, B, n = 0) {
  const la = dist(A, C), lb = dist(C, B); if (la < .01 || lb < .01) return [A, B];
  const ua = [(C[0] - A[0]) / la, (C[1] - A[1]) / la], ub = [(B[0] - C[0]) / lb, (B[1] - C[1]) / lb];
  const th = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1));
  const k = th < 1e-3 ? 2 / 3 : (4 / 3) * Math.tan(th / 4) / Math.tan(th / 2);
  const P = [A[0] + ua[0] * la * k, A[1] + ua[1] * la * k], Q = [B[0] - ub[0] * lb * k, B[1] - ub[1] * lb * k];
  n = n || Math.max(6, Math.min(28, Math.ceil((la + lb) / 14 + th * 5)));
  const r = [];
  for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t; r.push([a * A[0] + b * P[0] + c * Q[0] + d * B[0], a * A[1] + b * P[1] + c * Q[1] + d * B[1]]); }
  return r;
}
export const largoPol = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
export function enPol(p, d) { // punto y dirección a distancia d a lo largo de una polilínea
  for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]); if (d <= l || i === p.length - 1) { const t = l ? d / l : 0; return { x: lerp(p[i - 1][0], p[i][0], t), y: lerp(p[i - 1][1], p[i][1], t), ux: (p[i][0] - p[i - 1][0]) / (l || 1), uy: (p[i][1] - p[i - 1][1]) / (l || 1) }; } d -= l; }
}
export class Indice { // índice espacial por cuadrícula
  constructor(t = 128) { this.t = t; this.m = new Map(); this.b = new Map(); }
  _c(b, f) { const t = this.t; for (let i = Math.floor(b[0] / t); i <= Math.floor(b[2] / t); i++) for (let j = Math.floor(b[1] / t); j <= Math.floor(b[3] / t); j++) f((i + 4096) * 8192 + j + 4096); }
  pon(id, b) { if (this.b.has(id)) this.quita(id); this.b.set(id, b); this._c(b, k => { let s = this.m.get(k); if (!s) this.m.set(k, s = new Set()); s.add(id); }); }
  quita(id) { const b = this.b.get(id); if (!b) return; this.b.delete(id); this._c(b, k => { const s = this.m.get(k); if (s) { s.delete(id); if (!s.size) this.m.delete(k); } }); }
  busca(b) { const r = new Set(); this._c(b, k => { const s = this.m.get(k); if (s) for (const id of s) { const q = this.b.get(id); if (q[0] <= b[2] && q[2] >= b[0] && q[1] <= b[3] && q[3] >= b[1]) r.add(id); } }); return r; }
}
