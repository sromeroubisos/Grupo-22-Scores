/*
 * Ligas propias: elegís los equipos (reales o armados por vos), cuáles manejás, si es a una o dos ruedas y
 * cuántos van a los playoffs. Con cero ruedas es una copa de eliminación directa.
 */
import { bracketOf, emptyBracket, type Stage } from './bracket.ts';
import { rngFromState, hashSeed } from '../../career/engine/random.ts';
import { findClub, teamLevel, type Club, type Gender, type Sport } from '../data/model.ts';
import { duel } from '../data/scale.ts';
import type { Difficulty } from '../match/core.ts';
import { fixture, quick, roundName, seeded, table, winnerOf, type Result, type Row } from './league.ts';

export interface League {
    id: string; name: string; sport: Sport; gender: Gender; teams: string[];
    /** Los que se juegan a mano; el resto se resuelve solo. */
    humans: string[];
    /** 0: copa directa. 1 o 2 ruedas. */
    legs: 0 | 1 | 2; playoff: 0 | 2 | 4 | 8;
    difficulty: Difficulty; seconds: number; rng: number;
    results: Result[]; ko: { pairs: [string, string][]; results: Result[] }[]; champion: string | null;
    /** Ya se festejó el título. */ cheered?: boolean;
}
export const LEAGUE_MIN = 4, LEAGUE_MAX = 16;

export function newLeague(o: Omit<League, 'rng' | 'results' | 'ko' | 'champion'>, seed: number): League {
    const l: League = { ...o, rng: hashSeed(`${seed}:${o.id}`), results: [], ko: [], champion: null };
    if (!l.legs) l.ko = [{ pairs: seeded(l.teams), results: [] }];
    return l;
}
/** Por qué no se puede crear todavía, o null. */
export function problem(o: { name: string; teams: string[]; legs: number; playoff: number }): string | null {
    const miss = LEAGUE_MIN - o.teams.length;
    if (!o.name.trim()) return 'Ponele un nombre a la liga';
    if (miss > 0) return `Elegí ${miss} ${miss === 1 ? 'equipo' : 'equipos'} más`;
    if (!o.legs && ![4, 8, 16].includes(o.teams.length)) return 'Una copa necesita 4, 8 o 16 equipos';
    if (o.legs && o.playoff > o.teams.length) return 'Hay menos equipos que lugares en los playoffs';
    return null;
}
export const leagueRounds = (l: League) => (l.legs ? fixture(l.teams, l.legs === 2) : []);
export const leagueTable = (l: League): Row[] => table(l.sport, l.teams, l.results);
export interface Game { h: string; a: string; label: string; knockout: boolean }
export function nextGame(l: League): Game | null {
    if (l.champion) return null;
    const R = leagueRounds(l), flat = R.flat();
    if (l.results.length < flat.length) {
        let n = l.results.length, r = 0; while (n >= R[r].length) n -= R[r++].length;
        const [h, a] = flat[l.results.length];
        return { h, a, label: `Fecha ${r + 1} de ${R.length}`, knockout: false };
    }
    const k = l.ko[l.ko.length - 1];
    if (!k) return null;
    const [h, a] = k.pairs[k.results.length];
    return { h, a, label: roundName(k.pairs.length * 2), knockout: true };
}
const lvl = (l: League, id: string, own: Club[]) => {
    const c = findClub(l.sport, id, own);
    return !c ? 50 : c.squad ? teamLevel(l.sport, c.squad, c.tactics?.formation ?? (l.sport === 'rugby' ? 'xv' : '433')) : c.level;
};

/** Anota el resultado del próximo partido (o lo simula) y arma lo que siga. */
export function playGame(prev: League, own: Club[], result?: Result): League {
    const g = nextGame(prev);
    if (!g) return prev;
    const l: League = JSON.parse(JSON.stringify(prev)), rng = rngFromState(l.rng), k = l.ko[l.ko.length - 1];
    const r = result ?? quick(l.sport, g.h, g.a, ...duel(l.sport, g.h, g.a, lvl(l, g.h, own), lvl(l, g.a, own)), rng, g.knockout);
    l.rng = rng.state;
    if (g.knockout) {
        k.results.push(r);
        if (k.results.length < k.pairs.length) return l;
        const w = k.results.map(winnerOf);
        if (w.length === 1) { l.champion = w[0]; return l; }
        const pairs: [string, string][] = [];
        for (let i = 0; i < w.length; i += 2) pairs.push([w[i], w[i + 1]]);
        l.ko.push({ pairs, results: [] });
        return l;
    }
    l.results.push(r);
    if (l.results.length === leagueRounds(l).flat().length) {
        const order = leagueTable(l).map((q) => q.id);
        if (l.playoff) l.ko.push({ pairs: seeded(order.slice(0, l.playoff)), results: [] }); else l.champion = order[0];
    }
    return l;
}
/** El cuadro de los playoffs o de la copa directa; vacío si la liga la gana la tabla. */
export function leagueBracket(l: League): Stage[] {
    const ko = l.ko.map((q) => q.results); if (!l.legs) return bracketOf(l.teams, ko);
    return !l.playoff ? [] : l.results.length ? bracketOf(leagueTable(l).slice(0, l.playoff).map((r) => r.id), ko) : emptyBracket(l.playoff);
}
/** Simula hasta el próximo partido de un equipo propio, o hasta el final. */
export function skipToMine(prev: League, own: Club[]): League {
    let l = prev;
    for (let n = 0; n < 600; n++) { const g = nextGame(l); if (!g || l.humans.includes(g.h) || l.humans.includes(g.a)) break; l = playGame(l, own); }
    return l;
}
