import { beforeEach, describe, expect, it, vi } from 'vitest';
import { huellaSha256 } from '../instrucciones';

const maybeSingle = vi.fn();
const eq = vi.fn(() => ({ maybeSingle }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));
const createClient = vi.fn(() => ({ from }));

vi.mock('@supabase/supabase-js', () => ({ createClient: (...a: unknown[]) => createClient(...(a as [])) }));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('SUPABASE_URL', 'https://ficticio.supabase.co');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'clave-servidor-ficticia');
  maybeSingle.mockReset();
});

describe('leerInstruccion (Supabase, service_role)', () => {
  it('lee la fila por clave desde instrucciones_asistente', async () => {
    maybeSingle.mockResolvedValue({ data: { contenido: 'abc', sha256: huellaSha256('abc') }, error: null });
    const { leerInstruccion } = await import('../instrucciones-supabase');
    expect(await leerInstruccion('sin_documentos')).toBe('abc');
    expect(from).toHaveBeenCalledWith('instrucciones_asistente');
    expect(eq).toHaveBeenCalledWith('clave', 'sin_documentos');
    expect(createClient).toHaveBeenCalledWith('https://ficticio.supabase.co', 'clave-servidor-ficticia', {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });

  it('si Supabase devuelve error, el resultado es null', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    maybeSingle.mockResolvedValue({ data: null, error: { code: '42501', message: 'x' } });
    const { leerInstruccion } = await import('../instrucciones-supabase');
    expect(await leerInstruccion('sin_documentos')).toBeNull();
    log.mockRestore();
  });
});
