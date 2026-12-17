/**
 * @file scripts/dependencias-supabase.ts
 * @description Acceso a Supabase (clave de servicio) que usan los scripts de
 * alta de miembros: `alta-miembros.ts` (CSV) y `alta-desde-notion.ts` (Notion).
 * Solo imprime correos y acciones, nunca claves ni tokens.
 */

import { createClient } from '@supabase/supabase-js';
import type { DependenciasAlta, RolCuenta } from '../src/admin/alta-miembros.ts';

/** Convierte un error de Supabase en un Error con solo su mensaje (sin datos de la petición). */
function fallar(operacion: string, error: { message: string } | null): void {
  if (error) throw new Error(`${operacion}: ${error.message}`);
}

export function crearDependenciasSupabase(url: string, claveServicio: string): DependenciasAlta {
  const supabase = createClient(url, claveServicio, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    async buscarUsuarioPorCorreo(correo) {
      const { data, error } = await supabase.from('usuarios').select('id, rol').eq('email', correo).maybeSingle();
      fallar('buscar usuario', error);
      return data ? { id: data.id as string, rol: data.rol as RolCuenta } : null;
    },
    async crearUsuario(correo, nombre) {
      // email_confirm: la cuenta queda lista para el Magic Link, sin correo de confirmación.
      const { data, error } = await supabase.auth.admin.createUser({
        email: correo,
        email_confirm: true,
        user_metadata: { nombre },
      });
      fallar('crear cuenta', error);
      if (!data.user) throw new Error('crear cuenta: Supabase no devolvió el usuario');
      return { id: data.user.id };
    },
    async fijarRolConsultor(id) {
      // Solo sube a quien es cliente: nunca baja a un admin.
      const { error } = await supabase.from('usuarios').update({ rol: 'consultor' }).eq('id', id).eq('rol', 'cliente');
      fallar('fijar rol', error);
    },
    async leerCodigo(id) {
      const { data, error } = await supabase.from('codigos_disc').select('codigo').eq('usuario_id', id).maybeSingle();
      fallar('leer código', error);
      return (data?.codigo as string | undefined) ?? null;
    },
    async buscarDuenoDeCodigo(codigo) {
      const { data, error } = await supabase.from('codigos_disc').select('usuario_id').eq('codigo', codigo).maybeSingle();
      fallar('buscar código', error);
      return (data?.usuario_id as string | undefined) ?? null;
    },
    async asignarCodigo(id, codigo) {
      const { error } = await supabase
        .from('codigos_disc')
        .upsert({ usuario_id: id, codigo, asignado_en: new Date().toISOString() }, { onConflict: 'usuario_id' });
      fallar('asignar código', error);
    },
  };
}
