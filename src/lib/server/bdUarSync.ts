import 'server-only';

import { armarFicha, minutosPorTiempo, type BdUarTab } from '@/lib/bdUar/planilla';
import { persistMatchCenterSupplementalData } from '@/lib/services/matchCenterService';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Lado servidor de la extensión "G22 – Sync BD UAR" (pedido del usuario 30/11/2026: que la carga de planillas de BD UAR
 * no dependa de Claude ni de credenciales guardadas en un servidor).
 *
 * La extensión corre en el Chrome del usuario, con SU sesión de bd.uar.com.ar: pide acá qué planillas faltan, las lee
 * allá, les saca la columna de documento y las manda de vuelta. Acá nunca llega ni se guarda una credencial de BD UAR.
 *
 * Solo completa partidos que YA existen y que ya tienen su número de planilla (`matches.official_sheet_number`, lo dejan
 * los scripts de alta y de cruce). No crea partidos, no toca resultados y no pisa una ficha ya cargada.
 */

const MAX_PENDIENTES = 300;

export type PendienteBdUar = { n: string; matchId: string };

/** Partidos con planilla UAR asignada, ya jugados, sin eventos ni formación. Los más recientes primero. */
export async function listarPendientes(limite = 100): Promise<PendienteBdUar[]> {
  const admin = createAdminClient();
  const tope = Math.max(1, Math.min(MAX_PENDIENTES, Math.trunc(limite) || 100));
  const { data, error } = await admin
    .from('matches')
    .select('id, official_sheet_number')
    .not('official_sheet_number', 'is', null)
    .eq('status', 'final')
    .or('events_count.is.null,events_count.eq.0')
    .or('lineup_home_count.is.null,lineup_home_count.eq.0')
    .lte('date_time', new Date().toISOString())
    .order('date_time', { ascending: false })
    .limit(tope);
  if (error) throw new Error(`No se pudieron leer los partidos pendientes: ${error.message}`);
  return (data ?? [])
    .filter((m) => /^\d+$/.test(String(m.official_sheet_number)))
    .map((m) => ({ n: String(m.official_sheet_number), matchId: m.id as string }));
}

export type PlanillaEntrante = { n: string; tabs: BdUarTab[] };
export type ResultadoPlanilla = {
  n: string;
  estado: 'cargada' | 'solo_formacion' | 'sin_partido' | 'ya_cargada' | 'sin_resultado' | 'vacia' | 'error';
  matchId?: string;
  detalle?: string;
};

/** Clave de nombre que pliega tildes y orden ("Pérez, Juan" = "juan perez"). Misma que los scripts de carga. */
const clave = (s: string) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');

type PartidoFila = {
  id: string;
  official_sheet_number: string | null;
  status: string | null;
  score: Record<string, unknown> | null;
  events_count: number | null;
  lineup_home_count: number | null;
  tournament_id: string;
  home_club_id: string;
  away_club_id: string;
};

/** Carga una tanda de planillas. Cada una se resuelve sola: un error en una no corta las demás. */
export async function cargarPlanillas(planillas: PlanillaEntrante[]): Promise<ResultadoPlanilla[]> {
  const admin = createAdminClient();
  const numeros = [...new Set(planillas.map((p) => p.n))];
  const { data: filas, error } = await admin
    .from('matches')
    .select('id, official_sheet_number, status, score, events_count, lineup_home_count, tournament_id, home_club_id, away_club_id')
    .in('official_sheet_number', numeros);
  if (error) throw new Error(`No se pudieron leer los partidos: ${error.message}`);
  // database.types.ts no es confiable para matches: el tipo de fila se declara acá.
  const partidos = (filas ?? []) as unknown as PartidoFila[];
  const porNumero = new Map((partidos ?? []).map((m) => [String(m.official_sheet_number), m]));

  const torneoIds = [...new Set((partidos ?? []).map((m) => m.tournament_id).filter(Boolean))];
  const { data: torneos } = torneoIds.length
    ? await admin.from('tournaments').select('id, name, age_grade').in('id', torneoIds)
    : { data: [] as { id: string; name: string | null; age_grade: string | null }[] };
  const categoria = new Map<string, string>(
    ((torneos ?? []) as { id: string; name: string | null; age_grade: string | null }[]).map((t) => [t.id, `${t.age_grade ?? ''} ${t.name ?? ''}`]),
  );

  const clubIds = [...new Set((partidos ?? []).flatMap((m) => [m.home_club_id, m.away_club_id]).filter(Boolean))];
  const { data: personas } = clubIds.length
    ? await admin.from('people').select('id, club_id, full_name').in('club_id', clubIds)
    : { data: [] as { id: string; club_id: string; full_name: string }[] };
  // Una clave repetida dentro del mismo club (dos homónimos) no se resuelve: mejor sin ficha que con la equivocada.
  const porClave = new Map<string, string | null>();
  for (const p of personas ?? []) {
    const k = `${p.club_id}|${clave(p.full_name)}`;
    porClave.set(k, porClave.has(k) ? null : p.id);
  }

  const resultados: ResultadoPlanilla[] = [];
  for (const planilla of planillas) {
    const m = porNumero.get(planilla.n);
    if (!m) { resultados.push({ n: planilla.n, estado: 'sin_partido' }); continue; }
    if ((m.events_count ?? 0) > 0 || (m.lineup_home_count ?? 0) > 0) { resultados.push({ n: planilla.n, estado: 'ya_cargada', matchId: m.id }); continue; }
    const score = (m.score ?? {}) as Record<string, unknown>;
    const home = Number(score.home), away = Number(score.away);
    if (m.status !== 'final' || !Number.isFinite(home) || !Number.isFinite(away)) {
      resultados.push({ n: planilla.n, estado: 'sin_resultado', matchId: m.id });
      continue;
    }
    try {
      const ficha = armarFicha(planilla.tabs, { home, away }, minutosPorTiempo(categoria.get(m.tournament_id)));
      if (!ficha.lineups.home.length && !ficha.lineups.away.length && !ficha.events.length) {
        resultados.push({ n: planilla.n, estado: 'vacia', matchId: m.id });
        continue;
      }
      const conFicha = (clubId: string, jugadores: typeof ficha.lineups.home) =>
        jugadores.map((j) => ({
          id: porClave.get(`${clubId}|${clave(j.name)}`) ?? null,
          number: j.number,
          name: j.name,
          position: j.position,
          role: j.role,
          rating: null,
          isCaptain: false,
        }));
      const lineups = { home: conFicha(m.home_club_id, ficha.lineups.home), away: conFicha(m.away_club_id, ficha.lineups.away) };
      // Formación y eventos en la MISMA llamada: los eventos resuelven su jugador contra esa formación.
      await persistMatchCenterSupplementalData(admin as never, m.id, {
        lineups,
        ...(ficha.events.length ? { events: ficha.events } : {}),
      } as never);
      const columnas: Record<string, unknown> = {};
      if (lineups.home.length) columnas.lineup_home_count = lineups.home.length;
      if (lineups.away.length) columnas.lineup_away_count = lineups.away.length;
      if (ficha.events.length) {
        columnas.events_count = ficha.events.length;
        columnas.score = { ...score, homeTries: ficha.tries.home, awayTries: ficha.tries.away };
      }
      if (Object.keys(columnas).length) {
        const { error: e2 } = await admin.from('matches').update(columnas).eq('id', m.id);
        if (e2) throw new Error(e2.message);
      }
      resultados.push({
        n: planilla.n,
        matchId: m.id,
        estado: ficha.events.length ? 'cargada' : 'solo_formacion',
        ...(ficha.eventosSumanMarcador || (!ficha.puntosDeEventos.home && !ficha.puntosDeEventos.away)
          ? {}
          : { detalle: `Los eventos suman ${ficha.puntosDeEventos.home}-${ficha.puntosDeEventos.away} y el partido dice ${home}-${away}: va solo la formación.` }),
      });
    } catch (e) {
      resultados.push({ n: planilla.n, estado: 'error', matchId: m.id, detalle: e instanceof Error ? e.message : String(e) });
    }
  }
  return resultados;
}
