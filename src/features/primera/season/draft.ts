/*
 * El draft del final de temporada, en el Super Rugby Américas y la MLR: las franquicias eligen por turno entre los
 * mejores jóvenes de los clubes, y arranca la que salió última. Es una opción: en la realidad no existe en el
 * Super Rugby Américas. Son tres vueltas. Puro.
 */
import { createRng, type Rng } from '../../career/engine/random.ts';
import { makePlayer, ovr, type Player } from '../data/model.ts';
import { at, fullName, poolOf, turnPro, ZONES } from './plantel.ts';

export interface Rookie { p: Player; club: string | null; /** Quién lo eligió. */ by?: string }
/** El de un año. `at`: cuántos turnos pasaron. */
export interface Draft { order: string[]; pool: Rookie[]; at: number; /** Los turnos que se dejaron pasar o en que no quedaba nadie. */ log: (string | null)[] }
export const DRAFT_ROUNDS = 3;
export const DRAFT_LEAGUES = ['sra', 'us-mlr'];
/** Lo que vale para elegir: lo que juega hoy y lo que le falta por crecer. */
export const worthOf = (p: Player) => ovr(p) + (p.pot - ovr(p)) * 0.45;
const best = (a: Rookie, b: Rookie) => worthOf(b.p) - worthOf(a.p) || a.p.id.localeCompare(b.p.id);

/** Quiénes se presentan ese año. `year`: qué temporada es, desde 1. `gone`: los nombres que ya no están. */
export function classOf(rng: Rng, league: string, year: number, teams: number, gone: Set<string>): Rookie[] {
    const mlr = league === 'us-mlr', size = teams * DRAFT_ROUNDS + 8, out: Rookie[] = [], used = new Set(gone), older = year - 1;
    // Los que juegan en los clubes, con los años que pasaron: el que ya es grande no se presenta.
    const zones = ZONES.filter((z) => (mlr ? !z.leagues.length : z.leagues.length > 0));
    if (!mlr) for (const z of zones) for (const q of poolOf(z.id, [], false).filter((x) => x.p.age + older <= 24).slice(0, 14)) {
        const p = turnPro(q.p), now = ovr(p) + Math.min(older, 3) * 1.2;
        out.push({ p: { ...at(p, now, Math.max(p.pot, now + 6)), age: p.age + older }, club: q.club });
    }
    // Y los que recién terminan sus juveniles, o la universidad: cambian todos los años.
    for (let i = 0; i < size; i++) {
        const z = rng.weighted(zones, (q) => (q.land === 'ARG' ? 2 : q.land === 'USA' ? 4 : q.leagues.length > 1 || ['URU', 'CHI'].includes(q.land) ? 1.4 : 0.8));
        const clubs = poolOf(z.id, [], false).slice(0, 90), from = clubs.length ? rng.pick(clubs) : null, pos = rng.pick(['PI', 'PI', 'HO', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'CE', 'CE', 'WI', 'WI', 'FB'] as const);
        const p = makePlayer(rng, `draft-${year}-${i}`, pos, (mlr ? 61 : 65) + rng.normal(0, 3, -6, 8), 'm', rng.int(19, 22), z.land);
        out.push({ p: { ...p, pot: Math.max(p.pot, Math.min(94, ovr(p) + rng.int(6, 20))), ...(z.land === 'ARG' ? {} : { from: z.land }) }, club: from?.club ?? null });
    }
    // Los mejores, sin que un puesto se coma la lista.
    const by: Record<string, number> = {}, top = Math.ceil(size / 6), list: Rookie[] = [];
    for (const q of out.sort(best)) {
        if (used.has(fullName(q.p)) || (by[q.p.pos] ?? 0) >= top || list.length >= size) continue;
        used.add(fullName(q.p)); by[q.p.pos] = (by[q.p.pos] ?? 0) + 1; list.push({ ...q, p: { ...q.p, id: `dr${year}-${list.length}`, energy: 100, inj: 0, pj: 0, goals: 0 } });
    }
    return list;
}
/** `table`: del campeón al último. Elige primero el último. */
export const openDraft = (seed: number, league: string, year: number, table: string[], gone: Set<string>): Draft => ({ order: table.slice().reverse(), pool: classOf(createRng(seed), league, year, table.length, gone), at: 0, log: [] });
export const draftTurns = (d: Draft) => d.order.length * DRAFT_ROUNDS;
export const draftOver = (d: Draft) => d.at >= draftTurns(d);
/** De quién es el turno. */
export const onClock = (d: Draft): string | null => (draftOver(d) ? null : d.order[d.at % d.order.length]);
export const left = (d: Draft) => d.pool.filter((q) => !q.by);
export function take(d: Draft, id: string | null): Draft {
    const who = onClock(d); if (!who) return d;
    return { ...d, at: d.at + 1, log: [...d.log, id], pool: d.pool.map((q) => (q.p.id === id && !q.by ? { ...q, by: who } : q)) };
}
/** Juegan los demás hasta tu turno, o hasta el final si ya no te toca. */
export function runDraft(d: Draft, me: string, seed: number): Draft {
    for (let who = onClock(d); who && who !== me; who = onClock(d)) {
        const rng = createRng((seed + d.at * 7919) >>> 0), l = left(d).sort(best).slice(0, 4);
        d = take(d, l.length ? rng.weighted(l, (q) => 1 / (l.indexOf(q) + 1.4)).p.id : null);
    }
    return d;
}
/** Cuánto mejora un equipo con lo que eligió. */
export const boost = (d: Draft, team: string) => d.log.reduce((v, id, i) => (id && d.order[i % d.order.length] === team ? v + [0.7, 0.4, 0.2][Math.floor(i / d.order.length)] : v), 0);
/** El que más le conviene al plantel: el mejor, un poco más si en ese puesto hay poca gente. */
export function advise(d: Draft, squad: Player[]): Rookie | undefined {
    const thin = (q: Rookie) => { const l = squad.filter((p) => p.pos === q.p.pos), top = Math.max(0, ...l.map(ovr)); return Math.max(-4, Math.min(5, (ovr(q.p) - top) * 0.3)) + (l.length < 3 ? 1.5 : 0); };
    return left(d).sort((a, b) => worthOf(b.p) + thin(b) - worthOf(a.p) - thin(a) || a.p.id.localeCompare(b.p.id))[0];
}
