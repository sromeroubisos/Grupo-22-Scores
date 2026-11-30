/**
 * Estadísticas y formaciones de un PARTIDO MANUAL (el mismo estado que el
 * marcador manual): lo que dibujan los overlays de estadísticas y de
 * formaciones.
 *
 * Las estadísticas tienen dos fuentes que se suman:
 *  - las CONTADAS: tries, conversiones, penales, tarjetas… salen de los eventos
 *    del partido. Si el marcador sigue a un partido de G22, de los de G22; si
 *    no, de los que se cargan en el panel. Se pueden apagar.
 *  - las PROPIAS: filas que el productor escribe a mano (posesión, tackles).
 *
 * Puro: sin React ni Supabase. Lo usan el servidor (saneo), el panel y el overlay.
 */
import type { OverlayEvent } from './matchOverlayModel.ts';
import { isGoalKickAttemptEvent, isGoalKickMade } from '../matchEventStats.ts';

export interface ManualStatRow {
  id: string;
  label: string;
  /** Texto, no número: "55%", "12/14" o "3" valen igual. */
  home: string;
  away: string;
}

export const MAX_STAT_ROWS = 16;

type Rec = Record<string, unknown>;
const rec = (value: unknown): Rec => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Rec) : {});
const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : typeof value === 'number' && Number.isFinite(value) ? String(value).slice(0, max) : '');

export function readStatRows(raw: unknown): ManualStatRow[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const rows: ManualStatRow[] = [];
  for (const [index, item] of raw.entries()) {
    const row = rec(item);
    const label = clip(row.label, 40);
    if (!label) continue;
    let id = clip(row.id, 24) || `s${index + 1}`;
    while (seen.has(id)) id = `${id}x`;
    seen.add(id);
    rows.push({ id, label, home: clip(row.home, 12), away: clip(row.away, 12) });
    if (rows.length >= MAX_STAT_ROWS) break;
  }
  return rows;
}

/** Qué se cuenta y con qué tipos de evento (los de G22 y los del panel). */
const COUNTED: Array<{ id: string; label: string; types: string[]; sports: string[] }> = [
  { id: 'tries', label: 'Tries', types: ['try', 'penalty_try'], sports: ['rugby'] },
  { id: 'conversiones', label: 'Conversiones', types: ['conversion'], sports: ['rugby'] },
  { id: 'penales', label: 'Penales', types: ['penalty_goal', 'penalty'], sports: ['rugby'] },
  { id: 'drops', label: 'Drops', types: ['drop_goal'], sports: ['rugby'] },
  { id: 'goles', label: 'Goles', types: ['goal'], sports: ['futbol', 'hockey', 'otro'] },
  { id: 'triples', label: 'Triples', types: ['point_3'], sports: ['basquet'] },
  { id: 'dobles', label: 'Dobles', types: ['point_2'], sports: ['basquet'] },
  { id: 'libres', label: 'Libres', types: ['point_1'], sports: ['basquet'] },
  { id: 'amarillas', label: 'Amarillas', types: ['yellow_card', 'card_yellow'], sports: ['*'] },
  { id: 'rojas', label: 'Rojas', types: ['red_card', 'card_red'], sports: ['*'] },
];

/** Una patada errada o un penal a touch no es un penal convertido (misma regla que el marcador). */
function counts(event: OverlayEvent): boolean {
  if (event.type === 'penalty' && !isGoalKickAttemptEvent({ type: event.type, detail: event.detail })) return false;
  return isGoalKickMade(event.type, event.detail);
}

/**
 * Las filas contadas de los eventos. Una fila se muestra si el deporte la usa
 * o si alguno de los dos tiene algo (un gol en un partido de "otro" deporte).
 * Las tarjetas van siempre, aunque estén 0 a 0: también es un dato.
 */
export function countedStats(events: readonly OverlayEvent[], sport: string): ManualStatRow[] {
  return COUNTED.flatMap((stat) => {
    let home = 0;
    let away = 0;
    for (const event of events) {
      if (!event.team || !stat.types.includes(event.type) || !counts(event)) continue;
      if (event.team === 'home') home += 1;
      else away += 1;
    }
    const usual = stat.sports.includes('*') || stat.sports.includes(sport);
    if (!usual && home + away === 0) return [];
    return [{ id: `auto-${stat.id}`, label: stat.label, home: String(home), away: String(away) }];
  });
}

/** Lo que sale al aire: las contadas (si están prendidas) y abajo las propias. */
export function overlayStats(events: readonly OverlayEvent[], sport: string, own: readonly ManualStatRow[], auto: boolean): ManualStatRow[] {
  return [...(auto ? countedStats(events, sport) : []), ...own];
}

/** La parte de cada lado para dibujar la barra. "55%" → 55; sin números, mitad y mitad. */
export function statShare(row: ManualStatRow): { home: number; away: number } {
  const value = (raw: string) => {
    const number = Number.parseFloat(raw.replace(',', '.'));
    return Number.isFinite(number) && number > 0 ? number : 0;
  };
  const home = value(row.home);
  const away = value(row.away);
  const total = home + away;
  return total > 0 ? { home: home / total, away: away / total } : { home: 0.5, away: 0.5 };
}

/* ─── formaciones ─── */

export interface LineupPlayer {
  number: number | null;
  name: string;
  position: string | null;
  starter: boolean;
  captain: boolean;
}

/** Cuántos titulares tiene cada deporte (sin dorsales, los primeros N de la lista). */
const STARTERS: Record<string, number> = { rugby: 15, futbol: 11, hockey: 11, basquet: 5, otro: 15 };

const CAPTAIN_RE = /\s*\((c|cap|capitán|capitan)\)\s*$/i;

/**
 * El plantel del panel, un jugador por renglón («10 Juan Pérez», «2 Ruiz (C)»)
 * → la formación. Titular: en rugby con dorsales, del 1 al 15 (el dorsal es el
 * puesto); en los demás deportes, o sin dorsales, los primeros de la lista.
 */
export function lineupFromRoster(lines: readonly string[], sport: string): LineupPlayer[] {
  const starters = STARTERS[sport] ?? 15;
  const players = lines.map((line) => line.trim()).filter(Boolean).map((line) => {
    const match = line.match(/^#?(\d{1,3})[\s.)–-]+(.+)$/);
    const number = match ? Number(match[1]) : null;
    const rest = (match ? match[2] : line).trim();
    const captain = CAPTAIN_RE.test(rest);
    const name = rest.replace(CAPTAIN_RE, '').trim();
    return { number, name: name || line, position: null, starter: false, captain };
  });
  const numbered = sport === 'rugby' && players.some((player) => player.number !== null);
  return players.map((player, index) => ({
    ...player,
    starter: numbered ? player.number !== null && player.number >= 1 && player.number <= 15 : index < starters,
  }));
}
