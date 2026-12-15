import { describe, expect, it } from 'vitest';
import { LIMITES, validarCuerpo } from '../validar';

describe('validarCuerpo', () => {
  it.each([null, 'texto', [], 5])('rechaza un cuerpo que no es objeto (%j)', (cuerpo) => {
    expect(validarCuerpo(cuerpo)).toMatchObject({ ok: false, estado: 400 });
  });

  it('rechaza sin turnos, con lista vacía o con demasiados', () => {
    expect(validarCuerpo({})).toMatchObject({ ok: false, estado: 400 });
    expect(validarCuerpo({ turns: [] })).toMatchObject({ ok: false, estado: 400 });
    const muchos = Array.from({ length: LIMITES.maxTurnos + 1 }, () => ({ role: 'user', content: 'x' }));
    expect(validarCuerpo({ turns: muchos })).toMatchObject({ ok: false, estado: 400 });
  });

  it('rechaza turnos con rol o contenido inválidos', () => {
    expect(validarCuerpo({ turns: [null] })).toMatchObject({ ok: false });
    expect(validarCuerpo({ turns: [{ role: 'system', content: 'x' }] })).toMatchObject({ ok: false });
    expect(validarCuerpo({ turns: [{ role: 'user', content: 3 }] })).toMatchObject({ ok: false });
  });

  it('rechaza un mensaje demasiado largo', () => {
    const largo = 'a'.repeat(LIMITES.maxCaracteresPorTurno + 1);
    expect(validarCuerpo({ turns: [{ role: 'user', content: largo }] })).toMatchObject({
      ok: false,
      error: 'Un mensaje es demasiado largo.',
    });
  });

  it('exige que el último turno sea del consultor', () => {
    const r = validarCuerpo({
      turns: [
        { role: 'user', content: 'hola' },
        { role: 'assistant', content: 'respuesta' },
      ],
    });
    expect(r).toMatchObject({ ok: false, estado: 400 });
    expect(validarCuerpo({ turns: [{ role: 'user', content: '   ' }] })).toMatchObject({ ok: false });
  });

  it('rechaza adjuntos con 403, pero acepta una lista vacía', () => {
    const turns = [{ role: 'user', content: 'hola' }];
    expect(validarCuerpo({ turns, documents: [{ tipo: 'pdf' }] })).toMatchObject({ ok: false, estado: 403 });
    expect(validarCuerpo({ turns, documents: 'algo' })).toMatchObject({ ok: false, estado: 403 });
    expect(validarCuerpo({ turns, documents: [] })).toMatchObject({ ok: true });
  });

  it('convierte assistant → model, quita turnos vacíos e ignora campos extra', () => {
    const r = validarCuerpo({
      usuario_id: 'otro',
      turns: [
        { role: 'user', content: 'uno' },
        { role: 'assistant', content: '' },
        { role: 'assistant', content: 'dos' },
        { role: 'user', content: 'tres' },
      ],
    });
    expect(r).toEqual({
      ok: true,
      turnos: [
        { role: 'user', content: 'uno' },
        { role: 'model', content: 'dos' },
        { role: 'user', content: 'tres' },
      ],
    });
  });
});
