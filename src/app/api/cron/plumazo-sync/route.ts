/**
 * Seven del Plumazo 2026 (Paraná, 19/12): rugby, rugby XXL y hockey desde el feed
 * público del sitio oficial. Toda la lógica vive en `lib/integrations/plumazo/sync.ts`.
 *
 *   GET /api/cron/plumazo-sync           corrida normal
 *   GET /api/cron/plumazo-sync?dry=1     plan sin escribir
 *   GET /api/cron/plumazo-sync?forzar=1  corre fuera de la ventana del torneo
 *
 * `vercel.json` la llama cada 3 minutos; fuera del día del torneo contesta sin
 * bajar nada. La misma sincronización se puede correr a mano con
 * `npx tsx src/scripts/seven-del-plumazo-2026.ts --vivo`.
 */
import { NextResponse } from 'next/server';

import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { sincronizar } from '@/lib/integrations/plumazo/sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/** Sábado 19 a las 07:00 y hasta las 03:00 del domingo 20, hora de Paraná (UTC-3). */
const PLUMAZO_DESDE = '2026-12-19T10:00:00Z';
const PLUMAZO_HASTA = '2026-12-20T06:00:00Z';

export async function GET(req: Request) {
  if (!(await authorizeCronRequest(req, 'plumazo-sync'))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const url = new URL(req.url);
  const enSeco = url.searchParams.get('dry') === '1';
  const forzar = url.searchParams.get('forzar') === '1';

  const ahora = Date.now();
  if (!forzar && (ahora < Date.parse(PLUMAZO_DESDE) || ahora > Date.parse(PLUMAZO_HASTA))) {
    return NextResponse.json({ ok: true, salteado: 'fuera de la ventana del torneo', desde: PLUMAZO_DESDE, hasta: PLUMAZO_HASTA });
  }

  const log: string[] = [];
  try {
    const resumen = await sincronizar({ escribir: !enSeco, log: (l) => log.push(l) });
    return NextResponse.json({ ok: true, enSeco, ...resumen, log });
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e);
    console.error('[plumazo-sync]', mensaje);
    return NextResponse.json({ ok: false, error: mensaje, log }, { status: 500 });
  }
}
