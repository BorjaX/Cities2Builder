// Ciudad inicial «Alba de la Ría»: red arterial deformada por río y costa, autopista, barrios, servicios y transporte.
import { rng, dist, smooth, lerp, clamp, centroide, areaPol, semilla, corte, caja, dentro } from './geo.js';
import { Ciudad } from './modelo.js';
import { VIA, EDIF, ZONA, J, CIU, habitantes, empleos } from './datos.js';
import { costaY, rioX, rioMedio, distRio } from './terreno.js';
import { calles, edificar, parcelar, coloca, crearZona } from './trazado.js';
import { TIPOS } from './tipos.js';
import { BARRIOS, reiniciaNombres } from './nombres.js';
import { trazarParque } from './parque.js';
import { crearTransporte } from './transporte.js'; import { tenderAlta } from './electrica.js';

// Cada letra es un barrio. 8 columnas al oeste de la ría, 7 al este; arriba = norte.
const PLANTA = [
  '..BBBB..|.BB....', // al norte de la autopista
  '.BBABAB.|BABBo..',
  '.BAMAMMP|MMAoov.',
  // ---------------- autopista
  '.BBAMMRM|MMAUoo.',
  'BBAMPMXM|MXMMAv.',
  'BAMMMXHX|XMMA.v.',
  'BAMRMXOC|HXMP.Iv',
  '.BAMXHOC|XMR.III',
  '.BBAMXCK|XMP.IIS',
  '..BAAMXK|P.v.IDS'];
const LETRA = { B: 'res_baja', A: 'res_adosada', M: 'res_media', H: 'res_alta', X: 'mixta', R: 'res_asequible', O: 'oficinas', o: 'oficinas_baja', C: 'comercial', K: 'casco', P: 'parque', U: 'campus', I: 'industrial', D: 'industrial', S: 'servicios', v: 'reserva' };
const NF = 10, SURF = 7; // filas de barrios; 7 al sur de la autopista
const COLO = [170, 430, 440, 470, 530, 600, 640, 690, 720], COLE = [170, 440, 470, 520, 560, 620, 640, 660];
const FSUR = [0, 440, 450, 480, 500, 540, 580, 610], FNOR = [0, 600, 640, 680];
export const autopistaY = x => x < -3100 ? 60 + (-3100 - x) * .2 : 60 - (x + 3100) * .045;
const acum = l => { let s = 0; return l.map(v => s += v); };

export function resuelve(ns, es, it = 1500) { // mueve los nudos lo mínimo para que cada tramo mida un múltiplo de 8 m
  for (let i = 0; i < it; i++) { let mx = 0; for (const [a, b] of es) { const A = ns[a], B = ns[b], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), t = (A.m && B.m) ? 0 : (Math.round(L / 8) * 8 - L), wa = A.m ? 0 : B.m ? 1 : .5, wb = B.m ? 0 : A.m ? 1 : .5; mx = Math.max(mx, Math.abs(t)); A[0] -= dx / L * t * wa; A[1] -= dy / L * t * wa; B[0] += dx / L * t * wb; B[1] += dy / L * t * wb; } if (mx < .002) return i; } return -1;
}
export function caras(ns, es) { // caras interiores de un grafo plano
  const ad = new Map(); for (const [a, b] of es) { for (const [p, q] of [[a, b], [b, a]]) { if (!ad.has(p)) ad.set(p, []); ad.get(p).push(q); } }
  for (const [p, l] of ad) l.sort((a, b) => Math.atan2(ns[a][1] - ns[p][1], ns[a][0] - ns[p][0]) - Math.atan2(ns[b][1] - ns[p][1], ns[b][0] - ns[p][0]));
  const vis = new Set(), r = []; for (const [p, l] of ad) for (const q of l) { if (vis.has(p + '_' + q)) continue; const f = []; let a = p, b = q; while (!vis.has(a + '_' + b)) { vis.add(a + '_' + b); f.push(a); const m = ad.get(b), i = m.indexOf(a); const s = m[(i - 1 + m.length) % m.length]; a = b; b = s; } if (areaPol(f.map(i => ns[i])) > 0) r.push(f); } return r;
}
// Polilínea con esquinas redondeadas: rectas múltiplo de 8 y curvas simples. Devuelve [{a,b,c?}]
export function redondea(V, radios) {
  const r = []; let p = V[0]; for (let i = 1; i < V.length; i++) { const q = V[i], fin = i === V.length - 1; const L = dist(p, q), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; if (fin) { const k = Math.ceil(L / 8) * 8; r.push({ a: p, b: [p[0] + u[0] * k, p[1] + u[1] * k] }); break; }
    const s = V[i + 1], L2 = dist(q, s), w = [(s[0] - q[0]) / L2, (s[1] - q[1]) / L2], th = Math.acos(clamp(u[0] * w[0] + u[1] * w[1], -1, 1)); if (th < .012) { const k = Math.round(L / 8) * 8, b = [p[0] + u[0] * k, p[1] + u[1] * k]; r.push({ a: p, b }); p = b; continue; }
    let t = Math.min((radios?.[i] || 420) * Math.tan(th / 2), L * .48, L2 * .48); const rec = Math.max(8, Math.floor((L - t) / 8) * 8); t = L - rec; const b = [p[0] + u[0] * rec, p[1] + u[1] * rec], c = [q[0] + w[0] * t, q[1] + w[1] * t]; r.push({ a: p, b }); r.push({ a: b, b: c, c: q }); p = c; } return r;
}

export function generarCiudad(op = {}) {
  const seed = op.seed ?? 11, R = rng(seed), c = new Ciudad({ terreno: { tipo: 'alba', seed: 5 }, nombre: 'Alba de la Ría' }), log = op.log || (() => { });
  reiniciaNombres();
  const Xref = 1250, cw = acum(COLO), ce = acum(COLE), fs = acum(FSUR), tot = fs[SURF], fn = acum(FNOR);
  const NC = [...cw.map((o, i) => ({ l: 'O', i, off: -o })).reverse(), ...ce.map((o, i) => ({ l: 'E', i, off: o }))]; // columnas de oeste a este
  const colX = (q, y) => { const lado = Math.sign(q.off), o = Math.abs(q.off), w = Math.exp(-(o - 170) / 2300), m = rioMedio(y); return lerp(Xref, rioX(y), w) + lado * (o + m); };
  const filY = (j, x) => { const y0 = costaY(x) + lerp(170, 84, smooth(2300, 3200, x)), yh = autopistaY(x); if (j <= SURF) { const t = fs[j] / tot, w = (1 - t); return lerp(yh - 280, y0, w); } return yh + 280 + fn[j - SURF - 1]; };
  // nudos de la malla: filas j = 0..7 al sur, 8..11 al norte
  const FIL = SURF + 1 + FNOR.length, ns = [], id = (i, j) => i * 100 + j;
  for (let i = 0; i < NC.length; i++) for (let j = 0; j < FIL; j++) { let x = Xref + NC[i].off, y = 0; for (let k = 0; k < 30; k++) { y = filY(j, x); x = colX(NC[i], y); } const jt = (j > 0 && j !== SURF && j !== SURF + 1 && NC[i].i > 0) ? 26 : 6; ns[id(i, j)] = [x + (R() - .5) * 2 * jt, y + (R() - .5) * 2 * jt]; }
  // barrio de cada casilla. fila f (0 = costa) y columna k
  const planta = PLANTA.map(s => s.replace('|', '~')).reverse(), letra = (k, f) => { if (f < 0 || f >= NF || k < 0 || k > 15) return '.'; return planta[f][k]; };
  const jDe = f => f < SURF ? f : f + 1; // fila de nudos inferior de la fila de barrios f
  const viva = (k, f) => { const l = letra(k, f); return l !== '.' && l !== '~'; };
  const es = [], clase = new Map(), addE = (a, b, t) => { es.push([a, b]); clase.set(a + '_' + b, t); };
  const dens = l => 'HXOCKRM'.includes(l) ? 2 : 'AUIoDS'.includes(l) ? 1 : 0;
  // columnas (índice de línea): 0..8 oeste (8 = avenida de la ría), 9..15 este (9 = ribera este)
  const cCol = { 2: 'media', 4: 'media', 5: 'grande', 6: 'bulevar', 7: 'media', 8: 'media', 9: 'media', 10: 'bulevar', 11: 'media', 12: 'grande', 13: 'grande', 14: 'media' };
  const cFil = { 0: 'media', 1: 'media', 2: 'bulevar', 3: 'media', 4: 'grande', 5: 'media', 6: 'media', 7: 'media', 8: 'media', 9: 'media', 10: 'calle' };
  const alAero = (i, j) => j === 9 && i >= 10; const baja = (t, a, b) => { const d = Math.max(a, b); if (d === 0) return t === 'calle' ? t : 'calle'; if (d === 1 && (t === 'bulevar' || t === 'grande')) return 'media'; return t; };
  const nc = NC.length;
  for (let f = 0; f < NF; f++) for (let i = 0; i < nc; i++) { // tramos verticales
    const L = letra(i <= 8 ? i - 1 : i - 1, f), Rr = letra(i, f), kL = i - 1, kR = i; const vL = kL >= 0 && viva(kL, f) && kL !== 8, vR = viva(kR, f) && kR !== 8; if (!vL && !vR) continue; const j = jDe(f); addE(id(i, j), id(i, j + 1), i === 13 && f < 9 ? (f < SURF ? 'grande' : 'media') : i === 14 && f < 4 ? 'media' : baja(cCol[i] || 'calle', dens(L), dens(Rr))); }
  for (let j = 0; j < FIL; j++) for (let i = 0; i + 1 < nc; i++) { if (i === 8) continue; const fa = j <= SURF ? j : j - 1, arr = j === SURF ? null : fa, aba = j === SURF + 1 ? null : (j <= SURF ? j - 1 : j - 2); const A = arr == null || arr >= NF ? '.' : letra(i, arr), B = aba == null || aba < 0 ? '.' : letra(i, aba); const va = arr != null && viva(i, arr), vb = aba != null && viva(i, aba); if (!va && !vb) continue; const cj = j <= SURF ? cFil[j] : cFil[j] || 'media'; addE(id(i, j), id(i + 1, j), alAero(i, j) ? 'media' : baja(cj, dens(A), dens(B))); }
  // puentes sobre la ría
  const PUENTES = { 1: 'media', 2: 'bulevar', 4: 'grande', 6: 'media', 8: 'media' }; for (const j in PUENTES) addE(id(8, +j), id(9, +j), PUENTES[j]);
  // pasos sobre la autopista
  const PASOS = { 3: 'enlace', 6: 'enlace', 7: 'paso', 10: 'enlace', 12: 'paso', 13: 'enlace' }; for (const i in PASOS) addE(id(+i, SURF), id(+i, SURF + 1), i == 6 || i == 10 ? 'bulevar' : 'media');
  // avenida diagonal en el ensanche oeste
  const diag = [[7, 2], [6, 3], [5, 4], [4, 5]]; for (let q = 1; q < diag.length; q++) addE(id(...diag[q - 1]), id(...diag[q]), 'grande');
  { // algunos barrios vecinos del mismo tipo se funden: quita la calle que los separa
    const cuenta = new Map(), cl = (k, f) => k + ',' + f, junta = new Map(), raiz = q => { while (junta.has(q)) q = junta.get(q); return q; }; for (let f = 0; f < NF; f++) for (let k = 0; k < 16; k++) if (viva(k, f)) cuenta.set(cl(k, f), 1); const RM = rng(seed + 77);
    const cand = []; for (const [a, b] of es) { const i = Math.floor(a / 100), j = a % 100, i2 = Math.floor(b / 100), j2 = b % 100, t = clase.get(a + '_' + b); if (t === 'bulevar' || t === 'grande' || (i !== i2 && j !== j2)) continue; let A, B; if (i === i2) { const f = j <= SURF ? j : j - 1; A = [i - 1, f]; B = [i, f]; } else { if (j === SURF || j === SURF + 1) continue; const f = j <= SURF ? j : j - 1; A = [i, f - 1]; B = [i, f]; } if (!viva(...A) || !viva(...B) || A[0] === 8 || B[0] === 8) continue; const la = letra(...A), lb = letra(...B); if (la !== lb || !'BAMI'.includes(la)) continue; if ([A, B].some(([k, f]) => [[7, 2], [6, 3], [5, 4], [4, 5], [6, 2], [5, 3], [4, 4]].some(d => d[0] === k && d[1] === f))) continue; cand.push({ a, b, A: cl(...A), B: cl(...B), p: RM() }); }
    for (const q of cand.sort((x, y) => x.p - y.p)) { const x = raiz(q.A), y = raiz(q.B); if (x === y || cuenta.get(x) + cuenta.get(y) > 2 || q.p > .8) continue; junta.set(y, x); cuenta.set(x, 2); es.splice(es.findIndex(e => e[0] === q.a && e[1] === q.b), 1); } }
  const it = resuelve(ns, es); log('ajuste a 8 m en ' + it + ' pasadas, ' + es.length + ' tramos arteriales');
  // ---- fichas de las obras generales
  const Z = {}; const obra = (k, n, t) => { const z = { id: c.id(), n, t: 'red', sub: t, pol: null, orden: Object.keys(Z).length + 1 }; c.pon('zonas', z); Z[k] = z.id; };
  obra('auto', 'Autopista A-1 y enlaces', 'autopista'); obra('oeste', 'Red arterial oeste', 'arterias'); obra('este', 'Red arterial este', 'arterias'); obra('puentes', 'Puentes de la ría', 'puentes'); obra('norte', 'Carretera del norte', 'carretera'); obra('orilla', 'Agua, puertos y aeropuerto', 'servicios'); obra('luz', 'Electricidad', 'electricidad'); obra('trans', 'Transporte público', 'transporte');
  // ---- autopista: recta por tramos, dos calzadas a 32 m entre ejes
  const Vh = [[-7168, 1390], [-5700, 580], [-3100, 60], [5300, autopistaY(5300)], [7168, -752]];
  // los pasos reales están donde los pone la malla: el eje se ajusta a su punto medio
  const seg = redondea(Vh, { 1: 1100, 2: 2200, 3: 1100 });
  const eje = seg.flatMap((s, i) => s.c ? [] : [{ i, a: s.a, b: s.b, L: dist(s.a, s.b), u: [(s.b[0] - s.a[0]) / dist(s.a, s.b), (s.b[1] - s.a[1]) / dist(s.a, s.b)], pts: [] }]);
  const ramales = [], pasos = [];
  for (const i in PASOS) { const A = ns[id(+i, SURF)], B = ns[id(+i, SURF + 1)]; let h = null; for (const e of eje) { const x = corte(A, B, e.a, e.b); if (x) h = { e, s: x.u * e.L, d: x.t * dist(A, B) }; } if (!h) throw new Error('paso fuera de recta ' + i); pasos.push({ i: +i, A, B, ...h, L: dist(A, B), tipo: PASOS[i] }); }
  const OFF = 16;
  for (const p of pasos) { const u = [(p.B[0] - p.A[0]) / p.L, (p.B[1] - p.A[1]) / p.L], pt = d => [p.A[0] + u[0] * d, p.A[1] + u[1] * d], f = d => Math.round(d / 8) * 8; p.T1 = f(p.d - 208); p.T2 = f(p.d + 208); p.b1 = f(p.d - 44); p.b2 = f(p.d + 44);
    if (p.tipo === 'enlace') { for (const [lado, T] of [[-1, p.T1], [1, p.T2]]) { const X = pt(T), e = p.e, s0 = p.s; for (const w of [-1, 1]) { const sA = Math.round((s0 + w * 336) / 8) * 8; e.pts.push({ s: sA, lado }); const carr = s => [e.a[0] + e.u[0] * s - e.u[1] * OFF * lado, e.a[1] + e.u[1] * s + e.u[0] * OFF * lado]; ramales.push({ H: carr(sA), C: carr(sA - w * 144), X, sale: lado < 0 ? w < 0 : w > 0, n: `Ramal ${lado < 0 ? 'sur' : 'norte'} ${w < 0 ? 'oeste' : 'este'}` }); } } } }
  // puente de la autopista sobre la ría
  for (const e of eje) { let r0 = null, r1 = null; for (let s = 0; s < e.L; s += 4) { const x = e.a[0] + e.u[0] * s, y = e.a[1] + e.u[1] * s; if (c.terreno.h(x, y) < 1.2) { r0 ??= s; r1 = s; } } if (r0 != null) { const a = Math.floor((r0 - 32) / 8) * 8, b = Math.ceil((r1 + 32) / 8) * 8; for (const lado of [-1, 1]) e.pts.push({ s: a, lado, e: 5 }, { s: b, lado, e: 5 }, { s: a - 80, lado }, { s: b + 80, lado }); } }
  const offs = (s, lado) => { const d = OFF * lado, n = (a, b) => { const L = dist(a, b); return [-(b[1] - a[1]) / L * d, (b[0] - a[0]) / L * d]; }; if (!s.c) { const q = n(s.a, s.b); return { a: [s.a[0] + q[0], s.a[1] + q[1]], b: [s.b[0] + q[0], s.b[1] + q[1]] }; } const q = n(s.a, s.c), w = n(s.c, s.b), a = [s.a[0] + q[0], s.a[1] + q[1]], b = [s.b[0] + w[0], s.b[1] + w[1]], u = [(s.c[0] - s.a[0]), (s.c[1] - s.a[1])], v = [s.b[0] - s.c[0], s.b[1] - s.c[1]], k = u[0] * v[1] - u[1] * v[0], t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / k; return { a, b, c: [a[0] + u[0] * t, a[1] + u[1] * t] }; };
  for (const lado of [-1, 1]) { const l = []; for (let i = 0; i < seg.length; i++) { const o = offs(seg[i], lado), e = eje.find(q => q.i === i); if (o.c) { l.push(o); continue; } const ps = e.pts.filter(p => p.lado === lado).sort((a, b) => a.s - b.s); let p = { p: o.a, e: 0 }; for (const q of ps) { const x = [o.a[0] + e.u[0] * q.s, o.a[1] + e.u[1] * q.s]; l.push({ a: p.p, b: x, ea: p.e, eb: q.e || 0 }); p = { p: x, e: q.e || 0 }; } l.push({ a: p.p, b: o.b, ea: p.e, eb: 0 }); }
    if (lado > 0) l.reverse(); for (const s of l) { const A = c.nodo(...s.a, s.ea || 0), B = c.nodo(...s.b, s.eb || 0); lado < 0 ? c.via(A.id, B.id, 'autop_3', { z: Z.auto, n: 'A-1 sentido este', c: s.c }) : c.via(B.id, A.id, 'autop_3', { z: Z.auto, n: 'A-1 sentido oeste', c: s.c }); } }
  // ---- pantalla arbolada a ambos lados de la autopista, entre enlaces
  { const e = pasos[0].e, L = pasos.map(p => ({ s: p.s, m: p.tipo === 'enlace' ? 372 : 44 })).sort((a, b) => a.s - b.s), pt = (s, d) => [Math.round((e.a[0] + e.u[0] * s - e.u[1] * d) * 10) / 10, Math.round((e.a[1] + e.u[1] * s + e.u[0] * d) * 10) / 10]; for (const lado of [-1, 1]) for (let i = -1; i < L.length; i++) { let a = i < 0 ? L[0].s - 1300 : L[i].s + L[i].m, b = i + 1 < L.length ? L[i + 1].s - L[i + 1].m : L[i].s + 1500; const seco = s => [36, 120, 210].every(d => c.terreno.h(...pt(s, d * lado)) > 2.4); let ini = null; for (let s = a; s <= b + 1; s += 40) { const ok = s <= b && seco(s) && seco(Math.min(b, s + 40)); if (ok && ini == null) ini = s; if ((!ok || s + 40 > b) && ini != null) { const f = Math.min(b, s); if (f - ini > 120) { const h = 190 + 30 * Math.sin(ini / 90), pol = [pt(ini, 36 * lado), pt(f, 36 * lado), pt(f - 24, h * lado), pt(ini + 24, (h - 26) * lado)]; c.pon('verdes', { id: c.id(), pol: lado > 0 ? pol : pol.reverse(), t: 'arbolado', z: Z.auto }); } ini = null; } } } }
  // ---- arterias
  const nn = {}, nodo = k => nn[k] || (nn[k] = c.nodo(...ns[k])); const nomC = ['', 'Camino de la Sierra', 'Avenida de las Lomas', 'Avenida del Pinar', 'Avenida de los Olmos', 'Avenida de la Estación', 'Gran Vía', 'Avenida de las Torres', 'Paseo de la Ría', 'Paseo de la Ribera', 'Avenida del Arsenal', 'Avenida de San Telmo', 'Avenida del Este', 'Avenida de la Industria', 'Ronda de Levante', 'Camino del Cabo', 'Camino Viejo'], nomF = ['Paseo Marítimo', 'Calle del Puerto Mayor', 'Avenida de la Constitución', 'Avenida de la Marina', 'Avenida de Castilla', 'Avenida del Parque', 'Avenida de los Jardines', 'Ronda Sur de la Autopista', 'Ronda Norte de la Autopista', 'Avenida del Norte', 'Calle de las Eras', 'Camino del Monte'];
  const esP = new Set(Object.keys(PASOS).map(i => id(+i, SURF) + '_' + id(+i, SURF + 1))), orden = es.map(([a, b]) => ({ a, b, t: clase.get(a + '_' + b), v: Math.floor(a / 100) === Math.floor(b / 100) }));
  const cadenas = new Map(); for (const e of orden) { const i = Math.floor(e.a / 100), j = e.a % 100, i2 = Math.floor(e.b / 100), j2 = e.b % 100, dg = i !== i2 && j !== j2; const este = i >= 9, k = dg ? 'D' : e.v ? 'C' + i : 'F' + j + (este ? 'e' : 'o'); if (!cadenas.has(k)) cadenas.set(k, []); cadenas.get(k).push({ ...e, este, dg, n: dg ? 'Avenida Diagonal' : e.v ? nomC[i] || 'Camino Real' : nomF[j], puente: !e.v && i === 8 && i2 === 9 }); }
  for (const r of ramales.map((r, i) => ({ ...r, g: i >> 1 })).sort((a, b) => a.g - b.g || b.sale - a.sale)) { const H = c.nodoEn(...r.H, 1), X = c.nodo(...r.X); if (!H) throw new Error('ramal sin nudo'); r.sale ? c.via(H.id, X.id, 'ramal', { z: Z.auto, n: r.n, c: r.C }) : c.via(X.id, H.id, 'ramal', { z: Z.auto, n: r.n, c: r.C }); }
  const cruza = (p, z) => { const A = nodo(id(p.i, SURF)), B = nodo(id(p.i, SURF + 1)), t = clase.get(id(p.i, SURF) + '_' + id(p.i, SURF + 1)), pt = d => [A.x + (B.x - A.x) * d / p.L, A.y + (B.y - A.y) * d / p.L], T1 = c.nodo(...pt(p.T1)), T2 = c.nodo(...pt(p.T2)), b1 = c.nodo(...pt(p.b1), 10), b2 = c.nodo(...pt(p.b2), 10), o = { z, n: nomC[p.i] }; for (const [x, y] of p.tipo === 'enlace' ? [[T1, b1], [b1, b2], [b2, T2], [T1, A], [T2, B]] : [[A, T1], [T1, b1], [b1, b2], [b2, T2], [T2, B]]) c.via(x.id, y.id, t, o); };
  for (const p of pasos) if (p.tipo === 'enlace') cruza(p, Z.auto);
  { const hechos = new Set(pasos.filter(p => p.tipo === 'enlace').flatMap(p => [id(p.i, SURF), id(p.i, SURF + 1)])), quedan = [...cadenas.values()].map(l => l.filter(e => !esP.has(e.a + '_' + e.b) && !e.puente)).filter(l => l.length), rango = { bulevar: 0, grande: 1, media: 2, calle: 3 };
    for (const este of [false, true]) { const L = quedan.filter(l => l.length && l[0].este === este); while (L.some(l => l.length)) { let m = null; for (const l of L) for (const e of l) { const ta = hechos.has(e.a), tb = hechos.has(e.b); if (!ta && !tb) continue; const p = rango[e.t] * 10 + (l === m?.ult ? -1 : 0); if (!m || p < m.p) m = { p, l, e, ta }; } if (!m) { const l = L.find(l => l.length); m = { l, e: l[0], ta: true }; } let { l, e, ta } = m; while (e) { l.splice(l.indexOf(e), 1); const [x, y] = ta ? [e.a, e.b] : [e.b, e.a]; c.via(nodo(x).id, nodo(y).id, e.t, { z: este ? Z.este : Z.oeste, n: e.n, ar: 1 }); hechos.add(x); hechos.add(y); const s = l.find(f => f.a === y || f.b === y); if (s) ta = s.a === y; e = s; } } } }
  for (const p of pasos) if (p.tipo !== 'enlace') cruza(p, p.i >= 9 ? Z.este : Z.oeste);
  for (const l of cadenas.values()) for (const e of l) if (e.puente) { const A = nodo(e.a), B = nodo(e.b), L = Math.hypot(B.x - A.x, B.y - A.y), pt = d => [A.x + (B.x - A.x) * d / L, A.y + (B.y - A.y) * d / L], p = c.nodo(...pt(88), 5), q = c.nodo(...pt(L - 88), 5), o = { z: Z.puentes, n: nomF[e.a % 100].replace(/^(Avenida|Paseo|Calle|Ronda Norte)/, 'Puente') }; c.via(A.id, p.id, e.t, o); c.via(p.id, q.id, e.t, o); c.via(q.id, B.id, e.t, o); }
  // ---- carretera del norte hasta el borde del mapa
  { const top = [...c.nodos.values()].filter(n => Math.abs(n.x - rioX(n.y)) < 1700 && n.x < rioX(n.y) - 150 && [...c.ady.get(n.id)].some(i => VIA[c.vias.get(i).t].ancho >= 24 && VIA[c.vias.get(i).t].zonifica)).sort((a, b) => b.y - a.y)[0], V = [[top.x, top.y]]; for (let y = top.y + 620; y < 6700; y += 760) V.push([rioX(y) - rioMedio(y) - 330, y]); V.push([rioX(7168) - rioMedio(7168) - 330, 7168]); for (const s of redondea(V, Object.fromEntries(V.map((_, i) => [i, 700])))) c.via(c.nodo(...s.a).id, c.nodo(...s.b).id, 'carretera', { z: Z.norte, n: 'Carretera N-1', c: s.c }); }
  log(`red general: ${c.vias.size} tramos`);
  // ---- barrios
  const F = caras(ns, es.filter(([a, b]) => !esP.has(a + '_' + b) && !(Math.floor(a / 100) === 8 && Math.floor(b / 100) === 9))).filter(f => f.length < 11), bar = []; let ib = 0; const nb = [...BARRIOS];
  for (const f of F) { const pol = f.map(i => { const n = nodo(i); return [n.x, n.y]; }), i0 = Math.min(...f.map(i => Math.floor(i / 100))), j0 = Math.min(...f.map(i => i % 100)), fil = j0 <= SURF ? j0 : j0 - 1, l = letra(i0, fil); if (!viva(i0, fil)) continue; bar.push({ pol, l, i: i0, f: fil, area: Math.abs(areaPol(pol)), cen: centroide(pol) }); }
  bar.sort((a, b) => dist(a.cen, [-300, -3300]) - dist(b.cen, [-300, -3300])); bar.forEach((b, i) => { const ind = /Polígono|Fábrica|Siderúrgica|Hornos|Talleres|Depósito|Muelle Norte|Tejar|Canteras|Astilleros|Arsenal|Dársena/, ofi = /Tecnológico|Bolsa|Torres$|Progreso/, fuera = /Universitaria|Parque Tecnológico/; const ap = nb.map((n, i) => [n, i]).filter(([n]) => 'ID'.includes(b.l) ? ind.test(n) : b.l === 'o' ? !ind.test(n) && !/Universitaria/.test(n) : !ind.test(n) && !fuera.test(n)); const el = ('ID'.includes(b.l) || (b.l === 'o' && ap.find(q => ofi.test(q[0])))) ? (ap.find(q => b.l === 'o' ? ofi.test(q[0]) : true) || [nb[0], 0]) : ap[Math.floor(R() * Math.min(12, ap.length))]; b.n = el[0]; nb.splice(el[1], 1); b.num = 20 + i; });
  const nomF2 = { P: ['Parque de la Ciudadela', 'Parque del Oeste', 'Parque de Levante', 'Jardines del Faro', 'Parque de la Ribera', 'Parque de las Dunas'], U: ['Ciudad Universitaria'], S: ['Central de Levante', 'Complejo Ambiental'], D: ['La Dársena'] }; for (const b of bar) if (nomF2[b.l]?.length) b.n = nomF2[b.l].shift();
  repartoServicios(bar, R, op); // asigna colegios, hospitales, etc.
  const ESTB = { B: ['lazos', 'ondulado', 'lazos', 'trabado'], A: ['alargada', 'trabado', 'ondulado', 'alargada'], M: ['alargada', 'plaza', 'trabado', 'ondulado', 'reticula'], H: ['super', 'plaza', 'reticula'], X: ['plaza', 'reticula', 'super', 'trabado'], R: ['alargada', 'super'], O: ['reticula', 'plaza'], o: ['ondulado', 'plaza', 'alargada'], C: ['reticula', 'super'], K: ['casco'], U: ['campus'], I: ['poligono'], D: ['poligono'], S: ['campus'] }, cont = {};
  const fichas = [];
  // ---- servicios de orilla, y puertos
  const deN = (re, f) => [...c.vias.values()].filter(v => re.test(v.n) && !v.c).filter(f || (() => true));
  const mar = deN(/Paseo Marítimo/, v => c.geo(v).a[0] > 2300), rio = deN(/Paseo de la R/);
  for (const [s, l, n, p] of [['puerto_carga', mar, 1, r => Math.abs(r.x - 4000)], ['puerto', mar, 1, r => r.x], ['depuradora', mar, 5, r => -r.x], ['bombeo_av', rio, 2, r => -r.y]]) for (let i = 0; i < n; i++) if (!coloca(c, s, l, { zid: Z.orilla, punt: p })) log('SIN SITIO ' + s);
  for (const b of bar) { if (b.l === 'v') continue; const zid = c.id(), tipo = LETRA[b.l]; c.pon('zonas', { id: zid, n: b.n, t: tipo, est: b.l === 'P' ? 'campus' : null, pol: b.pol.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]), orden: b.num, seed: semilla(seed, b.i, b.f) }); b.zid = zid;
    if (b.l === 'S') { const B = caja(b.pol); for (const g of b.serv) if (!coloca(c, g, c.viasEn(B).filter(v => VIA[v.t].zonifica), { zid, poly: b.pol, paso: 1 })) log('SIN SITIO ' + g); c.pon('zonas', { ...c.zonas.get(zid), orden: 6.5 }); continue; }
    if (b.l === 'P') { trazarParque(c, { zid, poly: b.pol, seed: semilla(seed, b.n) }); continue; }
    for (const g of b.serv.filter(q => EDIF[q].d >= 20 || EDIF[q].w >= 36)) { const B = caja(b.pol), q = coloca(c, g, c.viasEn(B).filter(v => VIA[v.t].zonifica), { zid, poly: b.pol, paso: 2 }); if (q) b.serv.splice(b.serv.indexOf(g), 1); }
    const l = ESTB[b.l], k = cont[b.l] = (cont[b.l] || 0) + 1; let mejor = null; const o = { zid, poly: b.pol, tipo: tipo === 'servicios' ? 'servicios' : tipo, seed: semilla(seed, b.i, b.f), servicios: b.serv, estilo: l[k % l.length], verde: 1 };
    const ctx = calles(c, o); if (!ctx) { log('sin calles: ' + b.n); continue; } c.pon('zonas', { ...c.zonas.get(zid), est: o.estilo }); fichas.push({ b, ctx }); }
  log(`calles: ${c.vias.size} tramos`);
  const sin = []; for (const f of fichas) { edificar(c, f.ctx); for (const s of f.ctx.sinSitio) sin.push([s, f.b]); }
  // lo que no cupo en su barrio se intenta en los vecinos
  for (const [s, b] of sin) { let ok = null; for (const g of [...fichas].sort((p, q) => dist(p.b.cen, b.cen) - dist(q.b.cen, b.cen)).slice(0, 14)) { if (g.b.l === 'P' || g.b === b) continue; const pol = g.b.pol, vs = c.viasEn([Math.min(...pol.map(p => p[0])), Math.min(...pol.map(p => p[1])), Math.max(...pol.map(p => p[0])), Math.max(...pol.map(p => p[1]))]); ok = coloca(c, s, vs, { zid: g.b.zid, poly: EDIF[s].orilla ? null : pol, punt: r => dist([r.x, r.y], b.cen) }); if (ok) break; } if (!ok) log('SIN SITIO ' + s + ' (' + b.n + ')'); }
  // ---- aeropuerto
  const Zo = { zid: Z.orilla };
  { const e = [...c.nodos.values()].filter(n => n.x > 3300 && n.y > 300 && c.grado(n.id) >= 2 && [...c.ady.get(n.id)].some(i => VIA[c.vias.get(i).t].zonifica)).sort((a, b) => b.x - a.x); let ok = false; for (const n of e.slice(0, 14)) { for (const an of [0, .06, -.06, .12, -.12, .2, -.2, .3]) { const A = [n.x, n.y], B = [n.x + Math.cos(an) * 1240, n.y + Math.sin(an) * 1240]; if (B[0] > 6400) continue; let seco = true; for (let q = 40; q <= 1240; q += 40) { const x = A[0] + (B[0] - A[0]) * q / 1240, y = A[1] + (B[1] - A[1]) * q / 1240; if (c.terreno.h(x, y) < 2 || (q > 60 && c.viaCerca(x, y, 50))) seco = false; } if (!seco) continue; ok = c.ensaya(() => { const v = c.recta(A, B, 'media', { z: Z.orilla, n: 'Avenida del Aeropuerto' }); return !!coloca(c, 'aeropuerto', v, { ...Zo, paso: 2 }); }); if (ok) { const v = c.recta(A, B, 'media', { z: Z.orilla, n: 'Avenida del Aeropuerto', ar: 1 }); coloca(c, 'aeropuerto', v, { ...Zo, paso: 2 }); break; } } if (ok) break; } if (!ok) log('SIN SITIO aeropuerto'); }
  // ---- transformadores por distritos y líneas de alta tensión
  { const T = [[-3300, -1900], [-3000, 900], [-1700, -3500], [-1500, -1900], [-900, -500], [-700, 1100], [100, -2900], [1900, 1000], [2000, -900], [2200, -2900], [3300, 500], [4100, -2300]]; const mac = [...c.vias.values()].filter(v => c.zonas.get(v.z)?.t === 'red' && VIA[v.t].zonifica && !v.c); for (const t of T) coloca(c, 'transf', mac.filter(v => dist(c.geo(v).a, t) < 1100), { zid: Z.luz, punt: r => Math.hypot(r.x - t[0], r.y - t[1]) }); tenderAlta(c, Z.luz); }
  if (op.transporte !== false) crearTransporte(c, { N2: (i, j) => nn[id(i, j)], Z, bar, log });
  for (const f of fichas) parcelar(c, f.ctx);
  for (const f of fichas) rellenaHuecos(c, f.b.zid, f.b.pol);
  [...c.zonas.values()].sort((a, b) => a.orden - b.orden).forEach((z, i) => c.pon('zonas', { ...c.zonas.get(z.id), orden: i + 1 }));
  c.hist = []; log(`total: ${c.vias.size} tramos, ${c.parcelas.size} parcelas, ${c.edificios.size} edificios`);
  c.bar = bar; return c;
}

// Los interiores de manzana que quedan vacíos pasan a ser arbolado (se dibuja por debajo de parcelas y calles)
export function rellenaHuecos(c, zid, pol) { const B = caja(pol), P = 24, lib = new Map(), k = (i, j) => i + ',' + j; for (let i = 0, x = B[0] + P / 2; x < B[2]; x += P, i++) for (let j = 0, y = B[1] + P / 2; y < B[3]; y += P, j++) { if (!dentro(x, y, pol)) continue; const q = [x - 9, y - 9, x + 9, y + 9]; const toca = l => l.some(o => { const r = c.rectDe(o); return Math.abs((x - r.x) * r.ux + (y - r.y) * r.uy) < r.hu + 8 && Math.abs(-(x - r.x) * r.uy + (y - r.y) * r.ux) < r.hv + 8; }); if (toca(c.parcelasEn(q)) || toca(c.edificiosEn(q)) || c.viaCerca(x, y, 22) || [...c.verdes.values()].some(v => v.z === zid && dentro(x, y, v.pol))) continue; lib.set(k(i, j), [x, y, i, j]); }
  while (lib.size) { const [k0, p0] = lib.entries().next().value, pila = [p0], g = []; lib.delete(k0); while (pila.length) { const p = pila.pop(); g.push(p); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = k(p[2] + a, p[3] + b); if (lib.has(q)) { pila.push(lib.get(q)); lib.delete(q); } } } if (g.length < 7) continue; const pts = g.flatMap(([x, y]) => [[x - 15, y - 15], [x + 15, y - 15], [x + 15, y + 15], [x - 15, y + 15]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), H = l => { const r = []; for (const p of l) { while (r.length > 1 && cr(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; }; c.pon('verdes', { id: c.id(), pol: [...H(pts), ...H([...pts].reverse())].map(p => p.map(v => Math.round(v * 10) / 10)), t: 'arbolado', z: zid }); } }
function repartoServicios(bar, R, op) {
  for (const b of bar) b.serv = []; const de = l => bar.filter(b => l.includes(b.l)), pon = (l, s, n, filtro = () => true) => { const q = de(l).filter(filtro); if (!q.length) return; const usados = []; for (let i = 0; i < n; i++) { let m = null; for (const b of q) { const d = usados.length ? Math.min(...usados.map(u => dist(u.cen, b.cen))) : -dist(b.cen, [-600, -2400]) / 9; const p = d - b.serv.length * 260 - (usados.includes(b) ? 900 : 0); if (!m || p > m.p) m = { p, b }; } usados.push(m.b); m.b.serv.push(s); } };
  const PLAN = op.plan || PLANSERV; for (const [l, s, n] of PLAN) pon(l, s, n);
}
export const PLANSERV = [
  ['S', 'nuclear', 1], ['S', 'gas', 1], ['I', 'incineradora', 3], ['I', 'reciclaje', 3], ['I', 'clasificacion', 1], 
  ['AMR', 'hospital', 3], ['BAMRX', 'clinica', 9], ['BAM', 'crematorio', 5], ['BA', 'cementerio', 4], ['XMO', 'policia_c', 20], ['AM', 'policia_hq', 1], ['BAMXI', 'bomberos_c', 18], ['MA', 'bomberos', 2],
  ['BAMXHRK', 'primaria_c', 30], ['BAMXHR', 'insti_c', 37], ['M', 'college', 1], ['U', 'college', 1], ['U', 'uni', 1], ['AMXB', 'correos', 24], ['ABM', 'torre_tel', 11], ['O', 'ayto', 1],
  ['A', 'mant_vias', 2], ['A', 'mant_parques', 2], ['I', 'cocheras_bus', 2], ['X', 'est_bus', 2], ['A', 'taxis', 2], ['MBA', 'd_futbol', 5], ['A', 'bienestar', 1]];
