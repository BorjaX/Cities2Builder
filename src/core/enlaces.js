// Enlaces de autopista calculados para cada sitio, con las medidas de la Norma 3.1-IC (Orden FOM/273/2016). No usa piezas prefabricadas del juego.
// Diamante con dos glorietas cuando hay ciudad a los dos lados; trompeta con glorieta cuando solo la hay a uno.
import { VIA } from './datos.js'; import { dist } from './geo.js'; import { ejes, recorre } from './autopista.js';
export const NORMA = { entre: 2000, entradaSalida: 1200, mismoSentido: 1000, radio: { 40: 50, 50: 85, 60: 130, 70: 190, 80: 250 }, deceleracion: 215, aceleracion: 285 }; // tablas 4.4 y 8.2 y apartados 9.2 y 10.7
const RA = 300, SA = 208, SEP = 10;
const calzada = (c, q, l, x, y, tol = 9) => c.viaCerca(q.X[0] + q.D[0] * x + q.R[0] * y, q.X[1] + q.D[1] * x + q.R[1] * y, tol, v => /^autop/.test(v.t) && c.zonas.get(v.z)?.sub === 'mapa' && (() => { const g = c.geo(v); return (g.ux * q.D[0] + g.uy * q.D[1]) * l > 0; })());
function carril(c, q, l, x0, x1, z) { // tercer carril en la derecha: el de cambio de velocidad. l = sentido (1 = hacia +x)
  const a = Math.min(x0, x1), b = Math.max(x0, x1), y = l * SEP, pts = []; for (const x of [a, b]) { const v = calzada(c, q, l, x, y); if (v) c.parte(v.v.id, v.s); } let L = 0; for (const v of [...c.vias.values()]) { if (v.t !== 'autop_2' || c.zonas.get(v.z)?.sub !== 'mapa') continue; const g = c.geo(v); if ((g.ux * q.D[0] + g.uy * q.D[1]) * l < .5) continue; const m = [(g.a[0] + g.b[0]) / 2 - q.X[0], (g.a[1] + g.b[1]) / 2 - q.X[1]], x = m[0] * q.D[0] + m[1] * q.D[1], w = m[0] * q.R[0] + m[1] * q.R[1]; if (x < a - 1 || x > b + 1 || Math.abs(w - y) > 24) continue; c.pon('vias', { ...v, t: 'autop_3' }); L += g.L; pts.push(g.a, g.b); }
  if (L > 40) { const Z = c.zonas.get(z); c.pon('zonas', { ...Z, carriles: [...(Z.carriles || []), { L: Math.round(L), pts: pts.map(p => p.map(v => Math.round(v * 10) / 10)), n: x1 * l > x0 * l ? '' : '' }] }); } return L; }
export function enlace(c, a, z, n, tipoAv, NP, NQ) { // a = acceso del plan; NP y NQ = nudos ya creados de la ciudad a cada lado (o null)
  const l = a.tipo === 'trompeta' ? a.l : 1, q = { X: a.X, D: a.d.map(v => v * l), R: a.r.map(v => v * l) }, pt = (x, y) => [q.X[0] + q.D[0] * x + q.R[0] * y, q.X[1] + q.D[1] * x + q.R[1] * y], corta = (x, l2) => { const v = calzada(c, q, l2, x, l2 * SEP); return v && c.parte(v.v.id, v.s); }, ram = (A, B, codo, nm) => c.via(A.id, B.id, 'ramal', { z, n: n + ' ' + nm, lib: 1, c: codo });
  // en ejes locales, x sigue la calzada del lado de la ciudad (y = +10); la otra (y = -10) va hacia -x
  const media = (N, s, A, B) => { const e = corta(-RA * s, s), f = corta(RA * s, s); if (!e || !f || !N) return false; ram(e, N, pt(-120 * s, SEP * s), A); ram(N, f, pt(120 * s, SEP * s), B); carril(c, q, s, (-RA - NORMA.deceleracion) * s, -RA * s, z); carril(c, q, s, RA * s, (RA + NORMA.aceleracion) * s, z); return true; };
  if (a.tipo === 'diamante') return media(NP, 1, 'A', 'B') && media(NQ, -1, 'C', 'D');
  const N = l > 0 ? NP : NQ; if (!media(N, 1, 'A', 'B')) return false;
  const R = 55, y0 = -SEP - R, E = c.nodo(...pt(0, -28), 10), s1 = c.nodo(...pt(0, 24), 10); c.via(N.id, s1.id, tipoAv, { z, n: 'Paso del enlace ' + n.replace(/\D+/g, ''), lib: 1 }); c.via(s1.id, E.id, tipoAv, { z, n: 'Paso del enlace ' + n.replace(/\D+/g, ''), lib: 1 });
  const L0 = c.nodo(...pt(0, y0), 8.5), L1 = c.nodo(...pt(R, y0 - R), 5.75), L2 = c.nodo(...pt(2 * R, y0), 3), fin = corta(R, -1), ini = corta(330, -1); if (!fin || !ini) return false;
  ram(E, L0, null, 'C (lazo)'); ram(L0, L1, pt(0, y0 - R), 'C (lazo)'); ram(L1, L2, pt(2 * R, y0 - R), 'C (lazo)'); ram(L2, fin, pt(2 * R, y0 + R), 'C (lazo)');
  const M = c.nodo(...pt(200, -76), 0), A = c.nodo(...pt(69, -142), 5.5), B = c.nodo(...pt(-16, -57), 9); ram(ini, M, pt(250, -SEP), 'D'); ram(M, A, pt(150, -142), 'D'); ram(A, B, pt(-16, -142), 'D'); ram(B, E, null, 'D');
  carril(c, q, -1, 330 + NORMA.deceleracion, 330, z); carril(c, q, -1, R, R - NORMA.aceleracion, z); return true; }
