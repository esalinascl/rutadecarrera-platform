/**
 * @file types/index.ts
 * @description Tipos compartidos para el Asistente de Empleabilidad
 *
 * Contiene definiciones de tipos e interfaces utilizadas en toda la plataforma:
 * - User: Información del usuario
 * - Conversation: Sesión de chat
 * - Message: Mensaje individual
 * - Analysis: Análisis de empleabilidad
 * - ChatRequest/ChatResponse: Interfaces de API
 * - GeminiMessage: Formato para Gemini API
 */

/**
 * Fecha en formato ISO 8601 con zona horaria (ej. "2026-09-24T10:30:00.000Z").
 *
 * Es lo que Supabase devuelve para columnas TIMESTAMPTZ y lo que viaja por JSON
 * en la API. No se usa `Date` porque no sobrevive la serialización.
 */
export type IsoDateString = string;

/**
 * Rol de un usuario (AD-9 → A). Lo asigna el sistema, nunca el propio usuario:
 * todos nacen como "cliente" y solo `service_role` puede cambiarlo.
 */
export type RolUsuario = 'cliente' | 'consultor' | 'admin';

/**
 * Usuario registrado en la plataforma.
 * Refleja exactamente la tabla `usuarios` (migraciones 001_init_schema.sql y
 * 003_auth_rls.sql, esta última agrega `rol`).
 *
 * @example
 * const user: User = {
 *   id: "uuid-123",
 *   email: "user@example.com",
 *   nombre: "Juan Pérez",
 *   contexto_inicial: { situacion: "Desempleado" },
 *   creado_en: "2026-09-24T10:30:00.000Z",
 *   actualizado_en: "2026-09-24T10:30:00.000Z",
 *   rol: "cliente"
 * }
 */
export interface User {
  id: string;
  email: string;
  nombre: string;
  contexto_inicial: ContextoInicial | null;
  creado_en: IsoDateString;
  actualizado_en: IsoDateString;
  rol: RolUsuario;
}

/**
 * Código DISC asignado a un miembro de la Red (migración 004).
 * Solo el sistema lo crea o cambia; el miembro solo puede leer el suyo.
 */
export interface CodigoDisc {
  usuario_id: string;
  codigo: string;
  asignado_en: IsoDateString;
}

/**
 * Instrucciones privadas del Asistente de Empleabilidad (migración 005).
 * El texto NO vive en este repositorio (es público): lo publica el repo
 * privado del asistente con su script, y solo lo lee el servidor.
 */
export interface InstruccionAsistente {
  clave: 'sin_documentos' | 'con_documentos';
  contenido: string;
  sha256: string;
  actualizado_en: IsoDateString;
}

/**
 * Contexto inicial proporcionado por el usuario
 * Se utiliza para personalizar las respuestas de Gemini
 */
export interface ContextoInicial {
  situacion?: string;
  objetivo?: string;
  habilidades?: string[];
  experiencia?: string;
  industria_actual?: string;
  industria_objetivo?: string;
  notas_adicionales?: string;
}

/**
 * Conversación entre usuario y asistente.
 * Refleja exactamente la tabla `conversaciones`.
 *
 * @example
 * const conversation: Conversation = {
 *   id: "conv-456",
 *   usuario_id: "uuid-123",
 *   titulo: "Primera sesión de coaching",
 *   creado_en: "2026-09-24T10:30:00.000Z",
 *   actualizado_en: "2026-09-24T10:30:00.000Z"
 * }
 */
export interface Conversation {
  id: string;
  usuario_id: string;
  titulo: string | null;
  creado_en: IsoDateString;
  actualizado_en: IsoDateString;
}

/**
 * Mensaje individual en una conversación.
 * Refleja exactamente la tabla `mensajes`. El nombre `tokens_usage` viene del
 * modelo de datos de la SPEC.
 *
 * @example
 * const message: Message = {
 *   id: "msg-789",
 *   conversacion_id: "conv-456",
 *   rol: "user",
 *   contenido: "¿Cómo puedo mejorar mi CV?",
 *   tokens_usage: 45,
 *   creado_en: "2026-09-24T10:30:00.000Z"
 * }
 */
export interface Message {
  id: string;
  conversacion_id: string;
  rol: 'user' | 'assistant';
  contenido: string;
  tokens_usage: number | null;
  creado_en: IsoDateString;
}

/**
 * Análisis de empleabilidad del usuario.
 * Refleja exactamente la tabla `analisis`. `tipo` es texto libre hasta que la
 * TASK 16 defina la lista cerrada de tipos (la SPEC no la restringe).
 *
 * @example
 * const analysis: Analysis = {
 *   id: "anl-101",
 *   usuario_id: "uuid-123",
 *   tipo: "empleabilidad",
 *   resultado: { fortalezas: [...], brechas: [...], recomendaciones: [...], proximos_pasos: [...] },
 *   creado_en: "2026-09-24T10:30:00.000Z"
 * }
 */
export interface Analysis {
  id: string;
  usuario_id: string;
  tipo: string | null;
  resultado: AnalysisResult | null;
  creado_en: IsoDateString;
}

/**
 * Resultado de análisis con insights detallados
 */
export interface AnalysisResult {
  fortalezas: string[];
  brechas: string[];
  recomendaciones: string[];
  proximos_pasos: string[];
  puntuacion_empleabilidad?: number;
  resumen?: string;
}

/**
 * Request para enviar un mensaje al chat
 *
 * @example
 * const chatRequest: ChatRequest = {
 *   usuario_id: "uuid-123",
 *   conversacion_id: "conv-456",
 *   mensaje: "¿Qué roles se alinean con mi perfil?",
 *   contexto: { situacion: "Desempleado" }
 * }
 */
export interface ChatRequest {
  usuario_id: string;
  conversacion_id?: string;
  mensaje: string;
  contexto?: ContextoInicial;
  historial?: GeminiMessage[];
}

/**
 * Response del endpoint de chat
 * Contiene la respuesta del asistente y metadata
 *
 * @example
 * const chatResponse: ChatResponse = {
 *   respuesta: "Basado en tu perfil...",
 *   tokens_used: 250,
 *   id_mensaje: "msg-789",
 *   conversacion_id: "conv-456"
 * }
 */
export interface ChatResponse {
  respuesta: string;
  tokens_used: number;
  id_mensaje: string;
  conversacion_id: string;
  timestamp: IsoDateString;
}

/**
 * Formato de mensaje para Gemini API
 * Sigue el estándar de Gemini Pro
 *
 * @example
 * const geminiMsg: GeminiMessage = {
 *   role: "user",
 *   parts: [{ text: "Hola, soy Juan" }]
 * }
 */
export interface GeminiMessage {
  role: 'user' | 'model';
  parts: Array<{
    text: string;
  }>;
}

/**
 * Request para análisis de empleabilidad
 */
export interface AnalysisRequest {
  usuario_id: string;
  conversacion_id: string;
  tipo: 'empleabilidad' | 'potencial' | 'brecha-skills';
  historial?: Message[];
}

/**
 * Request para análisis con contexto completo
 */
export interface AnalysisContextRequest extends AnalysisRequest {
  contexto?: ContextoInicial;
}

/**
 * Opciones para llamadas a Gemini
 */
export interface GeminiCallOptions {
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
  /** Obligatorio, sin default: debe venir de GEMINI_MODEL (los modelos se descontinúan). */
  model: string;
  topK?: number;
  topP?: number;
}

/**
 * Respuesta de Gemini API
 */
export interface GeminiResponse {
  response: string;
  tokensUsed: number;
  model: string;
  finishReason?: string;
}

/**
 * Error estructurado de validación
 */
export interface ValidationError {
  campo: string;
  mensaje: string;
  tipo: string;
}

/**
 * Respuesta de validación
 */
export interface ValidationResult {
  valido: boolean;
  errores?: ValidationError[];
}

/**
 * Metadata de API response
 */
export interface ApiResponseMeta {
  timestamp: IsoDateString;
  version: string;
  requestId: string;
}

/**
 * Respuesta estándar de API
 */
export interface ApiResponse<T> {
  datos?: T;
  error?: string;
  meta: ApiResponseMeta;
}

/**
 * Configuración del sistema para Gemini
 */
export interface GeminiSystemConfig {
  modelo: string;
  temperatura: number;
  maxTokens: number;
  timeout: number;
  knowledgeBase: string;
}

/**
 * Cache entry para respuestas
 */
export interface CacheEntry<T> {
  clave: string;
  valor: T;
  expira_en: IsoDateString;
  creado_en: IsoDateString;
}

/**
 * Estadísticas de uso de la API
 */
export interface UsageStats {
  usuario_id: string;
  total_mensajes: number;
  total_tokens: number;
  promedio_tokens_por_mensaje: number;
  total_conversaciones: number;
  periodo: {
    inicio: IsoDateString;
    fin: IsoDateString;
  };
}
