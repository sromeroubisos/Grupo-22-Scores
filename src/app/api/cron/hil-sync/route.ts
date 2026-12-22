/**
 * Sync de la Hockey India League, masculina y femenina.
 *
 *   GET /api/cron/hil-sync          corrida normal
 *   GET /api/cron/hil-sync?dry=1    plan sin escribir
 *
 * Un solo pedido trae las dos ramas; se escribe solo lo que cambió. Los clubes
 * y los torneos los crea `src/scripts/hil-alta.ts`. Se juega de 13:30 a 20:30
 * de la India (8 a 15 UTC): ver los horarios en vercel.json.
 */
import { NextResponse } from 'next/server';

import { sincronizarHil } from '@/lib/integrations/hil/sync.ts';
import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { invalidateMatchesFeedCaches } from '@/lib/server/matchesFeedInvalidation';
import { recalculatePhaseStandingsScopes } from '@/lib/server/recalculateStandings';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function GET(req: Request) {
  if (!(await authorizeCronRequest(req, 'hil-sync'))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const enSeco = new URL(req.url).searchParams.get('dry') === '1';
  const supabase = createAdminClient();
  const { errors, torneos } = await sincronizarHil({
    supabase,
    enSeco,
    recalcular: async (torneo, fase) => (await recalculatePhaseStandingsScopes(torneo, fase, 'general')).ok,
    invalidar: async () => { await invalidateMatchesFeedCaches(supabase); },
  });
  return NextResponse.json({
    ok: errors.length === 0,
    dry: enSeco,
    torneos: torneos.map(({ plan, ...t }) => ({
      ...t,
      porCrear: plan.crear.length,
      porActualizar: plan.actualizar.map((c) => ({ id: c.id, cambios: c.cambios })),
      sinCambios: plan.sinCambios,
      equiposSinAlias: plan.equiposSinAlias,
      estadosNuevos: plan.estadosNuevos,
      correcciones: plan.correcciones,
      huerfanos: plan.huerfanos,
    })),
    errors,
  });
}
