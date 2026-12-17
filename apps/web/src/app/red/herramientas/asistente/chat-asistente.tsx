'use client';

import { useRef, useState, type FormEvent } from 'react';
import { renderMarkdown } from '../../../../lib/asistente/markdown';

interface Mensaje {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Chat del asistente. Presentación: la lógica (validación, sesión, límites,
 * Gemini) vive en el servidor, en `lib/asistente/`. La conversación queda solo
 * en la memoria de esta página (criterio 9: no se guarda).
 */
export function ChatAsistente() {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [borrador, setBorrador] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finRef = useRef<HTMLDivElement>(null);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const texto = borrador.trim();
    if (!texto || enviando) return;

    const conversacion: Mensaje[] = [...mensajes, { role: 'user', content: texto }];
    setMensajes(conversacion);
    setBorrador('');
    setError(null);
    setEnviando(true);

    try {
      const respuesta = await fetch('/api/consultor/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ turns: conversacion }),
      });
      const datos = (await respuesta.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!respuesta.ok || !datos.text) {
        setError(datos.error ?? 'No se pudo generar una respuesta. Intenta nuevamente.');
        return;
      }
      setMensajes([...conversacion, { role: 'assistant', content: datos.text }]);
    } catch {
      setError('No hay conexión. Revisa tu internet e intenta nuevamente.');
    } finally {
      setEnviando(false);
      requestAnimationFrame(() => finRef.current?.scrollIntoView({ behavior: 'smooth' }));
    }
  }

  return (
    <section aria-label="Conversación con el asistente">
      <div aria-live="polite" style={{ display: 'grid', gap: 12, margin: '24px 0' }}>
        {mensajes.map((m, i) =>
          m.role === 'user' ? (
            <div
              key={i}
              style={{ justifySelf: 'end', background: '#eef3ff', padding: '8px 12px', borderRadius: 8, maxWidth: '85%', whiteSpace: 'pre-wrap' }}
            >
              {m.content}
            </div>
          ) : (
            <div
              key={i}
              style={{ background: '#f6f6f6', padding: '8px 12px', borderRadius: 8, maxWidth: '100%', overflowWrap: 'anywhere' }}
              // El HTML sale de renderMarkdown, que escapa todo antes de dar formato.
              dangerouslySetInnerHTML={{ __html: renderMarkdown(m.content) }}
            />
          ),
        )}
        {enviando && <p role="status">El asistente está pensando…</p>}
        {error && <p role="alert">{error}</p>}
        <div ref={finRef} />
      </div>

      <form onSubmit={enviar} style={{ display: 'grid', gap: 8 }}>
        <label htmlFor="pregunta">Tu pregunta</label>
        <textarea
          id="pregunta"
          value={borrador}
          onChange={(e) => setBorrador(e.target.value)}
          rows={4}
          maxLength={8000}
          placeholder="Ej.: ¿Cómo redacto como logro esta experiencia de mi cliente?"
          style={{ width: '100%', fontSize: 16, padding: 8, boxSizing: 'border-box' }}
        />
        <button type="submit" disabled={enviando || !borrador.trim()}>
          {enviando ? 'Enviando…' : 'Enviar'}
        </button>
      </form>
    </section>
  );
}
