import { describe, expect, it, vi } from 'vitest';
import { atenderAsistente, type DependenciasAsistente } from '../manejador';
import { ErrorGemini } from '../gemini';

const MIEMBRO = { estado: 'miembro', id: 'u-1', nombre: 'Ana', rol: 'consultor' } as const;
const CUERPO_OK = { turns: [{ role: 'user', content: '¿Cómo redacto un logro?' }] };

function deps(cambios: Partial<DependenciasAsistente> = {}): DependenciasAsistente {
  return {
    habilitado: () => true,
    leerMiembro: async () => MIEMBRO,
    leerJson: async () => ({ ok: true, datos: CUERPO_OK }),
    permitir: () => true,
    leerInstruccion: async () => 'instrucción ficticia',
    preguntar: vi.fn(async () => ({ text: 'respuesta', truncated: false })),
    ...cambios,
  };
}

describe('atenderAsistente', () => {
  it('apagado: 404 y no consulta nada más (criterio 12)', async () => {
    const leerMiembro = vi.fn();
    const r = await atenderAsistente(deps({ habilitado: () => false, leerMiembro }));
    expect(r.estado).toBe(404);
    expect(leerMiembro).not.toHaveBeenCalled();
  });

  it('sin sesión: 401 y no llama a Gemini (criterio 3)', async () => {
    const d = deps({ leerMiembro: async () => ({ estado: 'sin-sesion' }) });
    expect((await atenderAsistente(d)).estado).toBe(401);
    expect(d.preguntar).not.toHaveBeenCalled();
  });

  it('cliente (no miembro): 403 y no llama a Gemini (criterio 3)', async () => {
    const d = deps({ leerMiembro: async () => ({ estado: 'no-miembro' }) });
    expect((await atenderAsistente(d)).estado).toBe(403);
    expect(d.preguntar).not.toHaveBeenCalled();
  });

  it('cuerpo ilegible o demasiado grande: devuelve el estado de la lectura', async () => {
    const r = await atenderAsistente(deps({ leerJson: async () => ({ ok: false, estado: 413, error: 'grande' }) }));
    expect(r).toEqual({ estado: 413, cuerpo: { error: 'grande' } });
  });

  it('adjuntos: 403 (criterio 8)', async () => {
    const d = deps({ leerJson: async () => ({ ok: true, datos: { ...CUERPO_OK, documents: [{ x: 1 }] } }) });
    expect((await atenderAsistente(d)).estado).toBe(403);
    expect(d.preguntar).not.toHaveBeenCalled();
  });

  it('el límite usa el id de la sesión, no uno del cuerpo (criterios 4 y 10)', async () => {
    const permitir = vi.fn(() => false);
    const d = deps({
      permitir,
      leerJson: async () => ({ ok: true, datos: { ...CUERPO_OK, usuario_id: 'otro' } }),
    });
    expect((await atenderAsistente(d)).estado).toBe(429);
    expect(permitir).toHaveBeenCalledWith('u-1');
    expect(d.preguntar).not.toHaveBeenCalled();
  });

  it('sin instrucciones: 503 y no llama a Gemini (criterio 6)', async () => {
    const d = deps({ leerInstruccion: async () => null });
    expect((await atenderAsistente(d)).estado).toBe(503);
    expect(d.preguntar).not.toHaveBeenCalled();
  });

  it('responde con el texto de Gemini y usa las instrucciones sin documentos', async () => {
    const leerInstruccion = vi.fn(async () => 'instr');
    const d = deps({ leerInstruccion });
    const r = await atenderAsistente(d);
    expect(r).toEqual({ estado: 200, cuerpo: { text: 'respuesta', truncated: false } });
    expect(leerInstruccion).toHaveBeenCalledWith('sin_documentos');
    expect(d.preguntar).toHaveBeenCalledWith('instr', [{ role: 'user', content: '¿Cómo redacto un logro?' }]);
  });

  it('error de Gemini: 502 genérico y el log no lleva la conversación (criterio 9)', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await atenderAsistente(
      deps({
        preguntar: async () => {
          throw new ErrorGemini(429);
        },
      }),
    );
    expect(r.estado).toBe(502);
    expect(JSON.stringify(log.mock.calls)).not.toContain('logro');
    expect(log.mock.calls[0]?.[1]).toEqual({ tipo: 'ErrorGemini', estado: 429 });
    log.mockRestore();
  });

  it('error inesperado (por ejemplo, sin clave): 502 sin código', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await atenderAsistente(
      deps({
        preguntar: () => {
          throw new Error('Falta GEMINI_API_KEY');
        },
      }),
    );
    expect(r.estado).toBe(502);
    expect(log.mock.calls[0]?.[1]).toEqual({ tipo: 'Error', estado: undefined });
    log.mockRestore();
  });
});
