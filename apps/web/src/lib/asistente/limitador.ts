/**
 * @file lib/asistente/limitador.ts
 * @description Límite de mensajes por miembro (criterio 10).
 * En memoria, como `/api/chat`: se reinicia con el proceso y no se comparte
 * entre instancias (no hay Redis en el stack). Basta para cortar abusos de una
 * sesión; el costo real lo acota además la cuota de la clave de Gemini.
 */

export interface OpcionesLimitador {
  max: number;
  ventanaMs: number;
  ahora?: () => number;
}

export function crearLimitador({ max, ventanaMs, ahora = Date.now }: OpcionesLimitador) {
  const cuentas = new Map<string, { usados: number; reinicio: number }>();
  return function permitir(clave: string): boolean {
    const t = ahora();
    const entrada = cuentas.get(clave);
    if (!entrada || t >= entrada.reinicio) {
      cuentas.set(clave, { usados: 1, reinicio: t + ventanaMs });
      return true;
    }
    if (entrada.usados >= max) return false;
    entrada.usados += 1;
    return true;
  };
}
