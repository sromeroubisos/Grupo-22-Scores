/*
 * Lo que comparten la temporada del club y las ligas propias: fixture, tabla y resultados de los partidos que
 * no se juegan. Puro y determinista: el azar entra por parámetro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { clamp, type Sport } from '../data/model.ts';
import type { Sheet, Tally } from './scorers.ts';

/** Un partido. `ht` y `at` son los tries (rugby), para el bonus. `w` es quién pasa si fue mata-mata. */
export interface Result { h: string; a: string; hs: number; as: number; ht: number; at: number; w?: 0 | 1; /** Quién anotó, de cada lado. Solo de los partidos propios. */ sc?: [Sheet | null, Sheet | null]; /** Los números de cada uno, si se jugó en la cancha. */ nu?: Tally; /** Los del otro equipo. */ nr?: Tally }
export interface Row { id: string; pj: number; g: number; e: number; p: number; pf: number; pc: number; bonus: number; pts: number; /** Los puntos que le descontaron, ya restados. */ menos?: number; form: ('G' | 'E' | 'P')[] }

/** Todos contra todos por el método del círculo. Con número impar, alguien queda libre. */
export function fixture(ids: string[], double: boolean): [string, string][][] {
    const l = ids.length % 2 ? [...ids, ''] : ids.slice();
    const n = l.length, out: [string, string][][] = [];
    for (let r = 0; r < n - 1; r++) {
        const round: [string, string][] = [];
        for (let i = 0; i < n / 2; i++) {
            const a = l[i], b = l[n - 1 - i];
            if (!a || !b) continue;
            round.push((i === 0 ? r % 2 : i % 2) ? [b, a] : [a, b]);
        }
        out.push(round);
        l.splice(1, 0, l.pop()!);
    }
    return double ? [...out, ...out.map((r) => r.map(([a, b]) => [b, a] as [string, string]))] : out;
}

/** Una rueda y después otra entre los `top` primeros, con la localía al revés. La segunda recién se conoce cuando termina la primera. */
export function splitRounds(sport: Sport, ids: string[], results: Result[], top: number, gap = false, menos?: Rule['menos']): [string, string][][] {
    const base = fixture(ids, false), n = base.flat().length, blank = top - 1 + (top % 2);
    if (results.length < n) return [...base, ...Array.from({ length: blank }, () => [])];
    const at = new Set(base.flat().map(([h, a]) => `${h}|${a}`)), l = table(sport, ids, results.slice(0, n), false, gap, { menos }).slice(0, top).map((r) => r.id);
    return [...base, ...fixture(l, false).map((d) => d.map(([h, a]): [string, string] => (at.has(`${h}|${a}`) ? [a, h] : [h, a])))];
}

/** Cómo se suman los puntos cuando no es como hoy. `pts`: por ganar, empatar y perder. `plain`: sin bonus. */
export interface Rule { /** Puntos que se le descuentan a cada uno. */ menos?: Record<string, number>; pts?: [number, number, number]; plain?: boolean; /** Solo el defensivo, o el ofensivo por hacer tres tries más que el rival. */ bonus?: 'defensivo' | 'tres' }
/** `duel`: entre dos empatados en puntos manda el partido que jugaron. `gap`: el bonus ofensivo es para el que gana por tres tries o más. */
export function table(sport: Sport, ids: string[], results: Result[], duel = false, gap = false, rule: Rule = {}): Row[] {
    const rows = new Map<string, Row>(ids.map((id) => [id, { id, pj: 0, g: 0, e: 0, p: 0, pf: 0, pc: 0, bonus: 0, pts: 0, form: [] }]));
    const [W, D, L] = rule.pts ?? (sport === 'rugby' ? [4, 2, 0] : [3, 1, 0]);
    for (const r of results) {
        for (const [me, pf, pc, tries, theirs] of [[r.h, r.hs, r.as, r.ht, r.at], [r.a, r.as, r.hs, r.at, r.ht]] as [string, number, number, number, number][]) {
            const q = rows.get(me);
            if (!q) continue;
            q.pj++; q.pf += pf; q.pc += pc;
            if (pf > pc) { q.g++; q.pts += W; q.form.push('G'); } else if (pf === pc) { q.e++; q.pts += D; q.form.push('E'); } else { q.p++; q.pts += L; q.form.push('P'); }
            if (sport === 'rugby' && !rule.plain) { const b = (rule.bonus !== 'defensivo' && (gap || rule.bonus === 'tres' ? pf > pc && tries - theirs >= 3 : tries >= 4) ? 1 : 0) + (pf < pc && pc - pf <= 7 ? 1 : 0); q.bonus += b; q.pts += b; }
        }
    }
    for (const q of rows.values()) { const n = rule.menos?.[q.id]; if (n) { q.menos = n; q.pts -= n; } }
    const out = [...rows.values()].sort((a, b) => b.pts - a.pts || b.g - a.g || (b.pf - b.pc) - (a.pf - a.pc) || b.pf - a.pf || a.id.localeCompare(b.id));
    if (duel) for (let i = 0; i + 1 < out.length; i++) {
        const [a, b] = [out[i], out[i + 1]];
        if (a.pts !== b.pts || out[i - 1]?.pts === a.pts || out[i + 2]?.pts === a.pts) continue;
        const l = results.filter((r) => (r.h === a.id && r.a === b.id) || (r.h === b.id && r.a === a.id)), by = l.reduce((v, r) => v + Math.sign(r.hs - r.as) * (r.h === a.id ? 1 : -1), 0);
        if (by < 0) { out[i] = b; out[i + 1] = a; }
    }
    return out;
}

function poisson(rng: Rng, mean: number): number {
    const l = Math.exp(-mean);
    let k = 0, p = rng.next();
    while (p > l && k < 30) { k++; p *= rng.next(); }
    return k;
}
/** Tries que el ritmo del partido le suma a cada lado, en rugby: parejos, unos 19 puntos y entre dos y tres tries por equipo, como en la cancha. */
const PACE = 0.85;
/** Resultado por diferencia de nivel, calibrado con los partidos simulados de verdad (scripts/primera/medir.ts). `worth`: cuánto vale el try. */
/** Un partido de seven: más tries, sin patadas a los palos y con poco tiempo para dar vuelta una diferencia. */
export function quick7(h: string, a: string, lh: number, la: number, rng: Rng, knockout = false, worth = 5): Result {
    const d = clamp(lh - la + 0.5, -30, 30), side = (s: number) => { const t = poisson(rng, 2.7 * Math.exp(s * 0.05)); let v = t * worth; for (let i = 0; i < t; i++) if (rng.chance(0.58)) v += 2; return { v, t }; }, x = side(d), y = side(-d);
    return { h, a, hs: x.v, as: y.v, ht: x.t, at: y.t, ...(knockout ? { w: (x.v > y.v ? 0 : x.v < y.v ? 1 : rng.chance(0.5 + d * 0.01) ? 0 : 1) as 0 | 1 } : {}) };
}
export function quick(sport: Sport, h: string, a: string, lh: number, la: number, rng: Rng, knockout = false, worth = 5): Result {
    const d = clamp(lh - la + 1.5, -30, 30);
    const side = (s: number) => {
        if (sport === 'hockey') return { v: poisson(rng, 2.3 * Math.exp(s * 0.036)), t: 0 };
        const t = poisson(rng, 1.7 * Math.exp(s * 0.055));
        let v = t * worth + poisson(rng, 0.9 * Math.exp(s * 0.025)) * 3;
        for (let i = 0; i < t; i++) if (rng.chance(0.74)) v += 2;
        return { v, t };
    };
    const x = side(d), y = side(-d);
    const r: Result = { h, a, hs: x.v, as: y.v, ht: x.t, at: y.t };
    if (knockout) r.w = x.v > y.v ? 0 : x.v < y.v ? 1 : rng.chance(0.5 + d * 0.01) ? 0 : 1;
    if (sport === 'rugby') {
        // Un partido suelto es suelto para los dos: no cambia quién gana ni por cuánto. Sale de otra cuenta, para no mover la suerte del resto de la temporada.
        const own = createRng(hashSeed(`${h}:${a}:${rng.state}`)), more = poisson(own, PACE);
        for (let i = 0; i < more; i++) { const v = own.chance(0.74) ? worth + 2 : worth; r.hs += v; r.as += v; }
        r.ht += more; r.at += more;
    }
    return r;
}
export const winnerOf = (r: Result) => (r.w === 1 || (r.w === undefined && r.as > r.hs) ? r.a : r.h);

/** Cuadro de eliminación: 1 contra el último, 2 contra el anteúltimo, y así. */
export function seeded(ids: string[]): [string, string][] {
    let order = [0];
    while (order.length < ids.length) { const n = order.length * 2; order = order.flatMap((s) => [s, n - 1 - s]); }
    const out: [string, string][] = [];
    for (let i = 0; i < order.length; i += 2) out.push([ids[order[i]], ids[order[i + 1]]]);
    return out;
}
export const roundName = (teams: number) => ({ 2: 'Final', 4: 'Semifinal', 8: 'Cuartos de final', 16: 'Octavos de final', 32: 'Primera ronda' } as Record<number, string>)[teams] ?? `Ronda de ${teams}`;
