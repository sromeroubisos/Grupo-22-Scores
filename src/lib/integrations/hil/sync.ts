/**
 * Una pasada de sincronización de la Hockey India League. La usan el cron
 * (`/api/cron/hil-sync`) y el alta (`src/scripts/hil-alta.ts`), que corre fuera
 * de Next: por eso el recálculo y la caché entran por parámetro.
 */
import {
  buildTournamentExternalId, fetchFixtures, HIL_PROVIDER, HIL_TEMPORADA, planHil,
  type ExistenteHil, type PlanHil,
} from './hil.ts';

const COLUMNAS = 'id, external_id, phase_id, home_club_id, away_club_id, home_source_label, away_source_label, date_time, status, score, round_label, round_uuid, venue, home_base_points, away_base_points, home_bonus_points, away_bonus_points';

export interface TorneoSincronizado { torneo: string; nombre: string; creados: number; actualizados: number; plan: PlanHil }

export async function sincronizarHil(opts: {
  supabase: any;
  enSeco: boolean;
  recalcular: (tournamentId: string, phaseId: string) => Promise<boolean>;
  invalidar: () => Promise<void>;
  ahora?: Date;
}): Promise<{ errors: string[]; torneos: TorneoSincronizado[] }> {
  const { supabase, enSeco, recalcular, invalidar, ahora = new Date() } = opts;
  const errors: string[] = [];
  const torneos: TorneoSincronizado[] = [];

  const fuente = await fetchFixtures(HIL_TEMPORADA);
  if (!fuente.ok || !fuente.fixtures.length) {
    return { errors: [`No se escribió nada: la liga no contestó el fixture (HTTP ${fuente.status})`], torneos };
  }
  const ids = [...new Set(fuente.fixtures.map((p) => p.tournament_id))].sort((a, b) => a - b);

  const [torneosR, aliasR] = await Promise.all([
    supabase.from('tournaments').select('id, name, external_id, is_visible, current_season_id').in('external_id', ids.map(buildTournamentExternalId)),
    supabase.from('club_external_ids').select('external_id, club_id').eq('provider', HIL_PROVIDER),
  ]);
  if (torneosR.error || aliasR.error) return { errors: [`No se pudo leer la base (${(torneosR.error ?? aliasR.error).message})`], torneos };
  const alias = new Map<string, string>(aliasR.data.map((a: { external_id: string; club_id: string }) => [a.external_id, a.club_id]));

  for (const id of ids) {
    const torneo = torneosR.data.find((t: { external_id: string }) => t.external_id === buildTournamentExternalId(id));
    if (!torneo) { errors.push(`El torneo ${id} de la liga no está dado de alta`); continue; }

    const [fasesR, partidosR] = await Promise.all([
      supabase.from('tournament_phases').select('id, phase_type').eq('tournament_id', torneo.id),
      supabase.from('matches').select(COLUMNAS).eq('tournament_id', torneo.id).like('external_id', 'hil:match:%'),
    ]);
    if (fasesR.error || partidosR.error) { errors.push(`${torneo.name}: ${(fasesR.error ?? partidosR.error).message}`); continue; }
    const faseLiga = fasesR.data.find((f: { phase_type: string }) => f.phase_type === 'league')?.id;
    const faseLlaves = fasesR.data.find((f: { phase_type: string }) => f.phase_type === 'playoff')?.id;
    if (!faseLiga || !faseLlaves) { errors.push(`${torneo.name}: le falta una fase`); continue; }

    const rondasR = await supabase.from('tournament_rounds').select('id, name').eq('phase_id', faseLlaves);
    if (rondasR.error) { errors.push(`${torneo.name}: ${rondasR.error.message}`); continue; }

    const plan = planHil({
      fixtures: fuente.fixtures.filter((p) => p.tournament_id === id),
      clubDe: (t) => alias.get(String(t)) ?? null,
      rondas: new Map(rondasR.data.map((r: { id: string; name: string }) => [r.name, r.id])),
      faseLiga, faseLlaves, existentes: partidosR.data as ExistenteHil[], ahora,
    });
    const fila: TorneoSincronizado = { torneo: torneo.id, nombre: torneo.name, creados: 0, actualizados: 0, plan };
    torneos.push(fila);
    if (enSeco) continue;

    if (plan.crear.length) {
      const { error } = await supabase.from('matches').insert(plan.crear.map((f) => ({
        ...f, tournament_id: torneo.id, season_id: torneo.current_season_id, sport_id: 'field-hockey', sport: 'field-hockey',
        is_visible: torneo.is_visible === true, live_enabled: false, review_status: 'approved',
      })));
      if (error) errors.push(`${torneo.name}: alta de ${plan.crear.length} partidos falló (${error.message})`);
      else fila.creados = plan.crear.length;
    }
    for (const c of plan.actualizar) {
      const { error } = await supabase.from('matches').update({ ...c.patch, updated_at: ahora.toISOString() }).eq('id', c.id);
      if (error) errors.push(`${c.id}: ${error.message}`);
      else fila.actualizados++;
    }
    const tocaTabla = fila.creados > 0 || plan.actualizar.some((c) => 'score' in c.patch || 'status' in c.patch || 'home_base_points' in c.patch);
    if (tocaTabla && !(await recalcular(torneo.id, faseLiga))) errors.push(`${torneo.name}: el recálculo de la tabla falló`);
  }

  if (torneos.some((t) => t.creados + t.actualizados > 0)) {
    try { await invalidar(); } catch { errors.push('No se pudieron invalidar los cachés del feed'); }
  }
  return { errors, torneos };
}
