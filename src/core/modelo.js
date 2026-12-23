// Modelo del plano. Los objetos son inmutables: se cambian con pon()/quita() dentro de una transacción (deshacer/rehacer).
import { dist, distSeg, curva, largoPol, enPol, corte, rect, Indice, caja, esquinas } from './geo.js';
import { VIA, EDIF } from './datos.js';
import { Terreno } from './terreno.js';
const r2 = v => Math.round(v * 100) / 100;
export const COLS = ['nodos', 'vias', 'parcelas', 'edificios', 'zonas', 'lineas', 'verdes', 'rotondas', 'fases'];
// nodo {id,x,y,e}  e = elevación en m sobre el terreno
// via {id,a,b,t,c,o,z,n,lib,ar}  c = codo de la curva o null, o = orden de obra, z = zona, lib = remate libre, ar = árboles o pantallas
// parcela {id,e,s,k,w,d,t,z}   edificio {id,b,e,s,k,z}
export class Ciudad {
  constructor(def) {
    this.def = def; this.nombre = def.nombre || 'Ciudad'; this.terreno = new Terreno(def.terreno);
    for (const c of COLS) this[c] = new Map();
    this.sig = 1; this.orden = 1; this.ady = new Map(); this.gc = new Map();
    this.iv = new Indice(); this.ip = new Indice(64); this.ie = new Indice(128); this.in = new Indice(64); this.porVia = new Map();
    this.viejos = new Map(); this.hist = []; this.fut = []; this._t = null; this.escuchas = [];
  }
  id() { return this.sig++; }
  // ---------- transacciones
  tx(nombre, f) {
    if (this._t) return f();
    this._t = new Map(); let r;
    try { r = f(); } catch (e) { const t = this._t; this._t = null; for (const [k, [a, b]] of [...t].reverse()) this._ap(k, a, b); throw e; }
    const t = this._t; this._t = null;
    if (t.size) { this.hist.push({ nombre, t }); if (this.hist.length > 80) this.hist.shift(); this.fut = []; this._avisa(t); }
    return r;
  }
  ensaya(f) { // ejecuta f y lo revierte: sirve para probar variantes
    const prev = this._t, s = this.sig, o = this.orden; this._t = new Map(); let r;
    try { r = f(); } finally { const t = this._t; this._t = null; for (const [k, [a, b]] of [...t].reverse()) this._ap(k, a, b); this._t = prev; this.sig = s; this.orden = o; }
    return r;
  }
  _ap(k, val, act) { const i = k.indexOf('|'), c = k.slice(0, i); if (val) this._set(c, val); else if (act) this._del(c, act.id); }
  deshacer() { const h = this.hist.pop(); if (!h) return null; for (const [k, [a, b]] of [...h.t].reverse()) this._ap(k, a, b); this.fut.push(h); this._avisa(h.t); return h.nombre; }
  rehacer() { const h = this.fut.pop(); if (!h) return null; for (const [k, [a, b]] of h.t) this._ap(k, b, a); this.hist.push(h); this._avisa(h.t); return h.nombre; }
  revierte() { // anula el último cambio sin dejarlo en «rehacer»; avisa con el cambio inverso
    const h = this.hist.pop(); if (!h) return; for (const [k, [a, b]] of [...h.t].reverse()) this._ap(k, a, b); this._avisa(new Map([...h.t].reverse().map(([k, [a, b]]) => [k, [b, a]]))); }
  aplica(e, nombre) { // cambios calculados en otro hilo: [clave, antes, después]. Con nombre, se puede deshacer
    const t = new Map(e.map(([k, a, b]) => [k, [a, b]])); for (const [k, [a, b]] of t) this._ap(k, b, a); if (nombre) { this.hist.push({ nombre, t }); if (this.hist.length > 80) this.hist.shift(); this.fut = []; } this._avisa(t); }
  _avisa(t) { for (const f of this.escuchas) f(t); }
  pon(c, o) { const k = c + '|' + o.id, a = this[c].get(o.id) || null; if (this._t) { const p = this._t.get(k); if (p) p[1] = o; else this._t.set(k, [a, o]); } this._set(c, o); return o; }
  quita(c, id) { const a = this[c].get(id); if (!a) return; const k = c + '|' + id; if (this._t) { const p = this._t.get(k); if (p) { if (p[0]) p[1] = null; else this._t.delete(k); } else this._t.set(k, [a, null]); } this._del(c, id); }
  _set(c, o) {
    if (c === 'verdes') this._ar = null;
    const v = this[c].get(o.id); if (v) this._des(c, v); this[c].set(o.id, o);
    if (c === 'nodos') { if (!this.ady.has(o.id)) this.ady.set(o.id, new Set()); this.in.pon(o.id, [o.x, o.y, o.x, o.y]); for (const e of this.ady.get(o.id)) { this.gc.delete(e); const q = this.vias.get(e); if (q && this.nodos.has(q.a) && this.nodos.has(q.b)) this.iv.pon(e, this.geo(q).caja); } }
    else if (c === 'vias') { for (const n of [o.a, o.b]) { if (!this.ady.has(n)) this.ady.set(n, new Set()); this.ady.get(n).add(o.id); } this.gc.delete(o.id); if (this.nodos.has(o.a) && this.nodos.has(o.b)) this.iv.pon(o.id, this.geo(o).caja); if (!this.porVia.has(o.id)) this.porVia.set(o.id, new Set()); if (v && v.t !== o.t) for (const h of this.porVia.get(o.id)) { const p = this.parcelas.get(h), e = this.edificios.get(h); if (p) this.ip.pon(h, caja(esquinas(this.rectDe(p)))); if (e) this.ie.pon(h, caja(esquinas(this.rectDe(e)))); } }
    else if (c === 'parcelas' || c === 'edificios') { if (!this.porVia.has(o.e)) this.porVia.set(o.e, new Set()); this.porVia.get(o.e).add(o.id); if (this.vias.has(o.e)) (c === 'parcelas' ? this.ip : this.ie).pon(o.id, caja(esquinas(this.rectDe(o)))); }
  }
  _des(c, o) {
    if (c === 'vias') { this.ady.get(o.a)?.delete(o.id); this.ady.get(o.b)?.delete(o.id); this.iv.quita(o.id); this.gc.delete(o.id); }
    else if (c === 'nodos') this.in.quita(o.id);
    else if (c === 'parcelas' || c === 'edificios') { this.porVia.get(o.e)?.delete(o.id); (c === 'parcelas' ? this.ip : this.ie).quita(o.id); }
  }
  _del(c, id) { if (c === 'verdes') this._ar = null; const o = this[c].get(id); if (!o) return; this._des(c, o); this[c].delete(id); }
  canon() { // rehace índices y vecindades en orden de identificador y olvida lo calculado: así una partida abierta sigue igual que la que no se cerró
    const N = v => [...v].sort((a, b) => a - b); this.ady = new Map(N(this.nodos.keys()).map(n => [n, new Set()])); this.porVia = new Map(N(this.vias.keys()).map(n => [n, new Set()])); this.iv = new Indice(); this.ip = new Indice(64); this.ie = new Indice(128); this.in = new Indice(64); this.gc.clear();
    for (const c of COLS) this[c] = new Map([...this[c]].sort((a, b) => a[0] - b[0])); for (const n of this.nodos.values()) this.in.pon(n.id, [n.x, n.y, n.x, n.y]);
    for (const v of this.vias.values()) { this.ady.get(v.a).add(v.id); this.ady.get(v.b).add(v.id); this.iv.pon(v.id, this.geo(v).caja); } for (const [k, I] of [['parcelas', this.ip], ['edificios', this.ie]]) for (const p of this[k].values()) { this.porVia.get(p.e).add(p.id); I.pon(p.id, caja(esquinas(this.rectDe(p)))); }
    this._ar = this._luz = this._traf = this._gen = this._us = this._suelto = this._aqui = this._veto = null; }
  reindexar() { this.gc.clear(); for (const v of this.vias.values()) this.iv.pon(v.id, this.geo(v).caja); for (const p of this.parcelas.values()) this.ip.pon(p.id, caja(esquinas(this.rectDe(p)))); for (const p of this.edificios.values()) this.ie.pon(p.id, caja(esquinas(this.rectDe(p)))); }
  // ---------- geometría
  geo(v) {
    let g = this.gc.get(v.id); if (g) return g;
    const A = this.nodos.get(v.a), B = this.nodos.get(v.b), a = [A.x, A.y], b = [B.x, B.y];
    const pts = v.c ? curva(a, v.c, b) : [a, b], L = largoPol(pts), hw = VIA[v.t].ancho / 2, c = caja(pts);
    g = { a, b, pts, L, hw, recta: !v.c, ux: (b[0] - a[0]) / (L || 1), uy: (b[1] - a[1]) / (L || 1), ea: A.e || 0, eb: B.e || 0, caja: [c[0] - hw, c[1] - hw, c[2] + hw, c[3] + hw], n: Math.floor((L + .3) / 8) };
    this.gc.set(v.id, g); return g;
  }
  largo(v) { return this.geo(v).L; }
  rectDe(o) { // parcela o edificio
    const v = this.vias.get(o.e), g = this.geo(v); let w = o.w, d = o.d; if (o.b) { w = EDIF[o.b].w; d = EDIF[o.b].d; }
    const m = (o.k + w / 2) * 8, n = o.s * (g.hw + d * 4 + (o.r || 0));
    return rect(g.a[0] + g.ux * m - g.uy * n, g.a[1] + g.uy * m + g.ux * n, g.ux, g.uy, w * 4, d * 4);
  }
  viasEn(b) { return [...this.iv.busca(b)].map(i => this.vias.get(i)); }
  parcelasEn(b) { return [...this.ip.busca(b)].map(i => this.parcelas.get(i)); }
  edificiosEn(b) { return [...this.ie.busca(b)].map(i => this.edificios.get(i)); }
  nodoEn(x, y, r = 1) { let m = null, d = r; for (const i of this.in.busca([x - r, y - r, x + r, y + r])) { const n = this.nodos.get(i), q = Math.hypot(n.x - x, n.y - y); if (q <= d) { d = q; m = n; } } return m; }
  viaCerca(x, y, r = 40, filtro = null) {
    let m = null;
    for (const v of this.viasEn([x - r, y - r, x + r, y + r])) {
      if (filtro && !filtro(v)) continue; const p = this.geo(v).pts; let s = 0;
      for (let i = 1; i < p.length; i++) { const q = distSeg(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]), l = dist(p[i - 1], p[i]); if (q.d <= r && (!m || q.d < m.d)) m = { v, d: q.d, x: q.x, y: q.y, s: s + q.t * l }; s += l; }
    }
    return m;
  }
  grado(n) { return this.ady.get(n)?.size || 0; }
  // ---------- construcción
  nodo(x, y, e = 0) { x = r2(x); y = r2(y); const q = this.nodoEn(x, y, .5); if (q) return q; return this.pon('nodos', { id: this.id(), x, y, e }); }
  via(a, b, t, x = {}) { // une dos nodos ya creados
    if (a === b) return null;
    for (const i of this.ady.get(a) || []) { const v = this.vias.get(i); if ((v.a === b || v.b === b) && !v.c && !x.c) return v; }
    return this.pon('vias', { id: this.id(), a, b, t, c: x.c ? [r2(x.c[0]), r2(x.c[1])] : null, o: x.o ?? this.orden++, z: x.z ?? 0, n: x.n || '', lib: x.lib ? 1 : 0, ar: x.ar ? 1 : 0 });
  }
  parte(vid, d) { // divide una vía a distancia d de su inicio; reparte parcelas y edificios
    const v = this.vias.get(vid), g = this.geo(v); if (d < .6) return this.nodos.get(v.a); if (d > g.L - .6) return this.nodos.get(v.b);
    const p = enPol(g.pts, d), t = d / g.L, n = this.pon('nodos', { id: this.id(), x: r2(p.x), y: r2(p.y), e: Math.abs(g.ea + (g.eb - g.ea) * t) < .01 ? 0 : Math.round((g.ea + (g.eb - g.ea) * t) * 4) / 4 });
    let c1 = null, c2 = null;
    if (v.c) { const C = v.c, x = (q, w) => { const ax = p.x, ay = p.y, k = p.ux * (w[1] - q[1]) - p.uy * (w[0] - q[0]); if (Math.abs(k) < 1e-6) return [(ax + q[0]) / 2, (ay + q[1]) / 2]; const s = ((q[0] - ax) * (w[1] - q[1]) - (q[1] - ay) * (w[0] - q[0])) / k; return [ax + p.ux * s, ay + p.uy * s]; }; c1 = x(g.a, C); c2 = x(g.b, C); }
    const hijos = [...this.porVia.get(vid)], ps = hijos.map(i => this.parcelas.get(i) || this.edificios.get(i));
    for (const o of ps) this.quita(o.b ? 'edificios' : 'parcelas', o.id);
    this.quita('vias', vid);
    const { id, a, b, c, ...r } = v, e1 = this.pon('vias', { ...r, id: this.id(), a, b: n.id, c: c1 }), e2 = this.pon('vias', { ...r, id: this.id(), a: n.id, b, c: c2 });
    const kc = d / 8, limpio = Math.abs(kc - Math.round(kc)) < .04, K = Math.round(kc);
    if (limpio) for (const o of ps) {
      const w = o.b ? EDIF[o.b].w : o.w, col = o.b ? 'edificios' : 'parcelas';
      if (o.k + w <= K) this.pon(col, { ...o, e: e1.id }); else if (o.k >= K) this.pon(col, { ...o, e: e2.id, k: o.k - K });
      else if (o.b) { if (K - o.k > w / 2) this.pon(col, { ...o, e: e1.id }); else this.pon(col, { ...o, e: e2.id, k: o.k - K }); }
      else { const m = o.t === 'ra' ? 1 : 2; if (K - o.k >= m) this.pon(col, { ...o, e: e1.id, w: K - o.k }); if (o.k + w - K >= m) this.pon(col, { ...o, id: this.id(), e: e2.id, k: 0, w: o.k + w - K }); }
    }
    return n;
  }
  quitaVia(id) { const v = this.vias.get(id); if (!v) return; for (const h of [...(this.porVia.get(id) || [])]) { this.quita('parcelas', h); this.quita('edificios', h); } this.quita('vias', id); for (const n of [v.a, v.b]) if (!this.grado(n)) { for (const r of this.rotondas.values()) if (r.nodo === n) this.quita('rotondas', r.id); this.quita('nodos', n); } }
  fusiona(nid) { // une dos tramos rectos alineados del mismo tipo si el nodo intermedio ya no sirve
    const a = this.ady.get(nid); if (!a || a.size !== 2) return; const [p, q] = [...a].map(i => this.vias.get(i)); if (p.t !== q.t || p.c || q.c || p.z !== q.z || p.lib !== q.lib) return;
    for (const r of this.rotondas.values()) if (r.nodo === nid) return;
    if (this.nodos.get(nid).e) return;
    const o1 = p.a === nid ? p.b : p.a, o2 = q.a === nid ? q.b : q.a, A = this.nodos.get(o1), B = this.nodos.get(o2), M = this.nodos.get(nid), L = Math.hypot(B.x - A.x, B.y - A.y);
    if (Math.abs((B.x - A.x) * (M.y - A.y) - (B.y - A.y) * (M.x - A.x)) / L > .05) return;
    const dirP = p.b === nid, dirQ = q.a === nid; if (VIA[p.t].sentido && dirP !== dirQ) return;
    const ini = dirP ? o1 : o2, fin = dirP ? o2 : o1; // conserva el sentido de p
    const nP = Math.round(this.geo(p).L / 8), nQ = Math.round(this.geo(q).L / 8), hijos = [];
    for (const v of [p, q]) { const inv = v === p ? false : (dirP ? !dirQ : dirQ === false ? false : true); const base = v === p ? (dirP ? 0 : nQ) : (dirP ? nP : 0), n = v === p ? nP : nQ;
      const mismo = v === p ? true : ((v.a === nid) === dirP);
      for (const h of this.porVia.get(v.id)) { const o = this.parcelas.get(h) || this.edificios.get(h), w = o.b ? EDIF[o.b].w : o.w; hijos.push(mismo ? { ...o, k: base + o.k } : { ...o, k: base + n - o.k - w, s: -o.s }); } }
    for (const h of hijos) this.quita(h.b ? 'edificios' : 'parcelas', h.id);
    this.quita('vias', p.id); this.quita('vias', q.id); this.quita('nodos', nid);
    const nv = this.pon('vias', { ...p, id: this.id(), a: ini, b: fin, o: Math.min(p.o, q.o) });
    for (const h of hijos) this.pon(h.b ? 'edificios' : 'parcelas', { ...h, e: nv.id });
    return nv;
  }
  nodoSobre(x, y, r = .6, crear = true) { // nodo en ese punto; si cae sobre una vía, la divide
    const n = this.nodoEn(x, y, r); if (n) return n; const cv = this.viasEn([x - 70, y - 70, x + 70, y + 70]).find(v => v.c && VIA[v.t].zonifica && Math.hypot(v.c[0] - x, v.c[1] - y) < .7); if (cv) return this.esquina(cv); const q = this.viaCerca(x, y, r, v => VIA[v.t].id !== 'via');
    if (q) return this.parte(q.v.id, Math.abs(q.s / 8 - Math.round(q.s / 8)) < .06 ? Math.round(q.s / 8) * 8 : q.s); return crear ? this.nodo(x, y) : null;
  }
  esquina(v) { // vuelve a poner la esquina que se había redondeado
    const { id, a, b, c, ...r } = v; this.quita('vias', id); const n = this.pon('nodos', { id: this.id(), x: c[0], y: c[1], e: 0 }), dir = k => { const K = this.nodos.get(k), l = Math.hypot(c[0] - K.x, c[1] - K.y), m = [...this.ady.get(k)].map(i => this.vias.get(i)).filter(w => !w.c).map(w => { const o = this.nodos.get(w.a === k ? w.b : w.a), d = Math.hypot(o.x - K.x, o.y - K.y); return { w, co: ((o.x - K.x) * (c[0] - K.x) + (o.y - K.y) * (c[1] - K.y)) / d / l }; }).filter(q => q.co < -.999)[0]?.w; if (!m) return { ...r, lib: 0, haciaN: 1 }; const { id: _, a: x, b: y, c: z, ...q } = m; return { ...q, haciaN: y === k }; };
    for (const k of [a, b]) { const { haciaN, ...q } = dir(k); this.pon('vias', { ...q, id: this.id(), a: haciaN ? k : n.id, b: haciaN ? n.id : k, c: null, o: this.orden++ }); } return n; }
  redondea(nid, T) { // cambia una esquina de dos calles por una curva simple que empieza y acaba a T metros
    const l = [...this.ady.get(nid)].map(i => this.vias.get(i)), N = this.nodos.get(nid); if (l.length !== 2 || N.e || l.some(v => v.c || this.geo(v).L < T + 16 || this.geo(v).ea || this.geo(v).eb)) return null; const ps = l.map(v => { const g = this.geo(v), s = v.a === nid ? T : g.L - T; return this.parte(v.id, s); }), st = [...this.ady.get(nid)].map(i => this.vias.get(i)), r = st[0]; for (const v of st) for (const h of [...this.porVia.get(v.id)]) { this.quita('parcelas', h); this.quita('edificios', h); } for (const v of st) this.quita('vias', v.id); this.quita('nodos', nid); const { id, a, b, c, ...q } = r; return this.pon('vias', { ...q, id: this.id(), a: ps[0].id, b: ps[1].id, c: [N.x, N.y], lib: 1 }); }
  recta(A, B, t, x = {}) { // traza una recta cruzando lo que haya al mismo nivel. Devuelve las vías nuevas
    const na = this.nodoSobre(A[0], A[1]), nb = this.nodoSobre(B[0], B[1]); if (na.id === nb.id) return [];
    const a = [na.x, na.y], b = [nb.x, nb.y], ea = na.e, eb = nb.e, cs = [];
    for (const v of this.viasEn([Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1]) - 1, Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1])) {
      const p = this.geo(v).pts; for (let i = 1; i < p.length; i++) { const c = corte(a, b, p[i - 1], p[i]); if (c && c.t > .001 && c.t < .999) { const g = this.geo(v), z = ea + (eb - ea) * c.t, f = g.ea + (g.eb - g.ea) * (dist(g.a, [c.x, c.y]) / g.L); if (Math.abs(z - f) < 5) cs.push([c.t, c.x, c.y]); } }
    }
    cs.sort((p, q) => p[0] - q[0]); const ns = [na]; for (const [, X, Y] of cs) { const n = this.nodoSobre(X, Y); if (n.id !== ns[ns.length - 1].id && n.id !== nb.id) ns.push(n); } ns.push(nb);
    const r = []; for (let i = 1; i < ns.length; i++) { const v = this.via(ns[i - 1].id, ns[i].id, t, x); if (v) r.push(v); } return r;
  }
  borraZona(zid, conservar = false) { for (const p of [...this.parcelas.values()]) if (p.z === zid) this.quita('parcelas', p.id); for (const p of [...this.edificios.values()]) if (p.z === zid) this.quita('edificios', p.id); for (const p of [...this.verdes.values()]) if (p.z === zid) this.quita('verdes', p.id);
    const ns = new Set(); for (const v of [...this.vias.values()]) if (v.z === zid) { ns.add(v.a); ns.add(v.b); this.quitaVia(v.id); } for (const n of ns) if (this.nodos.has(n)) this.fusiona(n); if (!conservar) this.quita('zonas', zid); }
  // ---------- archivo
  json() {
    const q = [...this.vias.values()];
    return { formato: 'planificador-cs2', v: 1, def: this.def, nombre: this.nombre, sig: this.sig, orden: this.orden,
      nodos: [...this.nodos.values()].map(n => n.e ? [n.id, n.x, n.y, n.e] : [n.id, n.x, n.y]),
      vias: q.map(v => [v.id, v.a, v.b, v.t, v.c || 0, v.o, v.z, v.n, v.lib, v.ar]),
      parcelas: [...this.parcelas.values()].map(p => [p.id, p.e, p.s, p.k, p.w, p.d, p.t, p.z]),
      edificios: [...this.edificios.values()].map(p => [p.id, p.b, p.e, p.s, p.k, p.z, p.r || 0]),
      zonas: [...this.zonas.values()], lineas: [...this.lineas.values()], verdes: [...this.verdes.values()], rotondas: [...this.rotondas.values()], fases: [...this.fases.values()], ...(this.viejos.size ? { viejos: [...this.viejos].filter(([, v]) => this.fases.has(v.f)) } : {}) };
  }
  jsonTodo() { return { ...this.json(), ...(this.plan ? { plan: this.plan } : {}) }; } // para guardar: con el plan director y sus fases
  static de(j) {
    if (j.formato !== 'planificador-cs2') throw new Error('El archivo no es un plano de esta herramienta.');
    const c = new Ciudad(j.def); c.nombre = j.nombre;
    for (const [id, x, y, e] of j.nodos) c._set('nodos', { id, x, y, e: e || 0 });
    for (const [id, a, b, t, k, o, z, n, lib, ar] of j.vias) c._set('vias', { id, a, b, t, c: k || null, o, z, n, lib, ar });
    for (const [id, e, s, k, w, d, t, z] of j.parcelas) c._set('parcelas', { id, e, s, k, w, d, t: t === 'al' ? 'in' : t, z }); /* los almacenes salen solos en la zona industrial */
    for (const [id, b, e, s, k, z, r] of j.edificios) c._set('edificios', { id, b, e, s, k, z, r: r || 0 });
    for (const k of ['zonas', 'lineas', 'verdes', 'rotondas', 'fases']) for (const o of j[k] || []) c._set(k, o);
    c.viejos = new Map(j.viejos || []); if (j.plan) c.plan = j.plan; c.sig = j.sig; c.orden = j.orden; return c;
  }
}
