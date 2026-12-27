/*
 * Las tres copas abiertas de Europa: la Liga de Campeones, la Liga Europa y la Liga Conferencia. Cada liga tiene lugares
 * en las tres; los de las ligas mejor ubicadas en el ranking van directo a los grupos y los demás juegan una fase previa.
 * El que pierde la previa sigue en la copa de abajo. Como en `cupos.ts`, después manda la cancha: cada partido entre
 * ligas distintas se compara con lo que se esperaba, y con eso se mueven el ranking y los lugares.
 * Son inventadas: en la realidad están la Champions y la Challenge, solo para los profesionales. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { leagueById } from '../data/leagues.ts';
import { clamp, findClub } from '../data/model.ts';
import { playCopa, type Played } from './cupos.ts';
import { quick, winnerOf, type Result } from './league.ts';

export type EuroSide = 'cl' | 'el' | 'co';
export const EURO_SIDES: EuroSide[] = ['cl', 'el', 'co'];
export const EURO_NAME: Record<EuroSide, string> = { cl: 'Liga de Campeones', el: 'Liga Europa', co: 'Liga Conferencia' };
export const euroSide = (name: string | undefined): EuroSide | null => EURO_SIDES.find((q) => EURO_NAME[q] === name) ?? null;
/** Cuántos de cada copa juegan la fase previa. Con los que pasan y los que caen de la de arriba, los grupos son siempre de 32. */
export const PREVIA: Record<EuroSide, number> = { cl: 18, el: 16, co: 32 };

/** Cómo arranca: la liga, de dónde es, los puntos del ranking y los lugares en cada copa. */
const START: [string, string, string | null, number, number, number, number][] = [
    ['top14', 'Francia', 'FRA', 100, 8, 4, 2], ['urc', 'URC', null, 97, 8, 5, 3], ['prem', 'Inglaterra', 'ENG', 94, 7, 3, 0], ['supercopa', 'Supercopa', null, 72, 4, 3, 0],
    ['it-serie-a-elite', 'Italia', 'ITA', 60, 1, 2, 4], ['ie-1a', 'Irlanda', 'IRL', 58, 1, 1, 3], ['es-dh', 'España', 'ESP', 56, 1, 2, 4], ['ge-liga-gran10', 'Georgia', 'GEO', 54, 1, 1, 3], ['wa-premier', 'Gales', 'WAL', 52, 1, 1, 3],
    ['sc-premier', 'Escocia', 'SCO', 50, 1, 1, 2], ['ro-superliga', 'Rumania', 'ROU', 48, 1, 1, 2], ['pt-honra', 'Portugal', 'POR', 46, 1, 1, 2], ['ru-liga-pro', 'Rusia', 'RUS', 44, 1, 1, 2], ['be-elite', 'Bélgica', 'BEL', 42, 1, 1, 2],
    ['nl-ereklasse', 'Países Bajos', 'NED', 41, 1, 1, 2], ['de-liga-federal', 'Alemania', 'GER', 40, 1, 1, 2], ['pl-liga-extra', 'Polonia', 'POL', 38, 1, 1, 2], ['cz-liga-extra', 'Chequia', 'CZE', 36, 1, 1, 2],
];
export const EURO_LEAGUES = START.map(([id]) => id);
export const EURO_LAND: Record<string, string> = Object.fromEntries(START.map(([id, name]) => [id, name]));
/** El país para la bandera; las ligas de varios países no tienen. */
export const EURO_CODE: Record<string, string | null> = Object.fromEntries(START.map(([id, , code]) => [id, code]));
const BASE: Record<string, number> = Object.fromEntries(START.map(([id, , , pts]) => [id, pts]));
const OF = new Map(EURO_LEAGUES.flatMap((l) => (leagueById('rugby', l)?.clubs ?? []).map((id): [string, string] => [id, l])));
/** Los que más puede tener una liga en cada copa. Todas conservan uno por lo menos, salvo la Conferencia. */
export const EURO_TOP: Record<EuroSide, number> = { cl: 9, el: 6, co: 5 };

export type EuroPlaces = Record<EuroSide, Record<string, number>>;
export interface Euro {
    now: EuroPlaces; /** Los del año anterior, para mostrar qué cambió. */ was: EuroPlaces | null;
    /** El ranking de las ligas. */ pts: Record<string, number>;
    /** Qué cambió con el último año. */ news: string[];
    /** Los campeones, el último primero. */ champs: ({ y: number } & Record<EuroSide, string>)[];
}
const col = (k: 4 | 5 | 6) => Object.fromEntries(START.map((r) => [r[0], r[k]]));
export const openEuro = (): Euro => ({ now: { cl: col(4), el: col(5), co: col(6) }, was: null, pts: { ...BASE }, news: [], champs: [] });
/** Las ligas, de la mejor a la peor del ranking. */
export const euroRank = (q: Euro) => EURO_LEAGUES.slice().sort((a, b) => q.pts[b] - q.pts[a] || a.localeCompare(b));
const lv = (id: string) => findClub('rugby', id)?.level ?? 50;

/* ---------- quiénes la juegan ---------- */
/** Qué lugar (desde 0) tiene cada clasificado de una copa: primero todos los de la mejor liga. Los últimos juegan la previa. */
function seats(q: Euro, side: EuroSide): { league: string; at: number; previa: boolean }[] {
    const l = euroRank(q).flatMap((league) => Array.from({ length: q.now[side][league] }, (_, at) => ({ league, at }))), cut = l.length - PREVIA[side];
    return l.map((r, i) => ({ ...r, previa: i >= cut }));
}
/** Los que entran por su liga. `seed` mueve un poco el orden de cada año. */
export function euroEntries(q: Euro, side: EuroSide, seed = '', /** El club que dirige el usuario: no juega sin él. */ off?: string): { direct: string[]; previa: string[] } {
    const skip = (league: string) => EURO_SIDES.slice(0, EURO_SIDES.indexOf(side)).reduce((v, k) => v + q.now[k][league], 0), order = new Map<string, string[]>();
    const lineup = (league: string) => {
        if (!order.has(league)) {
            const v = new Map((leagueById('rugby', league)?.clubs ?? []).filter((id) => id !== off).map((id) => [id, lv(id) + (seed ? createRng(hashSeed(`${seed}:${id}`)).normal(0, 2, -4, 4) : 0)]));
            order.set(league, [...v.keys()].sort((a, b) => v.get(b)! - v.get(a)! || a.localeCompare(b)));
        }
        return order.get(league)!;
    };
    const out = { direct: [] as string[], previa: [] as string[] };
    for (const s of seats(q, side)) { const id = lineup(s.league)[skip(s.league) + s.at]; if (id) out[s.previa ? 'previa' : 'direct'].push(id); }
    return out;
}
/** Los cruces de la previa: el más fuerte contra el más flojo. */
const ties = (ids: string[], level: (id: string) => number): [string, string][] => { const l = ids.slice().sort((a, b) => level(b) - level(a) || a.localeCompare(b)); return l.slice(0, l.length >> 1).map((h, i) => [h, l[l.length - 1 - i]]); };
/** Los 32 de los grupos, si en las previas gana siempre el mejor: para el modo Copas. */
export function euroField(q: Euro, side: EuroSide): string[] {
    let down: string[] = [];
    for (const k of EURO_SIDES) {
        const e = euroEntries(q, k), t = ties(e.previa, lv), all = [...e.direct, ...down, ...t.map(([w]) => w)];
        if (k === side) return all;
        down = t.map(([, l]) => l);
    }
    return [];
}

/* ---------- en la carrera ---------- */
export interface EuroPlace { name: string; /** Entra por la fase previa. */ previa: boolean }
/** Qué copa da un puesto (desde 1). `prize`: la que ganó el año anterior, que da un lugar en la de arriba. */
export function euroPlace(q: Euro, league: string, pos: number, won: boolean, prize?: string): EuroPlace | null {
    if (!(league in BASE)) return null;
    const up = euroSide(prize); if (up) return { name: EURO_NAME[up === 'co' ? 'el' : 'cl'], previa: false };
    let at = (won ? 1 : pos) - 1;
    for (const side of EURO_SIDES) { const n = q.now[side][league]; if (at < n) return { name: EURO_NAME[side], previa: seats(q, side).some((s) => s.league === league && s.at === at && s.previa) }; at -= n; }
    return null;
}
export const euroLabel = (p: EuroPlace | null) => (p ? `${p.name}${p.previa ? ' (fase previa)' : ''}` : null);
/** La copa en la que sigue el que pierde la fase previa. */
export const euroDrop = (name: string): string | null => { const s = euroSide(name); return s === 'cl' ? EURO_NAME.el : s === 'el' ? EURO_NAME.co : null; };
/** Contra quiénes se puede cruzar el que viene de `league`: en la previa y después. */
export function euroRivals(q: Euro, league: string, name: string): { previa: string[]; ids: string[] } {
    const side = euroSide(name)!, not = (id: string) => OF.get(id) !== league;
    return { previa: euroEntries(q, side).previa.filter(not), ids: euroField(q, side).filter(not) };
}

/* ---------- lo que pasa en un año ---------- */
const odds = (d: number) => 1 / (1 + 10 ** (-d / 13)), STEP = 0.16;
const round1 = (v: number) => Math.round(v * 10) / 10 + 0;
/** Las tres copas de un año, enteras, con sus previas. Son las que se ven mientras se juegan y las que mueven el ranking. */
export function euroYear(q: Euro, year: number, seed: string, off?: string): { cups: Record<EuroSide, Played & { pre: Result[] }>; rng: Rng } {
    const rng = createRng(hashSeed(`${seed}:europa:${year}`)), cups = {} as Record<EuroSide, Played & { pre: Result[] }>; let down: string[] = [];
    for (const side of EURO_SIDES) {
        const e = euroEntries(q, side, `${seed}:${year}`, off), pre = ties(e.previa, lv).map(([h, a]) => quick('rugby', h, a, lv(h), lv(a), rng, true)), won = pre.map(winnerOf);
        cups[side] = { ...playCopa([...e.direct, ...down, ...won], lv, rng, (id) => OF.get(id) ?? null), pre }; down = pre.map((r, i) => (won[i] === r.h ? r.a : r.h));
    }
    return { cups, rng };
}
/** Un año de las tres copas sin el club propio adentro. `mine`: lo que hizo en ellas, partido por partido, para su liga. `off`: el club real que dirige. */
export function rollEuro(q: Euro, year: number, seed: string, league: string, mine: { won: number; lost: number }, off?: string): Euro {
    const { cups, rng } = euroYear(q, year, seed, off), sum: Record<string, number> = {}, n: Record<string, number> = {}, w = {} as Record<EuroSide, string>;
    const note = (l: Result[]) => { for (const r of l) {
        const a = OF.get(r.h), b = OF.get(r.a); if (!a || !b || a === b) continue;
        const d = (r.hs > r.as ? 1 : r.hs < r.as ? 0 : 0.5) - odds(lv(r.h) - lv(r.a));
        sum[a] = (sum[a] ?? 0) + d; sum[b] = (sum[b] ?? 0) - d; n[a] = (n[a] ?? 0) + 1; n[b] = (n[b] ?? 0) + 1;
    } };
    for (const side of EURO_SIDES) { const cup = cups[side]; note(cup.pre); note(cup.results); w[side] = findClub('rugby', cup.champion)?.name ?? cup.champion; }
    return closeEuro(q, year, w, (l) => ((sum[l] ?? 0) + (l === league ? mine.won * 0.6 - mine.lost * 0.4 : 0)) / ((n[l] ?? 0) + 3), rng);
}
/** Terminaron: se mueve el ranking y, en cada copa, un lugar como mucho, del que menos rindió al que más. */
function closeEuro(q: Euro, year: number, w: Record<EuroSide, string>, perf: (league: string) => number, rng: Rng): Euro {
    const val = Object.fromEntries(EURO_LEAGUES.map((l) => [l, perf(l)])), o: Euro = { now: { cl: { ...q.now.cl }, el: { ...q.now.el }, co: { ...q.now.co } }, was: q.now, pts: {}, news: [], champs: [{ y: year, ...w }, ...q.champs].slice(0, 40) };
    // Un año muy bueno vale varios puestos; con el tiempo, el que hace las cosas bien llega lejos.
    for (const l of EURO_LEAGUES) o.pts[l] = round1(clamp(q.pts[l] + clamp(val[l] * 22, -7, 9) + rng.normal(0, 0.6, -1.5, 1.5), BASE[l] - 20, BASE[l] + 45));
    const best = EURO_LEAGUES.slice().sort((a, b) => val[b] - val[a] || a.localeCompare(b)), worst = best.slice().reverse(), used = new Set<string>();
    const total = (l: string) => EURO_SIDES.reduce((v, k) => v + o.now[k][l], 0), clubs = (l: string) => leagueById('rugby', l)!.clubs.length, least = (l: string, s: EuroSide) => (s === 'co' ? 0 : s === 'cl' && BASE[l] > 90 ? 4 : 1);
    for (const s of EURO_SIDES) {
        const to = best.find((l) => !used.has(l) && o.now[s][l] < EURO_TOP[s] && total(l) < clubs(l)), from = to && worst.find((l) => l !== to && !used.has(l) && o.now[s][l] > least(l, s));
        if (!to || !from || val[to] - val[from] <= STEP) continue;
        o.now[s][to]++; o.now[s][from]--; used.add(to); used.add(from); o.news.push(`${EURO_LAND[to]} suma un lugar en la ${EURO_NAME[s]}. Lo pierde ${EURO_LAND[from]}.`);
    }
    if (!o.news.length) o.news.push('Los lugares siguen igual: ninguna liga se despegó.');
    return o;
}
