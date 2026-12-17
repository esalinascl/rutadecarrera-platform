import { describe, expect, it } from 'vitest';
import { asistenteHabilitado } from '../habilitado';
import { HERRAMIENTAS, HERRAMIENTA_ASISTENTE, herramientasVisibles } from '../../herramientas';

describe('asistenteHabilitado (criterio 12: apagado por defecto)', () => {
  it('está apagado si la variable no existe', () => {
    expect(asistenteHabilitado({})).toBe(false);
  });

  it.each(['no', 'true', '1', 'sí', ''])('está apagado con el valor %j', (valor) => {
    expect(asistenteHabilitado({ ASISTENTE_HABILITADO: valor })).toBe(false);
  });

  it.each(['si', 'SI', ' si '])('se enciende solo con «si» (%j)', (valor) => {
    expect(asistenteHabilitado({ ASISTENTE_HABILITADO: valor })).toBe(true);
  });
});

describe('herramientasVisibles', () => {
  it('apagado: el menú no muestra el asistente', () => {
    expect(herramientasVisibles(false)).toEqual(HERRAMIENTAS);
    expect(herramientasVisibles(false)).not.toContain(HERRAMIENTA_ASISTENTE);
  });

  it('encendido: el asistente va al final y el DISC sigue primero', () => {
    const menu = herramientasVisibles(true);
    expect(menu[0]?.nombre).toBe('Test DISC');
    expect(menu[menu.length - 1]).toBe(HERRAMIENTA_ASISTENTE);
  });

  it('el asistente es solo para miembros y vive bajo /red', () => {
    expect(HERRAMIENTA_ASISTENTE.soloMiembros).toBe(true);
    expect(HERRAMIENTA_ASISTENTE.href.startsWith('/red/')).toBe(true);
  });
});
