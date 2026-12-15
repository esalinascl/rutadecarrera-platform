/**
 * @file lib/asistente/manejador.ts
 * @description Lógica de `POST /api/consultor/asistente`, con dependencias
 * inyectadas para probarla sin Supabase ni Gemini. Criterios EARS del plan
 * «Asistente de Empleabilidad en rutadecarrera.com» (2026-12-15):
 *  3. sin sesión o sin rol de miembro → 401/403, sin llamar a Gemini;
 *  4. la identidad sale solo de la sesión;
 *  5–6. instrucciones solo desde el servidor; si faltan, error neutro y sin Gemini;
 *  8. adjuntos rechazados;
 *  9. nada del contenido llega a los logs;
 * 10. límite de mensajes → 429;
 * 12. apagado → 404.
 */

import type { EstadoMiembro } from '../red/miembro';
import type { LecturaJson } from '../http/cuerpo-acotado';
import { ErrorGemini, type RespuestaGemini, type Turno } from './gemini';
import type { ClaveInstruccion } from './instrucciones';
import { validarCuerpo } from './validar';

export interface DependenciasAsistente {
  habilitado: () => boolean;
  leerMiembro: () => Promise<EstadoMiembro>;
  leerJson: () => Promise<LecturaJson>;
  permitir: (usuarioId: string) => boolean;
  leerInstruccion: (clave: ClaveInstruccion) => Promise<string | null>;
  preguntar: (instruccion: string, turnos: Turno[]) => Promise<RespuestaGemini>;
}

export interface Resultado {
  estado: number;
  cuerpo: Record<string, unknown>;
}

const ERROR_GENERICO = 'No se pudo generar una respuesta. Intenta nuevamente.';

export async function atenderAsistente(deps: DependenciasAsistente): Promise<Resultado> {
  if (!deps.habilitado()) return { estado: 404, cuerpo: { error: 'No encontrado' } };

  const miembro = await deps.leerMiembro();
  if (miembro.estado === 'sin-sesion') return { estado: 401, cuerpo: { error: 'No autenticado' } };
  if (miembro.estado === 'no-miembro') return { estado: 403, cuerpo: { error: 'Solo para miembros de la Red' } };

  const lectura = await deps.leerJson();
  if (!lectura.ok) return { estado: lectura.estado, cuerpo: { error: lectura.error } };

  const validacion = validarCuerpo(lectura.datos);
  if (!validacion.ok) return { estado: validacion.estado, cuerpo: { error: validacion.error } };

  if (!deps.permitir(miembro.id)) {
    return { estado: 429, cuerpo: { error: 'Llegaste al límite de mensajes. Intenta de nuevo en unos minutos.' } };
  }

  const instruccion = await deps.leerInstruccion('sin_documentos');
  if (!instruccion) return { estado: 503, cuerpo: { error: ERROR_GENERICO } };

  try {
    const respuesta = await deps.preguntar(instruccion, validacion.turnos);
    return { estado: 200, cuerpo: { text: respuesta.text, truncated: respuesta.truncated } };
  } catch (error) {
    // Solo el tipo y el código: nunca el mensaje ni nada de la conversación (criterio 9).
    console.error('Error del asistente', {
      tipo: error instanceof Error ? error.name : 'desconocido',
      estado: error instanceof ErrorGemini ? error.status : undefined,
    });
    return { estado: 502, cuerpo: { error: ERROR_GENERICO } };
  }
}
