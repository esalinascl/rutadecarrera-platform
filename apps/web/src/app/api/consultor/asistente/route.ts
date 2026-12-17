/**
 * @file app/api/consultor/asistente/route.ts
 * @description Chat del Asistente de Empleabilidad para miembros de la Red.
 * El proxy ya exige rol consultor o admin en `/api/consultor/*`; la lógica
 * (que vuelve a comprobarlo) está en `lib/asistente/manejador.ts`.
 */

import { NextRequest, NextResponse } from 'next/server';
import { asistenteHabilitado } from '../../../../lib/asistente/habilitado';
import { preguntarAGemini } from '../../../../lib/asistente/gemini';
import { leerInstruccion } from '../../../../lib/asistente/instrucciones-supabase';
import { crearLimitador } from '../../../../lib/asistente/limitador';
import { atenderAsistente } from '../../../../lib/asistente/manejador';
import { leerJsonAcotado } from '../../../../lib/http/cuerpo-acotado';
import { leerMiembro } from '../../../../lib/red/miembro';
import { crearDependenciasMiembro } from '../../../../lib/red/supabase-miembro';

// Gemini con unas 60 mil palabras de instrucciones tarda varios segundos.
export const maxDuration = 60;

/** 20 mensajes cada 10 minutos por miembro (criterio 10). */
const permitir = crearLimitador({ max: 20, ventanaMs: 10 * 60_000 });

export async function POST(request: NextRequest): Promise<NextResponse> {
  const { estado, cuerpo } = await atenderAsistente({
    habilitado: () => asistenteHabilitado(),
    leerMiembro: async () => leerMiembro(await crearDependenciasMiembro()),
    leerJson: () => leerJsonAcotado(request),
    permitir,
    leerInstruccion,
    preguntar: (instruccion, turnos) => {
      const apiKey = process.env.GEMINI_API_KEY;
      const model = process.env.GEMINI_MODEL;
      if (!apiKey || !model) throw new Error('Falta GEMINI_API_KEY o GEMINI_MODEL');
      return preguntarAGemini(instruccion, turnos, { apiKey, model });
    },
  });
  return NextResponse.json(cuerpo, { status: estado });
}
