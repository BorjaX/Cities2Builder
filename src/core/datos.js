// Acceso a data/juego.json. Se inicializa una vez con el objeto ya leído.
export let J = null; export const VIA = {}, ZONA = {}, EDIF = {}; export let CIU = {};
export function cargarDatos(j) { J = j; for (const r of j.carreteras) VIA[r.id] = r; for (const z of j.zonas) ZONA[z.id] = z; for (const e of j.edificios) EDIF[e.id] = e; CIU = {}; for (const k in j.ciudadanos) CIU[k] = j.ciudadanos[k].valor; return j; }
export const nivelMedio = () => CIU.nivel_medio;
export function hogares(z, celdas) { const Z = ZONA[z]; if (Z.hogar_fijo) return 1; return Z.hogares ? Math.max(1, Math.floor(Z.hogares[nivelMedio() - 1] * celdas)) : 0; }
export const habitantes = (z, celdas) => ZONA[z].personas_hogar ? hogares(z, celdas) * ZONA[z].personas_hogar : 0;
export const empleos = (z, celdas) => (ZONA[z].empleos_celda || 0) * celdas;
export const kwDe = E => E.kw ?? (E.empleos || 0) * CIU.kw_empleo, aguaDe = E => E.consumo_agua ?? (E.empleos || 0) * CIU.agua_empleo; // consumo propio de cada edificio de servicio
export const PURCH = 6545; // semilado de las 21 x 21 casillas comprables
