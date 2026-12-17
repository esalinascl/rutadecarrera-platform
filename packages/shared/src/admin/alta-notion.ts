/**
 * @file admin/alta-notion.ts
 * @description Alta de miembros de la Red tomando la lista desde la base de
 * Notion de consultores, en vez de un CSV. Lógica pura: el script
 * `scripts/alta-desde-notion.ts` hace las llamadas a Notion y a Supabase.
 *
 * Flujo:
 * 1. Eduardo marca «Acceso plataforma = Pendiente» en las filas que aprueba.
 * 2. El script toma esas filas (sin los registros de prueba) y las da de alta
 *    con `aplicarAlta`, igual que con el CSV.
 * 3. El script escribe en cada fila «Dado de alta» + fecha, o «Error» + motivo.
 *
 * Ningún dato de personas vive en este repo: los nombres de columnas son los
 * únicos datos fijos, y el ID de la base viene de Doppler.
 */

import { PATRON_EMAIL, type FilaAlta, type ResultadoFila } from './alta-miembros.ts';

/** Nombres de las columnas de la base de Notion. */
export const COLUMNAS = {
  nombre: 'Nombre completo',
  correo: 'Correo',
  acceso: 'Acceso plataforma',
  fecha: 'Fecha alta plataforma',
  resultado: 'Resultado alta plataforma',
  prueba: 'Registro de prueba',
} as const;

export const ACCESO = {
  pendiente: 'Pendiente',
  dadoDeAlta: 'Dado de alta',
  error: 'Error',
} as const;

/** Filtro de la consulta: filas pendientes que no son de prueba. */
export function filtroPendientes(): Record<string, unknown> {
  return {
    and: [
      { property: COLUMNAS.acceso, select: { equals: ACCESO.pendiente } },
      { property: COLUMNAS.prueba, checkbox: { equals: false } },
    ],
  };
}

/** Lo mínimo que se usa de una página devuelta por la API de Notion. */
export interface PaginaNotion {
  id: string;
  properties: Record<string, unknown>;
}

/** Una fila lista para el alta, con la página de Notion de la que salió. */
export interface FilaNotion extends FilaAlta {
  paginaId: string;
}

export interface ListaNotion {
  filas: FilaNotion[];
  /** Filas descartadas antes del alta, con su motivo. */
  descartadas: { paginaId: string; motivo: string }[];
}

/** Une el texto plano de un título o texto enriquecido de Notion. */
function textoPlano(valor: unknown): string {
  if (!Array.isArray(valor)) return '';
  return valor
    .map((parte) => (typeof parte === 'object' && parte !== null && 'plain_text' in parte ? String(parte.plain_text) : ''))
    .join('')
    .trim();
}

function leerNombre(propiedades: Record<string, unknown>): string {
  const prop = propiedades[COLUMNAS.nombre] as { title?: unknown } | undefined;
  return textoPlano(prop?.title);
}

function leerCorreo(propiedades: Record<string, unknown>): string {
  const prop = propiedades[COLUMNAS.correo] as { email?: unknown } | undefined;
  return typeof prop?.email === 'string' ? prop.email.trim().toLowerCase() : '';
}

/**
 * Convierte las páginas de Notion en filas de alta. Descarta (con motivo) las
 * que no tienen correo válido o nombre, y los correos repetidos.
 */
export function leerPaginasNotion(paginas: readonly PaginaNotion[]): ListaNotion {
  const filas: FilaNotion[] = [];
  const descartadas: ListaNotion['descartadas'] = [];
  const vistos = new Set<string>();

  paginas.forEach((pagina, i) => {
    const correo = leerCorreo(pagina.properties);
    const nombre = leerNombre(pagina.properties);

    if (correo === '') {
      descartadas.push({ paginaId: pagina.id, motivo: 'falta el correo' });
      return;
    }
    if (!PATRON_EMAIL.test(correo) || correo.length > 254) {
      descartadas.push({ paginaId: pagina.id, motivo: 'correo inválido' });
      return;
    }
    if (nombre === '') {
      descartadas.push({ paginaId: pagina.id, motivo: 'falta el nombre' });
      return;
    }
    if (vistos.has(correo)) {
      descartadas.push({ paginaId: pagina.id, motivo: 'correo repetido en otra fila pendiente' });
      return;
    }
    vistos.add(correo);
    // El DISC no está en Notion: el código se asigna aparte.
    filas.push({ paginaId: pagina.id, linea: i + 1, correo, nombre, codigoDisc: null });
  });

  return { filas, descartadas };
}

/** Texto enriquecido de Notion (máximo 2000 caracteres por bloque). */
function texto(contenido: string): { rich_text: { text: { content: string } }[] } {
  return { rich_text: [{ text: { content: contenido.slice(0, 2000) } }] };
}

/**
 * Propiedades que se escriben en la página tras el alta.
 * `fecha` es la fecha del alta en formato AAAA-MM-DD.
 */
export function propiedadesDeResultado(resultado: ResultadoFila, fecha: string): Record<string, unknown> {
  if (resultado.error) {
    const alcanzo = resultado.acciones.length > 0 ? ` (alcanzó: ${resultado.acciones.join(', ')})` : '';
    return {
      [COLUMNAS.acceso]: { select: { name: ACCESO.error } },
      [COLUMNAS.resultado]: texto(`${fecha}: ${resultado.error}${alcanzo}`),
    };
  }
  return {
    [COLUMNAS.acceso]: { select: { name: ACCESO.dadoDeAlta } },
    [COLUMNAS.fecha]: { date: { start: fecha } },
    [COLUMNAS.resultado]: texto(`${fecha}: ${resultado.acciones.join(', ')}`),
  };
}

/** Propiedades para una fila descartada antes del alta. */
export function propiedadesDeDescarte(motivo: string, fecha: string): Record<string, unknown> {
  return {
    [COLUMNAS.acceso]: { select: { name: ACCESO.error } },
    [COLUMNAS.resultado]: texto(`${fecha}: ${motivo}`),
  };
}
