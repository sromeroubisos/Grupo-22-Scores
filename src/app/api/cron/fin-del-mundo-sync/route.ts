/**
 * Seven del Fin del Mundo 2026 (Tierra del Fuego, 12-13/12): masculino, M17 y
 * femenino desde la planilla pública de la organización. Toda la lógica vive en
 * `lib/integrations/findelmundo/sync.ts`.
 *
 *   GET /api/cron/fin-del-mundo-sync           corrida normal
 *   GET /api/cron/fin-del-mundo-sync?dry=1     plan sin escribir
 *   GET /api/cron/fin-del-mundo-sync?forzar=1  corre fuera de la ventana del torneo
 *
 * `vercel.json` la llama cada 3 minutos; fuera del fin de semana del torneo
 * contesta sin bajar nada. La misma sincronización se puede correr a mano con
 * `npx tsx src/scripts/seven-fin-del-mundo-2026.ts --vivo`.
 */
import { NextResponse } from 'next/server';

import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { sincronizar } from '@/lib/integrations/findelmundo/sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/** Sábado 12 a las 07:00 y domingo 13 a las 24:00, hora de Tierra del Fuego (UTC-3). */
const FDM_DESDE = '2026-12-12T10:00:00Z';
const FDM_HASTA = '2026-12-14T03:00:00Z';

export async function GET(req: Request) {
  if (!(await authorizeCronRequest(req, 'fin-del-mundo-sync'))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const url = new URL(req.url);
  const enSeco = url.searchParams.get('dry') === '1';
  const forzar = url.searchParams.get('forzar') === '1';

  const ahora = Date.now();
  if (!forzar && (ahora < Date.parse(FDM_DESDE) || ahora > Date.parse(FDM_HASTA))) {
    return NextResponse.json({ ok: true, salteado: 'fuera de la ventana del torneo', desde: FDM_DESDE, hasta: FDM_HASTA });
  }

  const log: string[] = [];
  try {
    const resumen = await sincronizar({ escribir: !enSeco, log: (l) => log.push(l) });
    return NextResponse.json({ ok: true, enSeco, ...resumen, log });
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e);
    console.error('[fin-del-mundo-sync]', mensaje);
    return NextResponse.json({ ok: false, error: mensaje, log }, { status: 500 });
  }
}
