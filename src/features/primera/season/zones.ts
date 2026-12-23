/*
 * Qué se juega en cada puesto de una tabla: playoffs, ascenso, copa del año siguiente o descenso. Cada zona lleva su
 * etiqueta. Un puesto puede dar dos cosas a la vez (playoffs y una copa) y las dice juntas. Puro.
 */
import type { Sport } from '../data/model.ts';
import { allowed, cupFor, type Path } from './clubcups.ts';
import { placeFor, type Cupos } from './cupos.ts';

/** `playoff` y `ascenso` van en verde; `playoff2`, en un verde más claro; `copa`, en azul; `baja`, en rojo. */
export interface Zone { kind: 'playoff' | 'playoff2' | 'ascenso' | 'copa' | 'baja'; label: string }
/** Los que pelean el título, del primero al último. */
export function titleZone(cut: number, i: number): Zone | null {
    if (i >= cut) return null;
    if (cut === 6) return i < 2 ? { kind: 'playoff', label: 'Playoffs: directo a la semifinal' } : { kind: 'playoff2', label: 'Playoffs: cuartos de final' };
    return { kind: 'playoff', label: cut === 2 ? 'Playoffs: final' : cut === 4 ? 'Playoffs: semifinal' : 'Playoffs: cuartos de final' };
}
/** Las copas del año siguiente que da ese puesto en una liga real. `cupos`: los lugares de hoy en la Libertadores y la Sudamericana. */
export const cupZone = (sport: Sport, league: string, i: number, cupos?: Cupos, path?: Path): string | null => [cupFor(sport, league, i + 1, false), cupos && sport === 'rugby' ? placeFor(cupos, league, i + 1, false) : null].map((q) => allowed(q, path)).filter(Boolean).join(' · ') || null;
/** Todo lo que se juega en el puesto `i` de una liga real de `n` equipos. */
export function leagueZone(q: { sport: Sport; league: string; n: number; cut: number; up: number; down: number; /** A dónde se sube. */ to?: string; cupos?: Cupos; path?: Path }, i: number): Zone | null {
    if (i >= q.n - q.down) return { kind: 'baja', label: 'Descenso' };
    if (i < q.up) return { kind: 'ascenso', label: q.to ? `Ascenso a ${q.to}` : 'Ascenso' };
    const t = titleZone(q.cut, i), cup = cupZone(q.sport, q.league, i, q.cupos, q.path);
    return t ? (cup ? { ...t, label: `${t.label} · ${cup}` } : t) : cup ? { kind: 'copa', label: cup } : null;
}
