/**
 * @file scripts/alta-miembros.ts
 * @description Da de alta a los miembros de la Red desde una lista aprobada
 * por Eduardo (SPEC «Web de la Red y área de miembros» v1.0, R6).
 *
 * Uso (siempre con Doppler; las claves nunca pasan por la terminal):
 *   doppler run --config dev -- node packages/shared/scripts/alta-miembros.ts lista.csv --simular
 *   doppler run --config dev -- node packages/shared/scripts/alta-miembros.ts lista.csv
 *   # Producción, SOLO con el OK de Eduardo:
 *   doppler run --config prd -- node packages/shared/scripts/alta-miembros.ts lista.csv --produccion
 *
 * La lista (CSV, coma o punto y coma) NO va al repo: tiene datos personales.
 * Encabezado: correo,nombre[,codigo_disc]
 *
 * No envía correos. Solo imprime correos y acciones, nunca claves ni tokens.
 */

import { readFileSync } from 'node:fs';
import { aplicarAlta, leerListaAlta, validarEntorno } from '../src/admin/alta-miembros.ts';
import { crearDependenciasSupabase } from './dependencias-supabase.ts';

function salirConError(mensaje: string): never {
  console.error(`✖ ${mensaje}`);
  process.exit(1);
}

const argumentos = process.argv.slice(2);
const simular = argumentos.includes('--simular');
const produccion = argumentos.includes('--produccion');
const ruta = argumentos.find((a) => !a.startsWith('--'));

if (!ruta) salirConError('Falta la ruta de la lista (CSV).');

const entorno = validarEntorno({ entornoDoppler: process.env.DOPPLER_ENVIRONMENT, produccion });
if (!entorno.ok) salirConError(entorno.motivo);

const url = process.env.SUPABASE_URL;
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !claveServicio) salirConError('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en Doppler.');

const { filas, errores } = leerListaAlta(readFileSync(ruta, 'utf8'));
for (const error of errores) console.error(`⚠ ${error}`);
if (filas.length === 0) salirConError('La lista no tiene filas válidas.');

const deps = crearDependenciasSupabase(url, claveServicio);

console.log(`${simular ? 'SIMULACIÓN (no se escribe nada)' : 'ALTA'} · entorno ${process.env.DOPPLER_ENVIRONMENT} · ${filas.length} filas`);
const resultados = await aplicarAlta(filas, deps, { simular });
let conError = 0;
for (const r of resultados) {
  if (r.error) {
    conError += 1;
    console.log(`✖ ${r.correo}: ${r.error}${r.acciones.length > 0 ? ` (alcanzó: ${r.acciones.join(', ')})` : ''}`);
  } else {
    console.log(`✔ ${r.correo}: ${r.acciones.join(', ')}`);
  }
}
console.log(`Listo: ${resultados.length - conError} bien, ${conError} con error, ${errores.length} descartadas.`);
process.exit(conError > 0 ? 1 : 0);
