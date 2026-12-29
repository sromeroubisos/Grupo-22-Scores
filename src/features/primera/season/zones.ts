/*
 * Qué se juega en cada puesto de una tabla: playoffs, ascenso, copa del año siguiente o descenso. Cada zona lleva su
 * etiqueta. Un puesto puede dar dos cosas a la vez (playoffs y una copa) y las dice juntas. Puro.
 */
import type { Sport } from '../data/model.ts';
import { allowed, cupFor, type Path } from './clubcups.ts';
import { placeFor, type Cupos } from './cupos.ts';
import { euroLabel, euroPlace, type Euro } from './eurocopas.ts';

/** `playoff` y `ascenso` van en verde; `playoff2`, en un verde más claro; `copa`, en azul; `baja`, en rojo. */
export interface Zone { kind: 'playoff' | 'playoff2' | 'ascenso' | 'copa' | 'baja'; label: string }
/** Los que pelean el título, del primero al último. */
export function titleZone(cut: number, i: number): Zone | null {
    if (i >= cut) return null;
    if (cut === 6) return i < 2 ? { kind: 'playoff', label: 'Playoffs: directo a la semifinal' } : { kind: 'playoff2', label: 'Playoffs: cuartos de final' };
    return { kind: 'playoff', label: cut === 2 ? 'Playoffs: final' : cut === 4 ? 'Playoffs: semifinal' : 'Playoffs: cuartos de final' };
}
/** Lo que hace falta para saber qué copa da un puesto: los lugares de hoy en las de América y en las abiertas de Europa, y qué se eligió jugar. */
export interface Places { cupos?: Cupos; euro?: Euro; path?: Path }
/** La copa por cupos que da ese puesto (desde 1), o null. */
export const spotFor = (q: Places, sport: Sport, league: string, pos: number, won: boolean): string | null => (sport !== 'rugby' ? null : q.path === 'europa' ? (q.euro ? euroLabel(euroPlace(q.euro, league, pos, won)) : null) : q.cupos ? allowed(placeFor(q.cupos, league, pos, won), q.path) : null);
/** Las copas del año siguiente que da ese puesto en una liga real. */
export const cupZone = (sport: Sport, league: string, i: number, q: Places = {}): string | null => [allowed(cupFor(sport, league, i + 1, false), q.path), spotFor(q, sport, league, i + 1, false)].filter(Boolean).join(' · ') || null;
const nth = (n: number) => (n === 1 ? 'campeón' : n === 2 ? 'finalista' : `${n}.º`);
const span = (a: number, b: number) => { const t = a === b ? nth(a) : b === a + 1 ? `${nth(a)} y ${nth(b)}` : a > 2 ? `${nth(a)} a ${nth(b)}` : `del ${nth(a)} al ${nth(b)}`; return t[0].toUpperCase() + t.slice(1); };
/** Los que juegan los playoffs clasifican por cómo terminan: primero el campeón, después el otro finalista y el resto según la tabla.
    `at`: qué copa da cada uno de esos lugares. Si todos dan la misma, va sola; si no, cada una dice de quién es. */
export function titlePrizes(cut: number, at: (place: number) => string | null): string[] {
    const runs: { cup: string | null; a: number; b: number }[] = [];
    for (let p = 1; p <= cut; p++) { const cup = at(p), last = runs.at(-1); if (last && last.cup === cup) last.b = p; else runs.push({ cup, a: p, b: p }); }
    return runs.filter((r) => r.cup).map((r) => (runs.length === 1 ? r.cup! : `${span(r.a, r.b)}: ${r.cup}`));
}
/** Todo lo que se juega en el puesto `i` de una liga real de `n` equipos. */
export function leagueZone(q: { sport: Sport; league: string; n: number; cut: number; /** Los playoffs se juegan con los de otra liga: entran `cut` de esta. */ mix?: boolean; up: number; down: number; /** A dónde se sube. */ to?: string; /** El que sube o el que baja juega antes un play-out. */ po?: 'sube' | 'baja' } & Places, i: number): Zone | null {
    if (i >= q.n - q.down) return q.po === 'baja' && i === q.n - 1 ? { kind: 'baja', label: 'Play-out por la permanencia' } : { kind: 'baja', label: 'Descenso' };
    if (q.po === 'sube' && !q.cut && !i) return { kind: 'playoff', label: 'Play-out por el ascenso' };
    // Donde se asciende por los playoffs, el puesto en la tabla solo da el lugar para jugarlos.
    if (q.up && q.cut) return i < q.cut ? { kind: 'playoff', label: 'Playoff por el ascenso' } : null;
    if (i < q.up) return { kind: 'ascenso', label: q.to ? `Ascenso a ${q.to}` : 'Ascenso' };
    const t: Zone | null = q.mix ? (i < q.cut ? { kind: 'playoff', label: 'Playoffs cruzados' } : null) : titleZone(q.cut, i), cup = cupZone(q.sport, q.league, i, q);
    if (t) return { ...t, label: [t.label, ...titlePrizes(q.cut, (p) => allowed(cupFor(q.sport, q.league, p, p === 1), q.path)), ...titlePrizes(q.cut, (p) => spotFor(q, q.sport, q.league, p, p === 1))].join(' · ') };
    return cup ? { kind: 'copa', label: cup } : null;
}
