/*
 * La Libertadores y la Sudamericana de clubes: cuántos lugares tiene cada país, quiénes los ocupan y cómo cambian con
 * los años. Se arranca con el reparto de Salida de 22 (12 y 12 para Argentina, y así). Después manda la cancha: cada
 * partido entre países se compara con lo que se esperaba por el nivel de los dos. Un argentino que le gana a un
 * paraguayo no mueve nada; al revés, mueve mucho. Así, la ventaja argentina no se come los lugares de los demás.
 * No sabe de la carrera ni de la pantalla. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { leagueById } from '../data/leagues.ts';
import { clamp, findClub, rawFor } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { fixture, quick, seeded, table, winnerOf, type Result } from './league.ts';

export type Side = 'lib' | 'sud';
export const SIDE_NAME: Record<Side, string> = { lib: 'Libertadores', sud: 'Sudamericana' };
export const SIDE_CUP: Record<Side, string> = { lib: 'c-libertadores', sud: 'c-sudamericana' };
export const sideOf = (comp: string): Side | null => (comp === SIDE_CUP.lib ? 'lib' : comp === SIDE_CUP.sud ? 'sud' : null);
export const SIZE = 32;

/** Los del primer año, en el orden de la tabla. */
const START: [string, string, number, number][] = [
    ['ARG', 'Argentina', 12, 12], ['CHI', 'Chile', 7, 3], ['URU', 'Uruguay', 6, 4], ['BRA', 'Brasil', 4, 3], ['PAR', 'Paraguay', 3, 2], ['COL', 'Colombia', 0, 2],
    ['PER', 'Perú', 0, 1], ['BOL', 'Bolivia', 0, 1], ['ECU', 'Ecuador', 0, 1], ['VEN', 'Venezuela', 0, 1], ['MEX', 'México', 0, 1], ['CRC', 'Costa Rica', 0, 1],
];
export const LANDS = START.map(([id]) => id);
export const LAND_NAME: Record<string, string> = Object.fromEntries(START.map(([id, name]) => [id, name]));
/**
 * De qué liga sale cada lugar: el que está antes en la lista entra antes. En Argentina va uno de Buenos Aires y uno del
 * Interior, así las dos regiones tienen siempre lo mismo. Colombia tiene dos ligas y los demás países, una.
 */
const Z: Record<string, string> = { B: 'ar-urba-top14', C: 'ar-centro-top10', L: 'ar-litoral-top10', O: 'ar-oeste-oro', N: 'ar-noa-a', E: 'ar-nea-a', P: 'ar-pampeana-a', T: 'ar-patagonia-regional' };
const ONE: Record<string, string> = { CHI: 'cl-top10', URU: 'uy-primera', BRA: 'br-super12', PAR: 'py-primera', PER: 'pe-liga', BOL: 'bo-liga', ECU: 'ec-liga', VEN: 've-liga', MEX: 'mx-liga', CRC: 'cr-liga' };
const SLOTS: Record<string, string[]> = {
    ARG: [...'CLONPE' + 'CLONCT' + 'EP'].flatMap((q) => [Z.B, Z[q]]),
    COL: ['co-liga', 'co-liga-bogota', 'co-liga', 'co-liga', 'co-liga-bogota', 'co-liga', 'co-liga', 'co-liga-bogota', 'co-liga', 'co-liga'],
    ...Object.fromEntries(Object.entries(ONE).map(([land, id]) => [land, (leagueById('rugby', id)?.clubs ?? []).map(() => id)])),
};
const LEAGUE_LAND = new Map(Object.entries(SLOTS).flatMap(([land, l]) => l.map((id): [string, string] => [id, land])));
/** De qué país es una liga que da lugares, o undefined si no da. */
export const copaLand = (league: string) => LEAGUE_LAND.get(league);
/** El país por el que juega un club, o null si no es de ninguno de los doce. */
export const landOf = (id: string): string | null => { const q = findClub('rugby', id); if (q && q.group !== 'club') return null; const land = countryOf(id, 'club'); return LAND_NAME[land] ? land : null; };
/** Siete lugares por copa como mucho, y catorce para Argentina, que son dos regiones: siete y siete. Nadie tiene más lugares que clubes. */
export const TOP = 7;
export const topOf = (land: string) => (land === 'ARG' ? TOP * 2 : TOP);
const MIN_ARG = 5;

export type Places = Record<Side, Record<string, number>>;
export interface Cupos {
    now: Places; /** Los del año anterior, para mostrar qué cambió. */ was: Places | null;
    /** Lo que hizo cada país por encima de lo esperado, el último año primero. */ perf: Record<string, number[]>;
    /** Cuánto creció el rugby de cada país desde el principio, y cuánto de eso ya se da por sabido. */ grow: Record<string, number>; seen: Record<string, number>;
    /** Cómo viene cada club: el que llega lejos se hace más fuerte. */ form: Record<string, number>;
    /** Clubes con el lugar asegurado en la Libertadores. */ keep: string[];
    /** Qué cambió con el último año. */ news: string[];
    /** Los campeones, el último primero. */ champs: { y: number; lib: string; sud: string }[];
}
export const openCupos = (): Cupos => ({
    now: { lib: Object.fromEntries(START.map(([id, , n]) => [id, n])), sud: Object.fromEntries(START.map(([id, , , n]) => [id, n])) }, was: null,
    perf: {}, grow: {}, seen: {}, form: {}, keep: [], news: [], champs: [],
});
/** Lo que un club suma a su nivel de siempre. */
export const lift = (q: Cupos, id: string, land = landOf(id)) => (land ? q.grow[land] ?? 0 : 0) + (q.form[id] ?? 0);
/** El nivel en la escala local: son todos clubes amateurs de América. */
const lv = (id: string) => { const q = findClub('rugby', id); return q ? rawFor('rugby', q) : 50; };

/* ---------- quiénes la juegan ---------- */
/** Los clubes de un país, en el orden en que ocupan los lugares. `seed` mueve un poco el orden de cada año. */
function lineup(q: Cupos, land: string, seed: string, /** El club que dirige el usuario: no juega sin él. */ off?: string): string[] {
    const force = (id: string) => lv(id) + lift(q, id, land) + (seed ? createRng(hashSeed(`${seed}:${id}`)).normal(0, 2, -4, 4) : 0);
    const by = new Map([...new Set(SLOTS[land])].map((l): [string, string[]] => {
        const v = new Map((leagueById('rugby', l)?.clubs ?? []).filter((id) => id !== off).map((id) => [id, force(id)]));
        return [l, [...v.keys()].sort((a, b) => v.get(b)! - v.get(a)! || a.localeCompare(b))];
    }));
    const out = SLOTS[land].flatMap((l) => by.get(l)!.splice(0, 1)), keep = q.keep.filter((id) => landOf(id) === land && id !== off && findClub('rugby', id));
    return [...keep, ...out.filter((id) => !keep.includes(id))];
}
/** Los 32 de una copa. `me`: el club propio, que entra siempre; en lugar del último de su país o, si no tiene lugar, del más flojo. */
export function field(q: Cupos, side: Side, seed = '', me?: { id: string; land: string | null; side: Side }, off?: string): string[] {
    const out = LANDS.flatMap((land) => {
        const n = q.now.lib[land], k = q.now.sud[land], l = lineup(q, land, seed, off).filter((id) => id !== me?.id);
        if (me?.land === land && (me.side === 'lib' ? n : k) > 0) l.splice(me.side === 'lib' ? n - 1 : n + k - 1, 0, me.id);
        return side === 'lib' ? l.slice(0, n) : l.slice(n, n + k);
    });
    if (me?.side === side && !out.includes(me.id)) { const last = out.slice().sort((a, b) => lv(a) - lv(b) || a.localeCompare(b))[0]; out[out.indexOf(last)] = me.id; }
    return out;
}
/** Bombos por nivel, sin juntar en un grupo más clubes del mismo país que los inevitables. */
export function drawLands(ids: string[], groups: number, level: (id: string) => number, rng: Rng, land: (id: string) => string | null = landOf): string[][] {
    const l = ids.slice().sort((a, b) => level(b) - level(a) || a.localeCompare(b)), n: Record<string, number> = {};
    for (const id of l) { const k = land(id) ?? id; n[k] = (n[k] ?? 0) + 1; }
    let out: string[][] = [];
    for (let go = 0; go < 60; go++) {
        out = Array.from({ length: groups }, () => []); let ok = true;
        for (let i = 0; i < l.length; i += groups) {
            const pot = l.slice(i, i + groups), free = out.map((_, g) => g);
            // Primero los países con más clubes, que son los que se quedan sin lugar.
            const order = pot.map((id) => ({ id, k: land(id) ?? id, r: rng.next() })).sort((a, b) => n[b.k] - n[a.k] || a.r - b.r);
            for (const { id, k } of order) {
                const cap = Math.ceil(n[k] / groups), can = free.filter((g) => out[g].filter((q) => (land(q) ?? q) === k).length < cap);
                if (!can.length) ok = false;
                const g = rng.pick(can.length ? can : free); out[g].push(id); free.splice(free.indexOf(g), 1);
            }
        }
        if (ok) break;
    }
    return out;
}

/* ---------- lo que pasa en un año ---------- */
export interface Played { results: Result[]; champion: string; runner: string; /** Los grupos y, después, cada ronda del cuadro. */ groups: string[][]; ko: Result[][] }
/** Una copa entera, sin nadie adelante: ocho grupos, pasan dos, y octavos. */
export function playCopa(ids: string[], level: (id: string) => number, rng: Rng, land?: (id: string) => string | null): Played {
    const G = drawLands(ids, 8, level, rng, land), results: Result[] = [], play = (h: string, a: string, ko = false) => { const r = quick('rugby', h, a, level(h), level(a), rng, ko); results.push(r); return r; };
    const T = G.map((g) => table('rugby', g, fixture(g, false).flat().map(([h, a]) => play(h, a)))), rank = (p: number) => T.map((t) => t[p]).sort((a, b) => b.pts - a.pts || b.pf - b.pc - (a.pf - a.pc) || a.id.localeCompare(b.id)).map((r) => r.id);
    let left = seeded([...rank(0), ...rank(1)]), runner = ''; const ko: Result[][] = [];
    for (;;) {
        const day = left.map(([h, a]) => play(h, a, true)), won = day.map(winnerOf); ko.push(day);
        if (day.length === 1) { runner = won[0] === day[0].h ? day[0].a : day[0].h; return { results, champion: won[0], runner, groups: G, ko }; }
        left = won.flatMap((_, i) => (i % 2 ? [] : [[won[i], won[i + 1]] as [string, string]]));
    }
}
/** Dos decimales. El `+ 0` borra el cero negativo, que no sobrevive al guardado. */
const round2 = (v: number) => Math.round(v * 100) / 100 + 0;
/** Lo que se esperaba: con trece puntos de diferencia, el mejor gana nueve de cada diez. */
const odds = (d: number) => 1 / (1 + 10 ** (-d / 13));
const WEIGHT = [1, 0.75, 0.5, 0.25];
/** Los cuatro últimos años de un país: cada uno pesa un poco menos. */
export const formOf = (q: Cupos, land: string) => (q.perf[land] ?? []).reduce((v, x, i) => v + x * (WEIGHT[i] ?? 0), 0);

export interface YearEnd { year: number; seed: string; lib: Pick<Played, 'results' | 'champion' | 'runner'>; sud: Pick<Played, 'results' | 'champion' | 'runner'>; /** Dónde juega el club propio el año que viene. */ me?: { id: string; land: string | null; side: Side; /** Cuánto creció con lo que hizo. */ up: number }; /** Lo que sumó en la carrera, fuera de las copas simuladas. */ extra?: Record<string, number>; level?: (id: string) => number; land?: (id: string) => string | null; name: (id: string) => string }
/** Se jugaron las dos copas: cambian los lugares, crecen los países y se sabe quién vuelve. */
export function closeYear(q: Cupos, e: YearEnd): Cupos {
    const land = e.land ?? landOf, level = e.level ?? lv, rng = createRng(hashSeed(`${e.seed}:cupos:${e.year}`)), sum: Record<string, number> = {}, n: Record<string, number> = {};
    const known = (id: string) => { const l = land(id); return level(id) + (l ? q.seen[l] ?? 0 : 0); };
    for (const r of [...e.lib.results, ...e.sud.results]) {
        const a = land(r.h), b = land(r.a); if (!a || !b || a === b) continue;
        const w = r.hs > r.as ? 1 : r.hs < r.as ? 0 : 0.5, d = w - odds(known(r.h) - known(r.a));
        sum[a] = (sum[a] ?? 0) + d; sum[b] = (sum[b] ?? 0) - d;
    }
    for (const l of LANDS) n[l] = q.now.lib[l] + q.now.sud[l];
    const o: Cupos = { now: { lib: { ...q.now.lib }, sud: { ...q.now.sud } }, was: q.now, perf: {}, grow: {}, seen: {}, form: {}, keep: [], news: [], champs: [{ y: e.year, lib: e.name(e.lib.champion), sud: e.name(e.sud.champion) }, ...q.champs].slice(0, 40) };
    for (const l of LANDS) {
        // Con pocos clubes, un buen año cuenta pero no alcanza para dar vuelta todo.
        const p = Math.round(((sum[l] ?? 0) + (e.extra?.[l] ?? 0)) / (n[l] + 3) * 1000) / 1000 + 0, g = q.grow[l] ?? 0, arg = l === 'ARG';
        o.perf[l] = [p, ...(q.perf[l] ?? [])].slice(0, 4);
        // Jugar estas copas hace crecer a los de atrás, de a poco. Argentina va y viene.
        o.grow[l] = round2(clamp(g + (arg ? rng.normal(0, 0.4) : rng.normal(0.35, 0.9) + clamp(p * 1.5, -0.5, 0.5)), arg ? -2 : -4, arg ? 3 : 16));
        o.seen[l] = round2(((q.seen[l] ?? 0) + (g - (q.seen[l] ?? 0)) * 0.2));
    }
    // Los lugares: en cada copa se mueve uno por año como mucho, del que menos rindió al que más.
    const val = Object.fromEntries(LANDS.map((l) => [l, formOf(o, l)])), clubs = (l: string) => SLOTS[l].length, all = (l: string) => o.now.lib[l] + o.now.sud[l];
    const best = LANDS.slice().sort((a, b) => val[b] - val[a] || a.localeCompare(b)), worst = best.slice().reverse(), used = new Set<string>();
    const tell = (l: string, k: string, s: Side) => { o.news.push(`${LAND_NAME[l]} suma un lugar en la ${SIDE_NAME[s]}. Lo pierde ${LAND_NAME[k]}.`); used.add(l); used.add(k); };
    const gives = (s: Side) => (l: string) => !used.has(l) && (s === 'lib' ? o.now.lib[l] > (l === 'ARG' ? MIN_ARG : 0) : o.now.sud[l] > (l === 'ARG' ? MIN_ARG : 1));
    const move = (s: Side, to: string | undefined, from: string | undefined) => { if (!to || !from || to === from) return; o.now[s][to]++; o.now[s][from]--; tell(to, from, s); };
    // El campeón de la Sudamericana va a la Libertadores aunque su país no tenga lugares: se lo gana en la cancha.
    const champ = land(e.sud.champion);
    if (champ && !o.now.lib[champ] && all(champ) < clubs(champ)) move('lib', champ, worst.find((l) => l !== champ && gives('lib')(l)));
    for (const s of ['lib', 'sud'] as const) {
        if (s === 'lib' && used.size) continue;
        const to = best.find((l) => !used.has(l) && o.now[s][l] < topOf(l) && all(l) < clubs(l)), from = to && worst.find((l) => l !== to && gives(s)(l));
        if (to && from && val[to] - val[from] > STEP) move(s, to, from);
    }
    if (!o.news.length) o.news.push('Los lugares siguen igual: ningún país se despegó.');
    // Los clubes: llegar lejos los hace más fuertes, y se va pasando.
    const ids = new Set([...Object.keys(q.form), e.lib.champion, e.lib.runner, e.sud.champion, e.sud.runner]);
    for (const id of [...ids].sort()) {
        if (id === e.me?.id) continue;
        const v = (q.form[id] ?? 0) * 0.7 + (id === e.lib.champion ? 3 : id === e.lib.runner ? 1.5 : id === e.sud.champion ? 2 : id === e.sud.runner ? 1 : 0);
        if (v >= 0.3 && findClub('rugby', id)) o.form[id] = Math.round(v * 100) / 100;
    }
    if (e.me) o.form[e.me.id] = round2(clamp((q.form[e.me.id] ?? 0) + e.me.up, -3, 18));
    // Los dos campeones defienden su lugar.
    o.keep = [e.lib.champion, e.sud.champion].filter((id, i, l) => l.indexOf(id) === i && id !== e.me?.id && !!land(id) && o.now.lib[land(id)!] > 0);
    return o;
}
/** Cuánta diferencia tiene que haber entre dos países para que un lugar cambie de manos. */
const STEP = 0.18;

/* ---------- en la carrera ---------- */
/** Qué copa da un puesto (desde 1) en una liga, con los lugares de hoy. `prize`: ya ganó una de las dos el año anterior. */
export function placeFor(q: Cupos, league: string, pos: number, won: boolean, prize = false): string | null {
    if (prize) return SIDE_NAME.lib;
    const land = LEAGUE_LAND.get(league); if (!land) return null;
    let left = won ? 1 : pos; const i = SLOTS[land].findIndex((l) => l === league && !--left);
    return i < 0 ? null : i < q.now.lib[land] ? SIDE_NAME.lib : i < q.now.lib[land] + q.now.sud[land] ? SIDE_NAME.sud : null;
}
/** Las dos copas de un año, enteras. Son las que se ven mientras se juegan y las que cuentan para los lugares: una sola verdad. */
export function yearCups(q: Cupos, year: number, seed: string, off?: string): Record<Side, Played> {
    const level = (id: string) => clamp(lv(id) + lift(q, id), 25, 97), rng = createRng(hashSeed(`${seed}:copas:${year}`));
    const lib = playCopa(field(q, 'lib', `${seed}:${year}`, undefined, off), level, rng), sud = playCopa(field(q, 'sud', `${seed}:${year}`, undefined, off), level, rng);
    return { lib, sud };
}
/** Un año de las dos copas para una carrera, sin el club propio adentro. `mine`: lo que hizo, partido por partido. `off`: el club real que dirige. */
export function rollYear(q: Cupos, year: number, seed: string, land: string, mine: { won: number; lost: number }, off?: string): Cupos {
    const { lib, sud } = yearCups(q, year, seed, off);
    return closeYear(q, { year, seed, lib, sud, extra: LAND_NAME[land] ? { [land]: mine.won * 0.6 - mine.lost * 0.4 } : {}, name: (id) => findClub('rugby', id)?.name ?? id });
}
