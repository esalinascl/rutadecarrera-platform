/**
 * Pruebas de la migración 005: instrucciones privadas del Asistente de
 * Empleabilidad. Se escriben ANTES de la migración (TDD, mandato 3).
 *
 * Regla: el texto del asistente es conocimiento de Ruta de Carrera y este
 * repositorio es público. La tabla solo la lee y escribe el servidor
 * (`service_role`); ni `anon` ni un miembro con sesión pueden verla.
 */

import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { comoIdentidad, crearBaseConMigraciones, type Identidad } from './helpers/supabase-emulado';

const USUARIO_A = '11111111-1111-4111-8111-111111111111';

const comoA: Identidad = { rol: 'authenticated', uid: USUARIO_A };
const anonimo: Identidad = { rol: 'anon' };
const sistema: Identidad = { rol: 'service_role' };

const MIGRACIONES = [
  '001_init_schema.sql',
  '003_auth_rls.sql',
  '004_codigos_disc.sql',
  '005_instrucciones_asistente.sql',
];
const BLOQUEADO = { code: '42501' };
const HASH = 'a'.repeat(64);

let db: PGlite;

beforeEach(async () => {
  db = await crearBaseConMigraciones(MIGRACIONES);
  await db.exec(`INSERT INTO auth.users (id, email) VALUES ('${USUARIO_A}', 'a@ejemplo.cl');`);
  await comoIdentidad(
    db,
    sistema,
    `INSERT INTO instrucciones_asistente (clave, contenido, sha256) VALUES ('sin_documentos', 'texto ficticio', $1)`,
    [HASH],
  );
});

afterEach(async () => {
  await db.close();
});

describe('instrucciones_asistente — nadie fuera del servidor la lee', () => {
  it('anon no puede leer', async () => {
    await expect(comoIdentidad(db, anonimo, 'SELECT * FROM instrucciones_asistente')).rejects.toMatchObject(
      BLOQUEADO,
    );
  });

  it('un miembro con sesión no puede leer', async () => {
    await expect(comoIdentidad(db, comoA, 'SELECT * FROM instrucciones_asistente')).rejects.toMatchObject(
      BLOQUEADO,
    );
  });

  it('el servidor (service_role) sí lee', async () => {
    const { rows } = await comoIdentidad<{ contenido: string }>(
      db,
      sistema,
      `SELECT contenido FROM instrucciones_asistente WHERE clave = 'sin_documentos'`,
    );
    expect(rows).toEqual([{ contenido: 'texto ficticio' }]);
  });
});

describe('instrucciones_asistente — nadie fuera del servidor la escribe', () => {
  it('un miembro no puede insertar', async () => {
    await expect(
      comoIdentidad(
        db,
        comoA,
        `INSERT INTO instrucciones_asistente (clave, contenido, sha256) VALUES ('con_documentos', 'x', $1)`,
        [HASH],
      ),
    ).rejects.toMatchObject(BLOQUEADO);
  });

  it('un miembro no puede cambiar el texto', async () => {
    await expect(
      comoIdentidad(db, comoA, `UPDATE instrucciones_asistente SET contenido = 'otro'`),
    ).rejects.toMatchObject(BLOQUEADO);
  });

  it('anon no puede borrar', async () => {
    await expect(comoIdentidad(db, anonimo, 'DELETE FROM instrucciones_asistente')).rejects.toMatchObject(
      BLOQUEADO,
    );
  });

  it('el servidor puede actualizar (upsert del script de publicación)', async () => {
    await comoIdentidad(
      db,
      sistema,
      `INSERT INTO instrucciones_asistente (clave, contenido, sha256) VALUES ('sin_documentos', 'nuevo', $1)
       ON CONFLICT (clave) DO UPDATE SET contenido = EXCLUDED.contenido, sha256 = EXCLUDED.sha256`,
      [HASH],
    );
    const { rows } = await comoIdentidad<{ contenido: string }>(db, sistema, 'SELECT contenido FROM instrucciones_asistente');
    expect(rows).toEqual([{ contenido: 'nuevo' }]);
  });
});

describe('instrucciones_asistente — datos válidos', () => {
  it('solo acepta las dos claves conocidas', async () => {
    await expect(
      comoIdentidad(
        db,
        sistema,
        `INSERT INTO instrucciones_asistente (clave, contenido, sha256) VALUES ('otra', 'x', $1)`,
        [HASH],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('rechaza contenido vacío', async () => {
    await expect(
      comoIdentidad(
        db,
        sistema,
        `INSERT INTO instrucciones_asistente (clave, contenido, sha256) VALUES ('con_documentos', '   ', $1)`,
        [HASH],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  it('rechaza un sha256 mal formado', async () => {
    await expect(
      comoIdentidad(
        db,
        sistema,
        `INSERT INTO instrucciones_asistente (clave, contenido, sha256) VALUES ('con_documentos', 'x', 'corto')`,
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });
});
