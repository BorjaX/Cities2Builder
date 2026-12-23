// Dibuja el plano en cualquier lienzo: teselas del mapa, minimapa, PNG de exportación e impresión.
import { AREAS } from '../core/extractor.js'; import { N, PASO, MEDIO, LADO, fbm } from '../core/terreno.js';
import { VIA, ZONA, EDIF } from '../core/datos.js';
import { esquinas, rng, dentro, caja, clamp, lerp } from '../core/geo.js';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join(''); };
export const CAT = { singular: ['#9a4f9c', 'Edificios singulares'], extractor: ['#8a7a2f', 'Industria especializada'], edu: ['#c2553d', 'Educación'], salud: ['#d0436b', 'Sanidad'], funeraria: ['#7b6d8d', 'Funeraria'], bomberos: ['#d9541e', 'Bomberos'], policia: ['#2f5f9e', 'Policía'], admin: ['#8a6a3a', 'Administración'], basura: ['#7d7440', 'Basura'], luz: ['#c99400', 'Electricidad'], agua: ['#1f86a8', 'Agua'], correo: ['#a8742a', 'Correo'], internet: ['#5a6fb0', 'Internet'], ocio: ['#4e8f43', 'Parques y ocio'], transporte: ['#4a5560', 'Transporte'], vias: ['#6b6b6b', 'Vías'] };
const PZ = {}; const tono = t => PZ[t] ||= { parc: mix(ZONA[t].color, '#ffffff', .56), lejos: mix(ZONA[t].color, '#ffffff', .16), edif: mix(ZONA[t].color, '#22303a', .16), borde: mix(ZONA[t].color, '#22303a', .42), techo: mix(ZONA[t].color, '#ffffff', .02), gris: mix(mix(ZONA[t].color, '#dcdcd4', .82), '#ffffff', .25) };
const ORD = { senda: 0, grava: 1, callejon: 1, peatonal: 2, calle: 3, calle_1: 3, asim_3: 3, aparca: 3, media: 4, media_div: 4, grande: 5, bulevar: 6, ocho: 6, carretera: 7, ramal: 8, autop_2: 9, autop_3: 9, via: 10 };
export const COLV = { senda: ['#e9dcc0', '#c9b88f'], grava: ['#e2d6bd', '#a89a78'], callejon: ['#f7f5ef', '#b0aca0'], peatonal: ['#f3e3cf', '#c3a988'], calle: ['#ffffff', '#b3b0a6'], calle_1: ['#ffffff', '#b3b0a6'], asim_3: ['#ffffff', '#a8a498'], aparca: ['#ffffff', '#a8a498'], media: ['#fff6dc', '#a59a7c'], media_div: ['#fff6dc', '#a59a7c'], grande: ['#ffe9ad', '#a18743'], bulevar: ['#ffdf8c', '#97772b'], ocho: ['#ffd36b', '#97772b'], carretera: ['#f7b98a', '#a85f2e'], ramal: ['#f2a071', '#9d4c22'], autop_2: ['#ec8a55', '#8f3f18'], autop_3: ['#ec8a55', '#8f3f18'], via: ['#55585c', '#55585c'] };

export class Pintor {
  constructor(c) { this.c = c; this.prepara(); this.huellas = new Map(); }
  prepara() { this.relieve(); this.agua(); this.curvas = new Map(); }
  relieve() { // imagen base de tierra y de fondo marino
    const T = this.c.terreno, A = T.a, n = N, mk = () => { const k = document.createElement('canvas'); k.width = k.height = n; return k; }, t = mk(), m = mk(), tc = t.getContext('2d'), mc = m.getContext('2d'), ti = tc.createImageData(n, n), mi = mc.createImageData(n, n), f = fbm(91, 4), g = fbm(17, 3);
    const rampa = [[0, [240, 236, 218]], [8, [238, 239, 224]], [30, [230, 236, 214]], [90, [218, 226, 196]], [170, [214, 212, 184]], [280, [226, 220, 204]]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, h = A[k], o = ((n - 1 - j) * n + i) * 4; const dx = (A[j * n + Math.min(n - 1, i + 1)] - A[j * n + Math.max(0, i - 1)]) / (2 * PASO), dy = (A[Math.min(n - 1, j + 1) * n + i] - A[Math.max(0, j - 1) * n + i]) / (2 * PASO), luz = clamp((-dx * .62 + dy * .62) * 1.9, -.34, .3);
      let q = 0; while (q < rampa.length - 2 && h > rampa[q + 1][0]) q++; const a = rampa[q], b = rampa[q + 1], w = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); const x = -MEDIO + i * PASO, y = -MEDIO + j * PASO, bosque = clamp((f(x / 900 + 40, y / 900 + 9) - .5 + Math.min(h, 160) / 900) * 9, 0, 1) * clamp((h - 5) / 9, 0, 1), campo = g(Math.floor((x + y * .35) / 170) * 1.7, Math.floor((y - x * .35) / 230) * 1.7);
      for (let e = 0; e < 3; e++) { let v = lerp(a[1][e], b[1][e], w); v = lerp(v, [203, 217, 184][e], bosque * .85); if (bosque < .3) v += (campo - .5) * [16, 12, 26][e]; ti.data[o + e] = clamp(v * (1 + luz * .62), 0, 255); } ti.data[o + 3] = 255;
      const p = clamp(-h / 34, 0, 1), pq = Math.floor(p * 6) / 6 * .7 + p * .3; for (let e = 0; e < 3; e++) mi.data[o + e] = lerp([190, 217, 228][e], [134, 176, 202][e], pq); mi.data[o + 3] = 255; }
    tc.putImageData(ti, 0, 0); mc.putImageData(mi, 0, 0); this.tierra = t; this.mar = m;
  }
  marcha(nivel, f) { // cuadrados en marcha; f(celdas de contorno)
    const A = this.c.terreno.a, n = N; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i, v = [A[k] - nivel, A[k + 1] - nivel, A[k + n + 1] - nivel, A[k + n] - nivel]; f(i, j, v); } }
  agua() {
    const G = 8, lado = LADO / G, cel = (N - 1) / G; this.G = G; this.pa = []; this.pc = []; for (let i = 0; i < G * G; i++) { this.pa.push(new Path2D()); this.pc.push(new Path2D()); }
    let run = null; const cierra = () => { if (!run) return; const x = -MEDIO + run.i * PASO, y = -MEDIO + run.j * PASO; this.pa[run.g].rect(x - .3, y - .3, (run.n) * PASO + .6, PASO + .6); run = null; };
    this.marcha(.4, (i, j, v) => { const g = Math.min(G - 1, (j / cel) | 0) * G + Math.min(G - 1, (i / cel) | 0); const m = (v[0] < 0) + (v[1] < 0) + (v[2] < 0) + (v[3] < 0); if (m === 4) { if (run && run.j === j && run.g === g && run.i + run.n === i) run.n++; else { cierra(); run = { i, j, n: 1, g }; } return; } cierra(); if (!m) return;
      const X = -MEDIO + i * PASO, Y = -MEDIO + j * PASO, P = [[X, Y], [X + PASO, Y], [X + PASO, Y + PASO], [X, Y + PASO]], pol = [], co = []; for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4], p = P[e], q = P[(e + 1) % 4]; if (a < 0) pol.push(p); if ((a < 0) !== (b < 0)) { const t = a / (a - b), x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; pol.push(x); co.push(x); } }
      const pa = this.pa[g]; pol.forEach((p, e) => e ? pa.lineTo(...p) : pa.moveTo(...p)); pa.closePath(); if (co.length >= 2) { this.pc[g].moveTo(...co[0]); this.pc[g].lineTo(...co[1]); if (co.length === 4) { this.pc[g].moveTo(...co[2]); this.pc[g].lineTo(...co[3]); } } }); cierra();
  }
  nivel(paso) { // curvas de nivel por bloques
    if (this.curvas.has(paso)) return this.curvas.get(paso); const G = this.G, cel = (N - 1) / G, A = this.c.terreno.a, n = N, ps = []; for (let i = 0; i < G * G; i++) ps.push(new Path2D());
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i, a = A[k], b = A[k + 1], c = A[k + n + 1], d = A[k + n], lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d); if (hi < 2) continue; for (let z = Math.max(paso, Math.ceil(lo / paso) * paso); z < hi; z += paso) { const v = [a - z, b - z, c - z, d - z], X = -MEDIO + i * PASO, Y = -MEDIO + j * PASO, P = [[X, Y], [X + PASO, Y], [X + PASO, Y + PASO], [X, Y + PASO]], co = []; for (let e = 0; e < 4; e++) { const p = v[e], q = v[(e + 1) % 4]; if ((p < 0) !== (q < 0)) { const t = p / (p - q), s = P[e], r = P[(e + 1) % 4]; co.push([s[0] + (r[0] - s[0]) * t, s[1] + (r[1] - s[1]) * t]); } } const g = ps[Math.min(G - 1, (j / cel) | 0) * G + Math.min(G - 1, (i / cel) | 0)]; for (let e = 0; e + 1 < co.length; e += 2) { g.moveTo(...co[e]); g.lineTo(...co[e + 1]); } } }
    this.curvas.set(paso, ps); return ps;
  }
  bloques(b, f) { const G = this.G, L = LADO / G; for (let j = clamp(Math.floor((b[1] + MEDIO) / L), 0, G - 1); j <= clamp(Math.floor((b[3] + MEDIO) / L), 0, G - 1); j++) for (let i = clamp(Math.floor((b[0] + MEDIO) / L), 0, G - 1); i <= clamp(Math.floor((b[2] + MEDIO) / L), 0, G - 1); i++) f(j * G + i); }
  huella(p) { // planta esquemática del edificio, en metros locales (u a lo largo de la calle, v hacia el fondo)
    let h = this.huellas.get(p.id); if (h && h.k === p.t + p.w + p.d) return h.r; const R = rng(p.id * 7919 + p.w * 31 + p.d), W = p.w * 8, D = p.d * 8, r = [], q = (a, b, c, d) => r.push([a, b, c, d]); const t = p.t;
    if (t === 'rb') { const w = clamp(W * (.42 + R() * .2), 8, 15), d = clamp(D * .28, 8, 12), a = 3 + R() * (W - w - 5), b = 5 + R() * 3; q(a, b, w, d); if (R() < .6) q(R() < .5 ? a : a + w - 5, b + d, 5, 4); if (R() < .3 && D > 36) q(W - 7, D - 8, 4.5, 5); }
    else if (t === 'ra') { q(.4, 4, W - .8, 11); if (R() < .4) q(1.2, D - 5, 3, 3.5); }
    else if (t === 'in') { const m = R(); if (m < .5) { q(3, 5, W - 6, D - 11); } else { q(3, 5, W * .62, D - 10); q(W * .62 + 6, 7, W * .38 - 10, D * .45); } }
    else if (t === 'cb') { q(1.5, 3, W - 3, clamp(D * .55, 12, 26)); }
    else if (t === 'ca') { q(1, 1.5, W - 2, D - 5); }
    else if (t === 'oa') { const w = Math.min(W - 6, 30), d = Math.min(D - 8, 30); q(1.5, 2, W - 3, D - 6); r.torre = [(W - w) / 2, (D - d) / 2 - 1, w, d]; }
    else if (t === 'rh') { const w = Math.min(W - 8, 26); if (W > 38) { q(2, 3, 15, D - 8); q(W - 17, 3, 15, D - 8); q(17, 3, W - 34, 13); } else q((W - w) / 2, 4, w, Math.min(D - 9, 30)); }
    else if (t === 'ob') { if (W > 30 && R() < .6) { q(2, 3, W - 4, 13); q(2, 16, 13, D - 24); } else q(2.5, 3, W - 5, Math.min(D - 8, 22)); }
    else if (t === 'rr') { q(2, 3, W - 4, 13); if (D > 38) q(2, D - 17, W - 4, 12); }
    else { if (D > 34 && W > 22) { q(.8, 2, W - 1.6, 13); q(R() < .5 ? .8 : W - 13.8, 15, 13, D - 21); } else q(.8, 2, W - 1.6, Math.min(D - 7, 15)); }
    this.huellas.set(p.id, { k: p.t + p.w + p.d, r }); return r;
  }
  pinta(x, b, s, o = {}) { // b = caja del mundo, s = píxeles por metro
    const c = this.c, vista = o.vista || 'plano', gris = !['plano', 'zonas'].includes(vista), esq = (l) => { x.moveTo(...l[0]); for (let i = 1; i < l.length; i++) x.lineTo(...l[i]); x.closePath(); };
    x.save(); x.setTransform(s, 0, 0, -s, -b[0] * s, b[3] * s); x.lineJoin = 'round'; const m = 60, B = [b[0] - m, b[1] - m, b[2] + m, b[3] + m], px = 1 / s;
    if (!o.transparente && o.capa !== 'ciudad') {
      x.imageSmoothingEnabled = true; x.save(); x.scale(1, -1); x.drawImage(this.tierra, -MEDIO - PASO / 2, -MEDIO - PASO / 2, LADO + PASO, LADO + PASO); x.restore();
      if (s > .05 && o.curvas !== false) { const paso = s > .5 ? 5 : s > .14 ? 10 : 20, ps = this.nivel(paso); x.strokeStyle = 'rgba(122,110,78,.30)'; x.lineWidth = .8 * px; this.bloques(b, g => x.stroke(ps[g])); }
      this.bloques(b, g => { x.save(); x.clip(this.pa[g]); x.scale(1, -1); x.drawImage(this.mar, -MEDIO - PASO / 2, -MEDIO - PASO / 2, LADO + PASO, LADO + PASO); x.restore(); }); x.strokeStyle = '#7ba6bb'; x.lineWidth = Math.max(1.2 * px, .8); this.bloques(b, g => x.stroke(this.pc[g]));
      if (b[0] < -MEDIO || b[1] < -MEDIO || b[2] > MEDIO || b[3] > MEDIO) { x.fillStyle = '#dfe1da'; for (const r of [[b[0], b[1], -MEDIO - b[0], b[3] - b[1]], [MEDIO, b[1], b[2] - MEDIO, b[3] - b[1]], [b[0], b[1], b[2] - b[0], -MEDIO - b[1]], [b[0], MEDIO, b[2] - b[0], b[3] - MEDIO]]) if (r[2] > 0 && r[3] > 0) x.fillRect(...r); }
    }
    if (o.capa === 'base') { x.restore(); return; }
    // suelo urbano
    if (!o.transparente) for (const z of c.zonas.values()) { if (this.filtro && !this.filtro('zonas', z)) continue; if (!z.pol || !z.pol.some(p => p[0] > B[0] && p[0] < B[2] && p[1] > B[1] && p[1] < B[3]) && !(z.pol && dentro((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, z.pol))) { if (!z.pol) continue; const k = caja(z.pol); if (k[0] > B[2] || k[2] < B[0] || k[1] > B[3] || k[3] < B[1]) continue; } x.beginPath(); esq(z.pol); x.fillStyle = z.t === 'parque' ? '#cfe3b8' : z.t === 'industrial' || z.t === 'servicios' ? '#e9e6da' : '#f0efe6'; x.fill(); }
    const F = this.filtro; const verdes = [...c.verdes.values()].filter(v => { if (F && !F('verdes', v)) return false; const k = v.k || (v.k = caja(v.pol)); return k[0] < B[2] && k[2] > B[0] && k[1] < B[3] && k[3] > B[1]; });
    for (const v of verdes) { x.beginPath(); esq(v.pol); x.fillStyle = AREAS[v.t] ? (gris ? '#e2ddcc' : AREAS[v.t][0]) : v.t === 'arbolado' ? (gris ? '#d6e2c8' : '#c3d8a9') : gris ? '#dde8cf' : '#bfdba3'; x.fill(); if (AREAS[v.t]) { x.save(); x.beginPath(); esq(v.pol); x.clip(); if (/grano|verdura|algodon|vertedero/.test(v.t)) { const a = v.pol[0], b = v.pol[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = v.k; x.strokeStyle = 'rgba(90,80,20,.22)'; x.lineWidth = v.t === 'verdura' ? 5 : 2.5; x.beginPath(); const D = 700; for (let d = -D; d < D; d += 14) { const mx = (k[0] + k[2]) / 2 - u[1] * d, my = (k[1] + k[3]) / 2 + u[0] * d; x.moveTo(mx - u[0] * D, my - u[1] * D); x.lineTo(mx + u[0] * D, my + u[1] * D); } x.stroke(); } x.restore(); x.beginPath(); esq(v.pol); x.strokeStyle = 'rgba(80,70,30,.55)'; x.lineWidth = Math.max(1.5, 1.2 / s); x.stroke(); if (v.t === 'forestal' && s > .12) this.arboles(x, v, s, B); } else if (s > .25) this.arboles(x, v, s, B); }
    // parcelas
    let ps = c.parcelasEn(b); if (F) ps = ps.filter(p => F('parcelas', p)); const grupos = new Map(); for (const p of ps) { let g = grupos.get(p.t); if (!g) grupos.set(p.t, g = []); g.push(p); }
    if (vista !== 'sin') for (const [t, l] of grupos) { const k = tono(t); x.beginPath(); for (const p of l) esq(esquinas(c.rectDe(p))); x.fillStyle = gris ? k.gris : s < .16 || vista === 'zonas' ? k.lejos : k.parc; x.fill(); if (s > .22) { x.strokeStyle = gris ? 'rgba(120,120,110,.25)' : k.borde; x.globalAlpha = gris ? 1 : .5; x.lineWidth = Math.min(.6 * px + .1, .5); x.stroke(); x.globalAlpha = 1; }
      if (s > .3 && vista !== 'zonas' && !gris) { const f = new Path2D(), g = new Path2D(); for (const p of l) { const r = c.rectDe(p), h = this.huella(p), sg = p.s, e = (a, q) => { const u = a - r.hu, v = (q - r.hv) * sg; return [r.x + r.ux * u - r.uy * v, r.y + r.uy * u + r.ux * v]; }, caj = (P, [a, q, w, d]) => { P.moveTo(...e(a, q)); P.lineTo(...e(a + w, q)); P.lineTo(...e(a + w, q + d)); P.lineTo(...e(a, q + d)); P.closePath(); }; for (const q of h) caj(f, q); if (h.torre) caj(g, h.torre); }
        if (s > .7) { x.save(); x.translate(1.6, -1.6); x.fillStyle = 'rgba(50,60,60,.20)'; x.fill(f); x.restore(); } x.fillStyle = k.techo; x.fill(f); x.strokeStyle = k.borde; x.lineWidth = Math.min(.8 * px, .5); x.stroke(f); x.fillStyle = k.edif; x.fill(g); } }
    // celdas de 8 m
    if (s > 1.1 && !o.sinCeldas) { x.beginPath(); for (const p of ps) { const r = c.rectDe(p), e = (u, v) => [r.x + r.ux * u - r.uy * v, r.y + r.uy * u + r.ux * v]; for (let i = 1; i < p.w; i++) { const u = i * 8 - r.hu; x.moveTo(...e(u, -r.hv)); x.lineTo(...e(u, r.hv)); } for (let i = 1; i < p.d; i++) { const v = i * 8 - r.hv; x.moveTo(...e(-r.hu, v)); x.lineTo(...e(r.hu, v)); } } x.strokeStyle = 'rgba(40,60,60,.20)'; x.lineWidth = .8 * px; x.stroke(); }
    // calles, de menor a mayor; las elevadas al final
    const vs = (F ? c.viasEn(b).filter(v => F('vias', v)) : c.viasEn(b)).sort((p, q) => { const a = c.geo(p), d = c.geo(q); return Math.max(a.ea, a.eb) - Math.max(d.ea, d.eb) || ORD[p.t] - ORD[q.t]; });
    const cor = p => { const P = new Path2D(); P.moveTo(...p[0]); for (let i = 1; i < p.length; i++) P.lineTo(...p[i]); return P; };
    for (const alt of [0, 1]) { const l = vs.filter(v => (Math.max(c.geo(v).ea, c.geo(v).eb) > 1 ? 1 : 0) === alt && !(s < .075 && ORD[v.t] < 3 )); const G = l.map(v => ({ v, g: c.geo(v), P: cor(c.geo(v).pts) }));
      const borde = Math.max(.7, 1.1 * px), min = t => ORD[t] >= 8 ? 2.6 : ORD[t] >= 6 ? 2.3 : ORD[t] === 5 ? 1.9 : ORD[t] === 4 ? 1.5 : .75;
      if (alt) { x.lineCap = 'butt'; x.strokeStyle = 'rgba(40,50,60,.25)'; for (const q of G) { x.save(); x.translate(3, -3); x.lineWidth = q.g.hw * 2 + 3; x.stroke(q.P); x.restore(); } }
      const w = q => Math.max(q.g.hw * 2 - .4, min(q.v.t) * px); x.lineCap = alt ? 'butt' : 'round';
      if (s > .04) for (const q of G) { if (s < .11 && ORD[q.v.t] < 4) continue; x.strokeStyle = COLV[q.v.t][1]; x.lineWidth = w(q) + borde * (alt ? 2.6 : 2); x.stroke(q.P); }
      for (const q of G) { const j = ORD[q.v.t]; x.strokeStyle = vista === 'carreteras' ? ({ 3: '#8fa3ad', 4: '#4c91b0', 5: '#2b6f9c', 6: '#c23b5a', 7: '#d9822b', 8: '#d9541e', 9: '#b3340c' }[j] || '#b9b3a2') : s < .11 && j < 4 ? '#fbfaf5' : COLV[q.v.t][0]; x.lineWidth = w(q); x.stroke(q.P); }
      x.lineCap = 'butt'; if (s > .55) for (const q of G) this.marcas(x, q, s); }
    for (const r of c.rotondas.values()) { const n = c.nodos.get(r.nodo); if (!n || n.x < B[0] || n.x > B[2] || n.y < B[1] || n.y > B[3]) continue; x.beginPath(); x.arc(n.x, n.y, r.radio, 0, 7); x.fillStyle = '#fff6dc'; x.fill(); x.strokeStyle = '#a59a7c'; x.lineWidth = borde2(px); x.stroke(); x.beginPath(); x.arc(n.x, n.y, Math.max(3, r.radio - 10), 0, 7); x.fillStyle = '#bfdba3'; x.fill(); x.stroke(); }
    // servicios
    for (const e of c.edificiosEn(B)) if (!F || F('edificios', e)) this.edificio(x, e, s, vista, o.cat); x.restore();
  }
  marcas(x, { v, g }, s) { const j = ORD[v.t]; if (j < 3 || j === 10) return; const P = new Path2D(); P.moveTo(...g.pts[0]); for (let i = 1; i < g.pts.length; i++) P.lineTo(...g.pts[i]); x.strokeStyle = v.t === 'bulevar' || v.t === 'media_div' ? '#b9d29c' : 'rgba(120,115,100,.55)'; x.lineWidth = v.t === 'bulevar' ? 3 : v.t === 'media_div' ? 2 : .35; if (v.t !== 'bulevar' && v.t !== 'media_div') x.setLineDash(j >= 8 ? [6, 9] : [3, 4]); x.stroke(P); x.setLineDash([]);
    if (v.ar && s > .8 && j < 8) { x.fillStyle = 'rgba(96,142,74,.75)'; for (let d = 12; d < g.L - 10; d += 16) { let q = d, i = 1; while (i < g.pts.length - 1 && q > Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1])) { q -= Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); i++; } const a = g.pts[i - 1], b = g.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (const k of [-1, 1]) { x.beginPath(); x.arc(a[0] + ux * q - uy * k * (g.hw - 1.7), a[1] + uy * q + ux * k * (g.hw - 1.7), 1.7, 0, 7); x.fill(); } } } }
  arboles(x, v, s, B) { if (!v.ar) { const R = rng(v.id * 97), k = caja(v.pol), n = Math.min(900, (k[2] - k[0]) * (k[3] - k[1]) / 190); v.ar = []; for (let i = 0; i < n; i++) { const p = [k[0] + R() * (k[2] - k[0]), k[1] + R() * (k[3] - k[1]), 2.4 + R() * 2.6]; if (dentro(p[0], p[1], v.pol)) v.ar.push(p); } }
    const l = v.ar.filter(p => p[0] > B[0] && p[0] < B[2] && p[1] > B[1] && p[1] < B[3]); if (s > .7) { x.fillStyle = 'rgba(60,80,50,.18)'; x.beginPath(); for (const p of l) { x.moveTo(p[0] + p[2] + 1.2, p[1] - 1.2); x.arc(p[0] + 1.2, p[1] - 1.2, p[2], 0, 7); } x.fill(); } x.fillStyle = '#8fbb74'; x.beginPath(); for (const p of l) { x.moveTo(p[0] + p[2], p[1]); x.arc(p[0], p[1], p[2], 0, 7); } x.fill(); }
  edificio(x, e, s, vista, cat) {
    const E = EDIF[e.b], r = this.c.rectDe(e), q = esquinas(r), col = CAT[E.cat][0], px = 1 / s, ap = vista === 'servicios' ? E.cat !== cat : vista === 'transporte' ? E.cat !== 'transporte' : vista === 'agua' ? !['agua', 'luz'].includes(E.cat) : vista === 'carreteras' || vista === 'ruido' || vista === 'zonas';
    x.beginPath(); q.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); const suave = E.cat === 'ocio' || E.id.startsWith('cementerio'); x.fillStyle = ap ? '#e3e2dc' : suave ? '#a9cf8a' : mix(col, '#ffffff', .72); x.fill(); x.strokeStyle = ap ? '#b9b7ae' : col; x.lineWidth = Math.max(.6, 1.1 * px); if (s > .06) x.stroke();
    if (s > .3 && !ap) { const R = rng(e.id * 131), hu = r.hu, hv = r.hv, sg = e.s, P = (u, v) => [r.x + r.ux * u - r.uy * v * sg, r.y + r.uy * u + r.ux * v * sg], cj = (a, b, w, d) => { x.beginPath(); [[a, b], [a + w, b], [a + w, b + d], [a, b + d]].forEach((p, i) => i ? x.lineTo(...P(...p)) : x.moveTo(...P(...p))); x.closePath(); };
      if (E.cat === 'ocio' || E.id.startsWith('cementerio')) { x.strokeStyle = '#f1ead2'; x.lineWidth = Math.min(3, hu * .16); x.beginPath(); x.moveTo(...P(-hu, 0)); x.lineTo(...P(hu, 0)); x.moveTo(...P(0, -hv)); x.lineTo(...P(0, hv)); x.stroke(); if (/^d_/.test(E.id)) { x.fillStyle = E.id === 'd_piscina' ? '#8cc7df' : '#c98a5e'; if (E.id === 'd_futbol') x.fillStyle = '#7fb567'; cj(-hu * .7, -hv * .7, hu * 1.4, hv * 1.4); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = .7; x.stroke(); } else { x.fillStyle = '#7fae63'; for (let i = 0; i < Math.min(40, hu * hv / 22); i++) { x.beginPath(); const p = P((R() * 2 - 1) * hu * .9, (R() * 2 - 1) * hv * .9); x.arc(...p, 1.6 + R() * 1.8, 0, 7); x.fill(); } } }
      else { x.fillStyle = mix(col, '#ffffff', .32); x.strokeStyle = mix(col, '#000000', .2); x.lineWidth = .5; const n = Math.max(1, Math.round(hu / 34)); for (let i = 0; i < n; i++) { const a = -hu + i * 2 * hu / n; cj(a + hu * .1 / n + 1.5, -hv + 3, 2 * hu / n * .86 - 1, hv * (.7 + R() * .5)); x.fill(); x.stroke(); } if (hv > 26) { cj(-hu * .8, hv * .35, hu * .9, hv * .45); x.fill(); x.stroke(); } } }
    const tam = Math.min(r.hu, r.hv) * 2; if (s * tam > 9 || (s > .09 && tam > 45)) { const R = clamp(tam * .24, (s < .5 ? 5.5 : 7) * px, (s < .5 ? 8 : 13) * px); if (!ap) { x.beginPath(); x.arc(r.x, r.y, R, 0, 7); x.fillStyle = col; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.4 * px; x.stroke(); x.save(); x.translate(r.x, r.y); x.scale(R / 10, -R / 10); icono(x, E); x.restore(); } }
  }
}
const borde2 = px => Math.max(.7, 1.1 * px);
export function icono(x, E) { // pictogramas propios en un círculo de radio 10
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 1.7; x.lineCap = x.lineJoin = 'round'; const L = (...p) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); }, c = E.cat || E;
  if (c === 'edu') { L([-6.5, -1.5], [0, -4.5], [6.5, -1.5], [0, 1.5]); x.closePath(); x.fill(); L([-3.8, 1], [-3.8, 3.6], [0, 5.2], [3.8, 3.6], [3.8, 1]); x.stroke(); }
  else if (c === 'salud') { x.fillRect(-1.6, -5.5, 3.2, 11); x.fillRect(-5.5, -1.6, 11, 3.2); }
  else if (c === 'funeraria') { x.beginPath(); x.arc(0, -1, 4, Math.PI, 0); x.lineTo(4, 5); x.lineTo(-4, 5); x.closePath(); x.fill(); }
  else if (c === 'bomberos') { x.beginPath(); x.moveTo(0, -6); x.bezierCurveTo(5, -1, 5, 1, 4, 3.4); x.bezierCurveTo(2.6, 6, -2.6, 6, -4, 3.4); x.bezierCurveTo(-5, 1, -2, -.5, 0, -6); x.fill(); }
  else if (c === 'policia') { L([0, -6], [5, -4], [4.4, 2], [0, 6], [-4.4, 2], [-5, -4]); x.closePath(); x.fill(); }
  else if (c === 'basura') { x.fillRect(-3.8, -2.5, 7.6, 8); x.fillRect(-5, -4.8, 10, 1.6); }
  else if (c === 'luz') { L([1.4, -6.5], [-4, 1], [-.4, 1], [-1.4, 6.5], [4, -1.2], [.4, -1.2]); x.closePath(); x.fill(); }
  else if (c === 'agua') { x.beginPath(); x.moveTo(0, -6.2); x.bezierCurveTo(6, 1, 4, 5.4, 0, 5.4); x.bezierCurveTo(-4, 5.4, -6, 1, 0, -6.2); x.fill(); }
  else if (c === 'correo') { x.strokeRect(-5.4, -3.6, 10.8, 7.4); L([-5.4, -3.6], [0, 1], [5.4, -3.6]); x.stroke(); }
  else if (c === 'internet') { for (const r of [2.4, 5.2]) { x.beginPath(); x.arc(0, 2, r, -2.5, -.64); x.stroke(); } x.beginPath(); x.arc(0, 2.4, 1.3, 0, 7); x.fill(); L([0, 3], [0, 6]); x.stroke(); }
  else if (c === 'ocio') { x.beginPath(); x.arc(0, -2, 4.1, 0, 7); x.fill(); x.fillRect(-.9, 1, 1.8, 5.2); }
  else if (c === 'admin') { L([-5.6, -2.2], [0, -5.8], [5.6, -2.2]); x.closePath(); x.fill(); for (const a of [-4, -.8, 2.4]) x.fillRect(a, -1.4, 1.6, 5); x.fillRect(-5.6, 4.2, 11.2, 1.5); }
  else if (c === 'transporte') { x.fillRect(-4.4, -5, 8.8, 8.6); x.fillStyle = '#4a5560'; x.fillRect(-3.2, -3.6, 6.4, 3.4); x.fillStyle = '#fff'; x.beginPath(); x.arc(-2.6, 4.6, 1.4, 0, 7); x.arc(2.6, 4.6, 1.4, 0, 7); x.fill(); }
  else { x.beginPath(); x.arc(0, 0, 3.6, 0, 7); x.stroke(); }
}
