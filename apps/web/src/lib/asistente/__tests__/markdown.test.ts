import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../markdown';

// La respuesta del modelo se muestra como HTML: nunca puede convertirse en un
// enlace, una imagen o un script que el navegador siga o ejecute.
describe('renderMarkdown', () => {
  it('deja como texto un enlace de Markdown', () => {
    const html = renderMarkdown('Mira [esto](http://ejemplo.invalid/?dato=secreto)');
    expect(html).not.toContain('<a');
    expect(html).not.toContain('href');
  });

  it('deja como texto una imagen de Markdown (así no se filtran datos en la URL)', () => {
    const html = renderMarkdown('![](http://ejemplo.invalid/pixel.png?dato=secreto)');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('src=');
  });

  it('escapa HTML directo', () => {
    const html = renderMarkdown('<img src=x onerror="alert(1)"> <a href="http://x.invalid">x</a> <script>1</script>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<a');
    expect(html).not.toContain('<script');
  });

  it('da formato a negrita, cursiva y código', () => {
    expect(renderMarkdown('**clave** y *énfasis* y `x`')).toBe(
      '<p><strong>clave</strong> y <em>énfasis</em> y <code>x</code></p>',
    );
  });

  it('arma listas con viñetas y numeradas', () => {
    expect(renderMarkdown('- uno\n- dos')).toBe('<ul><li>uno</li><li>dos</li></ul>');
    expect(renderMarkdown('1. uno\n2) dos')).toBe('<ol><li>uno</li><li>dos</li></ol>');
  });

  it('convierte un encabezado suelto en negrita y separa párrafos', () => {
    expect(renderMarkdown('## Título\n\nlínea 1\nlínea 2')).toBe(
      '<p><strong>Título</strong></p><p>línea 1<br>línea 2</p>',
    );
  });

  it('ignora bloques vacíos', () => {
    expect(renderMarkdown('   ')).toBe('');
  });
});
