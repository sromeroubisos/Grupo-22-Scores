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

/** Lo que hizo cada uno en un partido, en el orden en que se guarda. Lo que se agregue va al final: lo guardado de antes trae solo los dos primeros. */
export const HECHOS = ['tackles', 'metros', 'quiebres', 'robos', 'pases', 'errados', 'perdidas', 'penales', 'asistencias', 'palos', 'tiros'] as const;
export type Hecho = (typeof HECHOS)[number];
/** Los números de un equipo en un partido: de qué lado estaba y, de cada uno, su id y lo que hizo en el orden de `HECHOS`. */
export interface Tally { s: 0 | 1; l: [string, ...number[]][] }
type Hojas = Record<string, Partial<Record<Hecho, number>>>;
const NADA = () => Object.fromEntries(HECHOS.map((k) => [k, 0])) as Record<Hecho, number>;
/** Los de un lado. Con `ids`, solo esos: la planilla del partido trae a los dos equipos juntos. */
export function tallySide(hojas: Hojas, s: 0 | 1, ids?: string[]): Tally {
    const n = (v: number | undefined) => (Number.isFinite(v) ? Math.max(0, Math.round(v!)) : 0), mine = ids && new Set(ids);
    return { s, l: Object.keys(hojas).sort().flatMap((id): Tally['l'] => {
        if (mine && !mine.has(id)) return [];
        const q = HECHOS.map((k) => n(hojas[id][k])); while (q.length > 2 && !q.at(-1)) q.pop();
        return q.some(Boolean) ? [[id, ...q]] : [];
    }) };
}
export const tallyOf = (hojas: Hojas, r: Pick<Result, 'h'>, me: string): Tally => tallySide(hojas, r.h === me ? 0 : 1);
/** Lo que hace cada puesto en un partido, medido en partidos jugados por el motor, en el orden de `HECHOS`. */
export const DOES: Record<string, number[]> = {
    PI: [1.2, 12, 0.8, 0.06, 0.5, 0.6, 0.15, 0.08], HO: [1.8, 18, 0.8, 0.07, 0.6, 0.6, 0.05, 0.07], SL: [1.6, 22, 1.4, 0.17, 0.7, 0.8, 0.2, 0.14], TL: [2.3, 26, 1.3, 0.21, 0.7, 0.9, 0.17, 0.17],
    MS: [1.2, 5, 0.25, 0.02, 11.4, 1.2, 0.07, 0.02], AP: [1.2, 12, 0.6, 0.02, 3.3, 0.7, 0.06, 0.1], CE: [1.1, 20, 0.6, 0.03, 0.7, 0.4, 0.04, 0.04], WI: [0.6, 30, 0.8, 0.02, 0.5, 0.4, 0.07, 0.06], FB: [0.9, 24, 0.5, 0.02, 1.8, 0.8, 0.1, 0.04],
    AR: [0, 0, 0, 0.5, 2.5, 0, 0.7, 0.1], DF: [0.8, 14, 0.3, 1.8, 2.7, 0, 0.7, 0.3], VO: [0.7, 28, 0.5, 1.6, 6.8, 0, 1.8, 0.2], DL: [0.3, 22, 0.5, 0.6, 6.7, 0, 1.7, 0.2],
};
/** De cada diez tries o goles, cuántos salen de un pase. */
const DAN = { rugby: 0.62, hockey: 0.55 };
/** Quién suele dar el pase del try o del gol. */
export const PASA: Record<string, number> = { AP: 5, MS: 4, CE: 3, FB: 2.5, WI: 1.5, TL: 1.2, HO: 0.6, SL: 0.5, PI: 0.4, VO: 4, DL: 3, DF: 1.2, AR: 0 };
/** Lo que pateó un equipo que hizo `t` tries y `pts` puntos con el pie: todas las conversiones que entran en esa cuenta y el resto, penales. Lo que erró sale de lo bien que patea. */
function pateo(rng: Rng, t: number, pts: number, pie: number): [number, number] {
    let c = Math.min(t, Math.floor(pts / 2)); while (c > 0 && (pts - c * 2) % 3) c--;
    const pen = Math.max(0, Math.round((pts - c * 2) / 3)); return [c + pen, Math.max(t, c) + pen + some(rng, 0.3 + (pen + 1) * Math.max(0, 0.95 - pie / 100) * 0.6)];
}
/** Cuántos de una cuenta que en promedio da `mean`. */
function some(rng: Rng, mean: number): number { const l = Math.exp(-mean); let k = 0, p = rng.next(); while (p > l && k < 30) { k++; p *= rng.next(); } return k; }
export interface Work extends Record<Hecho, number> { id: string; name: string; team: string; in: number }
/** Los números de todos en esos partidos. Lo que se jugó en la cancha va como fue; lo simulado, según el puesto, cómo es cada uno y quién tuvo más la pelota. */
export function works(sport: Sport, results: Result[], squad: (id: string) => MatchTeam, seed: number): Work[] {
    const teams = new Map<string, MatchTeam>(), all = new Map<string, Work>(), of = (id: string) => { let t = teams.get(id); if (!t) { t = squad(id); teams.set(id, t); } return t; };
    for (const r of results) for (const s of [0, 1] as const) {
        const id = s ? r.a : r.h, t = of(id), add = (pid: string, name: string, q: number[]) => {
            const k = `${id}|${pid}`, m = all.get(k) ?? { id: pid, name, team: id, ...NADA(), in: 0 };
            HECHOS.forEach((h, i) => { m[h] += q[i] ?? 0; }); m.in++; all.set(k, m);
        };
        const real = [r.nu, r.nr].find((q) => q?.s === s);
        if (real) { for (const [pid, ...q] of real.l) { const p = t.players.find((x) => x.id === pid); if (p) add(pid, nameOf(p), q); } continue; }
        const key = `${seed}:trabajo:${r.h}:${r.a}:${r.hs}-${r.as}:${s}`, rng = createRng(hashSeed(key)), more = createRng(hashSeed(`${key}:resto`)), gap = Math.max(-0.35, Math.min(0.35, ((s ? r.as - r.hs : r.hs - r.as) / (sport === 'rugby' ? 40 : 8)))), mid = t.players.slice(0, slotsOf(sport, t.tactics.formation).length).reduce((v, p, _i, l) => v + (p.sk.def + p.sk.vel) / 2 / l.length, 0) || 60;
        // Las asistencias y las patadas salen de otra cuenta más, por lo mismo.
        const slots = slotsOf(sport, t.tactics.formation), van = slots.map((_, i) => i).filter((i) => t.players[i]), aux = createRng(hashSeed(`${key}:pases`)), dio: Record<string, number> = {}, total = s ? r.as : r.hs, tries = sport === 'rugby' ? (s ? r.at : r.ht) : total;
        for (let k = 0; k < tries && van.length; k++) if (aux.chance(DAN[sport])) { const p = t.players[aux.weighted(van, (i) => PASA[slots[i].pos] ?? 1)]; dio[p.id] = (dio[p.id] ?? 0) + 1; }
        const foot = sport === 'rugby' ? van.map((i) => t.players[i]).sort((a, b) => b.sk.pie - a.sk.pie || a.id.localeCompare(b.id))[0] : null, [palos, tiros] = foot ? pateo(aux, tries, total - tries * 5, foot.sk.pie) : [0, 0];
        slots.forEach((q, i) => {
            const p = t.players[i], d = DOES[q.pos]; if (!p || !d) return;
            const own = (v: number) => Math.max(0.6, Math.min(1.5, (v / mid) ** 1.5)), go = 1 + gap, stop = 1 - gap;
            const tackles = some(rng, d[0] * stop * own(p.sk.def)), metros = Math.round(d[1] * go * own(p.sk.vel) * (0.4 + rng.next() * 1.2));
            // El resto sale de otra cuenta: los tackles y los metros de una temporada empezada no cambian.
            add(p.id, nameOf(p), [tackles, metros, some(more, d[2] * go * own(p.sk.vel)), some(more, d[3] * own(p.sk.def)), some(more, d[4] * go * own(p.sk.man)), some(more, (d[5] * stop) / own(p.sk.def)), some(more, d[6] / own(p.sk.man)), some(more, d[7] * stop), dio[p.id] ?? 0, p === foot ? palos : 0, p === foot ? tiros : 0]);
        });
    }
    return [...all.values()];
}
/** Los primeros en lo que se pida. A igualdad, el que lo hizo en menos partidos. */
export const topWork = (l: Work[], by: Hecho, max = 10) => l.filter((m) => m[by] > 0).sort((a, b) => b[by] - a[by] || a.in - b.in || `${a.team}${a.id}`.localeCompare(`${b.team}${b.id}`)).slice(0, max);
/** Todo junto, un renglón por jugador: lo que anotó y lo que hizo. */
export interface Linea extends Work { n: number; pts: number }
export type Columna = Hecho | 'n' | 'pts' | 'in';
export function lineas(marks: Mark[], done: Work[]): Linea[] {
    const all = new Map(done.map((q): [string, Linea] => [`${q.team}|${q.id}`, { ...q, n: 0, pts: 0 }]));
    for (const q of marks) { const k = `${q.team}|${q.id}`, m = all.get(k); all.set(k, m ? { ...m, n: q.n, pts: q.pts } : { id: q.id, name: q.name, team: q.team, ...NADA(), in: q.in, n: q.n, pts: q.pts }); }
    return [...all.values()];
}
/** Con `todos`, también los que no hicieron nada de eso: para mirar un plantel entero. */
export const ordenar = (l: Linea[], by: Columna, max = 40, todos = false) => l.filter((q) => todos || q[by] > 0).sort((a, b) => b[by] - a[by] || a.in - b.in || b.pts - a.pts || `${a.team}${a.id}`.localeCompare(`${b.team}${b.id}`)).slice(0, max);
