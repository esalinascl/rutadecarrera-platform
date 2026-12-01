import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../../next.config.mjs';
import { nombreArchivo } from '../../../public/ruedadelavida/calculos.js';
import {
  DIMENSIONES,
  NOMBRE_HERRAMIENTA,
  PUNTAJES_INICIALES,
  mensajeResultado,
  resumen,
  textoAlternativo,
} from '../../../public/ruedadelaempleabilidad/dimensiones.js';

// SPEC — Rueda de la Empleabilidad v1.0 (bóveda). Textos aprobados por Eduardo el 2026-11-24.
const APROBADAS = [
  ['Oferta de valor', '¿Sabes explicar en pocas palabras qué valor aportas y qué logros lo demuestran?', 'Oferta de valor, resultados y logros'],
  ['Competencias', '¿Tus conocimientos y habilidades están al día con lo que hoy pide el mercado?', 'Competencias, habilidades, conocimientos'],
  ['Autoconfianza', '¿Te muestras con seguridad para presentarte, pedir y negociar?', 'Actitud, liderazgo personal, autoconfianza'],
  ['Visión de carrera', '¿Tienes claro dónde quieres estar en 5 años y qué pasos te llevan ahí?', 'Metas, visión de carrera, objetivos de desarrollo'],
  ['Finanzas', '¿Tus finanzas te dan margen para elegir tu próximo paso sin apuro?', 'Finanzas personales, plan de inversión (en ti y patrimonio)'],
  ['Energía', '¿Tienes la salud y la energía para sostener tu búsqueda o tu cambio?', 'Cuerpo, salud, vitalidad, energía'],
  ['Redes', '¿Tienes personas de confianza que te recomienden y te abran puertas?', 'Redes de confianza, pares, apoyo'],
  ['Crecimiento', '¿Estás aprendiendo y creciendo hoy, en lo profesional y en lo personal?', 'Crecimiento profesional y personal'],
];

const pagina = (): string =>
  readFileSync(resolve(__dirname, '../../../public/ruedadelaempleabilidad/index.html'), 'utf8');
const modulo = (): string =>
  readFileSync(resolve(__dirname, '../../../public/ruedadelaempleabilidad/dimensiones.js'), 'utf8');

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * canales[0]! + 0.7152 * canales[1]! + 0.0722 * canales[2]!;
}

describe('dimensiones (RF-01, RF-02)', () => {
  it('son las 8 aprobadas, en orden y con sus textos exactos', () => {
    expect(DIMENSIONES.map((d) => [d.nombre, d.pregunta, d.detalle])).toEqual(APROBADAS);
  });
  it('todas parten en 5', () => {
    expect(PUNTAJES_INICIALES).toEqual([5, 5, 5, 5, 5, 5, 5, 5]);
  });
  it('cada color es distinto y se lee sobre blanco (AA 4,5:1)', () => {
    expect(new Set(DIMENSIONES.map((d) => d.color)).size).toBe(8);
    for (const d of DIMENSIONES) {
      expect(1.05 / (luminancia(d.color) + 0.05), d.nombre).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('resumen (RF-04, RF-05)', () => {
  it('calcula promedio, más alta y más baja con las dimensiones', () => {
    const r = resumen([10, 5, 5, 5, 5, 5, 2, 5]);
    expect(r.promedio).toBe('5.3');
    expect(r.nombreMasAlta).toBe('Oferta de valor');
    expect(r.nombreMasBaja).toBe('Redes');
  });
  it('en empate gana la primera', () => {
    const r = resumen(PUNTAJES_INICIALES);
    expect(r.nombreMasAlta).toBe('Oferta de valor');
    expect(r.nombreMasBaja).toBe('Oferta de valor');
  });
});

describe('mensajeResultado (RF-06 y casos límite)', () => {
  it('muestra la pregunta de la dimensión más baja', () => {
    expect(mensajeResultado([5, 5, 5, 5, 5, 5, 1, 5])).toEqual({
      titulo: 'Redes: 1 de 10',
      texto: '¿Tienes personas de confianza que te recomienden y te abran puertas?',
    });
  });
  it('si todas empatan bajo 10, muestra la de Oferta de valor', () => {
    expect(mensajeResultado(PUNTAJES_INICIALES).titulo).toBe('Oferta de valor: 5 de 10');
  });
  it('si todo es 10, no hay brecha', () => {
    expect(mensajeResultado(Array(8).fill(10)).texto).toBe(
      'Tu empleabilidad está fuerte en todas las dimensiones',
    );
  });
});

describe('textoAlternativo (RNF-04)', () => {
  it('incluye los 8 puntajes', () => {
    const t = textoAlternativo([1, 2, 3, 4, 5, 6, 7, 8]);
    DIMENSIONES.forEach((d, i) => expect(t).toContain(`${d.nombre} ${i + 1}`));
    expect(t).toContain('Promedio 4.5 de 10');
  });
});

describe('nombre de archivo (RF-07, RNF-05)', () => {
  it('usa el nombre de la herramienta', () => {
    expect(NOMBRE_HERRAMIENTA).toBe('Rueda de la Empleabilidad');
    expect(nombreArchivo(new Date(2026, 0, 5), 'png', NOMBRE_HERRAMIENTA)).toBe(
      '20260105 Rueda de la Empleabilidad.png',
    );
  });
  it('sin nombre sigue siendo el de la Rueda de la Vida', () => {
    expect(nombreArchivo(new Date(2026, 0, 5), 'png')).toBe('20260105 Rueda de la vida.png');
  });
});

describe('página', () => {
  it('Next sirve /ruedadelaempleabilidad y mantiene /ruedadelavida', async () => {
    expect(await nextConfig.rewrites?.()).toEqual([
      { source: '/ruedadelavida', destination: '/ruedadelavida/index.html' },
      { source: '/ruedadelaempleabilidad', destination: '/ruedadelaempleabilidad/index.html' },
    ]);
  });
  it('lleva la marca Ruta de Carrera y no ESB (RF-09, P5)', () => {
    expect(pagina()).toContain('Ruta de Carrera');
    expect(pagina()).not.toMatch(/\bESB\b/);
  });
  it('invita a conversar con la Red en la portada (RF-10, P6)', () => {
    expect(pagina()).toMatch(/<a[^>]*href="\/"[^>]*>\s*Conversa con la Red/);
  });
  it('no usa red, almacenamiento, cookies ni terceros (RNF-01, RNF-07)', () => {
    expect(pagina() + modulo()).not.toMatch(
      /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|<form/i,
    );
    expect(pagina()).not.toMatch(/https?:\/\//);
  });
});
