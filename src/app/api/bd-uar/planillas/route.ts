import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { BD_UAR_LABELS } from '@/lib/bdUar/planilla';
import { verifyApiKeyRequest } from '@/lib/server/apiKeys';
import { cargarPlanillas } from '@/lib/server/bdUarSync';

/**
 * POST /api/bd-uar/planillas
 *
 * Para la extensión de Chrome "G22 – Sync BD UAR": recibe planillas de BD UAR ya reducidas a sus cuatro tablas
 * (incidencias y planteles, SIN la columna de documento) y carga formación + eventos en el partido que tiene ese número
 * de planilla. Nunca crea partidos ni cambia resultados. Pide una API key con el permiso `planillas:sync`.
 *
 *   { "planillas": [ { "n": "304091", "tabs": [ { "lab": "Incidencias LOCAL", "rows": [["1T","7","","Try","5","Jose, Tomas","",""]] } ] } ] }
 */

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const celda = z.string().max(300);
const esquema = z.object({
  planillas: z
    .array(
      z.object({
        n: z.string().regex(/^\d{3,9}$/, 'n es el número de planilla de BD UAR.'),
        tabs: z.array(z.object({ lab: z.enum(BD_UAR_LABELS), rows: z.array(z.array(celda).max(12)).max(150) })).max(4),
      }),
    )
    .min(1)
    .max(25),
});

const MOTIVO: Record<string, [number, string]> = {
  missing_credentials: [401, 'Falta la API key (header Authorization: Bearer ...).'],
  unauthorized: [401, 'La API key no es válida.'],
  revoked: [401, 'La API key fue revocada. Creá otra en Super Admin > Configuración.'],
  forbidden_scope: [403, 'La API key no tiene el permiso "Sincronizar planillas de BD UAR".'],
};

export async function POST(request: NextRequest) {
  const auth = await verifyApiKeyRequest(request.headers, 'planillas:sync');
  if (!auth.ok) {
    const [status, mensaje] = MOTIVO[auth.reason] ?? [401, 'No autorizado.'];
    return NextResponse.json({ ok: false, error: mensaje, code: auth.reason }, { status });
  }
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'El cuerpo no es JSON.' }, { status: 400 });
  }
  const parsed = esquema.safeParse(cuerpo);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Formato inválido.', details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const resultados = await cargarPlanillas(parsed.data.planillas);
    return NextResponse.json({ ok: true, resultados });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Error cargando planillas.' }, { status: 500 });
  }
}
