/*
 * Cómo cambian los sueldos de cada liga profesional con los años. Suben un poco solos y más donde se paga de más: lo que
 * ofrece un club lo piden después los otros jugadores, también en las ligas vecinas. Los patrocinadores crecen más lento
 * y les ponen un límite. Cada liga tiene un tope de lo que puede gastar un club, que se revisa cada tres temporadas y
 * sube entre un 5% y un 10%. Todo en relación con el primer año, que vale uno. Puro y determinista.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { clamp } from '../data/model.ts';

/** Sueldos, patrocinadores, tope y cuánto valían los sueldos en la última revisión. */
export type Indices = [number, number, number, number];
export type Sal = Record<string, Indices>;
type Con = { sal?: Sal } | undefined;
const UNO: Indices = [1, 1, 1, 1];
const de = (rk: Con, id: string) => rk?.sal?.[id] ?? UNO;
export const sueldoEn = (rk: Con, id: string) => de(rk, id)[0];
export const patroEn = (rk: Con, id: string) => de(rk, id)[1];
export const topeEn = (rk: Con, id: string) => de(rk, id)[2];
/** Cada cuántas temporadas se revisa el tope. */
export const CADA = 3;
/** Cuánto pueden adelantarse los sueldos a los patrocinadores. */
export const HOLGURA = 1.12;
/** El tope del primer año: cuántas veces lo que cuesta un plantel promedio de la liga. */
export const TOPE_BASE = 2.1;
/** Lo que puede gastar un club por año, en dólares. `media`: el sueldo promedio; `n`: cuántos cobran entero. */
export const topeAnual = (media: number, n: number, rk: Con, id: string) => { const v = media * n * TOPE_BASE * topeEn(rk, id), k = 10 ** (Math.floor(Math.log10(Math.max(10, v))) - 1); return Math.round(v / (k / 2)) * (k / 2); };
/** Cuánto sube en una revisión, según lo que crecieron los sueldos desde la anterior. */
export const subeTope = (crecio: number) => clamp(Math.round(5 + (crecio * 100 - 3) * 0.6), 5, 10);

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
/** Un año más. `d`: cuánto cambió la liga en el ranking este año. `mia`: la del club y cuánto pagó de más, de 0 a 1. */
export function crecenSueldos(prev: Con, ligas: { id: string; pts: number; d: number }[], seed: string, season: number, mia: { id: string; calor: number } | null): { sal: Sal; sube: Record<string, number> } {
    const sal: Sal = {}, sube: Record<string, number> = {}, casa = mia && ligas.find((l) => l.id === mia.id);
    for (const l of [...ligas].sort((a, b) => a.id.localeCompare(b.id))) {
        const [w, e, t, z] = de(prev, l.id), rng = createRng(hashSeed(`sueldos:${seed}:${l.id}`)), cerca = casa ? (l.id === casa.id ? 0.04 : Math.abs(l.pts - casa.pts) <= 10 ? 0.012 : 0) * mia!.calor : 0;
        const e2 = e * (1 + clamp(0.009 + rng.float(-0.004, 0.006) + l.d * 0.004 + (w / e - 1) * 0.05, 0, 0.025));
        const w2 = Math.max(w, Math.min(w * (1.01 + rng.float(0, 0.012) + cerca), e2 * HOLGURA, t * 1.25));
        const toca = season % CADA === 0, by = toca ? subeTope(w2 / z - 1) : 0; if (by) sube[l.id] = by;
        sal[l.id] = [r4(w2), r4(e2), r4(t * (1 + by / 100)), toca ? r4(w2) : z];
    }
    return { sal, sube };
}
/** Lo que gana o pierde una liga en el ranking por pagar mejor o peor que las demás. */
export function atrae(sal: Sal, id: string): number { const l = Object.values(sal), m = l.reduce((a, q) => a + q[0], 0) / Math.max(1, l.length); return sal[id] ? clamp((sal[id][0] / m - 1) * 2, -0.15, 0.3) : 0; }
export const soundSal = (s: unknown): boolean => s === undefined || (!!s && typeof s === 'object' && !Array.isArray(s) && Object.values(s).length < 900 && Object.values(s).every((q) => Array.isArray(q) && q.length === 4 && q.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0.5 && v <= 40)));
