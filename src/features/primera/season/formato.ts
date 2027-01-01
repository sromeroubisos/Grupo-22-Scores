/*
 * El formato de un torneo, pieza por pieza: zonas o conferencias, cruces entre zonas, cuántos pasan, quién se cruza con
 * quién, tercer puesto, copas de consuelo, puntos por ganar y cuánto vale el try. De acá salen los torneos de época y los
 * formatos que arma el usuario. Puro y determinista.
 */
import { clamp, type Sport } from '../data/model.ts';
import type { Stage } from './bracket.ts';
import { fixture, roundName, splitRounds, table, winnerOf, type Result, type Row, type Rule } from './league.ts';

export interface Area { name: string; ids: string[] }
/**
 * Un cruce son dos lugares separados por un guion: `A1`, el primero de la zona A; `S1`, el mejor de los clasificados;
 * `M1`, el mejor de los que pasan sin lugar fijo; `R1`, el mejor de los que quedaron afuera; `W1` y `L1`, el que ganó y el
 * que perdió el primer cruce de la ronda anterior (`W1@2`, el de la segunda ronda); `V1`, el mejor clasificado de los que
 * ganaron, donde se vuelve a sembrar. En una copa de consuelo, `L1` es el que perdió en la primera ronda grande. Si no hay
 * tabla, `A5` es el quinto de la lista: con eso se arman las llaves en las que algunos entran más tarde. Con dos fases de
 * zonas, las mayúsculas son las de la segunda y `a4`, el cuarto de la zona A de la primera.
 */
export type Keys = string[][];
/** Una copa de consuelo. `flat`: son partidos sueltos, sin una final después. `drop`: es por la permanencia, sigue el que pierde y el que pierde el último cruce baja. */
export interface Cup { name: string; keys: Keys; flat?: boolean; drop?: boolean }
/**
 * Una zona de la segunda fase. `from`: quiénes la forman, con los lugares de la primera en minúscula: `a1`, el primero de la
 * zona A; `h1/i1`, el mejor de esos dos; `5.2`, el segundo mejor de los que salieron quintos.
 */
export interface Next { name: string; from: string[] }
export interface Shape {
    zones?: Area[];
    /** Una segunda fase de zonas, con los que salieron en cada lugar de la primera. Arranca de cero. */ then?: { zones: Next[]; legs: 1 | 2 };
    /** Con cuántos de cada una de las otras zonas juega cada uno, además de los de la suya. O zona por zona: `[i][j]`, cuántos de la zona `j` le tocan a cada uno de la `i`. */ cross?: number | number[][];
    /** Con cuántos de su zona juega una vez más, fuera de las ruedas enteras. */ again?: number | number[];
    /** Cuántos pasan directo en cada zona. Los lugares que sobran son para los mejores que siguen. */ pass?: number;
    /** De qué zonas salen los que siguen, y cuántos de cada grupo. */ wild?: [number[], number][];
    /** Los cruces, ronda por ronda. Sin esto se arman solos; después de la última siguen los ganadores en orden. */ keys?: Keys; /** Cómo se llama cada ronda, si no es lo de siempre. */ names?: string[];
    /** Se juega por el tercer puesto. */ third?: boolean;
    cups?: Cup[];
    /** Por ganar, empatar y perder. */ pts?: [number, number, number]; /** Sin punto bonus. */ plain?: boolean; bonus?: Rule['bonus'];
    /** Cuánto vale el try. */ tryPts?: 3 | 4 | 5;
    seven?: boolean;
    /** El nivel de cada uno en esa época, en la escala mundial. */ lv?: Record<string, number>;
    /** El torneo de época del que salió: sus planteles son los de ese año. */ old?: string; /** Lo traen las partidas de cuando la cancha se veía sepia. Ya no hace nada. */ look?: boolean;
}
export type Pair = [string, string];
export interface Ko { pairs: Pair[]; results: Result[] }

/* ---------- la fase de zonas ---------- */
/** Todos los partidos de las zonas, fecha por fecha: `laps` vueltas adentro de cada una, los que se repiten y los cruces con las otras. */
export function zoneRounds(zones: string[][], laps: number, cross: Shape['cross'] = 0, again: Shape['again'] = 0): Pair[][] {
    const inside = zones.map((z) => { const one = fixture(z, false), out: Pair[][] = []; for (let k = 0; k < laps; k++) out.push(...one.map((d) => d.map(([h, a]): Pair => (k % 2 ? [a, h] : [h, a])))); return out; });
    const out: Pair[][] = [];
    for (let r = 0; r < Math.max(0, ...inside.map((l) => l.length)); r++) out.push(inside.flatMap((l) => l[r] ?? []));
    const more = zones.flatMap((z, i) => repeats(z, typeof again === 'number' ? again : again[i] ?? 0));
    if (!more.length && (!cross || zones.length < 2)) return out.filter((d) => d.length);
    // Con cruces o partidos repetidos, cada uno va a la primera fecha en la que los dos están libres.
    const all = [...out.flat(), ...more];
    for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) {
        // Con una tabla de cruces se cuenta desde la zona más grande: contra todos los de la otra o contra algunos.
        const swap = zones[i].length < zones[j].length, [x, y] = swap ? [zones[j], zones[i]] : [zones[i], zones[j]], want = typeof cross === 'number' ? cross : swap ? cross[j][i] : cross[i][j], n = Math.min(want, y.length);
        x.forEach((h, p) => { for (let k = 0; k < n; k++) { const at = (p + k + i) % y.length, a = y[at]; all.push((p + at + j) % 2 ? [a, h] : [h, a]); } });
    }
    const days: Pair[][] = [];
    // Primero los que más partidos tienen por delante: así entran en menos fechas.
    const left = new Map<string, number>(); for (const g of all) for (const id of g) left.set(id, (left.get(id) ?? 0) + 1);
    const rest = all.map((g, i) => ({ g, i }));
    while (rest.length) {
        const day: Pair[] = [], on = new Set<string>();
        for (const q of rest.slice().sort((a, b) => (left.get(b.g[0])! + left.get(b.g[1])!) - (left.get(a.g[0])! + left.get(a.g[1])!) || a.i - b.i)) {
            if (on.has(q.g[0]) || on.has(q.g[1])) continue;
            day.push(q.g); on.add(q.g[0]); on.add(q.g[1]); rest.splice(rest.indexOf(q), 1);
            for (const id of q.g) left.set(id, left.get(id)! - 1);
        }
        days.push(day);
    }
    return days;
}
/** Los partidos que se juegan otra vez: cada uno contra `n` de su zona. Si son impares, `n` tiene que ser par. */
function repeats(z: string[], n: number): Pair[] {
    if (n <= 0) return [];
    if (z.length % 2 === 0) return fixture(z, false).slice(0, n).flat().map(([h, a]): Pair => [a, h]);
    return Array.from({ length: Math.floor(n / 2) }, (_, k) => z.map((h, i): Pair => [h, z[(i + k + 1) % z.length]])).flat();
}
/** Cuántos partidos repite adentro cada conferencia para que todas jueguen casi lo mismo, si no tienen la misma cantidad de equipos. */
export function evened(zones: string[][], laps: number, cross: number): number[] {
    const played = zones.map((z, i) => laps * (z.length - 1) + zones.reduce((v, o, j) => { if (i === j) return v; const big = z.length > o.length || (z.length === o.length && i < j), n = Math.min(cross, big ? o.length : z.length); return v + (big ? n : (n * o.length) / z.length); }, 0)), top = Math.max(...played);
    // En una conferencia impar solo se pueden repetir de a dos: si no, a alguno le faltaría rival.
    return zones.map((z, i) => { const step = z.length % 2 ? 2 : 1; return Math.min(Math.round((top - played[i]) / step) * step, z.length - 1); });
}
/** Si después de la primera rueda siguen solo algunos: cuántos. Cero, si siguen todos. */
export const siguen = (q: { top?: number } | null | undefined, n: number, laps: number) => (q?.top && laps === 1 && q.top < n ? q.top : 0);
/** Las fechas de una liga con una sola tabla. `mas`: los partidos de más o de menos de cada uno. `top`: los que siguen en otra rueda, que salen de lo que va en `results`. */
export function fechas(sport: Sport, ids: string[], laps: number, q: { mas?: number; top?: number; menos?: Rule['menos']; bonus?: 'cuatro' | 'tres' } | null = null, results: Result[] = []): Pair[][] {
    const top = siguen(q, ids.length, laps); if (top) return splitRounds(sport, ids, results, top, q?.bonus === 'tres', q?.menos);
    const one = fixture(ids, false), l = laps > 1 ? fixture(ids, true) : one, all = laps > 2 ? [...l, ...l] : l, mas = clamp(q?.mas ?? 0, laps > 1 ? 0 : -Math.max(0, one.length - 4), ids.length - 1); if (!mas) return all;
    // Con un club de menos por fecha las ruedas no se pueden cortar por la mitad: se reparten de a pares.
    if (ids.length % 2) return mas > 0 ? zoneRounds([ids], laps, 0, mas - (mas % 2)) : all;
    return mas < 0 ? one.slice(0, mas) : [...all, ...one.slice(0, mas).map((d) => d.map(([h, a]): Pair => (laps % 2 ? [a, h] : [h, a])))];
}
/** Cómo se cuentan los puntos en ese formato. */
export const ruleOf = (q: Shape) => ({ pts: q.pts, plain: q.plain, bonus: q.bonus });
/** Las tablas: una por zona, o una sola. */
export const zoneTables = (sport: Sport, ids: string[], q: Shape, results: Result[]): Row[][] => (q.zones?.length ? q.zones.map((z) => z.ids) : [ids]).map((z) => table(sport, z, results, false, false, ruleOf(q)));

/* ---------- quién pasa y con quién se cruza ---------- */
const per = (n: number, r: Row) => n / Math.max(1, r.pj);
/** Entre zonas distintas se compara por lo que hizo cada uno por partido. */
const record = (a: Row, b: Row) => per(b.pts, b) - per(a.pts, a) || per(b.pf - b.pc, b) - per(a.pf - a.pc, a) || per(b.pf, b) - per(a.pf, a) || a.id.localeCompare(b.id);
/** Los que pasan directo en cada zona, si no se dijo. */
export const direct = (q: Shape, size: number) => { const z = q.zones?.length ?? 1; return z < 2 ? size : Math.min(q.pass ?? Math.floor(size / z), Math.floor(size / z)); };
/** El formato de la última fase de zonas: el de siempre o, si hay dos, con las zonas de la segunda. Mientras no se sabe quién juega en cada una, van los lugares. */
export interface Last extends Shape { /** Las zonas de la primera fase. */ first?: Area[] }
export const lastPhase = (q: Shape, second?: Area[]): Last => (q.then ? { ...q, first: q.zones ?? [], zones: second ?? q.then.zones.map((z) => ({ name: z.name, ids: z.from })) } : q);
const early = (p: string) => /^[a-z\d]/.test(p);
/** El que salió en un lugar de la primera fase. */
function was(p: string, first: Row[][]): string | undefined {
    if (/^\d/.test(p)) { const [at, k] = p.split('.').map(Number); return first.flatMap((t) => (t[at - 1] ? [t[at - 1]] : [])).sort(record)[k - 1]?.id; }
    return p.split('/').flatMap((w) => { const r = first[Z.indexOf(w[0].toUpperCase())]?.[Number(w.slice(1)) - 1]; return r ? [r] : []; }).sort(record)[0]?.id;
}
/** Las zonas de la segunda fase, con las tablas de la primera. */
export const nextZones = (q: Shape, first: Row[][]): Area[] => (q.then?.zones ?? []).map((z) => ({ name: z.name, ids: z.from.flatMap((p) => was(p, first) ?? []) }));
/** Si esos lugares existen en la primera fase. */
const placesFit = (l: string[], zones: number[]) => l.every((p) => (/^\d/.test(p) ? Number(p.split('.')[1]) <= zones.filter((z) => z >= parseInt(p)).length : p.split('/').every((w) => Number(w.slice(1)) <= (zones[Z.indexOf(w[0].toUpperCase())] ?? 0))));
/** Si la segunda fase se puede armar con esas zonas: todos los lugares existen y nadie entra dos veces. */
export const thenFits = (q: Shape, n: number): boolean => { const l = q.then?.zones.flatMap((z) => z.from) ?? []; return new Set(l).size === l.length && q.then!.zones.every((z) => z.from.length > 1) && placesFit(l, q.zones?.length ? q.zones.map((z) => z.ids.length) : [n]); };
/** Las zonas de la última fase en las que se pelea el título: las que nombran los cruces o, si gana la tabla, la primera. */
export const titleZones = (q: Last): Area[] => { const l = q.keys?.flat().flatMap((g) => g.split('-')).map((p) => Z.indexOf(p[0])).filter((i) => i >= 0) ?? []; return (q.zones ?? []).filter((_, i) => (l.length ? l.includes(i) : !i)); };
/** Todos en orden: primero los clasificados (los primeros de cada zona, los segundos…), después los mejores que siguen y al final los que quedaron afuera. */
export function ranked(tables: Row[][], q: Shape, size: number): { seeds: string[]; best: string[]; rest: string[] } {
    const d = direct(q, size), inn: string[] = [], late = tables.flatMap((t) => t.slice(d));
    for (let p = 0; p < d; p++) inn.push(...tables.flatMap((t) => (t[p] ? [t[p]] : [])).sort(record).map((r) => r.id));
    // Si nunca se cruzaron entre zonas, primero cuenta el puesto: el mejor tercero pasa antes que cualquier cuarto.
    const place = (a: Row, b: Row) => placeIn(tables, a) - placeIn(tables, b) || record(a, b), by = q.cross ? record : place;
    const need = Math.max(0, size - inn.length), order = late.slice().sort(place), from = q.wild ? q.wild.flatMap(([z, n]) => tables.flatMap((t, i) => (z.includes(i) ? t.slice(d) : [])).sort(by).slice(0, n)) : late, best = need ? from.slice().sort(by).slice(0, need).map((r) => r.id) : [];
    return { seeds: [...inn, ...best], best, rest: order.map((r) => r.id).filter((id) => !best.includes(id)) };
}
const placeIn = (tables: Row[][], r: Row) => tables.find((t) => t.includes(r))!.indexOf(r);
/** Las letras de las zonas. Se saltean las que ya quieren decir otra cosa en un cruce. */
const Z = 'ABCDEFGHIJKNOPQT';
/** Los cruces de una llave de `n` con los lugares que da `at`, del mejor al peor. Con seis, los dos primeros esperan. */
export function autoKeys(n: number, at: (i: number) => string = (i) => `S${i + 1}`): Keys {
    if (n < 2) return [];
    const duels = slots(n), first = duels.filter((d) => d.length > 1).map(([a, b]) => `${at(a)}-${at(b)}`);
    if (first.length === duels.length) return [first];
    // Los mejores esperan en la segunda ronda: cada uno se cruza con el que gana a su lado.
    let w = 0; const in2 = duels.map((d) => (d.length > 1 ? `W${++w}` : at(d[0]))), second: string[] = []; for (let i = 0; i < in2.length; i += 2) second.push(`${in2[i]}-${in2[i + 1]}`);
    return [first, second];
}
/** Los lugares de una llave de `n`, de a cruces y en el orden del cuadro. Cuando no son 4, 8, 16 o 32, los que quedan solos pasan directo. */
export function slots(n: number): number[][] {
    let order = [0]; while (order.length < n) { const k = order.length * 2; order = order.flatMap((s) => [s, k - 1 - s]); }
    return Array.from({ length: order.length / 2 }, (_, i) => [order[i * 2], order[i * 2 + 1]].filter((s) => s < n).sort((a, b) => a - b));
}
/** Los cruces de los playoffs de ese formato: los que trae o, si no, los de costumbre. */
export function keysOf(q: Shape, size: number): Keys {
    if (q.keys) return q.keys;
    const z = q.zones?.length ?? 1, d = direct(q, size);
    // El primero de una zona contra el segundo de otra: cada uno en una mitad distinta.
    if (z > 1 && z % 2 === 0 && d === 2 && size === z * 2) { const one: string[] = [], two: string[] = []; for (let i = 0; i < z; i += 2) { one.push(`${Z[i]}1-${Z[i + 1]}2`); two.push(`${Z[i + 1]}1-${Z[i]}2`); } return [[...one, ...two]]; }
    if (z === 2 && size === 2 && d === 1) return [['A1-B1']];
    return autoKeys(size);
}
/** Cuántos juegan los playoffs con esos cruces: los de la primera ronda y los que entran después. */
export const sizeOf = (k: Keys): number => k.reduce((n, r) => n + r.flatMap((g) => g.split('-')).filter((p) => !/^[WLV]/.test(p)).length, 0);
/** Si con esas zonas y esa cantidad de equipos existen todos los lugares que piden los cruces. `size`: cuántos juegan los playoffs, que en una copa de consuelo no sale de sus cruces. */
export const keysFit = (k: Keys, q: Last, n: number, size = sizeOf(k)): boolean => {
    const zones = q.zones?.length ? q.zones.map((z) => z.ids.length) : [n], one = q.first ? (q.first.length ? q.first.map((z) => z.ids.length) : [n]) : zones; if (q.first) n = zones.reduce((v, z) => v + z, 0);
    const fixed = zones.reduce((v, z) => v + Math.min(z, direct(q, size)), 0), most: Record<string, number> = { S: Math.min(size, n), R: n - size, M: size - fixed };
    return k.flat().flatMap((g) => g.split('-')).every((p) => { if (early(p)) return placesFit([p], one); const at = parseInt(p.slice(1)), z = Z.indexOf(p[0]); return z >= 0 ? at <= (zones[z] ?? 0) : p[0] in most ? at <= most[p[0]] : true; });
};
/** Si las copas de consuelo tienen con quién jugarse: los que quedaron afuera y los que pierden en la primera ronda grande. */
export const cupsFit = (q: Last, n: number, size: number): boolean => {
    const first = keysOf(q, size)[0]?.length ?? 0;
    return (q.cups ?? []).every((c) => keysFit(c.keys, q, n, size) && c.keys[0].flatMap((g) => g.split('-')).every((p) => p[0] !== 'L' || Number(p.slice(1)) <= first));
};
/** Las copas de consuelo para los que quedaron afuera: `n` copas, cada una con hasta `size` equipos. */
export function consolation(left: number, size: number, n: number): Cup[] {
    const out: Cup[] = []; let from = 0;
    for (const name of ['Copa de Plata', 'Copa de Bronce', 'Copa Estímulo'].slice(0, n)) { let k = Math.min(size === 6 ? 4 : size, 8); while (k >= 2 && k > left - from) k /= 2; if (k < 2) break; const at = from; out.push({ name, keys: autoKeys(k, (i) => `R${at + i + 1}`) }); from += k; }
    return out;
}

/** En una copa directa, la de Plata es para los que pierden en la primera ronda: se puede si son 2, 4, 8 o 16. */
export function plate(n: number): Cup | null {
    const k = n > 4 ? slots(n).filter((d) => d.length > 1).length : 0; if (k < 2 || k & (k - 1)) return null;
    return { name: 'Copa de Plata', keys: [Array.from({ length: k / 2 }, (_, i) => `L${i * 2 + 1}-L${i * 2 + 2}`)] };
}

/** El equipo que ocupa un lugar, si ya se sabe. `days`: las rondas jugadas; en una copa de consuelo, la primera de la grande. */
export function holder(p: string, tables: Row[][], rank: ReturnType<typeof ranked>, days: Result[][], first: Row[][] = tables): string | undefined {
    if (early(p)) return was(p, first);
    const [at, r] = p.slice(1).split('@').map(Number), i = at - 1, day = r ? days[r - 1] : days.at(-1), g = day?.[i];
    if (p[0] === 'V') return day && day.map(winnerOf).sort((a, b) => rank.seeds.indexOf(a) - rank.seeds.indexOf(b))[i];
    return p[0] === 'W' ? g && winnerOf(g) : p[0] === 'L' ? g && loserOf(g) : p[0] === 'S' ? rank.seeds[i] : p[0] === 'M' ? rank.best[i] : p[0] === 'R' ? rank.rest[i] : tables[Z.indexOf(p[0])]?.[i]?.id;
}
/** Quiénes juegan cada cruce de una ronda. */
export function pairsOf(round: string[], tables: Row[][], q: Shape, size: number, days: Result[][] = [], first: Row[][] = tables): Pair[] {
    const rank = ranked(tables, q, size), at = (p: string): string => { const id = holder(p, tables, rank, days, first); if (!id) throw new Error(`Cruce sin equipo: ${p}`); return id; };
    const out = round.map((g): Pair => { const [h, a] = g.split('-'); return [at(h), at(a)]; });
    // Si los cruces salen por mérito, dos de la misma zona no se vuelven a ver en la primera ronda mientras se pueda.
    if ((q.zones?.length ?? 1) > 1 && round.every((g) => /^S\d+-S\d+$/.test(g))) {
        const zone = (id: string) => q.zones!.findIndex((z) => z.ids.includes(id)), bad = ([h, a]: Pair) => zone(h) === zone(a);
        for (let i = 0; i < out.length; i++) if (bad(out[i])) {
            const j = out.findIndex((p, k) => k !== i && !bad([out[i][0], p[1]]) && !bad([p[0], out[i][1]]));
            if (j >= 0) [out[i][1], out[j][1]] = [out[j][1], out[i][1]];
        }
    }
    return out;
}
export const loserOf = (r: Result) => (winnerOf(r) === r.h ? r.a : r.h);
/** Los que siguen, de a dos y en orden. */
export const onwards = (day: Result[]): Pair[] => { const w = day.map(winnerOf), out: Pair[] = []; for (let i = 0; i < w.length; i += 2) out.push([w[i], w[i + 1]]); return out; };

/* ---------- el cuadro ---------- */
/** La llave grande tiene nombre propio cuando hay copas de consuelo. */
export const golden = (q: Shape) => !!q.cups?.some((c) => /^Copa/.test(c.name));
const NAME: Record<number, string> = { 1: 'Final', 2: 'Semifinales', 4: 'Cuartos de final', 8: 'Octavos de final' };
const ORD = (n: number) => `${n}.º`;
/** Cómo se dice un lugar que todavía no tiene dueño. */
export function spot(p: string, q: Last, prev: string): string {
    const n = Number(p.slice(1)), z = early(p) ? (q.first ?? q.zones)?.[Z.indexOf(p[0].toUpperCase())] : q.zones?.[Z.indexOf(p[0])];
    if (/@/.test(p)) return `Ganador del cruce ${Number(p.slice(1).split('@')[0])}`;
    return p[0] === 'V' ? `${ORD(n)} de los que ganen` : p[0] === 'W' ? `Ganador de ${prev} ${n}` : p[0] === 'L' ? `Perdedor de ${prev} ${n}` : p[0] === 'S' ? (q.zones?.length ? `${ORD(n)} clasificado` : `${ORD(n)} de la tabla`) : p[0] === 'M' ? `${ORD(n)} de los mejores que siguen` : p[0] === 'R' ? `${ORD(n)} de los que no pasaron` : z ? `${ORD(n)} de ${z.name}` : p;
}
/** El nombre de la ronda, según cuántos cruces tiene y cuántos quedan esperando. */
export const stageName = (k: Keys, i: number, games: number, names?: string[]) => names?.[i] ?? (k[i + 1] && k[i + 1].length >= games ? (k[i + 1].length === 2 ? 'Cuartos de final' : 'Repechaje') : NAME[games] ?? roundName(games * 2));
const SHORT: Record<string, string> = { 'Cuartos de final': 'cuartos', Semifinales: 'semifinal', 'Octavos de final': 'octavos', Repechaje: 'repechaje', 'Primer cruce': 'cruce', 'Segundo cruce': 'cruce' };
/** El nombre de la ronda en una copa de consuelo. Por la permanencia no hay semifinales: hay cruces, y el último manda al descenso. */
export const cupStage = (c: Cup, i: number, games: number) => (c.flat || (games === 1 && !i) ? c.name : c.drop ? (i === c.keys.length - 1 ? 'Último cruce' : ['Primer cruce', 'Segundo cruce', 'Tercer cruce'][i]) : stageName(c.keys, i, games));
/** El cuadro entero de una llave: lo jugado, lo que viene y, en los lugares vacíos, de dónde sale cada uno. */
export function stagesOf(k: Keys, q: Last, ko: Ko[], first = 'cuartos', cup?: Cup): Stage[] {
    const out: Stage[] = []; let games = k[0]?.length ?? 0, prev = first;
    for (let i = 0; games; i++) {
        const day = ko[i], name = cup ? cupStage(cup, i, games) : stageName(k, i, games, q.names), keys = k[i];
        out.push({ name, day: i + 1, games: Array.from({ length: games }, (_, g) => {
            const from: [string, string] = keys ? (keys[g].split('-').map((p) => spot(p, q, prev)) as [string, string]) : [`Ganador de ${prev} ${g * 2 + 1}`, `Ganador de ${prev} ${g * 2 + 2}`];
            return { h: day?.pairs[g]?.[0] ?? null, a: day?.pairs[g]?.[1] ?? null, from, r: day?.results[g] ?? null };
        }) });
        prev = SHORT[name] ?? 'la ronda anterior'; games = cup?.flat || (cup?.drop && !k[i + 1]) ? 0 : k[i + 1]?.length ?? Math.floor(games / 2);
    }
    return out;
}

/* ---------- qué formatos se pueden jugar ---------- */
/** Por qué un formato no se puede jugar, o null. `size`: cuántos juegan los playoffs. */
export function shapeProblem(ids: string[], legs: number, size: number, q: Shape): string | null {
    const z = q.zones ?? [], end = lastPhase(q);
    if (q.then && (!thenFits(q, ids.length) || (size && !q.keys))) return 'Faltan equipos para la segunda fase';
    if (z.length) {
        const all = z.flatMap((a) => a.ids);
        if (new Set(all).size !== all.length || all.length !== ids.length || all.some((id) => !ids.includes(id))) return 'Hay equipos sin zona o repetidos';
        const least = Math.min(...z.map((a) => a.ids.length)); if (least < 2) return 'Cada zona necesita dos equipos o más';
        if (!size && z.length > 1 && !q.then) return 'Con zonas hacen falta playoffs';
        if (z.length > 1 && !q.keys && !q.then && direct(q, size) > least) return 'Pasan más equipos de los que hay en una zona';
        if (!legs && !q.cross && !q.again) return 'Con zonas hace falta al menos una rueda';
    }
    if (size > ids.length) return 'Hay menos equipos que lugares en los playoffs';
    if (typeof q.cross === 'object' && q.cross.length !== z.length) return 'Hay equipos sin zona o repetidos';
    if ((q.keys && !keysFit(q.keys, end, ids.length)) || !cupsFit(end, ids.length, size)) return 'Faltan equipos para esos cruces';
    return null;
}
/** Reparte los equipos en `n` zonas parejas, en serpentina: del más fuerte al más flojo. */
export function splitZones(ids: string[], n: number, level: (id: string) => number, name: (i: number) => string = (i) => `Zona ${Z[i]}`): Area[] {
    const l = ids.slice().sort((a, b) => level(b) - level(a) || a.localeCompare(b)), out: Area[] = Array.from({ length: n }, (_, i) => ({ name: name(i), ids: [] }));
    l.forEach((id, i) => { const row = Math.floor(i / n), at = i % n; out[row % 2 ? n - 1 - at : at].ids.push(id); });
    return out;
}
