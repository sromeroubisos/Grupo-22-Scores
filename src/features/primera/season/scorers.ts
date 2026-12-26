/*
 * Quién anotó: las tablas de goleo de cualquier torneo. De los partidos jugados a mano queda la planilla; de los
 * simulados se reparte lo anotado entre los titulares, siempre igual para el mismo partido. No se guarda nada más. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { nameOf, slotsOf, type MatchTeam, type Sport } from '../data/model.ts';
import type { Result } from './league.ts';

/** Lo de un equipo en un partido: id, nombre, tries o goles, y puntos. */
export type Sheet = [string, string, number, number][];
export interface Mark { id: string; name: string; team: string; /** Tries, o goles en hockey. */ n: number; pts: number; /** En cuántos partidos anotó. */ in: number }
/** Cuánto anota cada puesto. */
export const SCORES: Record<string, number> = { WI: 4, FB: 2.5, CE: 2.4, TL: 1.6, HO: 1.2, DL: 6, VO: 2, DF: 0.7, AR: 0 };

/** La planilla de un partido jugado en la cancha. */
export function sheetOf(sport: Sport, scores: { team: number; kind: string; who: string; pid: string; points: number }[], side: 0 | 1): Sheet {
    const by = new Map<string, [string, string, number, number]>();
    for (const q of scores) if (q.team === side) {
        const r = by.get(q.pid) ?? [q.pid, q.who, 0, 0]; r[2] += sport === 'hockey' || q.kind.startsWith('Try') ? 1 : 0; r[3] += q.points; by.set(q.pid, r);
    }
    return [...by.values()].sort((a, b) => b[3] - a[3] || a[0].localeCompare(b[0]));
}
/** Reparte lo anotado por un equipo: los tries o goles según el puesto, y en rugby las patadas al que mejor patea. */
export function shareOut(sport: Sport, team: MatchTeam, total: number, tries: number, rng: Rng, given?: Record<string, number>): Sheet {
    const slots = slotsOf(sport, team.tactics.formation), pl = team.players, idx = slots.map((_, i) => i).filter((i) => pl[i]), got: Record<string, number> = { ...given };
    if (!given) for (let k = sport === 'rugby' ? tries : total; k > 0; k--) { const p = pl[rng.weighted(idx, (i) => SCORES[slots[i].pos] ?? 0.8)]; got[p.id] = (got[p.id] ?? 0) + 1; }
    const foot = sport === 'rugby' ? total - tries * 5 : 0, kicker = pl.slice(0, slots.length).sort((a, b) => b.sk.pie - a.sk.pie || a.id.localeCompare(b.id))[0];
    return pl.filter((p) => got[p.id] || (foot > 0 && p === kicker)).map((p) => { const n = got[p.id] ?? 0; return [p.id, nameOf(p), n, n * (sport === 'rugby' ? 5 : 1) + (foot > 0 && p === kicker ? foot : 0)]; });
}
/** Todos los que anotaron en esos partidos. `squad`: el plantel de cada equipo. */
export function scorers(sport: Sport, results: Result[], squad: (id: string) => MatchTeam, seed: number): Mark[] {
    const teams = new Map<string, MatchTeam>(), all = new Map<string, Mark>(), of = (id: string) => { let t = teams.get(id); if (!t) { t = squad(id); teams.set(id, t); } return t; };
    for (const r of results) for (const s of [0, 1] as const) {
        const id = s ? r.a : r.h, total = s ? r.as : r.hs; if (!total) continue;
        const list = r.sc?.[s] ?? shareOut(sport, of(id), total, s ? r.at : r.ht, createRng(hashSeed(`${seed}:tantos:${r.h}:${r.a}:${r.hs}-${r.as}:${s}`)));
        for (const [pid, name, n, pts] of list) { const k = `${id}|${pid}`, m = all.get(k) ?? { id: pid, name, team: id, n: 0, pts: 0, in: 0 }; m.n += n; m.pts += pts; m.in++; all.set(k, m); }
    }
    return [...all.values()];
}
/** Los primeros por puntos o por tries (goles). A igualdad, el que lo hizo en menos partidos. */
export const topBy = (l: Mark[], by: 'pts' | 'n', max = 10) => l.filter((m) => m[by] > 0).sort((a, b) => b[by] - a[by] || a.in - b.in || b.pts - a.pts || `${a.team}${a.id}`.localeCompare(`${b.team}${b.id}`)).slice(0, max);

/** Tackles y metros de los tuyos en un partido: de qué lado estaban y, de cada uno, id, tackles y metros. */
export interface Tally { s: 0 | 1; l: [string, number, number][] }
export function tallyOf(hojas: Record<string, { tackles: number; metros: number }>, r: Pick<Result, 'h'>, me: string): Tally {
    const n = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);
    return { s: r.h === me ? 0 : 1, l: Object.keys(hojas).sort().flatMap((id): Tally['l'] => { const a = n(hojas[id].tackles), b = n(hojas[id].metros); return a || b ? [[id, a, b]] : []; }) };
}
/** Lo que hace cada puesto en un partido, medido en partidos jugados por el motor: tackles y metros. */
const DOES: Record<string, [number, number]> = { PI: [1.2, 12], HO: [1.8, 18], SL: [1.6, 22], TL: [2.3, 26], MS: [1.2, 5], AP: [1.2, 12], CE: [1.1, 20], WI: [0.6, 30], FB: [0.9, 24], AR: [0, 0], DF: [0.8, 14], VO: [0.7, 28], DL: [0.3, 22] };
/** Cuántos de una cuenta que en promedio da `mean`. */
function some(rng: Rng, mean: number): number { const l = Math.exp(-mean); let k = 0, p = rng.next(); while (p > l && k < 30) { k++; p *= rng.next(); } return k; }
export interface Work { id: string; name: string; team: string; tackles: number; metros: number; in: number }
/** Los tackles y los metros de todos en esos partidos. Lo que se jugó en la cancha va como fue; lo simulado, según el puesto, cómo es cada uno y quién tuvo más la pelota. */
export function works(sport: Sport, results: Result[], squad: (id: string) => MatchTeam, seed: number): Work[] {
    const teams = new Map<string, MatchTeam>(), all = new Map<string, Work>(), of = (id: string) => { let t = teams.get(id); if (!t) { t = squad(id); teams.set(id, t); } return t; };
    for (const r of results) for (const s of [0, 1] as const) {
        const id = s ? r.a : r.h, t = of(id), add = (pid: string, name: string, a: number, b: number) => { const k = `${id}|${pid}`, m = all.get(k) ?? { id: pid, name, team: id, tackles: 0, metros: 0, in: 0 }; m.tackles += a; m.metros += b; m.in++; all.set(k, m); };
        if (r.nu?.s === s) { for (const [pid, a, b] of r.nu.l) { const p = t.players.find((q) => q.id === pid); if (p) add(pid, nameOf(p), a, b); } continue; }
        const rng = createRng(hashSeed(`${seed}:trabajo:${r.h}:${r.a}:${r.hs}-${r.as}:${s}`)), gap = Math.max(-0.35, Math.min(0.35, ((s ? r.as - r.hs : r.hs - r.as) / (sport === 'rugby' ? 40 : 8)))), mid = t.players.slice(0, slotsOf(sport, t.tactics.formation).length).reduce((v, p, _i, l) => v + (p.sk.def + p.sk.vel) / 2 / l.length, 0) || 60;
        slotsOf(sport, t.tactics.formation).forEach((q, i) => {
            const p = t.players[i], d = DOES[q.pos]; if (!p || !d) return;
            const own = (v: number) => Math.max(0.6, Math.min(1.5, (v / mid) ** 1.5));
            add(p.id, nameOf(p), some(rng, d[0] * (1 - gap) * own(p.sk.def)), Math.round(d[1] * (1 + gap) * own(p.sk.vel) * (0.4 + rng.next() * 1.2)));
        });
    }
    return [...all.values()];
}
/** Los primeros en tackles o en metros. A igualdad, el que lo hizo en menos partidos. */
export const topWork = (l: Work[], by: 'tackles' | 'metros', max = 10) => l.filter((m) => m[by] > 0).sort((a, b) => b[by] - a[by] || a.in - b.in || `${a.team}${a.id}`.localeCompare(`${b.team}${b.id}`)).slice(0, max);
