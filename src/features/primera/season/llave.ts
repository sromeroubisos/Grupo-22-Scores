/*
 * El cuadro entero de la copa a la que se clasificó: el camino propio, los clubes que faltan y sus partidos. La copa solo
 * sabe contra quién le toca al club en cada ronda; el resto se arma una vez, con la semilla del año, y el que llega a
 * cada cruce es siempre el rival que ya estaba sorteado. No toca el azar de la partida. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { findClub } from '../data/model.ts';
import type { Cross, Stage } from './bracket.ts';
import { clubOf, cuposOf, cupStages, grupoDias, euroOf, extraName, levelOf, ME, type Career } from './club.ts';
import { cupRivals } from './clubcups.ts';
import { euroRivals, euroSide } from './eurocopas.ts';
import { quick, roundName, winnerOf, type Result } from './league.ts';

type Champs = NonNullable<Career['champs']>;
/** Los partidos de cada parte del cuadro, por ronda: la parte `i` es la del rival de la ronda `i`. Sin rival, null: pasó directo. */
export type Ramas = (Result | null)[][][];
/** Desde qué partido de la copa se juega a eliminación. */
const desde = (q: Champs) => (q.grp ? Number(!!q.previa) + grupoDias(q) : 0);

/** Los clubes que pueden estar en la copa, sin los que ya se sabe dónde están. */
function resto(c: Career, league: string | undefined, afuera: string[]): string[] {
    const q = c.champs!, no = new Set([ME, ...q.rivals, ...(q.grp?.ids ?? [])]), euro = euroOf(c);
    const ids = !q.name ? afuera : !league ? [] : q.grp && euro && euroSide(q.name) ? euroRivals(euro, league, q.name).ids : cupRivals(c.sport, c.gender, league, q.name, cuposOf(c)).ids;
    return [...new Set(ids)].filter((id) => !no.has(id) && (id.startsWith('camp-') || (!!findClub(c.sport, id) && clubOf(c, id).name !== c.you.name))).sort();
}
/** Arma lo que no se ve jugar. `league`: la liga con la que se clasificó. `afuera`: los que podrían ir a la copa sin nombre. */
export function ramasDe(c: Career, league: string | undefined, afuera: string[] = []): Ramas {
    const q = c.champs!, rng = createRng(hashSeed(`${c.open?.seed ?? c.season}:${extraName(c)}:cuadro`)), ko = q.rivals.slice(desde(q)), pool = resto(c, league, afuera), falta = 2 ** ko.length - 1 - ko.length, otros: string[] = [];
    while (otros.length < falta && pool.length) otros.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    // Los más flojos van con el rival de las primeras rondas, que también es el más flojo.
    otros.sort((a, b) => levelOf(c, a) - levelOf(c, b) || a.localeCompare(b));
    return ko.map((rival, i) => {
        let left: (string | null)[] = [rival, ...Array.from({ length: 2 ** i - 1 }, () => otros.shift() ?? null)]; const out: (Result | null)[][] = [];
        for (let r = 0; r < i; r++) {
            const day = Array.from({ length: left.length / 2 }, (_, k): Result | null => { const h = left[k * 2], a = left[k * 2 + 1]; return h && a ? pasa(c, h, a, h === rival, rng) : null; });
            left = day.map((g, k) => (g ? winnerOf(g) : left[k * 2] ?? left[k * 2 + 1])); out.push(day);
        }
        return out;
    });
}
/** Un partido que no se ve. `fijo`: tiene que ganar el primero, porque es el rival que toca después. */
function pasa(c: Career, h: string, a: string, fijo: boolean, rng: ReturnType<typeof createRng>): Result {
    let g = quick(c.sport, h, a, levelOf(c, h), levelOf(c, a), rng, true);
    for (let n = 0; fijo && winnerOf(g) !== h && n < 8; n++) g = quick(c.sport, h, a, levelOf(c, h), levelOf(c, a), rng, true);
    return fijo && winnerOf(g) !== h ? { h, a, hs: g.as, as: g.hs, ht: g.at, at: g.ht, ...(g.hs === g.as ? { w: 0 as const } : {}) } : g;
}
/** En qué partido quedó afuera el club, o -1. */
export function caida(q: Champs): number {
    if (!q.out || q.out === 'Campeón') return -1;
    const R = cupStages(q); return q.grp && q.out === R[Number(!!q.previa)] ? desde(q) - 1 : R.indexOf(q.out);
}
/** El resultado propio, desde lo que quedó anotado. */
function mio(q: Champs, n: number): Result | null {
    const p = q.log?.[n], m = p && /^(\d+)-(\d+)/.exec(p.s); if (!m) return null;
    const hs = Number(m[1]), as = Number(m[2]); return { h: ME, a: q.rivals[n], hs, as, ht: 0, at: 0, ...(hs === as ? { w: p.ok ? 0 as const : 1 as const } : {}) };
}
/** El cuadro, hasta donde va el año. `jugados`: cuántos partidos de esta copa pasaron. */
export function llaveDe(c: Career, jugados: number, league?: string, afuera: string[] = []): Stage[] {
    const q = c.champs!, k0 = desde(q), ko = q.rivals.slice(k0), R = ko.length, ramas = q.ramas ?? ramasDe(c, league, afuera), lost = caida(q), done = jugados - k0, out: Stage[] = [];
    // El club sigue en el cuadro hasta que pierde; después, el que lo dejó afuera. Si cayó en los grupos, otro del grupo.
    let quien: string | null = done < 0 ? null : lost >= 0 && lost < k0 ? q.fin?.[0]?.h ?? null : ME;
    for (let r = 0; r < R; r++) {
        const n = k0 + r, se = done >= r && done >= 0, ya = done > r, g = !ya ? null : lost >= 0 && n > lost ? q.fin?.[n - lost - 1] ?? null : mio(q, n);
        const blank = (): [string, string] => ['Por definir', 'Por definir'], games: Cross[] = [{ h: se ? quien : null, a: se ? ko[r] : null, from: blank(), r: g }];
        for (let i = r + 1; i < R; i++) for (const [k, x] of ramas[i][r].entries()) {
            const antes = r ? [k * 2, k * 2 + 1].map((j) => { const p = ramas[i][r - 1][j]; return p ? winnerOf(p) : null; }) : [];
            games.push({ h: se ? x?.h ?? antes[0] ?? (k === 0 ? ko[i] : null) : null, a: se ? x?.a ?? antes[1] ?? null : null, from: x || !se ? blank() : ['Pasa directo', 'Pasa directo'], r: ya ? x : null });
        }
        out.push({ name: R - r === 1 ? 'Final' : R - r === 2 ? 'Semifinales' : R - r === 3 ? 'Cuartos de final' : roundName(2 ** (R - r)), day: r + 1, games });
        if (ya) quien = lost >= 0 && n >= lost ? (n === lost ? ko[r] : g ? winnerOf(g) : null) : quien;
    }
    return out;
}
