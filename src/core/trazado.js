// Generador de zonas: calles sobre una red de 8 m apoyada en una calle existente, servicios y parcelas.
import { rng, dist, distSeg, dentro, distBorde, corte, caja, rect, esquinas, solapan, clamp, areaPol, centroide } from './geo.js';
import { VIA, ZONA, EDIF, PURCH } from './datos.js';
import { Celdas } from './celdas.js';
import { TIPOS, ANCHOS } from './tipos.js';
import { AREAS } from './extractor.js'; import { callesOrg } from './manzanas.js'; import { nombreCalle, leeNombres } from './nombres.js';
const c8 = v => Math.ceil(v / 8 - 1e-6) * 8;
export const hwV = t => VIA[t].ancho / 2;

function cadena(c, v) { // prolonga una vía recta por tramos alineados
  const g = c.geo(v), r = [v]; let a = v.a, b = v.b;
  const sigue = (n, dx, dy) => { for (const i of c.ady.get(n)) { const w = c.vias.get(i); if (r.includes(w) || w.c || w.t !== v.t) continue; const q = c.geo(w), s = w.a === n ? 1 : -1; if ((q.ux * dx + q.uy * dy) * s > .999 && Math.abs(q.ux * dy - q.uy * dx) * q.L < .05) return [w, w.a === n ? w.b : w.a]; } return null; };
  for (let s; (s = sigue(b, g.ux, g.uy));) { r.push(s[0]); b = s[1]; } for (let s; (s = sigue(a, -g.ux, -g.uy));) { r.unshift(s[0]); a = s[1]; }
  const A = c.nodos.get(a), B = c.nodos.get(b); return { vias: r, a: [A.x, A.y], b: [B.x, B.y], L: Math.hypot(B.x - A.x, B.y - A.y), ux: g.ux, uy: g.uy, t: v.t };
}
export function elegirBase(c, poly, tolerancia = 30) {
  const b = caja(poly), vistos = new Set(); let m = null; const [cx, cy] = centroide(poly);
  for (const v of c.viasEn([b[0] - tolerancia, b[1] - tolerancia, b[2] + tolerancia, b[3] + tolerancia])) {
    if (vistos.has(v.id) || v.c || !VIA[v.t].zonifica || v.lib) continue; const g = c.geo(v); if (g.ea || g.eb) continue;
    const mx = (g.a[0] + g.b[0]) / 2, my = (g.a[1] + g.b[1]) / 2; if (!dentro(mx, my, poly) && distBorde(mx, my, poly) > tolerancia) continue;
    const ch = cadena(c, v); ch.vias.forEach(w => vistos.add(w.id));
    const lado = (cx - ch.a[0]) * -ch.uy + (cy - ch.a[1]) * ch.ux; let L = 0; for (let s = 0; s <= ch.L; s += 16) { const x = ch.a[0] + ch.ux * s - ch.uy * 40 * Math.sign(lado), y = ch.a[1] + ch.uy * s + ch.ux * 40 * Math.sign(lado); if (dentro(x, y, poly)) L += 16; }
    const p = L * (VIA[v.t].ancho > 24 ? .85 : 1); if (L >= 120 && (!m || p > m.p)) m = { ch, p, lado };
  }
  if (!m) return null; const { ch, lado } = m;
  return lado >= 0 ? { ...ch, o: ch.a } : { ...ch, o: ch.b, ux: -ch.ux, uy: -ch.uy };
}

// Posiciones de travesías (us), calles (vs), desplazamiento por travesía (sh) y máscara de tramos
function patron(estilo, W, D, hb, hf, he, R, nEsp) {
  const us = [0], sh = [0], v0 = hb ? c8(hb + 96 + hf) : 0, vs = []; let mV = () => true, mH = () => true, tipoU = () => null, tipoV = () => null, lazos = false, pasos;
  const paso = (...l) => { pasos = l; while (us[us.length - 1] < W + 400) { us.push(us[us.length - 1] + R.de(l)); sh.push(0); } };
  let sep = 112, espina = false;
  if (estilo === 'reticula') paso(112); else if (estilo === 'plaza') { paso(112); espina = true; }
  else if (estilo === 'super') { paso(112); tipoU = m => m % 3 ? 'peatonal' : null; tipoV = k => (k + 1) % 3 ? 'peatonal' : null; }
  else if (estilo === 'alargada') { const B = R.de([192, 208, 224]); paso(B); espina = true; }
  else if (estilo === 'trabado') { const B = R.de([96, 112]); paso(B); const f = R.int(0, 1); mV = (m, k) => (m + k + f) % 2 === 0; }
  else if (estilo === 'ondulado') { sep = 120; let s = 0; const f = R.int(1, 2); for (let i = 1; us[us.length - 1] < W + 400; i++) { const q = Math.floor((i + f) / 2) % 4; const d = q === 0 ? 56 : q === 2 ? -56 : 0; s += d; us.push(us[us.length - 1] + 192); sh.push(s); } }
  else if (estilo === 'lazos') { const B = R.de([224, 256, 240]); paso(B); lazos = true; const f = R.int(0, 1); mV = (m, k) => k < 0 || k % 2 === 1 ? (m + f + (k > 0 ? (k >> 1) : 0)) % 2 === 0 || k < 0 : false; }
  else if (estilo === 'casco') { let q = 0; for (let i = 1; us[us.length - 1] < W + 400; i++) { const g = R(); if (g < .42) { q += R() < .5 ? 64 : -64; if (Math.abs(q) > 64) q = Math.sign(q) * 64; } us.push(us[us.length - 1] + (g < .42 && q !== sh[sh.length - 1] ? 120 : R.de([72, 80, 96]))); sh.push(q); } sep = [72, 80, 88, 96]; tipoU = m => m % 3 === 1 ? 'peatonal' : null; tipoV = k => k % 2 ? 'peatonal' : null; const h = R.int(0, 99); mV = (m, k) => k < 0 || (m * 7 + k * 13 + h) % 6 !== 0; }
  else if (estilo === 'poligono') { paso(272, 288, 304, 320); espina = true; }
  else if (estilo === 'campus') { paso(208, 224); sep = 240; }
  let v = v0 || 56; vs.push(v); while (v < D + 200) { const s = Array.isArray(sep) ? R.de(sep) : sep; v += c8(s - 16 + 2 * hf); vs.push(v); }
  let esp = -1; if (espina && he) { let n = 0; while (us[n + 1] <= W - 110) n++; esp = Math.round(n / 2); for (let m = 0; m < us.length; m++) us[m] += m > esp ? 2 * c8(he - hf) : m === esp ? c8(he - hf) : 0; if (us[0]) for (let m = us.length - 1; m >= 0; m--) us[m] -= us[0]; } // avenida central, perpendicular a la calle de apoyo
  return { us, vs, sh, mV, mH, tipoU, tipoV, lazos, esp };
}

export function calles(c, o) {
  const T = TIPOS[o.tipo], R = rng(o.seed), poly = o.poly, zid = o.zid, est = o.estilo;
  const permitida = t => !o.hito && o.hito !== 0 ? true : VIA[t].hito <= o.hito;
  const local = permitida(T.local) ? T.local : 'calle', hf = hwV(local), tEsp = T.espina && permitida(T.espina) && !o.sinEspina ? T.espina : null, he = tEsp ? hwV(tEsp) : 0;
  let base = o.base === undefined ? elegirBase(c, poly) : o.base; if (o.angulo != null) base = null;
  let O, ux, uy, hb = 0;
  if (base) { O = base.o; ux = base.ux; uy = base.uy; hb = hwV(base.t); }
  else { let m = 0; ux = 1; uy = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], l = dist(p, q); if (l > m) { m = l; ux = (q[0] - p[0]) / l; uy = (q[1] - p[1]) / l; } } if (o.angulo != null) { ux = Math.cos(o.angulo); uy = Math.sin(o.angulo); } O = poly[0]; }
  const vx = -uy, vy = ux; let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
  for (const p of poly) { const a = (p[0] - O[0]) * ux + (p[1] - O[1]) * uy, b = (p[0] - O[0]) * vx + (p[1] - O[1]) * vy; u0 = Math.min(u0, a); u1 = Math.max(u1, a); w0 = Math.min(w0, b); w1 = Math.max(w1, b); }
  if (!base) { O = [O[0] + ux * u0 + vx * w0, O[1] + uy * u0 + vy * w0]; u1 -= u0; u0 = 0; w1 -= w0; w0 = 0; }
  const W = u1 - u0, D = w1, pat = patron(est, W, D, hb, hf, he, R), M = o.margen ?? 60;
  // arranque de las travesías: centrado y compatible con los cruces que ya tiene la calle base
  const nb = base ? [...new Set(base.vias.flatMap(v => [v.a, v.b]))].map(i => c.nodos.get(i)).map(n => (n.x - O[0]) * ux + (n.y - O[1]) * uy) : [];
  let mejor = null; const pas = pat.us[2] - pat.us[1] || 112;
  for (let s = 0; s < pas; s += 8) {
    const ini = Math.ceil(u0 / 8) * 8 + s; let coste = 0, a = null, b = null;
    for (const u of pat.us) { const q = ini + u; if (q < u0 + M || q > u1 - M) continue; a ??= q; b = q; if (base && q > 0 && q < base.L) for (const n of nb) { const d = Math.abs(n - q); if (d < .5) coste -= 6; else if (d < 44) coste += 60; } }
    if (a != null) coste += Math.abs((a - u0) - (u1 - b)) / 40 + ((a - u0) > 190 ? 6 : 0); else coste = 1e6;
    if (!mejor || coste < mejor.c) mejor = { c: coste, ini };
  }
  const ini = mejor.ini, nm = pat.us.length, nk = pat.vs.length;
  const P = (m, k) => { const u = ini + pat.us[m], v = k < 0 ? 0 : pat.vs[k] + pat.sh[m]; return [O[0] + ux * u + vx * v, O[1] + uy * u + vy * v]; };
  // ---- comprobaciones de terreno y estorbos
  const enBase = new Set(base ? base.vias.map(v => v.id) : []), Bx = caja(poly), G = 40;
  const cerca = c.viasEn([Bx[0] - 90, Bx[1] - 90, Bx[2] + 90, Bx[3] + 90]).filter(v => { const g = c.geo(v); return Math.min(g.ea, g.eb) > -7; });
  const otros = [...c.zonas.values()].filter(z => z.id !== zid && z.pol && z.t !== 'red').map(z => z.pol).concat([...c.verdes.values()].filter(v => v.z !== zid).map(v => v.pol)).filter(q => { const k = caja(q); return k[0] < Bx[2] && k[2] > Bx[0] && k[1] < Bx[3] && k[3] > Bx[1]; });
  const libreP = (p, ex) => { if (otros.some(q => dentro(p[0], p[1], q))) return false; if (Math.abs(p[0]) > PURCH - 60 || Math.abs(p[1]) > PURCH - 60) return false; if (!dentro(p[0], p[1], poly) || distBorde(p[0], p[1], poly) < (o.margenBorde ?? M)) return false; for (const v of cerca) { if (ex && enBase.has(v.id)) continue; const q = c.geo(v).pts; for (let i = 1; i < q.length; i++) if (distSeg(p[0], p[1], q[i - 1][0], q[i - 1][1], q[i][0], q[i][1]).d < Math.max(M, hwV(v.t) + 40)) return false; } return true; };
  const suelo = (a, b, hw) => { const l = dist(a, b), n = Math.max(1, Math.ceil(l / 12)), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; for (let i = 0; i <= n; i++) { const x = a[0] + dx * l * i / n, y = a[1] + dy * l * i / n; if (c.terreno.h(x - dy * hw, y + dx * hw) < 1 || c.terreno.h(x + dy * hw, y - dx * hw) < 1) return false; if (c.terreno.pend(x, y, 14) > .2) return false; } return true; };
  const estorbo = (a, b, hw) => { const l = dist(a, b), r = rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2 - .5, hw), k = caja(esquinas(r)); return c.parcelasEn(k).some(p => p.z !== zid && solapan(r, c.rectDe(p))) || c.edificiosEn(k).some(p => solapan(r, c.rectDe(p))); };
  const okS = (a, b, hw) => suelo(a, b, hw) && !estorbo(a, b, hw) && !cerca.some(v => !enBase.has(v.id) && c.geo(v).pts.some((q, i, l) => i && corte(a, b, l[i - 1], q)));
  const viv = []; for (let m = 0; m < nm; m++) { viv.push([]); for (let k = 0; k < nk; k++) { const p = P(m, k); viv[m].push(libreP(p, k === 0)); } }
  const H = new Map(), Vv = new Map(), kk = (m, k) => m * 1000 + k + 1;
  const tH = k => (pat.tipoV(k) && T.local !== 'senda' && permitida(pat.tipoV(k)) ? pat.tipoV(k) : local), tV = m => (m === pat.esp && tEsp) || (pat.tipoU(m) && T.local !== 'senda' && permitida(pat.tipoU(m)) ? pat.tipoU(m) : local);
  for (let k = 0; k < nk; k++) for (let m = 0; m + 1 < nm; m++) if (viv[m][k] && viv[m + 1][k] && pat.mH(m, k) && okS(P(m, k), P(m + 1, k), hwV(tH(k)))) H.set(kk(m, k), 1);
  for (let m = 0; m < nm; m++) for (let k = 0; k + 1 < nk; k++) if (viv[m][k] && viv[m][k + 1] && pat.mV(m, k) && okS(P(m, k), P(m, k + 1), hwV(tV(m)))) Vv.set(kk(m, k), 1);
  const cadaBase = base && VIA[base.t].ancho >= 24 && pas < 150 ? 2 : 1; let nB = 0;
  if (base) for (const m of [...Array(nm).keys()].sort((a, b) => (b === pat.esp) - (a === pat.esp) || a - b)) { const u = ini + pat.us[m]; if (u < 30 || u > base.L - 30 || !viv[m][0]) continue; if (nb.some(n => Math.abs(n - u) > .5 && Math.abs(n - u) < 40)) continue; if (pat.lazos && m % 2 && nm > 4) continue; if (cadaBase > 1 && (pat.esp >= 0 ? Math.abs(m - pat.esp) % 2 : nB++ % 2) && nm > 3 && !nb.some(n => Math.abs(n - u) < .5)) continue; const a = P(m, -1), b = P(m, 0); if (okS([a[0] + vx * (hb + 1), a[1] + vy * (hb + 1)], b, hwV(tV(m)))) Vv.set(kk(m, -1), 1); }
  // ---- piezas grandes: se abren uniendo manzanas
  const piezas = [], quitaInt = (m0, m1, k0, k1) => { for (let m = m0; m <= m1; m++) for (let k = k0; k <= k1; k++) { if (m > m0 && m < m1 && k < k1) Vv.delete(kk(m, k)); if (k > k0 && k < k1 && m < m1) H.delete(kk(m, k)); } };
  const usada = new Set(), marcaP = (m0, m1, k0, k1) => { for (let m = m0; m < m1; m++) for (let k = k0; k < k1; k++) usada.add(kk(m, k)); };
  const huecoPieza = (w, d) => { const ops = []; for (let k0 = 0; k0 < nk - 1; k0++) for (let m0 = 0; m0 < nm - 1; m0++) { if (!H.has(kk(m0, k0)) && !Vv.has(kk(m0, k0))) continue;
      let m1 = m0 + 1; while (m1 < nm && pat.us[m1] - pat.us[m0] - 16 < w * 8) m1++; let k1 = k0 + 1; while (k1 < nk && pat.vs[k1] - pat.vs[k0] - hf - Math.max(hf, he) < d * 8) k1++; if (m1 >= nm || k1 >= nk) continue; if (pat.sh.slice(m0, m1 + 1).some(s => s !== pat.sh[m0])) continue;
      let ok = true; for (let m = m0; m <= m1 && ok; m++) for (let k = k0; k <= k1 && ok; k++) { if (!viv[m][k]) ok = false; if (m < m1 && k < k1 && usada.has(kk(m, k))) ok = false; }
      if (pat.esp > m0 && pat.esp < m1) ok = false; for (let m = m0; m < m1 && ok; m++) if (!H.has(kk(m, k0)) || (!pat.lazos && !H.has(kk(m, k1)))) ok = false; if (!ok) continue;
      ops.push({ m0, m1, k0, k1, p: (m1 - m0) * (k1 - k0) * 10 + Math.abs(k0 - 1) + R() * 3 }); } ops.sort((a, b) => a.p - b.p); return ops[0]; };
  const servicios = [...(o.servicios || [])].sort((a, b) => EDIF[b].w * EDIF[b].d - EDIF[a].w * EDIF[a].d), pend = [];
  for (const s of servicios) { const e = EDIF[s]; if (e.d <= 6 || e.orilla) { pend.push(s); continue; } const h = huecoPieza(e.w, e.d); if (!h) { pend.push(s); continue; } quitaInt(h.m0, h.m1, h.k0, h.k1); marcaP(h.m0, h.m1, h.k0, h.k1); piezas.push({ s, ...h }); }
  // ---- manzanas verdes
  const bl = []; for (let k = 0; k < nk - 1; k++) for (let m = 0; m < nm - 1; m++) if (!usada.has(kk(m, k)) && viv[m][k] && viv[m + 1][k] && viv[m][k + 1] && viv[m + 1][k + 1] && H.has(kk(m, k))) bl.push([m, k]);
  const verdes = []; let nv = T.verde >= 1 ? bl.length : Math.round(bl.length * T.verde * (o.verde ?? 1) + R() * .5); if ((est === 'plaza' && bl.length > 1) || (T.verde > .06 && T.verde < 1 && bl.length > 5)) nv = Math.max(1, nv);
  if (nv) { const cm = bl.reduce((s, b) => s + b[0], 0) / bl.length, ck = bl.reduce((s, b) => s + b[1], 0) / bl.length; const L = bl.map(b => ({ b, p: verdes.length === 0 && est === 'plaza' ? Math.hypot(b[0] - cm, b[1] - ck) : R() * 4 + Math.hypot(b[0] - cm, b[1] - ck) * .5 })).sort((a, b) => a.p - b.p);
    if (est === 'plaza' && L.length > 8) { const [m, k] = L[0].b; if (pat.esp !== m + 1 && !usada.has(kk(m + 1, k)) && viv[m + 2]?.[k] && viv[m + 2]?.[k + 1] && H.has(kk(m + 1, k))) { quitaInt(m, m + 2, k, k + 1); marcaP(m, m + 2, k, k + 1); verdes.push([m, m + 2, k, k + 1]); nv--; } }
    for (const { b: [m, k] } of L) { if (nv <= 0) break; if (usada.has(kk(m, k)) || (T.verde < 1 && verdes.some(v => Math.abs(v[0] - m) + Math.abs(v[2] - k) < 3))) continue; marcaP(m, m + 1, k, k + 1); verdes.push([m, m + 1, k, k + 1]); nv--; } }
  // ---- grafo provisional
  const ari = new Map(), gr = new Map(), add = (a, b, x) => { const k = a + '_' + b; ari.set(k, { a, b, ...x }); for (const q of [a, b]) { if (!gr.has(q)) gr.set(q, new Set()); gr.get(q).add(k); } return k; }, del = k => { const e = ari.get(k); ari.delete(k); for (const q of [e.a, e.b]) gr.get(q)?.delete(k); };
  const N = (m, k) => m + ',' + k, pos = new Map(); for (let m = 0; m < nm; m++) for (let k = -1; k < nk; k++) pos.set(N(m, k), P(m, k));
  for (const q of Vv.keys()) { const m = Math.floor((q) / 1000), k = q % 1000 - 1; add(N(m, k), N(m, k + 1), { t: tV(m), r: 'u', l: m }); }
  for (const q of H.keys()) { const m = Math.floor(q / 1000), k = q % 1000 - 1; add(N(m, k), N(m + 1, k), { t: tH(k), r: 'v', l: k }); }
  if (pat.lazos) for (let k = 0; k + 1 < nk; k += 2) for (const [dir] of [[1], [-1]]) { // remates curvos en media luna
    let e0 = null, e1 = null; for (let m = 0; m < nm; m++) { if (gr.get(N(m, k))?.size && (e0 == null || dir > 0)) { if (dir > 0 || e0 == null) e0 = m; } if (gr.get(N(m, k + 1))?.size && (e1 == null || dir > 0)) { if (dir > 0 || e1 == null) e1 = m; } }
    if (e0 == null || e0 !== e1) continue; const m = e0, A = P(m, k), B = P(m, k + 1), r = (pat.vs[k + 1] - pat.vs[k]) / 2, sx = ux * dir * r, sy = uy * dir * r, C1 = [A[0] + sx, A[1] + sy], C2 = [B[0] + sx, B[1] + sy], Mi = [(C1[0] + C2[0]) / 2, (C1[1] + C2[1]) / 2];
    if (ari.has(N(m, k) + '_' + N(m, k + 1)) || !dentro(...Mi, poly) || distBorde(...Mi, poly) < 30 || !okS(A, C1, hf) || !okS(C1, C2, hf) || !okS(C2, B, hf) || cerca.some(v => { const g = c.geo(v); return distSeg(Mi[0], Mi[1], ...g.a, ...g.b).d < hwV(v.t) + 24; })) continue;
    const id = 'L' + m + ',' + k; pos.set(id, Mi); add(N(m, k), id, { t: local, r: 'c', c: C1 }); add(id, N(m, k + 1), { t: local, r: 'c', c: C2 }); }
  // ---- enlaces de los extremos con las calles de alrededor
  const maxC = o.maxEnlace ?? 260, cands = [], ext = (o.maxEnlace ?? 0) > 260 ? c.viasEn([Bx[0] - maxC, Bx[1] - maxC, Bx[2] + maxC, Bx[3] + maxC]) : cerca.concat(c.viasEn([Bx[0] - 260, Bx[1] - 260, Bx[2] + 260, Bx[3] + 260]).filter(v => !cerca.includes(v)));
  for (const [id, set] of gr) { if (!set.size || id[0] === 'L') continue; const [m, k] = id.split(',').map(Number); if (k < 0) continue; const p = P(m, k);
    const tiene = d => d[0] ? ari.has(d[0] > 0 ? N(m, k) + '_' + N(m + 1, k) : N(m - 1, k) + '_' + N(m, k)) || [...set].some(q => ari.get(q).r === 'c' && ((ari.get(q).c[0] - p[0]) * ux + (ari.get(q).c[1] - p[1]) * uy) * d[0] > 1) : ari.has(d[1] > 0 ? N(m, k) + '_' + N(m, k + 1) : N(m, k - 1) + '_' + N(m, k));
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (tiene(d) || (d[1] < 0 && base) || (d[1] && pat.lazos && k % 2 === 0 && k > 0)) continue; if (d[1] < 0 && k > 0) continue;
      let dx = ux * d[0] + vx * d[1], dy = uy * d[0] + vy * d[1]; const q = [p[0] + dx * maxC, p[1] + dy * maxC]; let h = null;
      for (const v of ext) { if (!VIA[v.t].zonifica || v.t === 'senda') { const g = c.geo(v).pts; for (let i = 1; i < g.length; i++) { const x = corte(p, q, g[i - 1], g[i]); if (x && (!h || x.t < h.t)) h = { t: x.t, mal: true }; } continue; } const g = c.geo(v); for (let i = 1; i < g.pts.length; i++) { const x = corte(p, q, g.pts[i - 1], g.pts[i]); if (x && (!h || x.t < h.t)) h = { ...x, v, g, mal: !!v.c || Math.max(Math.abs(g.ea), Math.abs(g.eb)) > .5 }; } }
      if (!h || h.mal) continue; const s = dist(h.g.a, [h.x, h.y]), sen = Math.abs(dx * h.g.uy - dy * h.g.ux); if (sen < .62) continue;
      // cruce en múltiplo de 8 desde el inicio de la vía; se prueba el punto que mejor cuadra
      let mj = null; for (let e = Math.round(s / 8) - 3; e <= Math.round(s / 8) + 3; e++) { const S = e * 8; if (S < 40 || S > h.g.L - 40) { if (!(S > -4 && S < 4) && !(Math.abs(S - h.g.L) < 4)) continue; if (c.grado(S < 4 ? h.v.a : h.v.b) > 3) continue; } const X = [h.g.a[0] + h.g.ux * S, h.g.a[1] + h.g.uy * S], L = dist(p, X), ax = (X[0] - p[0]) / L, ay = (X[1] - p[1]) / L, desv = Math.abs(ax * dy - ay * dx), sn = Math.abs(ax * h.g.uy - ay * h.g.ux); if (sn < .55 || desv > .3) continue; const res = Math.abs(L / 8 - Math.round(L / 8)) * 8, exacto = desv < .002 && res < .1; if (S < 4 || S > h.g.L - 4) { const nd = S < 4 ? h.v.a : h.v.b, N0 = c.nodos.get(nd); if ([...c.ady.get(nd)].some(i => { const g = c.geo(c.vias.get(i)), q = c.vias.get(i).a === nd ? g.pts[1] : g.pts[g.pts.length - 2], l = Math.hypot(q[0] - N0.x, q[1] - N0.y); return ((q[0] - N0.x) * -ax + (q[1] - N0.y) * -ay) / l > .8; })) continue; } const cst = (exacto ? -3 : 0) + desv * 10 + (1 - sn) * 4 + Math.abs(S - s) / 30; if (!mj || cst < mj.cst) mj = { X, L, S, cst, exacto, sn }; }
      if (!mj || mj.L < 30) continue; const X2 = [mj.X[0] - (mj.X[0] - p[0]) / mj.L * (h.g.hw + 1), mj.X[1] - (mj.X[1] - p[1]) / mj.L * (h.g.hw + 1)]; if (!okS(p, X2, hf)) continue;
      const tp = d[0] ? tH(k) : tV(m); cands.push({ id, X: mj.X, v: h.v, t: tp === 'peatonal' ? local : tp, lib: !mj.exacto, r: d[0] ? 'v' : 'u', l: d[0] ? k : m, p: mj.cst - (m === pat.esp && d[1] ? 8 : 0) + mj.L / 120 + R() * .6, anc: VIA[h.v.t].ancho }); } }
  cands.sort((a, b) => a.p - b.p); const puestos = []; const sepMin = a => (o.sepEnlace ?? (a >= 32 ? 200 : a >= 24 ? 150 : 100));
  const nudos = []; for (const v of ext) for (const n of [v.a, v.b]) nudos.push(c.nodos.get(n));
  for (const q of cands) { if (puestos.some(e => dist(e, q.X) < sepMin(q.anc))) continue; if (nudos.some(n => { const d = Math.hypot(n.x - q.X[0], n.y - q.X[1]); return d > .6 && d < 40; })) continue; if (puestos.length >= (o.maxEnlaces ?? 99)) break; const p0 = pos.get(q.id); if ([...ari.values()].some(e => { if (e.a === q.id || e.b === q.id) return false; const a = pos.get(e.a), b = pos.get(e.b); return corte(p0, q.X, a, b) || distSeg(...a, ...p0, ...q.X).d < 30 || distSeg(...b, ...p0, ...q.X).d < 30 || (e.enl && distSeg(...q.X, ...a, ...b).d < 40); })) continue; const id = 'E' + puestos.length; pos.set(id, q.X); add(q.id, id, { t: q.t, r: q.r, l: q.l, lib: q.lib, enl: 1 }); puestos.push(q.X); }
  // ---- poda de calles sin salida y de piezas sueltas
  const fijo = id => id[0] === 'E' || id.endsWith(',-1');
  for (let cam = true; cam;) { cam = false; for (const [id, s] of gr) if (s.size === 1 && !fijo(id)) { del([...s][0]); cam = true; } }
  const vis = new Set(), pila = [...gr.keys()].filter(i => fijo(i) && gr.get(i).size); while (pila.length) { const i = pila.pop(); if (vis.has(i)) continue; vis.add(i); for (const k of gr.get(i)) { const e = ari.get(k); pila.push(e.a, e.b); } }
  for (const [k, e] of [...ari]) if (!vis.has(e.a)) del(k);
  if (!ari.size) return null;
  // ---- al plano: travesías, calles, remates y enlaces, en el orden en que se construirán
  const orden = { u: 0, v: 1, c: 2 }, L = [...ari.values()].sort((a, b) => (a.enl || 0) - (b.enl || 0) || orden[a.r] - orden[b.r] || (a.l ?? 0) - (b.l ?? 0));
  const nom = new Map(), propias = [], NR = rng(o.seed + 5), nodo = id => { const p = pos.get(id); return fijo(id) ? c.nodoSobre(p[0], p[1], .7) : c.nodo(p[0], p[1]); };
  leeNombres(c); for (const e of L) { const A = nodo(e.a), B = nodo(e.b), kn = e.r + (e.l ?? 'x' + propias.length); if (!nom.has(kn)) nom.set(kn, nombreCalle(NR, e.t, e.r === 'c')); const v = c.via(A.id, B.id, e.t, { z: zid, n: nom.get(kn), lib: e.lib, c: e.c, ar: T.verde > .1 && R() < .4 ? 1 : 0 }); if (v) propias.push({ id: v.id, r: e.r, l: e.l }); }
  for (const e of new Set([...ari.values()].flatMap(e => [e.a, e.b]))) { const p = pos.get(e), n = c.nodoEn(p[0], p[1], .7); if (n) c.fusiona(n.id); } // sin nudos sobrantes en medio de una recta
  const cl = (m, k) => [m, k]; const ctx = { o, T, R, O, ux, uy, vx, vy, ini, pat, P, base, piezas, verdes, pend, hf, W, D, manzanas: bl.length, rolE: pat.esp };
  ctx.loc = (x, y) => { const u = (x - O[0]) * ux + (y - O[1]) * uy - ini, v = (x - O[0]) * vx + (y - O[1]) * vy; let m = -1, k = -1; while (m + 1 < nm && pat.us[m + 1] < u) m++; while (k + 1 < nk && pat.vs[k + 1] + (pat.sh[Math.max(m, 0)] || 0) < v) k++; return cl(m, k); };
  return ctx;
}

// ---------- edificios de servicio
export function cabe(c, r, { zid, poly, orilla, sobre = false, ex = null } = {}) {
  const e = esquinas(r), k = caja(e); if (c._veto && c._veto(r)) return false; // pasillos reservados para avenidas futuras
  for (const p of e) { if (Math.abs(p[0]) > PURCH || Math.abs(p[1]) > PURCH) return false; if (poly && !dentro(p[0], p[1], poly)) return false; }
  for (const v of c.viasEn(k)) { const g = c.geo(v); if (Math.min(g.ea, g.eb) < -7) continue; for (let i = 1; i < g.pts.length; i++) { const a = g.pts[i - 1], b = g.pts[i], l = dist(a, b); if (l > .01 && solapan(r, rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2, g.hw), .3)) return false; } }
  { const N = c.verdes.size + '|' + c.fases.size; if (c._ar?.k !== N) c._ar = { k: N, l: [...c.verdes.values()].filter(v => AREAS[v.t]) }; for (const v of c._ar.l) if (c.verdes.has(v.id) && (dentro(r.x, r.y, v.pol) || e.some(p => dentro(...p, v.pol)))) return false; } // las áreas de trabajo no se pisan
  if (c.edificiosEn(k).some(b => b.id !== ex && solapan(r, c.rectDe(b)))) return false;
  if (!sobre && c.parcelasEn(k).some(p => solapan(r, c.rectDe(p)))) return false;
  if (sobre && c.parcelasEn(k).some(p => p.z !== zid && zid != null && c.zonas.get(p.z)?.de !== zid && solapan(r, c.rectDe(p)))) return false;
  if (orilla) { const v = [-r.uy, r.ux]; let f = 0, t = 0; for (const s of [-1, 1]) { const h = c.terreno.h(r.x + v[0] * s * r.hv, r.y + v[1] * s * r.hv); if (h < .6) f++; else t++; } if (f !== 1) return false; }
  else { const n = Math.ceil(r.hu / 14), m = Math.ceil(r.hv / 14); let lo = 1e9, hi = -1e9; for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) { const a = r.hu * i / n, b = r.hv * j / m, h = c.terreno.h(r.x + r.ux * a - r.uy * b, r.y + r.uy * a + r.ux * b); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (lo < 1 || hi - lo > 4 + .06 * (r.hu + r.hv)) return false; }
  return true;
}
export function coloca(c, bid, vias, op = {}) { // busca sitio en el frente de una lista de vías
  const e = EDIF[bid]; let m = null;
  for (const v of vias) { const g = c.geo(v); if (!g.recta || !VIA[v.t].zonifica && !op.cualquiera || v.t === 'senda' || g.ea || g.eb || g.n < Math.min(e.w, 3) || v.lib) continue;
    for (const s of [1, -1]) for (let k = 0; k + e.w <= g.n; k += Math.max(1, Math.floor(op.paso || 1))) { const q = { b: bid, e: v.id, s, k }, r = c.rectDe(q); const p = op.punt ? op.punt(r, v, s, k) : 0; if (p == null || (m && p >= m.p)) continue; if (!cabe(c, r, { ...op, orilla: e.orilla })) continue; m = { q, p }; } }
  if (!m) return null; if (op.sobre) { const r = c.rectDe(m.q); for (const p of c.parcelasEn(caja(esquinas(r)))) if (solapan(r, c.rectDe(p))) c.quita('parcelas', p.id); }
  return c.pon('edificios', { id: c.id(), ...m.q, z: op.zid ?? 0, r: 0 });
}

export function edificar(c, ctx) {
  const { o, T, R, P, pat } = ctx, zid = o.zid, poly = o.poly, B = caja(poly), sinSitio = [];
  const vias = () => c.viasEn(B).filter(v => { const g = c.geo(v), x = (g.a[0] + g.b[0]) / 2, y = (g.a[1] + g.b[1]) / 2; return v.z === zid || (VIA[v.t].zonifica && (dentro(x, y, poly) || distBorde(x, y, poly) < 30)); });
  const propias = () => vias().filter(v => v.z === zid);
  const enBloque = (m0, m1, k0, k1) => { const a = P(m0, k0), b = P(m1, k0), d = P(m1, k1), e = P(m0, k1); return [a, b, d, e]; };
  for (const p of ctx.piezas) { const pol = enBloque(p.m0, p.m1, p.k0, p.k1), cen = centroide(pol); const q = coloca(c, p.s, vias(), { zid, poly: pol, punt: r => Math.hypot(r.x - cen[0], r.y - cen[1]) }) || coloca(c, p.s, vias(), { zid, poly, punt: r => Math.hypot(r.x - cen[0], r.y - cen[1]) }); if (!q) sinSitio.push(p.s); else p.ok = pol; }
  const [cx, cy] = centroide(poly);
  for (const s of ctx.pend) { const e = EDIF[s]; const q = coloca(c, s, e.orilla ? vias() : propias(), { zid, poly: e.orilla ? null : poly, punt: r => Math.hypot(r.x - cx, r.y - cy) * (.6 + R() * .5) }) || coloca(c, s, vias(), { zid, poly: e.orilla ? null : poly, punt: r => Math.hypot(r.x - cx, r.y - cy) }); if (!q) sinSitio.push(s); }
  // manzanas verdes: edificios de parque, sendas y arbolado
  for (const [m0, m1, k0, k1] of ctx.verdes) { const pol = enBloque(m0, m1, k0, k1), l = [...T.parques].filter(b => o.hito == null || EDIF[b].hito <= o.hito).sort((a, b) => R() - .5); let n = 0; const cen = centroide(pol);
    if (T.verde >= 1 || (m1 - m0) * (k1 - k0) >= 1) for (const [a, b] of [[P(m0, k0), P(m1, k0)], [P(m0, k1), P(m1, k1)]].slice(0, 1)) { const L = dist(a, b), s = Math.round(L / 16) * 8, x = [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L], a2 = P(m0, k1), y = [a2[0] + (b[0] - a[0]) * s / L, a2[1] + (b[1] - a[1]) * s / L]; const cor = () => { const l = dist(x, y), r = rect((x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (y[0] - x[0]) / l, (y[1] - x[1]) / l, l / 2 - 1, 4); return c.edificiosEn(caja(esquinas(r))).some(e => solapan(r, c.rectDe(e))); }; if (T.local !== 'senda' && L >= 150 && !cor() && c.viaCerca(...x, 1) && c.viaCerca(...y, 1)) { const pr = c.recta(x, y, 'senda', { z: zid, n: 'Senda', lib: Math.abs(dist(x, y) / 8 - Math.round(dist(x, y) / 8)) > .02 ? 1 : 0 }); } }
    for (const b of l) { if (n >= (T.verde >= 1 ? 2 : 3)) break; const q = coloca(c, b, vias().filter(v => v.t !== 'senda'), { zid, poly: pol, punt: r => Math.hypot(r.x - cen[0], r.y - cen[1]) + R() * 20 }); if (q) n++; }
    c.pon('verdes', { id: c.id(), pol: encoge(pol, 9), t: 'parque', z: zid }); }
  for (const pol of ctx.verdesPol || []) { const cen = centroide(pol), l = [...T.parques].filter(b => o.hito == null || EDIF[b].hito <= o.hito).sort(() => R() - .5); let n = 0; for (const b of l) { if (n >= 3) break; if (coloca(c, b, vias().filter(v => v.t !== 'senda'), { zid, poly: pol, punt: r => Math.hypot(r.x - cen[0], r.y - cen[1]) + R() * 20 })) n++; } c.pon('verdes', { id: c.id(), pol: encoge(pol, 9), t: 'parque', z: zid }); }
  ctx.sinSitio = sinSitio;
}
export function encoge(pol, d) { const s = Math.sign(areaPol(pol)), n = pol.length, r = []; for (let i = 0; i < n; i++) { const a = pol[(i + n - 1) % n], b = pol[i], e = pol[(i + 1) % n], l1 = dist(a, b), l2 = dist(b, e), x1 = (b[0] - a[0]) / l1, y1 = (b[1] - a[1]) / l1, x2 = (e[0] - b[0]) / l2, y2 = (e[1] - b[1]) / l2, k = x1 * y2 - y1 * x2; const p = [b[0] - y1 * d * s, b[1] + x1 * d * s], q = [b[0] - y2 * d * s, b[1] + x2 * d * s]; if (Math.abs(k) < 1e-3) { r.push(p); continue; } const t = ((q[0] - p[0]) * y2 - (q[1] - p[1]) * x2) / k; r.push([Math.round((p[0] + x1 * t) * 10) / 10, Math.round((p[1] + y1 * t) * 10) / 10]); } return r; }

export function parcelar(c, ctx) {
  const { o, T, R } = ctx, zid = o.zid, poly = o.poly, B = caja(poly), reg = new Celdas(c, B), okZ = z => z && (o.hito == null || ZONA[z].hito <= o.hito);
  const sustituto = { oa: 'ob', ob: 'cb', rh: 'rm', rx: 'rm', rm: 'ra', ra: 'rb', rr: 'rm', ca: 'cb' }, baja = z => { while (z && !okZ(z)) z = sustituto[z]; return z; };
  reg.marca(); const toca = q => { const k = caja(q); return k[0] < B[2] && k[2] > B[0] && k[1] < B[3] && k[3] > B[1]; }, verdes = [...c.verdes.values()].map(v => v.pol).concat([...c.zonas.values()].filter(z => z.id !== zid && z.pol && z.t !== 'red' && !(ctx.de && (z.id === ctx.de || z.de === ctx.de))).map(z => z.pol)).concat(o.veda || []).filter(toca), rapida = c.viasEn([B[0] - 110, B[1] - 110, B[2] + 110, B[3] + 110]).filter(v => /^autop|^carretera/.test(v.t) && !/^(Ramal del mapa|Carretera de entrada|Camino)/.test(v.n)), cercaR = (x, y) => rapida.some(v => { const p = c.geo(v).pts; for (let i = 1; i < p.length; i++) if (distSeg(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]).d < 105) return true; return false; }), memo = new Map(); let n = 0;
  const vs = [...reg.vs.values()].map(q => q.v).filter(v => !v.lib).sort((a, b) => (a.z === zid || a.z === ctx.de) - (b.z === zid || b.z === ctx.de) || a.o - b.o);
  const filas = vs.filter(v => { const g = c.geo(v); return (v.z !== zid && v.z !== ctx.de) || Math.abs(g.ux * ctx.ux + g.uy * ctx.uy) > .8; }), col = vs.filter(v => !filas.includes(v));
  for (const v of [...filas, ...col]) { const g = c.geo(v), q = reg.vs.get(v.id), ajena = v.z !== zid && v.z !== ctx.de;
    for (const s of [1, -1]) {
      const D = []; for (let k = 0; k < q.n; k++) { let f = reg.libre(v.id, s, k); for (let j = 0; j < f; j++) { const i = reg.i(v.id, s, k, j), x = reg.X[i], y = reg.Y[i]; if (!dentro(x, y, poly) || verdes.some(p => dentro(x, y, p))) { f = j; break; } } D.push(f); }
      let k = 0; while (k < q.n) {
        if (D[k] < 2) { k++; continue; } const i = reg.i(v.id, s, k, 0), [bm, bk] = ctx.loc(reg.X[reg.i(v.id, s, k, Math.min(3, D[k] - 1))], reg.Y[reg.i(v.id, s, k, Math.min(3, D[k] - 1))]);
        let z; if (ajena) { const cl = v.t.replace('media_div', 'media'); const FR = o.frente || T.frente; z = cl in FR ? FR[cl] : FR.def; if (z && typeof z === 'object') { const kf = 'f' + v.n + s; if (!memo.has(kf)) memo.set(kf, R.peso(z)); z = memo.get(kf); } } else if (ctx.pat.esp >= 0 && v.t === T.espina) z = T.esp; else { const kb = (bm >> 1) + ',' + (bk >> 1); if (!memo.has(kb)) memo.set(kb, R.peso(o.mez || T.mez)); z = memo.get(kb); }
        z = baja(z); if (z && ZONA[z].personas_hogar && rapida.length && cercaR(reg.X[i], reg.Y[i])) z = baja('ob'); if (!z) { k++; continue; } const Z = ZONA[z], dm = Math.max(Z.d[0], 3); if (D[k] < dm) { k++; continue; }
        let run = 0; while (k + run < q.n && D[k + run] >= dm) run++; let w = Number(R.peso(ANCHOS[z])); if (w > run) w = run; const res = run - w; if (res > 0 && res < Z.w[0]) w = run <= Z.w[1] ? run : Math.max(Z.w[0], w - (Z.w[0] - res)); if (w < Z.w[0]) { k += Math.max(1, run); continue; }
        const dd = () => { let m = 9; for (let j = 0; j < w; j++) m = Math.min(m, D[k + j]); return m; }; let d = dd(); while (w > Z.w[0] && d < D[k] - 1 && res !== 0) { w--; d = dd(); } d = Math.min(d, Z.d[1]); if (d < Z.d[0]) { k++; continue; }
        const p = { id: c.id(), e: v.id, s, k, w, d, t: z, z: zid }; c.pon('parcelas', p); reg.ocupa(p, p); n++; k += w; } } }
  return n;
}
// Zona completa: devuelve la ficha o null si no cabe nada
export function crearZona(c, o) {
  const z = o.zid ?? c.id(); o = { ...o, zid: z }; c.pon('zonas', { id: z, n: o.nombre || TIPOS[o.tipo].es, t: o.tipo, est: o.estilo, pol: o.poly.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]), seed: o.seed, orden: o.numero ?? (Math.max(0, ...[...c.zonas.values()].map(q => q.orden || 0)) + 1) });
  const ctx = (o.estilo === 'organico' || o.org ? callesOrg : calles)(c, o); if (!ctx) { c.quita('zonas', z); return null; }
  edificar(c, ctx); parcelar(c, ctx); return { zid: z, ctx };
}
