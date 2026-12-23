/*
 * Qué se juega en cada puesto de una tabla: playoffs, ascenso, copa del año siguiente o descenso. Cada zona lleva su
 * etiqueta. Un puesto puede dar dos cosas a la vez (playoffs y una copa) y las dice juntas. Puro.
 */
import type { Sport } from '../data/model.ts';
import { leagueById } from '../data/leagues.ts';
import { CUPS_EUROPE } from './real.ts';

/** `playoff` y `ascenso` van en verde; `playoff2`, en un verde más claro; `copa`, en azul; `baja`, en rojo. */
export interface Zone { kind: 'playoff' | 'playoff2' | 'ascenso' | 'copa' | 'baja'; label: string }
/** Los que pelean el título, del primero al último. */
export function titleZone(cut: number, i: number): Zone | null {
    if (i >= cut) return null;
    if (cut === 6) return i < 2 ? { kind: 'playoff', label: 'Playoffs: directo a la semifinal' } : { kind: 'playoff2', label: 'Playoffs: cuartos de final' };
    return { kind: 'playoff', label: cut === 2 ? 'Playoffs: final' : cut === 4 ? 'Playoffs: semifinal' : 'Playoffs: cuartos de final' };
}
/** La copa del año siguiente que da ese puesto en una liga real. */
export function cupZone(sport: Sport, league: string, i: number): string | null {
    const l = leagueById(sport, league);
    if (!l || l.up) return null;
    if (sport === 'hockey') return i < 2 ? 'Liga Nacional de Clubes' : null;
    if (CUPS_EUROPE.includes(l.id)) return i < 8 ? 'Champions Cup' : null;
    if (l.id === 'ar-urba-top14') return null;
    return i < l.a ? 'Torneo del Interior A' : i < l.a + l.b ? 'Torneo del Interior B' : null;
}
/** Todo lo que se juega en el puesto `i` de una liga real de `n` equipos. */
export function leagueZone(q: { sport: Sport; league: string; n: number; cut: number; up: number; down: number; /** A dónde se sube. */ to?: string }, i: number): Zone | null {
    if (i >= q.n - q.down) return { kind: 'baja', label: 'Descenso' };
    if (i < q.up) return { kind: 'ascenso', label: q.to ? `Ascenso a ${q.to}` : 'Ascenso' };
    const t = titleZone(q.cut, i), cup = cupZone(q.sport, q.league, i);
    return t ? (cup ? { ...t, label: `${t.label} · ${cup}` } : t) : cup ? { kind: 'copa', label: cup } : null;
}
