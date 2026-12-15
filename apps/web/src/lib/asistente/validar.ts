/**
 * @file lib/asistente/validar.ts
 * @description Valida el cuerpo que manda la pantalla del asistente.
 * Funciones puras: la ruta solo traduce el resultado a una respuesta HTTP.
 */

import type { Turno } from './gemini';

/** Topes para que una petición no cueste demasiado (memoria, tokens). */
export const LIMITES = {
  maxTurnos: 40,
  maxCaracteresPorTurno: 8_000,
} as const;

export type ResultadoValidacion =
  | { ok: true; turnos: Turno[] }
  | { ok: false; estado: 400 | 403; error: string };

const ERROR_FORMATO = 'Falta la conversación o tiene un formato inválido.';

/**
 * Acepta `{ turns: [{ role: 'user' | 'assistant', content }] }`.
 * - El último turno debe ser una pregunta del consultor.
 * - Archivos adjuntos: rechazados (criterio 8, apagados en esta versión).
 * - Cualquier `usuario_id` u otro campo se ignora: la identidad sale de la sesión.
 */
export function validarCuerpo(cuerpo: unknown): ResultadoValidacion {
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    return { ok: false, estado: 400, error: ERROR_FORMATO };
  }
  const { turns, documents } = cuerpo as { turns?: unknown; documents?: unknown };

  if (documents !== undefined && !(Array.isArray(documents) && documents.length === 0)) {
    return { ok: false, estado: 403, error: 'Los archivos adjuntos no están habilitados.' };
  }

  if (!Array.isArray(turns) || turns.length === 0 || turns.length > LIMITES.maxTurnos) {
    return { ok: false, estado: 400, error: ERROR_FORMATO };
  }

  const turnos: Turno[] = [];
  for (const t of turns) {
    if (typeof t !== 'object' || t === null) return { ok: false, estado: 400, error: ERROR_FORMATO };
    const { role, content } = t as { role?: unknown; content?: unknown };
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return { ok: false, estado: 400, error: ERROR_FORMATO };
    }
    if (content.length > LIMITES.maxCaracteresPorTurno) {
      return { ok: false, estado: 400, error: 'Un mensaje es demasiado largo.' };
    }
    if (content.trim()) turnos.push({ role: role === 'assistant' ? 'model' : 'user', content });
  }

  if (turnos.length === 0 || turnos[turnos.length - 1]?.role !== 'user') {
    return { ok: false, estado: 400, error: 'El último mensaje debe ser una pregunta del consultor.' };
  }
  return { ok: true, turnos };
}
