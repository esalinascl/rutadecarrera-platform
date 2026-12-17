import { describe, expect, it } from 'vitest';
import { crearLimitador } from '../limitador';

describe('crearLimitador', () => {
  it('deja pasar hasta el máximo y corta después, por clave', () => {
    let t = 0;
    const permitir = crearLimitador({ max: 2, ventanaMs: 1000, ahora: () => t });
    expect(permitir('a')).toBe(true);
    expect(permitir('a')).toBe(true);
    expect(permitir('a')).toBe(false);
    expect(permitir('b')).toBe(true);
    t = 1000;
    expect(permitir('a')).toBe(true);
  });

  it('usa el reloj real por defecto', () => {
    const permitir = crearLimitador({ max: 1, ventanaMs: 60_000 });
    expect(permitir('x')).toBe(true);
    expect(permitir('x')).toBe(false);
  });
});
