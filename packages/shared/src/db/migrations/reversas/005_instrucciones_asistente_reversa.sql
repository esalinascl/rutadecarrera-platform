-- ============================================================================
-- Reversa de la migración 005 (instrucciones privadas del asistente)
-- ============================================================================
-- Solo si hay que volver atrás. BORRA el texto publicado: se puede volver a
-- publicar desde el repo privado del asistente. Pedir el OK de Eduardo antes
-- de correrla en producción. No toca 001, 003 ni 004. Repetible y atómica.
-- ============================================================================

BEGIN;

DROP TABLE IF EXISTS instrucciones_asistente;

COMMIT;
