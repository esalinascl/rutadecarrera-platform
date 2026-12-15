/**
 * @file lib/asistente/markdown.ts
 * @description Markdown mínimo y seguro para las respuestas del asistente: primero
 * escapa TODO el HTML y después solo agrega negrita, cursiva, código y listas.
 * Traído del repo de pruebas del asistente (src/lib/markdown.ts).
 */

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderInline(str: string): string {
  str = str.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  str = str.replace(/__(.+?)__/g, '<strong>$1</strong>');
  str = str.replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
  str = str.replace(/`([^`]+?)`/g, '<code>$1</code>');
  return str;
}

export function renderMarkdown(text: string): string {
  const escaped = escapeHtml(text.trim());
  const blocks = escaped.split(/\n{2,}/);

  return blocks
    .map((block) => {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) return '';

      if (lines.every((l) => /^[-*]\s+/.test(l))) {
        return (
          '<ul>' +
          lines.map((l) => '<li>' + renderInline(l.replace(/^[-*]\s+/, '')) + '</li>').join('') +
          '</ul>'
        );
      }

      if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
        return (
          '<ol>' +
          lines.map((l) => '<li>' + renderInline(l.replace(/^\d+[.)]\s+/, '')) + '</li>').join('') +
          '</ol>'
        );
      }

      const headingMatch = /^#{1,6}\s+(.*)/.exec(lines[0]);
      if (headingMatch && lines.length === 1) {
        return '<p><strong>' + renderInline(headingMatch[1]) + '</strong></p>';
      }

      return '<p>' + lines.map(renderInline).join('<br>') + '</p>';
    })
    .join('');
}
