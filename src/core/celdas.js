// Celdas de zona de 8 m que genera cada calle recta, con la regla de prioridad por orden de obra.
import { rect, solapan, circuloToca, dist } from './geo.js';
import { VIA, PURCH } from './datos.js';
export const FONDO = 6;
export class Celdas {
  constructor(ciudad, caja, margen = 70) {
    this.c = ciudad; this.vs = new Map(); this.X = []; this.Y = []; this.U = []; this.V = []; this.raiz = []; this.uso = []; this.h = new Map();
    const b = [caja[0] - margen, caja[1] - margen, caja[2] + margen, caja[3] + margen];
    const vs = ciudad.viasEn(b).sort((p, q) => p.o - q.o || p.id - q.id);
    for (const v of vs) if (VIA[v.t].zonifica) this._via(v);
  }
  static k(x, y) { return Math.floor(x / 8 + 4096) * 16384 + Math.floor(y / 8 + 4096); }
  _via(v) {
    const c = this.c, g = c.geo(v); if (!g.recta || g.n < 1 || Math.max(Math.abs(g.ea), Math.abs(g.eb)) > .5) return;
    const m = FONDO * 8 + g.hw + 4, bx = [Math.min(g.a[0], g.b[0]) - m, Math.min(g.a[1], g.b[1]) - m, Math.max(g.a[0], g.b[0]) + m, Math.max(g.a[1], g.b[1]) + m];
    const obs = [], cir = [];
    for (const w of c.viasEn(bx)) { if (w.id === v.id) continue; const q = c.geo(w), hw = q.hw; if (Math.min(q.ea, q.eb) < -7) continue;
      for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], l = dist(a, b); if (l > .01) obs.push(rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 2, hw)); }
      cir.push([q.a[0], q.a[1], hw - .3], [q.b[0], q.b[1], hw - .3]); }
    for (const r of c.rotondas.values()) { const n = c.nodos.get(r.nodo); if (n && n.x > bx[0] - 60 && n.x < bx[2] + 60 && n.y > bx[1] - 60 && n.y < bx[3] + 60) cir.push([n.x, n.y, r.radio]); }
    for (const e of c.edificiosEn(bx)) obs.push(c.rectDe(e));
    const base = this.X.length; this.vs.set(v.id, { base, n: g.n, v });
    const T = c.terreno;
    for (let s = 0; s < 2; s++) for (let k = 0; k < g.n; k++) {
      // Cada celda se juzga dos veces: «segura» (margen estricto: se puede usar) y «posible» (margen amplio: quizá exista en el juego y estorbe).
      let segura = true, posible = true;
      for (let f = 0; f < FONDO; f++) {
        const i = base + (s * g.n + k) * FONDO + f, S = s ? -1 : 1, m = k * 8 + 4, n = S * (g.hw + f * 8 + 4), x = g.a[0] + g.ux * m - g.uy * n, y = g.a[1] + g.uy * m + g.ux * n;
        this.X[i] = x; this.Y[i] = y; this.U[i] = g.ux; this.V[i] = g.uy; this.raiz[i] = -1; this.uso[i] = 0;
        if (!posible) continue; const r = rect(x, y, g.ux, g.uy, 4, 4);
        const hc = T.h(x, y), he = Math.min(T.h(x - 4, y - 4), T.h(x + 4, y + 4), T.h(x + 4, y - 4), T.h(x - 4, y + 4)), pe = T.pend(x, y, 8), lim = Math.max(Math.abs(x), Math.abs(y));
        if (lim > PURCH - 3.8 || hc < .7 || he < .4 || pe > .29) { posible = false; continue; } if (lim > PURCH - 4.2 || hc < .9 || he < .6 || pe > .27) segura = false;
        if (obs.some(o => solapan(r, o, .4)) || cir.some(q => circuloToca(r, q[0], q[1], q[2], .4))) { posible = false; continue; }
        if (segura && (obs.some(o => solapan(r, o, .1)) || cir.some(q => circuloToca(r, q[0], q[1], q[2], .1)))) segura = false;
        let gemela = -1, choca = false;
        for (let dx = -2; dx <= 2 && !choca; dx++) for (let dy = -2; dy <= 2 && !choca; dy++) { const l = this.h.get(Celdas.k(x + dx * 8, y + dy * 8)); if (!l) continue;
          for (const j of l) { const D = Math.hypot(this.X[j] - x, this.Y[j] - y); if (D > 11.4) continue; const co = Math.abs(this.U[j] * g.ux + this.V[j] * g.uy);
            if (D < .35 && (co > .9999 || co < .015)) { if (this.raiz[j] >= 0) gemela = this.raiz[j]; continue; } const q = rect(this.X[j], this.Y[j], this.U[j], this.V[j], 4, 4);
            if (solapan(r, q, .2)) segura = false; if (this.raiz[j] >= 0 && solapan(r, q, .5)) { choca = true; break; } } }
        if (choca) { posible = false; continue; }
        this.raiz[i] = segura ? (gemela >= 0 ? gemela : i) : -2; const kk = Celdas.k(x, y); let l = this.h.get(kk); if (!l) this.h.set(kk, l = []); l.push(i);
      }
    }
  }
  i(vid, s, k, f) { const q = this.vs.get(vid); return q.base + ((s < 0 ? 1 : 0) * q.n + k) * FONDO + f; }
  libre(vid, s, k) { // celdas seguidas utilizables desde la calle
    let f = 0; while (f < FONDO) { const r = this.raiz[this.i(vid, s, k, f)]; if (r < 0 || this.uso[r]) break; f++; } return f;
  }
  ocupa(p, m = 1) { for (let k = p.k; k < p.k + p.w; k++) for (let f = 0; f < p.d; f++) { const r = this.raiz[this.i(p.e, p.s, k, f)]; if (r >= 0) this.uso[r] = m; } }
  marca(m = 1) { for (const [vid] of this.vs) for (const h of this.c.porVia.get(vid) || []) { const p = this.c.parcelas.get(h); if (p && p.k + p.w <= this.vs.get(vid).n) this.ocupa(p, p); } }
  datos(i) { // índice de celda → vía, lado, columna y fila
    for (const [vid, q] of this.vs) if (i >= q.base && i < q.base + q.n * 2 * FONDO) { const k = i - q.base; return { vid, s: k >= q.n * FONDO ? -1 : 1, k: Math.floor(k / FONDO) % q.n, f: k % FONDO }; } return null;
  }
  enPunto(x, y, tol = 1.2) { const r = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of this.h.get(Celdas.k(x + a * 8, y + b * 8)) || []) { const dx = this.X[i] - x, dy = this.Y[i] - y; if (Math.hypot(dx, dy) < tol) r.push(i); } return r; }
  enRect(r) { // índices de celdas válidas con el centro dentro del rectángulo
    const R = Math.hypot(r.hu, r.hv), s = []; for (let x = r.x - R - 8; x <= r.x + R + 8; x += 8) for (let y = r.y - R - 8; y <= r.y + R + 8; y += 8) { const l = this.h.get(Celdas.k(x, y)); if (l) for (const i of l) { const dx = this.X[i] - r.x, dy = this.Y[i] - r.y; if (Math.abs(dx * r.ux + dy * r.uy) < r.hu && Math.abs(-dx * r.uy + dy * r.ux) < r.hv) s.push(i); } } return s;
  }
}
