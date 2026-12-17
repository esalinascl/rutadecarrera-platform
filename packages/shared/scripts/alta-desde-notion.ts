/**
 * @file scripts/alta-desde-notion.ts
 * @description Da de alta a los miembros de la Red que Eduardo marcó en la base
 * de Notion de consultores («Acceso plataforma = Pendiente») y escribe el
 * resultado de vuelta en cada fila. Ver docs/alta-miembros.md.
 *
 * Uso (siempre con Doppler; las claves nunca pasan por la terminal):
 *   doppler run --config prd -- node packages/shared/scripts/alta-desde-notion.ts --produccion --simular
 *   doppler run --config prd -- node packages/shared/scripts/alta-desde-notion.ts --produccion
 *
 * Variables (Doppler): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NOTION_TOKEN,
 * NOTION_CONSULTORES_DATA_SOURCE_ID.
 *
 * --simular no escribe nada: ni en Supabase ni en Notion.
 * No envía correos. Solo imprime correos y acciones, nunca claves ni tokens.
 */

import { aplicarAlta, validarEntorno, type ResultadoFila } from '../src/admin/alta-miembros.ts';
import {
  filtroPendientes,
  leerPaginasNotion,
  propiedadesDeDescarte,
  propiedadesDeResultado,
  type PaginaNotion,
} from '../src/admin/alta-notion.ts';
import { crearDependenciasSupabase } from './dependencias-supabase.ts';

const NOTION_API = 'https://api.notion.com/v1';
const NOTION_VERSION = '2025-09-03';

function salirConError(mensaje: string): never {
  console.error(`✖ ${mensaje}`);
  process.exit(1);
}

const argumentos = process.argv.slice(2);
const simular = argumentos.includes('--simular');
const produccion = argumentos.includes('--produccion');

const entorno = validarEntorno({ entornoDoppler: process.env.DOPPLER_ENVIRONMENT, produccion });
if (!entorno.ok) salirConError(entorno.motivo);

const url = process.env.SUPABASE_URL;
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
const tokenNotion = process.env.NOTION_TOKEN;
const baseNotion = process.env.NOTION_CONSULTORES_DATA_SOURCE_ID;
if (!url || !claveServicio) salirConError('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en Doppler.');
if (!tokenNotion || !baseNotion) salirConError('Faltan NOTION_TOKEN o NOTION_CONSULTORES_DATA_SOURCE_ID en Doppler.');

/** Llama a la API de Notion. Los errores llevan solo el código y el mensaje de Notion. */
async function notion(metodo: 'POST' | 'PATCH', ruta: string, cuerpo: unknown): Promise<Record<string, unknown>> {
  const respuesta = await fetch(`${NOTION_API}${ruta}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${tokenNotion}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cuerpo),
  });
  const datos = (await respuesta.json().catch(() => ({}))) as Record<string, unknown>;
  if (!respuesta.ok) {
    throw new Error(`Notion ${respuesta.status}: ${typeof datos.message === 'string' ? datos.message : 'sin detalle'}`);
  }
  return datos;
}

async function leerPendientes(): Promise<PaginaNotion[]> {
  const paginas: PaginaNotion[] = [];
  let cursor: string | undefined;
  do {
    const datos = await notion('POST', `/data_sources/${baseNotion}/query`, {
      filter: filtroPendientes(),
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    paginas.push(...((datos.results as PaginaNotion[] | undefined) ?? []));
    cursor = datos.has_more === true && typeof datos.next_cursor === 'string' ? datos.next_cursor : undefined;
  } while (cursor);
  return paginas;
}

async function escribirEnNotion(paginaId: string, propiedades: Record<string, unknown>): Promise<string | null> {
  try {
    await notion('PATCH', `/pages/${paginaId}`, { properties: propiedades });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'error desconocido';
  }
}

let paginas: PaginaNotion[];
try {
  paginas = await leerPendientes();
} catch (error) {
  salirConError(`No pude leer la base de Notion. ${error instanceof Error ? error.message : ''}`);
}

const { filas, descartadas } = leerPaginasNotion(paginas);
const fecha = new Date().toISOString().slice(0, 10);
console.log(
  `${simular ? 'SIMULACIÓN (no se escribe nada)' : 'ALTA'} · entorno ${process.env.DOPPLER_ENVIRONMENT} · ` +
    `${paginas.length} pendientes en Notion · ${filas.length} válidas · ${descartadas.length} descartadas`,
);

let conError = 0;

for (const d of descartadas) {
  conError += 1;
  console.log(`⚠ fila ${d.paginaId}: ${d.motivo}`);
  if (!simular) {
    const fallo = await escribirEnNotion(d.paginaId, propiedadesDeDescarte(d.motivo, fecha));
    if (fallo) console.log(`  ✖ no pude marcarla en Notion: ${fallo}`);
  }
}

const deps = crearDependenciasSupabase(url, claveServicio);
const resultados: ResultadoFila[] = filas.length > 0 ? await aplicarAlta(filas, deps, { simular }) : [];

for (const [i, r] of resultados.entries()) {
  const fila = filas[i];
  if (r.error) {
    conError += 1;
    console.log(`✖ ${r.correo}: ${r.error}${r.acciones.length > 0 ? ` (alcanzó: ${r.acciones.join(', ')})` : ''}`);
  } else {
    console.log(`✔ ${r.correo}: ${r.acciones.join(', ')}`);
  }
  if (!simular && fila) {
    const fallo = await escribirEnNotion(fila.paginaId, propiedadesDeResultado(r, fecha));
    if (fallo) {
      conError += 1;
      console.log(`  ✖ no pude escribir el resultado en Notion: ${fallo}`);
    }
  }
}

console.log(`Listo: ${resultados.length - resultados.filter((r) => r.error).length} bien, ${conError} con error o descartadas.`);
process.exit(conError > 0 ? 1 : 0);
