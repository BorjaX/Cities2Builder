// Hilo de trabajo del modo automático: calcula las fases por delante y envía solo los cambios, para que la pantalla no se pare.
import { cargarDatos } from '../core/datos.js'; import { cargarMapas } from '../core/terreno.js'; import { Ciudad } from '../core/modelo.js'; import { avanza } from '../core/crecer.js'; import { prepara } from '../core/plan5.js';
let c = null, credito = 0, vivo = false; const oido = [];
const estado = () => ({ sig: c.sig, orden: c.orden, seed: c.def.crece.seed, no: c.def.crece.no, nof: c.def.crece.nof, prov: c.def.crece.prov, cp: c.def.crece.cp });
const paquete = t => ({ e: [...t].map(([k, [a, b]]) => [k, a, b]) });
function sigue() {
  if (!c || !vivo || credito <= 0) return;
  credito--; oido.length = 0; let F;
  try { F = avanza(c); } catch (e) { vivo = false; postMessage({ error: e.message }); return; }
  const n = oido.length, txs = oido.map((t, i) => ({ ...paquete(t), hist: i === n - 1 }));
  if (F.fin) { vivo = false; postMessage({ fin: F.por, txs: txs.map(q => ({ ...q, hist: false })), ...estado() }); return; }
  postMessage({ F, viejos: c._nuevosViejos || [], txs, nombre: `Fase ${F.id}: ${F.tit}`, ...estado() });
  setTimeout(sigue);
}
async function carga() { const [j, m] = await Promise.all(['/data/juego.json', '/data/mapas.json'].map(async f => (await fetch(f)).json())); cargarDatos(j); cargarMapas(m); }
onmessage = async ({ data: d }) => {
  if (d.disena) { // la ciudad entera antes del primer paso
    try { await carga(); const c = Ciudad.de(d.disena), g = prepara(c); let r; for (;;) { r = g.next(); if (r.done) break; postMessage({ avance: r.value }); } postMessage({ plan: c.plan, crece: c.def.crece, sig: c.sig, orden: c.orden }); } catch (e) { postMessage({ error: e.message }); } return; }
  if (d.plano) {
    await carga(); c = Ciudad.de(d.plano); c.escuchas.push(t => oido.push(t)); vivo = true;
  }
  credito += d.credito || 0; sigue();
};
