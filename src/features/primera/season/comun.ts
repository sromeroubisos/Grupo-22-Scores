/*
 * Una copa que comparten los clubes de varias ligas, con el formato que se le dio: mata-mata desde el principio, o grupos
 * y después el cuadro. La usan la copa en común y la internacional, la juegue o no el club propio. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import type { ClaveCopa, CupForm } from '../data/leagues.ts';
import type { Sport } from '../data/model.ts';
import { koDays, openKo, stepKo, type Around, type Ko, type Tour } from './around.ts';
import { fixture, quick, table, type Result, type Row } from './league.ts';

/** Las copas a medida que juega un club en el año, con la clave que tienen en la carrera. La primera se llama `local` desde antes de que hubiera más. */
export type Turno = 'local' | Exclude<ClaveCopa, 'cup'>;
export const TURNOS: readonly Turno[] = ['local', 'inter', 'cup3', 'cup4'];
export const esTurno = (k: string | undefined): k is Turno => (TURNOS as readonly (string | undefined)[]).includes(k);
export const turnoDe = (k: ClaveCopa): Turno => (k === 'cup' ? 'local' : k);

export interface Grupos { of: string[][]; pass: number; laps: 1 | 2; results: Result[] }
/** Una copa en marcha. `out`: hasta dónde llegó el club propio, cuando ya terminó para él. */
export interface Comun extends Ko { ko: Result[][]; out: string | null; grp?: Grupos }
/** El formato que entra con esa cantidad de clubes: grupos de tres a diez, siempre queda alguno afuera y al cuadro llegan dieciséis como mucho. Con cero grupos, es mata-mata. */
export function fitForm(n: number, f: CupForm = {}): { groups: number; pass: number; laps: 1 | 2 } {
    let groups = f.groups ?? 0; while (groups > 1 && Math.floor(n / groups) < 3) groups /= 2;
    while (groups > 1 && groups < 8 && Math.ceil(n / groups) > 10) groups *= 2;
    if (groups < 2 || Math.ceil(n / groups) > 10) return { groups: 0, pass: 0, laps: 1 };
    let pass = f.pass ?? 2; while (pass > 1 && (pass >= Math.floor(n / groups) || groups * pass > 16)) pass /= 2;
    // Ida y vuelta, solo en grupos chicos: si no, la copa sería más larga que la liga.
    return { groups, pass, laps: f.laps === 2 && Math.ceil(n / groups) <= 6 ? 2 : 1 };
}
/** Los grupos en zigzag, para que queden parejos. `ids` va del más fuerte al más flojo. */
const zigzag = (ids: string[], n: number) => { const g: string[][] = Array.from({ length: n }, () => []); ids.forEach((id, i) => { const r = Math.floor(i / n), k = i % n; g[r % 2 ? n - 1 - k : k].push(id); }); return g; };
/** Las fechas de los grupos, todos a la vez. */
export function groupRounds(g: Pick<Grupos, 'of' | 'laps'>): [string, string][][] { const l = g.of.map((ids) => fixture(ids, g.laps > 1)); return Array.from({ length: Math.max(...l.map((r) => r.length)) }, (_, d) => l.flatMap((x) => x[d] ?? [])); }
/** Arma la copa. `ids` va del más fuerte al más flojo. */
export function openComun(ids: string[], form?: CupForm): Comun {
    const f = fitForm(ids.length, form);
    return f.groups ? { pairs: [], byes: [], ko: [], out: null, grp: { of: zigzag(ids, f.groups), pass: f.pass, laps: f.laps, results: [] } } : { ...openKo(ids), ko: [], out: null };
}
/** Cuántas fechas tienen los grupos. */
export const groupDays = (q: Pick<Comun, 'grp'>) => (q.grp ? groupRounds(q.grp).length : 0);
/** Cuántas fechas lleva entera, con `n` clubes. */
export const comunDays = (q: Comun, n: number) => (q.grp ? groupDays(q) + koDays(q.grp.of.length * q.grp.pass) : koDays(n));
/** Los partidos de la fecha `n`, contada desde el principio de la copa. */
export const comunGames = (q: Comun, n: number): [string, string][] => (n < groupDays(q) ? groupRounds(q.grp!)[n] : q.pairs);
export const groupTables = (sport: Sport, g: Grupos): Row[][] => g.of.map((ids) => table(sport, ids, g.results));
/** Los que pasan, del mejor al peor: primero los punteros, después los segundos. En la primera ronda no se repite un cruce del grupo, si se puede. */
export function passed(sport: Sport, g: Grupos): string[] {
    const T = groupTables(sport, g), at = new Map(g.of.flatMap((ids, i) => ids.map((id): [string, number] => [id, i])));
    const l = Array.from({ length: g.pass }, (_, n) => T.map((t) => t[n]).sort((a, b) => b.pts - a.pts || b.pf - b.pc - (a.pf - a.pc) || a.id.localeCompare(b.id)).map((r) => r.id)).flat(), N = l.length, half = N / 2, clash = (i: number, j: number) => at.get(l[i]) === at.get(l[N - 1 - j]);
    for (let i = 0; i < half; i++) if (clash(i, i)) for (let j = 0; j < half; j++) if (j !== i && !clash(i, j) && !clash(j, i)) { const a = N - 1 - i, b = N - 1 - j; [l[a], l[b]] = [l[b], l[a]]; break; }
    return l;
}
/** Anota una fecha y arma lo que sigue. Cuando terminan los grupos, el cuadro. Terminó cuando queda uno solo en `byes`. */
export function stepComun(sport: Sport, q: Comun, n: number, day: Result[]) {
    const days = groupDays(q);
    if (n < days) { q.grp!.results.push(...day); if (n === days - 1) Object.assign(q, openKo(passed(sport, q.grp!))); return; }
    const next = stepKo(q, day); q.ko.push(day); q.pairs = next.pairs; q.byes = next.byes;
}
/** Una de estas copas que el club no juega, hasta donde va el año. `t.ids` va del más fuerte al más flojo. */
export function playComun(sport: Sport, t: Tour, seed: number, level: (id: string) => number, done: number): Around {
    const q = openComun(t.ids, t.cup), gd = groupDays(q), all = comunDays(q, t.ids.length), at = done >= 1 ? all : Math.min(all - 1, Math.round(all * done)), rounds = q.grp ? groupRounds(q.grp) : [];
    for (let n = 0; n < at; n++) stepComun(sport, q, n, comunGames(q, n).map(([h, a]) => quick(sport, h, a, level(h), level(a), createRng(hashSeed(`${seed}:${t.id}:${n}:${h}:${a}`)), n >= gd)));
    const champion = at >= all ? q.byes[0] ?? null : null;
    return q.grp ? { ...t, knockout: false, rounds, cut: q.grp.of.length * q.grp.pass, now: Math.min(at, gd), results: q.grp.results, rows: [], ko: q.ko, champion, tables: groupTables(sport, q.grp), pass: q.grp.pass } : { ...t, now: q.ko.length, results: [], rows: [], ko: q.ko, champion };
}
