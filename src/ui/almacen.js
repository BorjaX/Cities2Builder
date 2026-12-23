// Guardado en el navegador (IndexedDB): admite planos grandes y relieves de mapas
const db = () => new Promise((ok, no) => { const r = indexedDB.open('planificador-cs2', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const op = async (m, f) => { try { const d = await db(); return await new Promise((ok, no) => { const q = f(d.transaction('d', m).objectStore('d')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); } catch (e) { console.warn('almacén', e); return null; } };
export const guarda = (k, v) => op('readwrite', s => s.put(v, k)), lee = k => op('readonly', s => s.get(k)), borra = k => op('readwrite', s => s.delete(k)), claves = () => op('readonly', s => s.getAllKeys());
