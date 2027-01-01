/*
 * Qué se juega en cada puesto de una tabla: playoffs, ascenso, copa del año siguiente o descenso. Cada zona lleva su
 * etiqueta. Un puesto puede dar dos cosas a la vez (playoffs y una copa) y las dice juntas. Puro.
 */
import type { Sport } from '../data/model.ts';
import { allowed, cupFor, type Path } from './clubcups.ts';
import { placeFor, type Cupos } from './cupos.ts';
import type { Lados } from './around.ts';
import type { Fmt } from '../data/leagues.ts';
import { euroLabel, euroPlace, type Euro } from './eurocopas.ts';

/** `playoff` y `ascenso` van en verde; `playoff2`, en un verde más claro; `copa`, en azul; `baja`, en rojo. */
export interface Zone { kind: 'playoff' | 'playoff2' | 'ascenso' | 'copa' | 'baja'; label: string }
/** De qué color va cada puesto: verde lo mejor y verde claro lo que sigue; azul una copa y violeta la otra; naranja el que se juega la categoría y rojo el que baja. */
export type Tono = Zone['kind'] | 'copa2' | 'riesgo';
export function tono(z: Zone, all: Zone[]): Tono {
    if (z.kind === 'baja') return /^(Play-out|Reclasificación)/.test(z.label) ? 'riesgo' : 'baja';
    if (z.kind === 'copa') return all.find((q) => q.kind === 'copa')?.label === z.label ? 'copa' : 'copa2';
    return z.kind === 'playoff' && all.some((q) => q.kind === 'ascenso') ? 'playoff2' : z.kind;
}
/** Los que pelean el título, del primero al último. */
export function titleZone(cut: number, i: number): Zone | null {
    if (i >= cut) return null;
    if (cut === 6) return i < 2 ? { kind: 'playoff', label: 'Playoffs: directo a la semifinal' } : { kind: 'playoff2', label: 'Playoffs: cuartos de final' };
    return { kind: 'playoff', label: cut === 2 ? 'Playoffs: final' : cut === 4 ? 'Playoffs: semifinal' : cut === 16 ? 'Playoffs: octavos de final' : 'Playoffs: cuartos de final' };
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
/** Lo que se eligió jugar vale para el club propio. Al mirar la liga de otros se muestra a qué clasifica de verdad: en la Argentina, siempre el Interior. */
export function deOtros(q: Places, league: string): Places {
    if (q.cupos?.own) return q;
    const path = league.startsWith('ar-') ? (q.path && q.path !== 'america' ? 'pais' : undefined) : q.path === 'final' || (q.path === 'europa' && q.euro && euroPlace(q.euro, league, 1, true)) ? q.path : undefined;
    return { ...q, path };
}
/** Todo lo que se juega en el puesto `i` de una liga real de `n` equipos. */
export function leagueZone(q: { sport: Sport; league: string; n: number; cut: number; /** Los playoffs se juegan con los de otra liga: entran `cut` de esta. */ mix?: boolean; up: number; down: number; /** A dónde se sube. */ to?: string; /** Cuántos de los que suben y de los que bajan juegan antes un partido de acceso. */ po?: Lados; sube?: Fmt['sube'] } & Places, i: number): Zone | null {
    const directos = q.up - (q.po?.sube ?? 0), subir: Zone = { kind: 'ascenso', label: q.to ? `Ascenso a ${q.to}` : 'Ascenso' };
    if (i >= q.n - q.down) return { kind: 'baja', label: i < q.n - q.down + (q.po?.baja ?? 0) ? 'Play-out por la permanencia' : 'Descenso' };
    if (q.up && (!q.cut || q.sube === 'tabla') && i < q.up) return i < directos ? subir : { kind: 'playoff', label: 'Play-out por el ascenso' };
    if (q.up && q.sube === 'tabla') return titleZone(q.cut, i);
    if (q.up && q.cut && q.sube) return !i ? subir : i < q.cut + Number(q.sube === 'espera') ? { kind: 'playoff', label: 'Playoff por el ascenso' } : null;
    // Donde se asciende por los playoffs, el puesto en la tabla solo da el lugar para jugarlos.
    if (q.up && q.cut) return i < q.cut ? { kind: 'playoff', label: 'Playoff por el ascenso' } : null;
    const t: Zone | null = q.mix ? (i < q.cut ? { kind: 'playoff', label: 'Playoffs cruzados' } : null) : titleZone(q.cut, i), cup = cupZone(q.sport, q.league, i, q);
    if (t) return { ...t, label: [t.label, ...titlePrizes(q.cut, (p) => allowed(cupFor(q.sport, q.league, p, p === 1), q.path)), ...titlePrizes(q.cut, (p) => spotFor(q, q.sport, q.league, p, p === 1))].join(' · ') };
    return cup ? { kind: 'copa', label: cup } : null;
}
