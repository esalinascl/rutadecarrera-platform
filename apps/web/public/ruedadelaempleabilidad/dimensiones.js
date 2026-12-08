// Datos y textos de la Rueda de la Empleabilidad, sin DOM ni canvas.
// Los textos son los aprobados en la SPEC v1.0; el cálculo es el de la Rueda de la Vida.
import { PUNTAJE_INICIAL, PUNTAJE_MAX, calcularResumen } from '../ruedadelavida/calculos.js';

export const NOMBRE_HERRAMIENTA = 'Rueda de la Empleabilidad';

/** @type {ReadonlyArray<{nombre: string, pregunta: string, detalle: string, color: string}>} */
export const DIMENSIONES = [
  {
    nombre: 'Oferta de valor',
    pregunta: '¿Sabes explicar en pocas palabras qué valor aportas y qué logros lo demuestran?',
    detalle: 'Oferta de valor, resultados y logros',
    color: '#176b6b',
  },
  {
    nombre: 'Competencias',
    pregunta: '¿Tus conocimientos y habilidades están al día con lo que hoy pide el mercado?',
    detalle: 'Competencias, habilidades, conocimientos',
    color: '#1d5fa8',
  },
  {
    nombre: 'Autoconfianza',
    pregunta: '¿Te muestras con seguridad para presentarte, pedir y negociar?',
    detalle: 'Actitud, liderazgo personal, autoconfianza',
    color: '#6a4fb3',
  },
  {
    nombre: 'Visión de carrera',
    pregunta: '¿Tienes claro dónde quieres estar en 5 años y qué pasos te llevan ahí?',
    detalle: 'Metas, visión de carrera, objetivos de desarrollo',
    color: '#a83279',
  },
  {
    nombre: 'Finanzas',
    pregunta: '¿Tus finanzas te dan margen para elegir tu próximo paso sin apuro?',
    detalle: 'Finanzas personales, plan de inversión (en ti y patrimonio)',
    color: '#8a5a00',
  },
  {
    nombre: 'Energía',
    pregunta: '¿Tienes la salud y la energía para sostener tu búsqueda o tu cambio?',
    detalle: 'Cuerpo, salud, vitalidad, energía',
    color: '#b23a2e',
  },
  {
    nombre: 'Redes',
    pregunta: '¿Tienes personas de confianza que te recomienden y te abran puertas?',
    detalle: 'Redes de confianza, pares, apoyo',
    color: '#4a7212',
  },
  {
    nombre: 'Crecimiento',
    pregunta: '¿Estás aprendiendo y creciendo hoy, en lo profesional y en lo personal?',
    detalle: 'Crecimiento profesional y personal',
    color: '#2f5d7c',
  },
];

export const PUNTAJES_INICIALES = DIMENSIONES.map(() => PUNTAJE_INICIAL);

/**
 * Promedio, dimensión más alta y más baja.
 * @param {number[]} puntajes
 */
export function resumen(puntajes) {
  return calcularResumen(puntajes, DIMENSIONES.map((d) => d.nombre));
}

/**
 * Invitación que acompaña al resultado: la pregunta de la dimensión más baja.
 * @param {number[]} puntajes
 * @returns {{titulo: string, texto: string}}
 */
export function mensajeResultado(puntajes) {
  if (puntajes.every((p) => p === PUNTAJE_MAX)) {
    return {
      titulo: 'Sin brechas',
      texto: 'Tu empleabilidad está fuerte en todas las dimensiones',
    };
  }
  const { indiceMasBaja } = resumen(puntajes);
  const dimension = DIMENSIONES[indiceMasBaja];
  return {
    titulo: `${dimension.nombre}: ${puntajes[indiceMasBaja]} de ${PUNTAJE_MAX}`,
    texto: dimension.pregunta,
  };
}

/**
 * Descripción de la rueda para lectores de pantalla.
 * @param {number[]} puntajes
 * @returns {string}
 */
export function textoAlternativo(puntajes) {
  const detalle = DIMENSIONES.map((d, i) => `${d.nombre} ${puntajes[i]}`).join(', ');
  return `${NOMBRE_HERRAMIENTA}. Promedio ${resumen(puntajes).promedio} de ${PUNTAJE_MAX}. ${detalle}`;
}
