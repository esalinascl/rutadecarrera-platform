/**
 * Pruebas del alta desde la base de Notion de consultores. Solo datos ficticios.
 */

import { describe, expect, it } from 'vitest';
import {
  ACCESO,
  COLUMNAS,
  filtroPendientes,
  leerPaginasNotion,
  propiedadesDeDescarte,
  propiedadesDeResultado,
  type PaginaNotion,
} from '../admin/alta-notion';

function pagina(id: string, nombre: string | null, correo: string | null): PaginaNotion {
  return {
    id,
    properties: {
      [COLUMNAS.nombre]: { type: 'title', title: nombre === null ? [] : [{ plain_text: nombre }] },
      [COLUMNAS.correo]: { type: 'email', email: correo },
    },
  };
}

describe('filtroPendientes', () => {
  it('pide solo filas Pendiente que no son de prueba', () => {
    expect(filtroPendientes()).toEqual({
      and: [
        { property: 'Acceso plataforma', select: { equals: 'Pendiente' } },
        { property: 'Registro de prueba', checkbox: { equals: false } },
      ],
    });
  });
});

describe('leerPaginasNotion', () => {
  it('lee nombre y correo, normaliza el correo y deja el DISC vacío', () => {
    const { filas, descartadas } = leerPaginasNotion([pagina('p1', ' Ana Pérez ', ' Ana@Correo.CL ')]);
    expect(descartadas).toEqual([]);
    expect(filas).toEqual([{ paginaId: 'p1', linea: 1, correo: 'ana@correo.cl', nombre: 'Ana Pérez', codigoDisc: null }]);
  });

  it('une un título con varias partes', () => {
    const p: PaginaNotion = {
      id: 'p1',
      properties: {
        [COLUMNAS.nombre]: { title: [{ plain_text: 'Ana ' }, { plain_text: 'Pérez' }, { otro: 1 }] },
        [COLUMNAS.correo]: { email: 'ana@c.cl' },
      },
    };
    expect(leerPaginasNotion([p]).filas[0]?.nombre).toBe('Ana Pérez');
  });

  it('descarta con motivo: sin correo, correo inválido, sin nombre y correo repetido', () => {
    const { filas, descartadas } = leerPaginasNotion([
      pagina('p1', 'Ana', null),
      pagina('p2', 'Beto', 'no-es-correo'),
      pagina('p3', null, 'cata@c.cl'),
      pagina('p4', 'Dani', 'dani@c.cl'),
      pagina('p5', 'Dani 2', 'DANI@c.cl'),
    ]);
    expect(filas.map((f) => f.paginaId)).toEqual(['p4']);
    expect(descartadas).toEqual([
      { paginaId: 'p1', motivo: 'falta el correo' },
      { paginaId: 'p2', motivo: 'correo inválido' },
      { paginaId: 'p3', motivo: 'falta el nombre' },
      { paginaId: 'p5', motivo: 'correo repetido en otra fila pendiente' },
    ]);
  });

  it('tolera propiedades ausentes', () => {
    const { descartadas } = leerPaginasNotion([{ id: 'p1', properties: {} }]);
    expect(descartadas).toEqual([{ paginaId: 'p1', motivo: 'falta el correo' }]);
  });
});

describe('propiedadesDeResultado', () => {
  it('marca Dado de alta con fecha y acciones', () => {
    expect(propiedadesDeResultado({ correo: 'a@c.cl', acciones: ['cuenta creada', 'rol consultor'] }, '2026-12-17')).toEqual({
      'Acceso plataforma': { select: { name: ACCESO.dadoDeAlta } },
      'Fecha alta plataforma': { date: { start: '2026-12-17' } },
      'Resultado alta plataforma': { rich_text: [{ text: { content: '2026-12-17: cuenta creada, rol consultor' } }] },
    });
  });

  it('marca Error con el motivo y lo que alcanzó a hacer, sin fecha de alta', () => {
    const props = propiedadesDeResultado({ correo: 'a@c.cl', acciones: ['cuenta creada'], error: 'fijar rol: falló' }, '2026-12-17');
    expect(props).toEqual({
      'Acceso plataforma': { select: { name: ACCESO.error } },
      'Resultado alta plataforma': { rich_text: [{ text: { content: '2026-12-17: fijar rol: falló (alcanzó: cuenta creada)' } }] },
    });
  });

  it('error sin acciones no agrega «alcanzó»', () => {
    const props = propiedadesDeResultado({ correo: 'a@c.cl', acciones: [], error: 'x' }, '2026-12-17');
    expect(props[COLUMNAS.resultado]).toEqual({ rich_text: [{ text: { content: '2026-12-17: x' } }] });
  });

  it('corta el texto a 2000 caracteres (límite de Notion)', () => {
    const props = propiedadesDeResultado({ correo: 'a@c.cl', acciones: [], error: 'x'.repeat(3000) }, '2026-12-17') as {
      'Resultado alta plataforma': { rich_text: { text: { content: string } }[] };
    };
    expect(props['Resultado alta plataforma'].rich_text[0]?.text.content).toHaveLength(2000);
  });
});

describe('propiedadesDeDescarte', () => {
  it('marca Error con el motivo', () => {
    expect(propiedadesDeDescarte('falta el correo', '2026-12-17')).toEqual({
      'Acceso plataforma': { select: { name: 'Error' } },
      'Resultado alta plataforma': { rich_text: [{ text: { content: '2026-12-17: falta el correo' } }] },
    });
  });
});
