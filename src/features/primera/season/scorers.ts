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
