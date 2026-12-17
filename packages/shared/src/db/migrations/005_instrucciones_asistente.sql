-- ============================================================================
-- Ruta de Carrera — Migración 005: instrucciones privadas del asistente
-- ============================================================================
-- Plan «Asistente de Empleabilidad en rutadecarrera.com» (2026-12-15),
-- decisión 2: el conocimiento y las instrucciones del asistente NO viven en
-- este repositorio, que es público. Viven en esta tabla, que solo lee y
-- escribe el servidor. Los tests que definen este comportamiento están en
-- `src/__tests__/instrucciones-asistente.test.ts` y se escribieron ANTES.
--
-- Qué hace:
--   1. Crea `instrucciones_asistente`: una fila por variante del texto
--      ('sin_documentos' y 'con_documentos'), con su huella sha256.
--   2. Cierra todo a `anon` y `authenticated` (sin GRANT y sin políticas):
--      solo `service_role` la usa. El texto lo publica el repo PRIVADO del
--      asistente con su propio script.
--
-- No cambia datos. Repetible y atómica (va dentro de una transacción).
-- Orden de despliegue: primero STAGING, verificar, y recién después PRODUCCIÓN.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS instrucciones_asistente (
  clave          VARCHAR(32) PRIMARY KEY CHECK (clave IN ('sin_documentos', 'con_documentos')),
  contenido      TEXT NOT NULL CHECK (btrim(contenido) <> ''),
  sha256         CHAR(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE instrucciones_asistente ENABLE ROW LEVEL SECURITY;

-- Sin GRANT ni políticas para usuarios: con RLS activo y sin privilegios,
-- `anon` y `authenticated` no pueden ni leer ni escribir.
REVOKE ALL ON instrucciones_asistente FROM anon, authenticated;

COMMIT;
