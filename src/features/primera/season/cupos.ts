/*
 * La Libertadores y la Sudamericana de clubes: cuántos lugares tiene cada país, quiénes los ocupan y cómo cambian con
 * los años. Se arranca con el reparto de Salida de 22 (12 y 12 para Argentina, y así). Después manda la cancha: cada
 * partido entre países se compara con lo que se esperaba por el nivel de los dos. Un argentino que le gana a un
 * paraguayo no mueve nada; al revés, mueve mucho. Así, la ventaja argentina no se come los lugares de los demás.
 * No sabe de la carrera ni de la pantalla. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { leagueById } from '../data/leagues.ts';
import { clamp, findClub, levelAs } from '../data/model.ts';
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
/**
 * La liga armada a mano que da los lugares de su país, en lugar de las del juego. No se guarda: la pone la carrera con
 * los clubes que tiene hoy.
 */
export interface Propia { land: string; league: string; /** Los de la división más alta, sin el club del usuario. */ ids: string[]; /** Ya van en el orden en que entran: así terminaron el año pasado. Si falta, por fuerza. */ orden?: true }
/** El país de una liga armada a mano: el de la mayoría de sus clubes, si es uno de los doce. */
export function paisDe(clubs: string[], de: (id: string) => string | null = (id) => findClub('rugby', id)?.land ?? landOf(id)): string | null {
    const n = new Map<string, number>(); for (const id of clubs) { const l = de(id); if (l && LAND_NAME[l]) n.set(l, (n.get(l) ?? 0) + 1); }
    const best = [...n.keys()].sort((a, b) => n.get(b)! - n.get(a)! || a.localeCompare(b))[0]; return best && n.get(best)! * 2 > clubs.length ? best : null;
}
/** Siete lugares por copa como mucho, y catorce para Argentina, que son dos regiones: siete y siete. Con una liga propia es una sola. Nadie tiene más lugares que clubes. */
export const TOP = 7;
export const topOf = (land: string, q?: Pick<Cupos, 'own'>) => (land === 'ARG' && q?.own?.land !== 'ARG' ? TOP * 2 : TOP);
const MIN_ARG = 5, MIN_PROPIA = 2;
/** Los lugares con los que arranca una liga propia: la cuarta parte a cada copa, hasta seis. Con treinta clubes, seis y seis. */
const ARRANQUE = 6;

export type Places = Record<Side, Record<string, number>>;
export interface Cupos {
    now: Places; /** Los del año anterior, para mostrar qué cambió. */ was: Places | null;
    /** Lo que hizo cada país por encima de lo esperado, el último año primero. */ perf: Record<string, number[]>;
    /** Cuánto creció el rugby de cada país desde el principio, y cuánto de eso ya se da por sabido. */ grow: Record<string, number>; seen: Record<string, number>;
    /** Cómo viene cada club: el que llega lejos se hace más fuerte. */ form: Record<string, number>;
    /** Clubes con el lugar asegurado en la Libertadores. */ keep: string[];
    /** Qué cambió con el último año. */ news: string[];
    /** Los campeones, el último primero. */ champs: { y: number; lib: string; sud: string }[];
    /** La liga a mano de la carrera, si es una. No se guarda. */ own?: Propia;
}
export const openCupos = (): Cupos => ({
    now: { lib: Object.fromEntries(START.map(([id, , n]) => [id, n])), sud: Object.fromEntries(START.map(([id, , , n]) => [id, n])) }, was: null,
    perf: {}, grow: {}, seen: {}, form: {}, keep: [], news: [], champs: [],
});
/** Lo que un club suma a su nivel de siempre. */
export const lift = (q: Cupos, id: string, land = landEn(q, id)) => (land ? q.grow[land] ?? 0 : 0) + (q.form[id] ?? 0);
/** El nivel en la escala local: son clubes amateurs de América. Uno inventado se pasa a esa misma escala. */
const lv = (id: string) => { const q = findClub('rugby', id); return q ? levelAs('rugby', q, true) : 50; };
/** El país por el que juega un club en este reparto. */
const landEn = (q: Pick<Cupos, 'own'>, id: string) => (q.own?.ids.includes(id) ? q.own.land : landOf(id));

/* ---------- con una liga armada a mano ---------- */
/** De qué liga sale cada lugar de un país. */
const slots = (q: Pick<Cupos, 'own'>, land: string) => (q.own?.land === land ? q.own.ids.map(() => q.own!.league) : SLOTS[land]);
/** Los clubes de una liga que pueden ir: el que se sumó a la liga propia ya no sale por la suya. */
const clubsDe = (q: Pick<Cupos, 'own'>, league: string) => (q.own?.league === league ? q.own.ids : (leagueById('rugby', league)?.clubs ?? []).filter((id) => !q.own?.ids.includes(id)));
/** Cuántos lugares puede ocupar un país entre las dos copas. */
const hay = (q: Pick<Cupos, 'own'>, land: string) => Math.min(slots(q, land).length, [...new Set(slots(q, land))].reduce((n, l) => n + clubsDe(q, l).length, 0));
/** Deja 32 lugares en cada copa sin que nadie pase su tope ni tenga más que clubes. Lo que falta o sobra se reparte entre los demás; `fijo` no se toca. */
function parejo(q: Cupos, fijo?: string): Cupos {
    const now: Places = { lib: { ...q.now.lib }, sud: { ...q.now.sud } }, all = (l: string) => now.lib[l] + now.sud[l], sum = (s: Side) => LANDS.reduce((n, l) => n + now[s][l], 0), otros = LANDS.filter((l) => l !== fijo);
    for (const l of LANDS) { for (const s of ['lib', 'sud'] as const) now[s][l] = Math.min(now[s][l], topOf(l, q)); while (all(l) > hay(q, l)) now[now.sud[l] ? 'sud' : 'lib'][l]--; }
    for (const s of ['lib', 'sud'] as const) {
        while (sum(s) > SIZE) { const l = otros.slice().sort((a, b) => now[s][b] - now[s][a] || LANDS.indexOf(b) - LANDS.indexOf(a))[0]; if (!now[s][l]) break; now[s][l]--; }
        for (let go = true; go && sum(s) < SIZE;) { go = false; for (const l of otros) if (sum(s) < SIZE && now[s][l] < topOf(l, q) && all(l) < hay(q, l)) { now[s][l]++; go = true; } }
    }
    return { ...q, now };
}
/** El reparto con una liga propia en el lugar de las de su país. `nuevo`: es el primer año. */
export function conPropia(q: Cupos, own: Propia, nuevo = false): Cupos {
    const n = clamp(Math.round((own.ids.length + 1) / 4), 1, ARRANQUE);
    return parejo({ ...q, own, now: nuevo ? { lib: { ...q.now.lib, [own.land]: n }, sud: { ...q.now.sud, [own.land]: n } } : q.now });
}
/** Hasta cuántos lugares se le pueden dar a un país en cada copa. */
export const hasta = (q: Cupos, land: string) => Math.min(topOf(land, q), hay(q, land));
/** El reparto con los lugares de un país elegidos a mano. */
export function conFijos(q: Cupos, land: string, n: Record<Side, number>): Cupos {
    const top = hasta(q, land), lib = clamp(Math.round(n.lib), 0, top);
    return parejo({ ...q, now: { lib: { ...q.now.lib, [land]: lib }, sud: { ...q.now.sud, [land]: clamp(Math.round(n.sud), 0, Math.min(top, hay(q, land) - lib)) } } }, land);
}
/** Lo que se guarda en la partida. */
export const guardable = ({ own: _o, ...q }: Cupos): Cupos => { void _o; return q; };

/* ---------- quiénes la juegan ---------- */
/** Los clubes de un país, en el orden en que ocupan los lugares. `seed` mueve un poco el orden de cada año. */
function lineup(q: Cupos, land: string, seed: string, /** El club que dirige el usuario: no juega sin él. */ off?: string): string[] {
    const force = (id: string) => lv(id) + lift(q, id, land) + (seed ? createRng(hashSeed(`${seed}:${id}`)).normal(0, 2, -4, 4) : 0);
    const by = new Map([...new Set(slots(q, land))].map((l): [string, string[]] => {
        const mios = clubsDe(q, l).filter((id) => id !== off); if (q.own?.orden && l === q.own.league) return [l, mios];
        const v = new Map(mios.map((id) => [id, force(id)]));
        return [l, [...v.keys()].sort((a, b) => v.get(b)! - v.get(a)! || a.localeCompare(b))];
    }));
    const out = slots(q, land).flatMap((l) => by.get(l)!.splice(0, 1)), keep = q.keep.filter((id) => landEn(q, id) === land && id !== off && findClub('rugby', id));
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
export function playCopa(ids: string[], level: (id: string) => number, rng: Rng, land?: (id: string) => string | null, /** Los grupos de ida y vuelta. */ vuelta = false): Played {
    const G = drawLands(ids, 8, level, rng, land), results: Result[] = [], play = (h: string, a: string, ko = false) => { const r = quick('rugby', h, a, level(h), level(a), rng, ko); results.push(r); return r; };
    const T = G.map((g) => table('rugby', g, fixture(g, vuelta).flat().map(([h, a]) => play(h, a)))), rank = (p: number) => T.map((t) => t[p]).sort((a, b) => b.pts - a.pts || b.pf - b.pc - (a.pf - a.pc) || a.id.localeCompare(b.id)).map((r) => r.id);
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
    const land = e.land ?? ((id: string) => landEn(q, id)), level = e.level ?? lv, rng = createRng(hashSeed(`${e.seed}:cupos:${e.year}`)), sum: Record<string, number> = {}, n: Record<string, number> = {};
    const known = (id: string) => { const l = land(id); return level(id) + (l ? q.seen[l] ?? 0 : 0); };
    // Los del grupo juegan dos veces: cada partido cuenta la mitad.
    const veces = new Map<string, number>(), par = (r: Result) => [r.h, r.a].sort().join('|'); for (const r of [...e.lib.results, ...e.sud.results]) veces.set(par(r), (veces.get(par(r)) ?? 0) + 1);
    for (const r of [...e.lib.results, ...e.sud.results]) {
        const a = land(r.h), b = land(r.a); if (!a || !b || a === b) continue;
        const w = r.hs > r.as ? 1 : r.hs < r.as ? 0 : 0.5, d = (w - odds(known(r.h) - known(r.a))) / (veces.get(par(r))! > 1 ? 2 : 1);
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
    const val = Object.fromEntries(LANDS.map((l) => [l, formOf(o, l)])), clubs = (l: string) => hay(q, l), all = (l: string) => o.now.lib[l] + o.now.sud[l];
    const best = LANDS.slice().sort((a, b) => val[b] - val[a] || a.localeCompare(b)), worst = best.slice().reverse(), used = new Set<string>();
    const tell = (l: string, k: string, s: Side) => { o.news.push(`${LAND_NAME[l]} suma un lugar en la ${SIDE_NAME[s]}. Lo pierde ${LAND_NAME[k]}.`); used.add(l); used.add(k); };
    const least = (l: string, s: Side) => (l === q.own?.land ? MIN_PROPIA : l === 'ARG' ? MIN_ARG : s === 'lib' ? 0 : 1), gives = (s: Side) => (l: string) => !used.has(l) && o.now[s][l] > least(l, s);
    const move = (s: Side, to: string | undefined, from: string | undefined) => { if (!to || !from || to === from) return; o.now[s][to]++; o.now[s][from]--; tell(to, from, s); };
    // El campeón de la Sudamericana va a la Libertadores aunque su país no tenga lugares: se lo gana en la cancha.
    const champ = land(e.sud.champion);
    if (champ && !o.now.lib[champ] && all(champ) < clubs(champ)) move('lib', champ, worst.find((l) => l !== champ && gives('lib')(l)));
    for (const s of ['lib', 'sud'] as const) {
        if (s === 'lib' && used.size) continue;
        const to = best.find((l) => !used.has(l) && o.now[s][l] < topOf(l, q) && all(l) < clubs(l)), from = to && worst.find((l) => l !== to && gives(s)(l));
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
    const land = q.own?.league === league ? q.own.land : LEAGUE_LAND.get(league); if (!land || (q.own?.land === land && q.own.league !== league)) return null;
    let left = won ? 1 : pos; const i = q.own?.league === league ? left - 1 : SLOTS[land].findIndex((l) => l === league && !--left);
    return i < 0 ? null : i < q.now.lib[land] ? SIDE_NAME.lib : i < q.now.lib[land] + q.now.sud[land] ? SIDE_NAME.sud : null;
}
/** Las dos copas de un año, enteras. Son las que se ven mientras se juegan y las que cuentan para los lugares: una sola verdad. */
export function yearCups(q: Cupos, year: number, seed: string, off?: string): Record<Side, Played> {
    const level = (id: string) => clamp(lv(id) + lift(q, id), 25, 97), rng = createRng(hashSeed(`${seed}:copas:${year}`));
    const de = (id: string) => landEn(q, id);
    const lib = playCopa(field(q, 'lib', `${seed}:${year}`, undefined, off), level, rng, de, true), sud = playCopa(field(q, 'sud', `${seed}:${year}`, undefined, off), level, rng, de, true);
    return { lib, sud };
}
/** Un año de las dos copas para una carrera, sin el club propio adentro. `mine`: lo que hizo, partido por partido. `off`: el club real que dirige. */
export function rollYear(q: Cupos, year: number, seed: string, land: string, mine: { won: number; lost: number }, off?: string): Cupos {
    const { lib, sud } = yearCups(q, year, seed, off);
    return closeYear(q, { year, seed, lib, sud, extra: LAND_NAME[land] ? { [land]: mine.won * 0.6 - mine.lost * 0.4 } : {}, name: (id) => findClub('rugby', id)?.name ?? id });
}
