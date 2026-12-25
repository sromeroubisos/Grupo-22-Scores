/*
 * La Copa Continental de Mi Club: dieciséis clubes en cuatro grupos, los ocho primeros de la Primera de la región y ocho de
 * la región vecina. Pasan dos por grupo y después se juega a un partido: son seis fechas, metidas en el año de la liga.
 * El campeón va al Mundial de Clubes del año siguiente. En las partidas de antes era una liga aparte, arriba de Primera. Puro.
 */
import type { Rng } from '../../career/engine/random.ts';
import type { Kit, Sport } from '../data/model.ts';
import type { Region } from '../data/regions.ts';
import type { Stage } from './bracket.ts';
import { fixture, table, winnerOf, type Result, type Row } from './league.ts';

export interface Foreign { id: string; name: string; short: string; code: string; kit: Kit; /** Contra el nivel base. */ by: number }
const f = (id: string, name: string, short: string, code: string, a: string, b: string, pattern: Kit['pattern'], by: number): Foreign => ({ id: `cont-${id}`, name, short, code, kit: { a, b, shorts: a, pattern }, by });
/** Los de afuera donde no hay clubes de verdad cargados: son inventados. */
export const FOREIGN: Foreign[] = [
    f('uru', 'Costa Oriental', 'COR', 'URU', '#5aa5d6', '#ffffff', 'aros', 4),
    f('chi', 'Cóndores del Maipo', 'CMA', 'CHI', '#a51c2b', '#ffffff', 'banda', 3),
    f('bra', 'Litoral Paulista', 'LPA', 'BRA', '#0f6b3c', '#ffd23f', 'mitades', 1),
    f('usa', 'Bahía del Oeste', 'BOE', 'USA', '#1d2d5c', '#d9402f', 'bastones', 0),
    f('par', 'Ribera Guaraní', 'RGU', 'PAR', '#ffffff', '#b3202c', 'bastones', -2),
    f('can', 'Puerto Pacífico', 'PPA', 'CAN', '#20242b', '#e8772e', 'aros', -3),
    f('col', 'Altos de la Sabana', 'ASA', 'COL', '#ffd23f', '#1d2d5c', 'mitades', -3),
    f('per', 'Barranco del Sur', 'BSU', 'PER', '#ffffff', '#c3191f', 'banda', -4),
];
const INDEX = new Map(FOREIGN.map((q) => [q.id, q]));
export const foreignOf = (id: string) => INDEX.get(id);
/** Un escalón arriba de Primera en cada rama, en la Argentina. Donde Primera es otra, la partida guarda el suyo. */
const BASE: Record<Sport, Record<'m' | 'f', number>> = { rugby: { m: 88, f: 72 }, hockey: { f: 87, m: 86 } };
export const contBase = (sport: Sport, gender: 'm' | 'f') => BASE[sport][gender];

/** Con qué región se juega la copa. Norteamérica no tiene: su campeón va directo al Mundial de Clubes. */
export const PARTNER: Record<Region, Region | null> = { ar: 'sa', sa: 'ar', eu: 'af', af: 'eu', as: 'oc', oc: 'as', na: null };
/** Cuántos entran de cada lado, cuántas fechas de grupo hay y cuántas en total. */
export const SIDE = 8, GROUP_DAYS = 3, CONTI_DAYS = 6;
export interface Conti {
    groups: string[][]; results: Result[]; /** Los cruces que vienen. */ pairs: [string, string][]; ko: Result[][];
    /** Hasta dónde llegó el club propio. */ out: string | null; champion: string | null;
    /** Cuánto cambia el nivel de los de afuera en esta copa: las dos regiones tienen que ser parejas. */ lv: Record<string, number>;
}
/** Dos de cada lado por grupo: uno de los mejores y otro de los que siguen. */
export function openConti(home: string[], guests: string[], level: (id: string) => number, lv: Record<string, number>, rng: Rng): Conti {
    const mix = <T,>(l: T[]) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
    const groups: string[][] = [[], [], [], []];
    for (const side of [home, guests]) { const l = side.slice().sort((a, b) => level(b) - level(a) || a.localeCompare(b)); for (const pot of [l.slice(0, 4), l.slice(4, 8)]) mix(pot).forEach((id, i) => groups[i].push(id)); }
    return { groups: groups.map(mix), results: [], pairs: [], ko: [], out: null, champion: null, lv };
}
export const inConti = (q: Conti, id: string) => q.groups.some((g) => g.includes(id));
export const contiTables = (q: Conti, sport: Sport): Row[][] => q.groups.map((g) => table(sport, g, q.results));
/** Los partidos de una de las seis fechas. */
export const contiGames = (q: Conti, n: number): [string, string][] => (n < GROUP_DAYS ? q.groups.flatMap((g) => fixture(g, false)[n]) : q.pairs);
/** Después de qué fecha de la liga se juega la `n`. */
export const contiAt = (n: number, days: number) => Math.floor(((n + 0.5) * days) / CONTI_DAYS);
const SLOT: [string, string][] = [['1.º del grupo A', '2.º del grupo B'], ['1.º del grupo C', '2.º del grupo D'], ['1.º del grupo B', '2.º del grupo A'], ['1.º del grupo D', '2.º del grupo C']];
/** El cuadro, también antes de que terminen los grupos: ahí dice de qué puesto sale cada uno. */
export const contiBracket = (q: Conti): Stage[] => ['Cuartos de final', 'Semifinales', 'Final'].map((name, i) => ({ name, day: GROUP_DAYS + i + 1, games: Array.from({ length: 4 >> i }, (_, k) => {
    const r = q.ko[i]?.[k] ?? null, p = q.ko.length === i ? q.pairs[k] : undefined, from: [string, string] = i ? [0, 1].map((x) => `Ganador de ${i === 1 ? 'cuartos' : 'semifinal'} ${k * 2 + x + 1}`) as [string, string] : SLOT[k];
    return { h: r?.h ?? p?.[0] ?? null, a: r?.a ?? p?.[1] ?? null, from, r };
}) }));
/** Anota una fecha y arma los cruces que siguen. */
export function stepConti(q: Conti, sport: Sport, n: number, day: Result[]) {
    if (n < GROUP_DAYS) q.results.push(...day); else q.ko.push(day);
    if (n < GROUP_DAYS - 1) return;
    if (n === GROUP_DAYS - 1) { const [a, b, c, d] = contiTables(q, sport).map((t) => t.map((r) => r.id)); q.pairs = [[a[0], b[1]], [c[0], d[1]], [b[0], a[1]], [d[0], c[1]]]; return; }
    const won = day.map(winnerOf); q.pairs = [];
    if (won.length === 1) q.champion = won[0]; else for (let i = 0; i < won.length; i += 2) q.pairs.push([won[i], won[i + 1]]);
}
