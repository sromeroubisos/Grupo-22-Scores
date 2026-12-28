/*
 * El día del club: cómo les fue a la Intermedia y a la Preintermedia el mismo día que jugó la Primera, y quién se destacó.
 * El resultado sale del torneo de cada división; acá solo se elige a la figura. No sabe de la carrera. Puro y determinista.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { ovr, type Player, type Sport } from '../data/model.ts';

/** Desde qué puntaje, en décimas, uno la rompió. */
export const ROMPE = 85;
/** Cuántos por año suben a Primera por haberla roto, sin gastar una ficha. */
export const LLAMADOS = 2;
export interface Figura { id: string; /** El puntaje, en décimas. */ n: number; /** Tries o goles. */ g: number; /** Es del plantel de Primera y no jugó arriba. */ sup?: 1 }
export interface Jugo { d: 'int' | 'pre'; rival: string; /** Los tantos propios y los del rival. */ r: [number, number]; fig?: Figura }

/** Quién se destacó. `kids`: los juveniles de esa división; `sup`: los del plantel que no jugaron en Primera. */
export function figuraDe(sport: Sport, seed: number, r: [number, number], tries: number, kids: Player[], sup: Player[]): Figura | undefined {
    const l = [...kids.map((p) => ({ p, k: 2.4 })), ...sup.map((p) => ({ p, k: 1 }))].sort((a, b) => a.p.id.localeCompare(b.p.id)); if (!l.length) return undefined;
    const rng = createRng(hashSeed(`figura:${seed}`)), top = Math.max(...l.map((q) => ovr(q.p))), { p } = rng.weighted(l, (q) => q.k * Math.max(1, 14 - (top - ovr(q.p)))), dif = r[0] - r[1];
    const back = ['WI', 'FB', 'CE', 'AP', 'MS', 'DE', 'EX', 'IN'].includes(p.pos), ar = p.pos === 'AR';
    let g = 0; for (let i = 0; i < tries && g < 4 && !ar; i++) if (rng.chance(back ? 0.3 : 0.16)) g++;
    const n = Math.round(74 + (dif > 0 ? 4 : dif < 0 ? -3 : 0) + g * 4 + rng.normal(0, 6, -8, 14) + (sport === 'hockey' && ar ? 2 : 0));
    return { id: p.id, n: Math.max(68, Math.min(99, n)), g, ...(sup.includes(p) ? { sup: 1 as const } : {}) };
}
export const rompio = (q: Jugo) => !!q.fig && q.fig.n >= ROMPE;
/** Si lo guardado está entero. */
export const soundJornada = (l: unknown): boolean => {
    const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 400;
    return Array.isArray(l) && l.length <= 2 && l.every((q: Jugo) => !!q && (q.d === 'int' || q.d === 'pre') && typeof q.rival === 'string' && q.rival.length < 200 && Array.isArray(q.r) && q.r.length === 2 && q.r.every(num)
        && (q.fig === undefined || (!!q.fig && typeof q.fig.id === 'string' && q.fig.id.length < 200 && num(q.fig.n) && num(q.fig.g))));
};
