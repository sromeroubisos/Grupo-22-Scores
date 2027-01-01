/*
 * Ligas propias: elegís los equipos (reales o armados por vos), cuáles manejás y el formato: ruedas, zonas, cruces,
 * playoffs, tercer puesto y copas de consuelo. Con cero ruedas es una copa de eliminación directa. Los torneos de época
 * y los sevens de fin de temporada son lo mismo, con el formato ya puesto.
 */
import type { Stage } from './bracket.ts';
import { createRng, rngFromState, hashSeed, type Rng } from '../../career/engine/random.ts';
import { epocaSquad } from '../data/epoca.ts';
import { BENCH, bestTeam, clubTactics, findClub, SEVEN, STARTERS, teamLevel, toMatchTeam, toSevenTeam, type Club, type Gender, type MatchTeam, type Sport } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { CLASICO_PLUS, esClasico } from '../data/clasicos.ts';
import { duel } from '../data/scale.ts';
import type { Difficulty } from '../match/core.ts';
import { autoKeys, cupStage, golden, holder, keysFit, keysOf, lastPhase, loserOf, nextZones, onwards, pairsOf, ranked, ruleOf, shapeProblem, sizeOf, stageName, stagesOf, titleZones, zoneRounds, zoneTables, type Area, type Keys, type Ko, type Pair, type Shape } from './formato.ts';
import { quick, quick7, table, winnerOf, type Result, type Row } from './league.ts';

export type Laps = 0 | 1 | 2 | 3;
export type Cut = 0 | 2 | 4 | 6 | 8 | 16;
export type Metal = 'oro' | 'plata' | 'bronce' | 'rojo' | 'azul' | 'verde';
/** Cómo se arman los grupos o los cruces: por nivel, al azar o como los puso el usuario. */
export type Sorteo = 'nivel' | 'azar' | 'mano';
export interface Edicion { champ: string; name: string; runner?: string; score?: string }
export interface League {
    id: string; name: string; sport: Sport; gender: Gender; teams: string[];
    /** Los que se juegan a mano; el resto se resuelve solo. */
    humans: string[];
    /** 0: copa directa. Si no, cuántas ruedas. */
    legs: Laps; playoff: Cut;
    difficulty: Difficulty; seconds: number; rng: number;
    results: Result[]; ko: Ko[]; champion: string | null;
    /** Ya se festejó el título. */ cheered?: boolean;
    /** Zonas, cruces, puntos y lo demás. Sin esto, una sola tabla con las reglas de hoy. */ shape?: Shape;
    /** Las zonas de la segunda fase, desde que se sabe quién juega en cada una. */ second?: Area[];
    /** Las copas de consuelo, en el orden del formato. */ side?: Ko[][]; third?: Ko;
    /** Es una copa armada por el usuario: cómo es el trofeo y cómo se sortea. */ copa?: { metal: Metal; draw: Sorteo };
    /** Figura en el Modo carrera: se elige al crearla. */ carrera?: true;
    /** Quién ganó las ediciones anteriores, de la primera a la última. */ past?: Edicion[];
    /** Los equipos que solo existen en este torneo: el club de una carrera, un seleccionado armado. */ guests?: Club[];
    /** El orden que el usuario les dio a los suyos, por equipo: los titulares, el banco y la reserva. */ xv?: Record<string, string[]>;
}
export const LEAGUE_MIN = 4, LEAGUE_MAX = 32;
const NONE: Shape = {};
const shapeOf = (l: Pick<League, 'shape'>) => l.shape ?? NONE;
/** El formato con las zonas de la última fase: de esas salen los playoffs. */
const endOf = (l: Pick<League, 'shape' | 'second'>) => lastPhase(shapeOf(l), l.second);
/** Cuántos juegan los playoffs. */
export const koSize = (l: Pick<League, 'legs' | 'playoff' | 'teams' | 'shape'>): number => (l.shape?.keys ? sizeOf(l.shape.keys) : hasTable(l) ? l.playoff : l.teams.length);
const keys = (l: League): Keys => (!hasTable(l) && !l.shape?.keys ? autoKeys(l.teams.length) : keysOf(endOf(l), koSize(l)));
/** Hay tabla: se juega algo antes de los playoffs. */
export const hasTable = (l: Pick<League, 'legs' | 'shape'>) => l.legs > 0 || !!l.shape?.cross || !!l.shape?.again;

const mix = <T,>(l: T[], rng: Rng): T[] => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export function newLeague(o: Omit<League, 'rng' | 'results' | 'ko' | 'champion' | 'side' | 'third' | 'second'>, seed: number): League {
    const lot = createRng(hashSeed(`calendario:${seed}:${o.id}`)), zones = o.shape?.zones;
    // El calendario se sortea en cada edición. En una copa el orden de la lista es la llave: ese no se toca.
    const drawn = zones?.length ? zones.map((z) => ({ ...z, ids: mix(z.ids, lot) })) : undefined, teams = drawn ? drawn.flatMap((z) => z.ids) : hasTable(o) ? mix(o.teams, lot) : o.teams.slice();
    const l: League = { ...o, teams, ...(drawn ? { shape: { ...o.shape, zones: drawn } } : {}), rng: hashSeed(`${seed}:${o.id}`), results: [], ko: [], champion: null };
    if (!hasTable(l)) openKo(l);
    return l;
}
/** Por qué no se puede crear todavía, o null. */
export function problem(o: { name: string; teams: string[]; legs: number; playoff: number; shape?: Shape }): string | null {
    const miss = (o.shape?.old ? 3 : LEAGUE_MIN) - o.teams.length;
    if (!o.name.trim()) return 'Falta el nombre';
    if (miss > 0) return `Elegí ${miss} ${miss === 1 ? 'equipo' : 'equipos'} más`;
    if (!hasTable({ legs: o.legs as Laps, shape: o.shape }) && !o.shape?.zones?.length) return !o.shape?.keys || (sizeOf(o.shape.keys) === o.teams.length && keysFit(o.shape.keys, o.shape, o.teams.length)) ? null : 'Faltan equipos para esos cruces';
    return shapeProblem(o.teams, o.legs, o.shape?.keys ? sizeOf(o.shape.keys) : o.playoff, o.shape ?? NONE);
}
/** El calendario sale siempre igual del formato: se guardan los últimos, que en cada partido se piden varias veces. */
const lastDays: { key: string; days: Pair[][] }[] = [];
function daysOf(zones: string[][], laps: number, cross?: Shape['cross'], again?: Shape['again']): Pair[][] {
    const key = JSON.stringify([zones, laps, cross, again]); let q = lastDays.find((d) => d.key === key);
    if (!q) { q = { key, days: zoneRounds(zones, laps, cross, again) }; lastDays.unshift(q); lastDays.length = Math.min(lastDays.length, 4); }
    return q.days;
}
const firstRounds = (l: League): Pair[][] => (hasTable(l) ? daysOf(l.shape?.zones?.length ? l.shape.zones.map((z) => z.ids) : [l.teams], l.legs, l.shape?.cross, l.shape?.again) : []);
/** Todas las fechas antes de los playoffs. Las de la segunda fase se suman cuando se sabe quién la juega. */
export function leagueRounds(l: League): Pair[][] {
    return l.second ? [...firstRounds(l), ...daysOf(l.second.map((z) => z.ids), l.shape!.then!.legs)] : firstRounds(l);
}
/** Cuántos partidos tiene la primera fase. */
const opening = (l: League) => firstRounds(l).reduce((n, d) => n + d.length, 0);
/** Una tabla sola con todos: la general, donde hay conferencias. */
export const leagueTable = (l: League): Row[] => table(l.sport, l.teams, l.results, false, false, ruleOf(shapeOf(l)));
/** Las tablas de la primera fase. */
export const firstTables = (l: League): Row[][] => zoneTables(l.sport, l.teams, shapeOf(l), l.second ? l.results.slice(0, opening(l)) : l.results);
/** Las tablas de cada zona, o la única. Con dos fases, las de la que se juega. */
export const leagueTables = (l: League): Row[][] => (hasTable(l) ? (l.second ? zoneTables(l.sport, l.teams, endOf(l), l.results.slice(opening(l))) : firstTables(l)) : [l.teams.map((id): Row => ({ id, pj: 0, g: 0, e: 0, p: 0, pf: 0, pc: 0, bonus: 0, pts: 0, form: [] }))]);
/** Las zonas de la fase que se juega. */
export const areasOf = (l: Pick<League, 'shape' | 'second'>): Area[] => l.second ?? l.shape?.zones ?? [];
/** Hay más de una zona. */
export const zoned = (l: Pick<League, 'shape' | 'second'>) => areasOf(l).length > 1;
/** Quiénes pasarían con las tablas de hoy, y cuáles de ellos entre los mejores que siguen. En la primera de dos fases, los que van a pelear el título. */
export function through(l: League): { ids: Set<string>; best: string[] } {
    const q = shapeOf(l), T = leagueTables(l); if (!hasTable(l)) return { ids: new Set(), best: [] };
    if (q.then && !l.second) { const to = nextZones(q, T); return { ids: new Set(titleZones(endOf(l)).flatMap((z) => to.find((x) => x.name === z.name)!.ids)), best: [] }; }
    const end = endOf(l), size = koSize(l), rank = ranked(T, end, size), first = firstTables(l);
    return { ids: new Set(keys(l).flat().flatMap((g) => g.split('-')).filter((p) => !/^[WLV]/.test(p)).flatMap((p) => holder(p, T, rank, [], first) ?? [])), best: rank.best };
}

/* ---------- los mata-mata ---------- */
/** Una ronda en juego. `cup`: -1 la llave grande, -2 el tercer puesto, y si no qué copa de consuelo. */
interface Live { k: Ko; cup: number }
/** La final va al final: antes se juegan las copas de consuelo y el tercer puesto. */
function live(l: League): Live | null {
    const main = l.ko.at(-1); if (!main) return null;
    const last = main.pairs.length === 1 && !keys(l)[l.ko.length];
    if (!last && main.results.length < main.pairs.length) return { k: main, cup: -1 };
    for (let i = 0; i < (l.side?.length ?? 0); i++) { const k = l.side![i].at(-1); if (k && k.results.length < k.pairs.length) return { k, cup: i }; }
    if (l.third && !l.third.results.length) return { k: l.third, cup: -2 };
    return main.results.length < main.pairs.length ? { k: main, cup: -1 } : null;
}
/** Las copas que esperan a los que pierden en la primera ronda grande. */
const waits = (k: Keys) => k[0].some((g) => /L/.test(g));
function openCups(l: League, late: boolean) {
    const q = endOf(l), T = leagueTables(l), size = koSize(l), first = firstTables(l);
    q.cups?.forEach((c, i) => { if (waits(c.keys) === late) { l.side ??= q.cups!.map(() => []); l.side[i] = [{ pairs: pairsOf(c.keys[0], T, q, size, l.ko[0] && [l.ko[0].results], first), results: [] }]; } });
}
function openKo(l: League) {
    const q = endOf(l), k = keys(l); if (!k.length) { l.champion = leagueTables(l)[0][0].id; return; }
    l.ko.push({ pairs: pairsOf(k[0], leagueTables(l), q, koSize(l), [], firstTables(l)), results: [] }); openCups(l, false);
}
/** Anota un mata-mata y, si terminó la ronda, arma la que sigue. */
function closeGame(l: League, at: Live, r: Result) {
    at.k.results.push(r); if (at.k.results.length < at.k.pairs.length || at.cup === -2) return;
    const main = at.cup < 0, cup = main ? null : shapeOf(l).cups![at.cup], list = main ? l.ko : l.side![at.cup], K = cup ? cup.keys : keys(l), day = at.k.results, next = K[list.length];
    if (main && list.length === 1) openCups(l, true);
    if (cup?.flat || (cup?.drop && !next) || (!next && day.length === 1)) { if (main) l.champion = winnerOf(day[0]); return; }
    list.push({ pairs: next ? pairsOf(next, leagueTables(l), endOf(l), koSize(l), list.map((k) => k.results), firstTables(l)) : onwards(day), results: [] });
    if (main && day.length === 2 && list.at(-1)!.pairs.length === 1 && l.shape?.third) l.third = { pairs: [[loserOf(day[0]), loserOf(day[1])]], results: [] };
}
const ONE: Record<string, string> = { Semifinales: 'Semifinal' };
/** Cómo se llama la ronda que se juega. */
function koLabel(l: League, at: Live): string {
    if (at.cup === -2) return 'Tercer puesto';
    const cup = at.cup < 0 ? null : shapeOf(l).cups![at.cup], i = (cup ? l.side![at.cup] : l.ko).length - 1, n = cup ? cupStage(cup, i, at.k.pairs.length) : stageName(keys(l), i, at.k.pairs.length, l.shape?.names), t = ONE[n] ?? n;
    return cup ? (n === cup.name ? n : `${cup.name} · ${t}`) : golden(shapeOf(l)) ? `Copa de Oro · ${t}` : t;
}
export interface Game { h: string; a: string; label: string; knockout: boolean }
export function nextGame(l: League): Game | null {
    if (l.champion) return null;
    const R = leagueRounds(l), flat = R.flat();
    if (l.results.length < flat.length) {
        let n = l.results.length, r = 0; while (n >= R[r].length) n -= R[r++].length;
        const [h, a] = flat[l.results.length];
        return { h, a, label: `${l.shape?.then ? (l.second && l.results.length >= opening(l) ? 'Segunda fase · ' : 'Primera fase · ') : ''}Fecha ${r + 1} de ${R.length}`, knockout: false };
    }
    const at = live(l);
    if (!at) return null;
    const [h, a] = at.k.pairs[at.k.results.length];
    return { h, a, label: koLabel(l, at), knockout: true };
}
/** El equipo, esté en el catálogo, sea del usuario o solo de este torneo. */
export const clubIn = (l: Pick<League, 'sport' | 'guests'>, id: string, own: Club[]): Club | undefined => l.guests?.find((c) => c.id === id) ?? findClub(l.sport, id, own);
/** Cuántos entran en la planilla de un partido. */
export const daySize = (l: Pick<League, 'sport' | 'shape'>) => (l.shape?.seven ? 12 : STARTERS[l.sport] + BENCH[l.sport]);
/** Todos los que puede poner un equipo en este torneo: los del partido primero y después la reserva. En uno de época son los de ese año. */
function wholeTeam(l: League, id: string, own: Club[]): MatchTeam {
    const c = clubIn(l, id, own)!, lv = l.shape?.lv?.[id] ?? c.level, old = l.shape?.old && l.shape.lv && !c.squad, seven = !!l.shape?.seven;
    const then = old ? epocaSquad(l.sport, l.shape!.old!, c, lv, clubTactics(l.sport, c).formation, c.land ?? countryOf(c.id, c.group), seven) : null, club: Club = then ? { ...c, level: lv, squad: then.team } : c;
    const siete = seven ? toSevenTeam(club, lv) : null, t = siete ? (then ? { ...siete, players: bestTeam('rugby', siete.players, SEVEN) } : siete) : toMatchTeam(l.sport, club, l.shape?.lv?.[id] !== undefined ? lv : undefined), on = new Set(t.players.map((p) => p.id));
    // Los que quedaron afuera de la planilla: los demás de ese año, o la reserva de un equipo armado a mano.
    return { ...t, players: [...t.players, ...(then ? [...then.team, ...then.rest] : c.squad ?? []).filter((p) => !on.has(p.id))] };
}
/** El plantel entero, en el orden que eligió el usuario si lo tocó. */
export function leagueSquad(l: League, id: string, own: Club[]): MatchTeam {
    const t = wholeTeam(l, id, own), xv = l.xv?.[id]; if (!xv) return t;
    const by = new Map(t.players.map((p) => [p.id, p])), first = xv.flatMap((q) => by.get(q) ?? []), on = new Set(first.map((p) => p.id));
    return { ...t, players: [...first, ...t.players.filter((p) => !on.has(p.id))] };
}
/** El equipo como entra a la cancha en este torneo. */
export function leagueTeam(l: League, id: string, own: Club[]): MatchTeam { const t = leagueSquad(l, id, own); return { ...t, players: t.players.slice(0, daySize(l)) }; }
/** Guarda a quiénes pone un equipo, en orden. Con null vuelve al de siempre. */
export function setLeagueSquad(l: League, id: string, ids: string[] | null): League {
    const { [id]: _was, ...xv } = l.xv ?? {}; void _was;
    return { ...l, xv: ids ? { ...xv, [id]: ids } : xv };
}
/** Lo que vale un equipo cuando el partido se simula. Si el usuario movió a su gente, vale lo que valen los que puso. */
export function lvl(l: League, id: string, own: Club[]): number {
    const c = clubIn(l, id, own), old = l.shape?.lv?.[id], f = l.shape?.seven ? SEVEN : c?.tactics?.formation ?? (l.sport === 'rugby' ? 'xv' : '433');
    const base = old !== undefined ? old : !c ? 50 : c.squad ? teamLevel(l.sport, c.squad, c.tactics?.formation ?? (l.sport === 'rugby' ? 'xv' : '433')) : c.level;
    return c && l.xv?.[id] ? base + teamLevel(l.sport, leagueTeam(l, id, own).players, f) - teamLevel(l.sport, wholeTeam(l, id, own).players, f) : base;
}

/** Anota el resultado del próximo partido (o lo simula) y arma lo que siga. */
export function playGame(prev: League, own: Club[], result?: Result): League {
    const g = nextGame(prev);
    if (!g) return prev;
    const l: League = JSON.parse(JSON.stringify(prev)); step(l, own, g, result); return l;
}
/** Simula lo que falta, o hasta que haya `n` partidos jugados desde acá. No espera a los que se juegan a mano. */
export function playAll(prev: League, own: Club[], n = Infinity): League {
    const l: League = JSON.parse(JSON.stringify(prev));
    for (let k = 0; k < Math.min(n, 5000); k++) { const g = nextGame(l); if (!g) break; step(l, own, g); }
    return l;
}
/** Anota un partido. Modifica `l`: se usa sobre una copia. */
function step(l: League, own: Club[], g: Game, result?: Result) {
    const rng = rngFromState(l.rng);
    // En un clásico, el que juega contra el usuario llega con algo más.
    const mine = (id: string) => l.humans.includes(id), plus = (id: string, vs: string) => (!mine(id) && mine(vs) && esClasico(l.sport, id, vs) ? CLASICO_PLUS : 0);
    const lados = duel(l.sport, g.h, g.a, lvl(l, g.h, own) + plus(g.h, g.a), lvl(l, g.a, own) + plus(g.a, g.h));
    const r = result ?? (l.shape?.seven ? quick7(g.h, g.a, ...lados, rng, g.knockout, l.shape.tryPts) : quick(l.sport, g.h, g.a, ...lados, rng, g.knockout, l.shape?.tryPts));
    l.rng = rng.state;
    if (g.knockout) { closeGame(l, live(l)!, r); return; }
    l.results.push(r);
    if (l.results.length === leagueRounds(l).flat().length) { if (l.shape?.then && !l.second) l.second = nextZones(l.shape, firstTables(l)); else openKo(l); }
}
export type LeagueFormat = Pick<League, 'teams' | 'humans' | 'legs' | 'playoff' | 'shape'>;
/** Lo mismo escrito siempre en el mismo orden: el formato del catálogo y el del editor ordenan distinto sus partes. */
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== false).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v);
const forms = (o: LeagueFormat) => { const { look: _l, zones, ...q } = o.shape ?? NONE; void _l; return JSON.stringify([sorted(q), zones?.map((z) => [z.name, z.ids.slice().sort()])]); };
/** Si cambiar a ese formato obliga a jugar la liga de nuevo. Mover solo el corte de los playoffs, antes de que empiecen, no. */
export function restarts(l: League, o: LeagueFormat): boolean {
    const same = o.legs === l.legs && o.teams.length === l.teams.length && o.teams.every((t) => l.teams.includes(t)) && forms(o) === forms(l);
    return !same || (o.playoff !== l.playoff && (l.ko.length > 0 || !!l.champion));
}
/** La liga con otro formato: sigue como iba si alcanza, o arranca de cero con otro calendario. */
export function reformat(l: League, o: LeagueFormat, seed: number): League {
    if (!restarts(l, o)) return { ...l, humans: o.humans, playoff: o.playoff, ...(l.shape && o.shape ? { shape: { ...l.shape, look: o.shape.look } } : {}) };
    const { rng: _r, results: _q, ko: _k, champion: _c, cheered: _f, side: _s, third: _t, second: _2, shape: _o, ...base } = l; void [_r, _q, _k, _c, _f, _s, _t, _2, _o];
    return newLeague({ ...base, ...o }, seed);
}
/** El cuadro de los playoffs o de la copa directa; vacío si la liga la gana la tabla. Mientras se juegan las zonas, con la tabla de hoy. */
/** Ya se jugó algo de la fase de la que salen los cruces: se puede decir quién se cruzaría hoy. */
export const settled = (l: League) => !hasTable(l) || l.ko.length > 0 || (l.shape?.then ? !!l.second && l.results.length > opening(l) : l.results.length > 0);
export function leagueBracket(l: League): Stage[] {
    const q = endOf(l), k = keys(l), size = koSize(l); if (!k.length) return [];
    const T = leagueTables(l), F = firstTables(l), rank = ranked(T, q, size), known = settled(l) && !(hasTable(l) && l.ko.length), out = stagesOf(k, q, l.ko);
    if (!known) return out;
    // Lo que ya se sabe de cada cruce: con las tablas de hoy, o los que esperan en una copa directa.
    const first = l.ko.length ? null : pairsOf(k[0], T, q, size, [], F), now = (p?: string) => (p && !/^[WLV]/.test(p) ? holder(p, T, rank, [], F) : null) ?? null;
    return out.map((s, i) => ({ ...s, games: s.games.map((g, j) => { const [h, a] = k[i]?.[j]?.split('-') ?? []; return g.h && g.a ? g : !i && first ? { ...g, h: first[j][0], a: first[j][1] } : { ...g, h: g.h ?? now(h), a: g.a ?? now(a) }; }) }));
}
/** Los otros cuadros: el tercer puesto y las copas de consuelo, con el día en que se juegan. */
export function sideBrackets(l: League): { name: string; stages: Stage[] }[] {
    const q = endOf(l), out = (q.cups ?? []).map((c, i) => ({ name: c.name, stages: stagesOf(c.keys, q, l.side?.[i] ?? [], undefined, c).map((s) => ({ ...s, day: s.day + Number(waits(c.keys)) })) })), last = leagueBracket(l).length;
    return q.third && koSize(l) > 2 ? [{ name: 'Tercer puesto', stages: [{ name: 'Tercer puesto', day: last, games: [{ h: l.third?.pairs[0][0] ?? null, a: l.third?.pairs[0][1] ?? null, from: ['Perdedor de semifinal 1', 'Perdedor de semifinal 2'], r: l.third?.results[0] ?? null }] }] }, ...out] : out;
}
/** En qué terminó un equipo, cuando ya no juega más: el título, la final, una copa de consuelo o hasta dónde llegó. Null si sigue en carrera. */
export function fate(l: League, id: string): string | null {
    if (l.champion === id) return 'Campeón';
    // Con fechas por jugar, o si más adelante le queda otro partido (la ronda que sigue, el tercer puesto, una copa de consuelo), todavía no terminó. Que juegue o no ya no depende de los otros resultados.
    // Con dos fases, el que no entró en la segunda ni juega ninguna copa ya no tiene nada por delante.
    const F = firstTables(l), rank = ranked([], NONE, 0), gone = !!l.second && !l.second.some((z) => z.ids.includes(id)) && !(shapeOf(l).cups ?? []).some((c) => c.keys.flat().flatMap((g) => g.split('-')).some((p) => /^[a-z\d]/.test(p) && holder(p, [], rank, [], F) === id));
    if (!gone && nextGame(l) && l.results.length < leagueRounds(l).flat().length) return null;
    if (!gone) for (let q = l, n = 0; n < 900; n++) { const g = nextGame(q); if (!g) break; if (g.h === id || g.a === id) return null; q = playGame(q, []); }
    for (const [i, cup] of (shapeOf(l).cups ?? []).entries()) {
        // Por la permanencia sigue el que pierde: el que pierde el último cruce es el que baja.
        if (cup.drop) { const l2 = l.side?.[i] ?? []; if (l2.some((k) => k.pairs.flat().includes(id))) return l2.length === cup.keys.length && l2.at(-1)!.results.some((r) => loserOf(r) === id) ? 'Perdiste la categoría' : 'Mantuviste la categoría'; continue; }
        const k = l.side?.[i]?.at(-1), r = k?.results.find((x) => x.h === id || x.a === id), won = r && winnerOf(r) === id;
        if (r && !/^Copa/.test(cup.name)) return `${won ? 'Ganaste' : 'Perdiste'} el partido ${cup.name.toLowerCase()}`;
        if (won && k!.pairs.length === 1) return `Ganaste la ${cup.name}`;
    }
    if (l.third?.results[0] && l.third.pairs[0].includes(id)) return winnerOf(l.third.results[0]) === id ? 'Tercer puesto' : 'Cuarto puesto';
    const K = keys(l);
    for (let i = l.ko.length - 1; i >= 0; i--) if (l.ko[i].pairs.some((p) => p.includes(id))) { const lost = l.ko[i].results.find((r) => (r.h === id || r.a === id) && winnerOf(r) !== id), n = stageName(K, i, l.ko[i].pairs.length, l.shape?.names); return lost ? (n === 'Final' ? 'Subcampeón' : ONE[n] ?? n) : null; }
    if (!hasTable(l)) return null;
    const now = leagueTables(l), on = now.some((t) => t.some((r) => r.id === id)), T = on ? now : F, area = on ? areasOf(l) : l.shape?.zones ?? [], z = T.findIndex((t) => t.some((r) => r.id === id));
    return z < 0 ? null : `${T[z].findIndex((r) => r.id === id) + 1}.º ${T.length > 1 ? `de ${area[z].name}` : 'en la tabla'}`;
}
/** Simula hasta el próximo partido de un equipo propio, o hasta el final. */
export function skipToMine(prev: League, own: Club[]): League {
    let l = prev;
    // Con 32 equipos a tres ruedas son 1.488 partidos, más los playoffs.
    for (let n = 0; n < 2000; n++) { const g = nextGame(l); if (!g || l.humans.includes(g.h) || l.humans.includes(g.a)) break; l = playGame(l, own); }
    return l;
}
