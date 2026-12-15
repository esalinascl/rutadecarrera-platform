import { describe, expect, it, vi } from 'vitest';
import { crearLectorInstrucciones, huellaSha256 } from '../instrucciones';

const TEXTO = 'instrucción ficticia';
const FILA = { contenido: TEXTO, sha256: huellaSha256(TEXTO) };

describe('crearLectorInstrucciones', () => {
  it('devuelve el texto si la huella coincide y lo guarda en caché', async () => {
    const fuente = vi.fn(async () => FILA);
    const leer = crearLectorInstrucciones(fuente);
    expect(await leer('sin_documentos')).toBe(TEXTO);
    expect(await leer('sin_documentos')).toBe(TEXTO);
    expect(fuente).toHaveBeenCalledTimes(1);
  });

  it('vuelve a leer cuando vence la caché', async () => {
    let t = 0;
    const fuente = vi.fn(async () => FILA);
    const leer = crearLectorInstrucciones(fuente, { ttlMs: 100, ahora: () => t });
    await leer('sin_documentos');
    t = 100;
    await leer('sin_documentos');
    expect(fuente).toHaveBeenCalledTimes(2);
  });

  it('null si la fila no existe o está vacía', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await crearLectorInstrucciones(async () => null)('sin_documentos')).toBeNull();
    expect(
      await crearLectorInstrucciones(async () => ({ contenido: ' ', sha256: huellaSha256(' ') }))('sin_documentos'),
    ).toBeNull();
    log.mockRestore();
  });

  it('null si la huella no coincide (texto alterado)', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const leer = crearLectorInstrucciones(async () => ({ contenido: TEXTO, sha256: '0'.repeat(64) }));
    expect(await leer('con_documentos')).toBeNull();
    log.mockRestore();
  });

  it('null si la base falla, sin guardar el error en caché', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fuente = vi
      .fn()
      .mockRejectedValueOnce(new Error('caída'))
      .mockRejectedValueOnce('raro')
      .mockResolvedValueOnce(FILA);
    const leer = crearLectorInstrucciones(fuente);
    expect(await leer('sin_documentos')).toBeNull();
    expect(await leer('sin_documentos')).toBeNull();
    expect(await leer('sin_documentos')).toBe(TEXTO);
    expect(log.mock.calls[1]?.[1]).toEqual({ clave: 'sin_documentos', tipo: 'desconocido' });
    log.mockRestore();
  });
});
