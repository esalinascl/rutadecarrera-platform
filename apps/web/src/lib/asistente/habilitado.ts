/**
 * @file lib/asistente/habilitado.ts
 * @description Interruptor del Asistente de Empleabilidad.
 *
 * Apagado por defecto (plan 2026-12-15, criterio 12): el asistente no aparece
 * en el menú, su página da 404 y su API también, hasta que Eduardo lo encienda
 * con `ASISTENTE_HABILITADO=si` en Doppler. Cualquier otro valor = apagado.
 */
export function asistenteHabilitado(env: Record<string, string | undefined> = process.env): boolean {
  return env.ASISTENTE_HABILITADO?.trim().toLowerCase() === 'si';
}
