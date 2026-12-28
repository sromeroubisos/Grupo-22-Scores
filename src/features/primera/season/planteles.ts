/*
 * Los planteles de las inferiores: treinta por división. Los prospectos y los que bajaron de Primera se guardan en la partida;
 * el resto sale de la semilla del club y de la temporada en la que nació, así que es la misma gente todos los años, un año más grande.
 * No sabe de la carrera: recibe lo que necesita. Puro y determinista.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { faceOf } from '../data/faces.ts';
import { clamp, makePlayer, ovr, POSITIONS, type Player, type Pos } from '../data/model.ts';
import { divisionsOf, lift, YOUNG, type Nursery } from './inferiores.ts';

/** Cuántos hay en cada división. */
export const POR_DIVISION = 30;
const CUPO: Partial<Record<Pos, number>> = { PI: 5, HO: 3, SL: 4, TL: 5, MS: 3, AP: 2, CE: 3, WI: 3, FB: 2, AR: 3, DF: 10, VO: 9, DL: 8 };
const EDADES: Record<string, number[]> = { m22: [20, 21, 22], m19: [18, 19], m17: [17], m16: [15, 16], s19: [17, 18, 19], s16: [15, 16] };
export interface Vivero extends Nursery { /** La semilla del club: no cambia nunca. */ sem: number; season: number; base: number; /** Los que ya se fueron de acá. */ fuera: string[] }

/** Uno del plantel. `nacio`: la temporada en la que nació, que puede ser anterior a la primera. */
function uno(v: Vivero, nacio: number, pos: Pos, i: number): Player {
    const id = `pl-${nacio}-${pos}-${i}`, rng = createRng(hashSeed(`${v.sem}:${id}`)), age = v.season - nacio, at = v.born(rng);
    // Se inventa siempre con la misma edad y el mismo nivel: así el nombre y la cara no cambian con los años.
    const p = makePlayer(rng, id, pos, 50, v.gender, 19, at), off = rng.normal(-2, 3, -8, 4), mas = rng.int(0, 5), top = v.base - 7 + v.fac + off;
    if (at && at !== 'ARG') p.from = at;
    p.age = age; lift(p, Math.round(top - (YOUNG[age] ?? 0) - Math.max(0, age - 30) * 0.8) - ovr(p));
    p.pot = Math.round(clamp(age < 27 ? top + mas : 0, ovr(p), 98));
    if (age < 19) for (let k = 0; k < 40; k++) { const q = faceOf(p.look, v.gender === 'f'); if (!q.beard && q.hair !== 4) break; p.look.f = hashSeed(`cara:${id}:${k}`); }
    return p;
}
/** Cuántos de cada puesto hacen falta para llegar a treinta. */
function faltan(v: Vivero, ya: Player[]): Map<Pos, number> {
    const P = POSITIONS[v.sport], out = new Map(P.map((q) => [q, 0])), falta = (q: Pos) => CUPO[q]! - ya.filter((p) => p.pos === q).length - out.get(q)!;
    for (let n = ya.length; n < POR_DIVISION; n++) { const q = P.slice().sort((a, b) => falta(b) - falta(a) || P.indexOf(a) - P.indexOf(b))[0]; out.set(q, out.get(q)! + 1); }
    return out;
}
/** Los que completan cada división. `ya`: los que están guardados, por división. */
export function completar(v: Vivero, ya: Record<string, Player[]>): Record<string, Player[]> {
    const fuera = new Set(v.fuera), out: Record<string, Player[]> = {}, P = POSITIONS[v.sport], n = Object.fromEntries(divisionsOf(v.sport).map((d) => [d.id, faltan(v, ya[d.id] ?? [])]));
    const junta = (ages: number[], pos: Pos, want: number, all: boolean) => {
        const l: Player[] = [];
        for (let i = 0; i < 40 && l.length < want; i++) for (const age of ages) { if (!all && l.length >= want) break; const nacio = v.season - age; if (!fuera.has(`pl-${nacio}-${pos}-${i}`)) l.push(uno(v, nacio, pos, i)); }
        return l;
    };
    for (const id of Object.keys(EDADES).filter((q) => n[q])) out[id] = P.flatMap((pos) => junta(EDADES[id], pos, n[id].get(pos)!, false));
    // Los mayores: los mejores de cada puesto van a la Intermedia y los que siguen, a la Preintermedia.
    const from = v.sport === 'rugby' ? 23 : 20, ages = Array.from({ length: 34 - from }, (_, i) => from + i); out.int = []; out.pre = [];
    for (const pos of P) {
        const a = n.int.get(pos)!, b = n.pre.get(pos)!, l = junta(ages, pos, CUPO[pos]! * 2 + 2, true).sort((x, y) => ovr(y) - ovr(x) || x.id.localeCompare(y.id));
        out.int.push(...l.slice(0, a)); out.pre.push(...l.slice(a, a + b));
    }
    return out;
}
