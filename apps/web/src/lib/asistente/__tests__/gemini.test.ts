import { describe, expect, it, vi } from 'vitest';
import { ErrorGemini, preguntarAGemini } from '../gemini';

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('preguntarAGemini', () => {
  it('manda las instrucciones como systemInstruction y la clave en el encabezado', async () => {
    const fetchFalso = vi.fn(async () =>
      respuestaJson({ candidates: [{ content: { parts: [{ text: 'ho' }, { text: 'la' }] }, finishReason: 'STOP' }] }),
    );
    const r = await preguntarAGemini('instr', [{ role: 'user', content: 'pregunta' }], {
      apiKey: 'clave-ficticia',
      model: 'modelo-x',
      fetch: fetchFalso as unknown as typeof fetch,
    });
    expect(r).toEqual({ text: 'hola', truncated: false });

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/models/modelo-x:generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('clave-ficticia');
    const cuerpo = JSON.parse(String(init.body));
    expect(cuerpo.systemInstruction).toEqual({ parts: [{ text: 'instr' }] });
    expect(cuerpo.contents).toEqual([{ role: 'user', parts: [{ text: 'pregunta' }] }]);
    expect(url).not.toContain('clave-ficticia');
  });

  it('marca la respuesta cortada por largo', async () => {
    const fetchFalso = async () =>
      respuestaJson({ candidates: [{ content: { parts: [{ text: 'x' }] }, finishReason: 'MAX_TOKENS' }] });
    const r = await preguntarAGemini('i', [], { apiKey: 'k', model: 'm', fetch: fetchFalso as unknown as typeof fetch });
    expect(r.truncated).toBe(true);
  });

  it('lanza ErrorGemini con el código HTTP si Gemini falla', async () => {
    const fetchFalso = async () => respuestaJson({ error: 'detalle' }, 429);
    await expect(
      preguntarAGemini('i', [], { apiKey: 'k', model: 'm', fetch: fetchFalso as unknown as typeof fetch }),
    ).rejects.toMatchObject({ name: 'ErrorGemini', status: 429 });
  });

  it('lanza ErrorGemini si no viene texto', async () => {
    const fetchFalso = async () => respuestaJson({ candidates: [] });
    await expect(
      preguntarAGemini('i', [], { apiKey: 'k', model: 'm', fetch: fetchFalso as unknown as typeof fetch }),
    ).rejects.toBeInstanceOf(ErrorGemini);
  });
});
