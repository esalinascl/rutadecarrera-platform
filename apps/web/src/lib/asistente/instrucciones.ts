/**
 * @file lib/asistente/instrucciones.ts
 * @description Lee las instrucciones privadas del asistente (tabla
 * `instrucciones_asistente`, migración 005) con caché en memoria.
 *
 * El texto NO está en este repositorio (es público): lo publica el repo
 * privado del asistente. Aquí solo se lee, se verifica su huella sha256 y se
 * guarda unos minutos para no consultar la base en cada mensaje.
 * Lógica pura con la fuente inyectada; la conexión real está en
 * `instrucciones-supabase.ts`.
 */

import { createHash } from 'node:crypto';

export type ClaveInstruccion = 'sin_documentos' | 'con_documentos';

export interface FilaInstruccion {
  contenido: string;
  sha256: string;
}

/** Devuelve la fila, `null` si no existe, o lanza si la base falla. */
export type FuenteInstrucciones = (clave: ClaveInstruccion) => Promise<FilaInstruccion | null>;

export interface OpcionesLector {
  /** Cuánto dura la caché (por defecto 5 minutos). */
  ttlMs?: number;
  ahora?: () => number;
}

const CINCO_MINUTOS = 5 * 60_000;

export function huellaSha256(texto: string): string {
  return createHash('sha256').update(texto, 'utf8').digest('hex');
}

/**
 * Crea un lector con caché. Devuelve el texto, o `null` si no se pudo obtener
 * un texto íntegro (criterio 6: sin instrucciones no se llama a Gemini).
 * Un error nunca queda en caché: la siguiente petición vuelve a intentar.
 */
export function crearLectorInstrucciones(fuente: FuenteInstrucciones, opciones: OpcionesLector = {}) {
  const ttl = opciones.ttlMs ?? CINCO_MINUTOS;
  const ahora = opciones.ahora ?? Date.now;
  const cache = new Map<ClaveInstruccion, { texto: string; vence: number }>();

  return async function leerInstruccion(clave: ClaveInstruccion): Promise<string | null> {
    const guardada = cache.get(clave);
    if (guardada && guardada.vence > ahora()) return guardada.texto;

    let fila: FilaInstruccion | null;
    try {
      fila = await fuente(clave);
    } catch (error) {
      // Solo el tipo: el mensaje de la base no aporta y no debe crecer el log.
      console.error('No se pudieron leer las instrucciones del asistente', {
        clave,
        tipo: error instanceof Error ? error.name : 'desconocido',
      });
      return null;
    }

    if (!fila || !fila.contenido.trim()) {
      console.error('Faltan las instrucciones del asistente en la base', { clave });
      return null;
    }
    if (huellaSha256(fila.contenido) !== fila.sha256) {
      console.error('La huella de las instrucciones del asistente no coincide', { clave });
      return null;
    }

    cache.set(clave, { texto: fila.contenido, vence: ahora() + ttl });
    return fila.contenido;
  };
}
