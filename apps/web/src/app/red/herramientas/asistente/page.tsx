import { notFound } from 'next/navigation';
import { asistenteHabilitado } from '../../../../lib/asistente/habilitado';
import { exigirMiembro } from '../../../../lib/red/exigir-miembro';
import { ChatAsistente } from './chat-asistente';

// Depende de la sesión del usuario y del interruptor: nunca se genera al compilar.
export const dynamic = 'force-dynamic';

export const metadata = { title: 'Asistente de Empleabilidad — Área de miembros' };

/** Herramientas → Asistente de Empleabilidad (plan 2026-12-15, criterios 1, 2 y 12). */
export default async function PaginaAsistente() {
  if (!asistenteHabilitado()) notFound();
  await exigirMiembro('/red/herramientas/asistente');

  return (
    <main style={{ maxWidth: 760, margin: '48px auto', padding: '0 16px' }}>
      <p>
        <a href="/red">← Área de miembros</a>
      </p>
      <h1>Asistente de Empleabilidad</h1>
      <p role="note" style={{ background: '#fff7e0', border: '1px solid #f0d58a', padding: 12, borderRadius: 8 }}>
        <strong>Usa solo información anonimizada.</strong> Antes de pegar un CV, quita el nombre, RUT, dirección,
        teléfono, correo, perfiles de redes, foto y cualquier dato de salud, origen, religión, orientación, edad o
        situación familiar. Lo que escribes se envía a Google para generar la respuesta. La conversación no se
        guarda: se pierde al cerrar la página.
      </p>
      <ChatAsistente />
    </main>
  );
}
