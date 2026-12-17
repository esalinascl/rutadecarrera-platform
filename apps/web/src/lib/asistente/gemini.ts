/**
 * @file lib/asistente/gemini.ts
 * @description Llamada a Gemini del Asistente de Empleabilidad, con las
 * instrucciones como `systemInstruction` (no como un turno más). Traído del
 * repo de pruebas del asistente (src/lib/gemini.ts), sin adjuntos: en la
 * primera versión de producción solo hay texto (criterio 8).
 */

export interface Turno {
  role: 'user' | 'model';
  content: string;
}

export interface ConfigGemini {
  apiKey: string;
  model: string;
  /** Inyectable para tests. */
  fetch?: typeof fetch;
  /** Tope de espera; con unas 60 mil palabras de instrucciones tarda varios segundos. */
  timeoutMs?: number;
}

export interface RespuestaGemini {
  text: string;
  truncated: boolean;
}

/**
 * Error de Gemini que guarda solo el código HTTP. A propósito NO guarda el
 * cuerpo: podría repetir parte de la conversación, y eso no va a los logs.
 */
export class ErrorGemini extends Error {
  constructor(public readonly status: number) {
    super(`Gemini respondió ${status}`);
    this.name = 'ErrorGemini';
  }
}

interface CuerpoRespuesta {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
}

const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const ESPERA_POR_DEFECTO = 50_000;

export async function preguntarAGemini(
  instruccion: string,
  turnos: Turno[],
  config: ConfigGemini,
): Promise<RespuestaGemini> {
  const hacerFetch = config.fetch ?? fetch;
  const respuesta = await hacerFetch(`${URL_BASE}/${encodeURIComponent(config.model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instruccion }] },
      contents: turnos.map((t) => ({ role: t.role, parts: [{ text: t.content }] })),
      generationConfig: { temperature: 0.4 },
    }),
    signal: AbortSignal.timeout(config.timeoutMs ?? ESPERA_POR_DEFECTO),
  });

  if (!respuesta.ok) throw new ErrorGemini(respuesta.status);

  const datos = (await respuesta.json()) as CuerpoRespuesta;
  const candidato = datos.candidates?.[0];
  const text = candidato?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) throw new ErrorGemini(502);

  return { text, truncated: candidato?.finishReason === 'MAX_TOKENS' };
}
