/**
 * @file __tests__/sin-conocimiento-en-el-repo.test.ts
 * @description Criterio 7 del plan del asistente (2026-12-15): este
 * repositorio es PÚBLICO y el conocimiento de Ruta de Carrera no puede vivir
 * aquí. Vive en la tabla privada `instrucciones_asistente`, publicada desde el
 * repo privado del asistente. Este test falla si alguien lo copia al repo.
 */

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const RAIZ = resolve(__dirname, '../../../..');
const OMITIR = new Set(['node_modules', '.git', '.next', 'coverage', 'dist']);
/** Ningún archivo de texto propio debería acercarse a esto; la base de conocimiento pesa ~260 KB. */
const MAX_BYTES_TEXTO = 120 * 1024;
const EXTENSIONES_TEXTO = /\.(ts|tsx|js|mjs|cjs|json|md|txt|sql)$/i;
const PERMITIDOS_GRANDES = new Set(['pnpm-lock.yaml']);
/** Marcas propias del armado del prompt en el repo privado del asistente. */
const MARCAS_PROHIBIDAS = ['INICIO MATERIAL DE REFERENCIA', 'KNOWLEDGE_DOCS'];

function archivos(dir: string): string[] {
  const salida: string[] = [];
  for (const nombre of readdirSync(dir)) {
    if (OMITIR.has(nombre)) continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) salida.push(...archivos(ruta));
    else salida.push(ruta);
  }
  return salida;
}

describe('el repo público no contiene el conocimiento del asistente', () => {
  const todos = archivos(RAIZ);
  const propios = todos.filter((r) => !r.endsWith('sin-conocimiento-en-el-repo.test.ts'));

  it('no hay archivos de conocimiento generados', () => {
    const generados = todos.filter((r) => /knowledge\.generated|base-de-conocimiento/i.test(r));
    expect(generados.map((r) => relative(RAIZ, r))).toEqual([]);
  });

  it('ningún archivo de texto es sospechosamente grande', () => {
    const grandes = propios.filter(
      (r) =>
        EXTENSIONES_TEXTO.test(r) &&
        !PERMITIDOS_GRANDES.has(relative(RAIZ, r)) &&
        statSync(r).size > MAX_BYTES_TEXTO,
    );
    expect(grandes.map((r) => relative(RAIZ, r))).toEqual([]);
  });

  it('ningún archivo trae las marcas del prompt privado', () => {
    const conMarcas = propios.filter((r) => {
      if (!EXTENSIONES_TEXTO.test(r)) return false;
      const texto = readFileSync(r, 'utf8');
      return MARCAS_PROHIBIDAS.some((m) => texto.includes(m));
    });
    expect(conMarcas.map((r) => relative(RAIZ, r))).toEqual([]);
  });
});
