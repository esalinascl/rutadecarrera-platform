/**
 * @file lib/asistente/instrucciones-supabase.ts
 * @description Conecta el lector de instrucciones con Supabase usando la
 * `service_role` (la tabla no tiene políticas para usuarios). SOLO servidor:
 * nunca se importa desde un componente de cliente (lo vigila
 * `__tests__/seguridad-service-role.test.ts`).
 */

import { createClient } from '@supabase/supabase-js';
import { leerConfigSupabase } from '@rcp/shared/db';
import { crearLectorInstrucciones, type FuenteInstrucciones } from './instrucciones';

const fuenteSupabase: FuenteInstrucciones = async (clave) => {
  const { url, serviceRoleKey } = leerConfigSupabase();
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .from('instrucciones_asistente')
    .select('contenido, sha256')
    .eq('clave', clave)
    .maybeSingle();
  if (error) throw new Error(`instrucciones_asistente: ${error.code ?? 'error'}`);
  return data;
};

/** Lector único por proceso (la caché se comparte entre peticiones). */
export const leerInstruccion = crearLectorInstrucciones(fuenteSupabase);
