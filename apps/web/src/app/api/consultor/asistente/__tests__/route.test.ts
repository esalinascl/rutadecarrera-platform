import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const leerMiembro = vi.fn();
const preguntarAGemini = vi.fn();
const leerInstruccion = vi.fn();

vi.mock('../../../../../lib/red/supabase-miembro', () => ({ crearDependenciasMiembro: async () => ({}) }));
vi.mock('../../../../../lib/red/miembro', () => ({ leerMiembro: (...a: unknown[]) => leerMiembro(...a) }));
vi.mock('../../../../../lib/asistente/instrucciones-supabase', () => ({
  leerInstruccion: (...a: unknown[]) => leerInstruccion(...a),
}));
vi.mock('../../../../../lib/asistente/gemini', async (original) => ({
  ...(await original<typeof import('../../../../../lib/asistente/gemini')>()),
  preguntarAGemini: (...a: unknown[]) => preguntarAGemini(...a),
}));

import { POST } from '../route';

function peticion(cuerpo: unknown): NextRequest {
  return new NextRequest('http://localhost/api/consultor/asistente', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
}

const CUERPO = { turns: [{ role: 'user', content: 'hola' }] };

beforeEach(() => {
  vi.unstubAllEnvs();
  leerMiembro.mockReset().mockResolvedValue({ estado: 'miembro', id: 'u-ruta', nombre: 'Ana', rol: 'consultor' });
  leerInstruccion.mockReset().mockResolvedValue('instr');
  preguntarAGemini.mockReset().mockResolvedValue({ text: 'respuesta', truncated: false });
});

describe('POST /api/consultor/asistente', () => {
  it('apagado por defecto: 404', async () => {
    const r = await POST(peticion(CUERPO));
    expect(r.status).toBe(404);
  });

  it('encendido: responde con Gemini usando la clave y el modelo del entorno', async () => {
    vi.stubEnv('ASISTENTE_HABILITADO', 'si');
    vi.stubEnv('GEMINI_API_KEY', 'clave-ficticia');
    vi.stubEnv('GEMINI_MODEL', 'modelo-x');
    const r = await POST(peticion(CUERPO));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ text: 'respuesta', truncated: false });
    expect(preguntarAGemini).toHaveBeenCalledWith('instr', [{ role: 'user', content: 'hola' }], {
      apiKey: 'clave-ficticia',
      model: 'modelo-x',
    });
  });

  it('encendido sin clave de Gemini: 502 sin llamar a Gemini', async () => {
    vi.stubEnv('ASISTENTE_HABILITADO', 'si');
    vi.stubEnv('GEMINI_API_KEY', '');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await POST(peticion(CUERPO));
    expect(r.status).toBe(502);
    expect(preguntarAGemini).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
