# Asistente de Empleabilidad (área de miembros)

Chat con IA para los miembros de la Red (rol consultor o admin) en
`/red/herramientas/asistente`. Plan aprobado por Eduardo el 2026-12-15
(«Asistente de Empleabilidad en rutadecarrera.com»).

## Qué NO está en este repo

Este repositorio es **público**. Las instrucciones y el conocimiento del
asistente son de Ruta de Carrera y viven en la tabla privada
`instrucciones_asistente` (migración 005): solo la lee el servidor con la
`service_role`; `anon` y los miembros no pueden verla. El texto lo publica el
repo **privado** `ruta-de-carrera-asistente` con su script de publicación.
`src/__tests__/sin-conocimiento-en-el-repo.test.ts` falla si alguien lo copia aquí.

## Cómo funciona

| Pieza | Dónde |
|---|---|
| Interruptor (`ASISTENTE_HABILITADO=si`) | `lib/asistente/habilitado.ts` |
| Página | `app/red/herramientas/asistente/` |
| API (`POST /api/consultor/asistente`) | `app/api/consultor/asistente/route.ts` → `lib/asistente/manejador.ts` |
| Lectura de instrucciones (caché 5 min, verifica sha256) | `lib/asistente/instrucciones*.ts` |
| Gemini (`systemInstruction`) | `lib/asistente/gemini.ts` |

- Apagado: no aparece en el menú, la página da 404 y la API también.
- Sin sesión: 401. Con sesión pero sin rol de miembro: 403. La identidad sale
  solo de la sesión.
- Límite: 20 mensajes cada 10 minutos por miembro (en memoria).
- Sin instrucciones íntegras en la base: 503 y no se llama a Gemini.
- Archivos adjuntos: rechazados en esta versión (403).
- No se guarda nada: ni conversaciones ni contenido en los logs (solo tipo y
  código de error).
- La pantalla pide **datos anonimizados** (decisión de Eduardo del 2026-12-15:
  clave de Gemini gratuita, solo con datos anonimizados).

## Para encenderlo (en este orden)

1. Aplicar la migración 005 en **staging**, publicar las instrucciones desde el
   repo privado y probar. Después, con el OK de Eduardo, lo mismo en producción.
2. Confirmar en Vercel que el entorno tiene `GEMINI_API_KEY`, `GEMINI_MODEL`,
   `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
3. Consentimientos del consultor y del cliente revisados por el abogado.
4. Recién entonces, `ASISTENTE_HABILITADO=si` en Doppler (OK de Eduardo).
