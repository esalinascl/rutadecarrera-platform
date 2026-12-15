import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const exigirMiembro = vi.fn();
vi.mock('../../../../../lib/red/exigir-miembro', () => ({ exigirMiembro: (...a: unknown[]) => exigirMiembro(...a) }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND');
  },
}));

import PaginaAsistente from '../page';

beforeEach(() => {
  vi.unstubAllEnvs();
  exigirMiembro.mockReset().mockResolvedValue({ estado: 'miembro', id: 'u', nombre: 'Ana', rol: 'consultor' });
});

describe('Página del asistente', () => {
  it('apagada: 404 sin consultar la sesión (criterio 12)', async () => {
    await expect(PaginaAsistente()).rejects.toThrow('NOT_FOUND');
    expect(exigirMiembro).not.toHaveBeenCalled();
  });

  it('encendida: exige ser miembro y muestra el aviso de datos anonimizados', async () => {
    vi.stubEnv('ASISTENTE_HABILITADO', 'si');
    const html = renderToStaticMarkup(await PaginaAsistente());
    expect(exigirMiembro).toHaveBeenCalledWith('/red/herramientas/asistente');
    expect(html).toContain('Usa solo información anonimizada');
    expect(html).toContain('Tu pregunta');
  });
});
