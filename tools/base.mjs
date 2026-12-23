import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { cargarDatos } from '../src/core/datos.js'; import { cargarMapas } from '../src/core/terreno.js';
export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const leer = f => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
cargarDatos(leer('data/juego.json')); cargarMapas(leer('data/mapas.json'));
