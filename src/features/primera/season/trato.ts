/*
 * Negociar un precio, en el Modo carrera. Vale para los dos lados: pedir más por uno tuyo y ofrecer menos por uno de otro.
 * El otro tiene un límite que no dice. Si lo que se propone entra en el límite, acepta; si no, se acerca un poco, y cuanto
 * más lejos y más vueltas, más fácil es que se levante de la mesa. A la tercera, es su última palabra. Puro.
 */
import type { Rng } from '../../career/engine/random.ts';

/** `n`: las vueltas. `pide`: el precio de hoy. `base`: el del principio. `fin`: no se mueve más. */
export interface Trato { n: number; pide: number; base: number; fin?: true; /** Lo cerraron en lo que propusiste. */ si?: true }
export const VUELTAS = 3;
export const cinco = (v: number) => Math.max(5, Math.round(v / 5) * 5);
/** De a cuánto se mueve lo que se propone. */
export const pasoDe = (base: number) => cinco(base * 0.05);
/** Lo que se puede proponer: hasta la mitad de lo que piden, o hasta el doble de lo que ofrecen. */
export const rango = (t: Trato, lado: 'compra' | 'venta'): [number, number] => (lado === 'compra' ? [cinco(t.base * 0.5), Math.max(5, t.pide - 5)] : [t.pide + 5, cinco(t.base * 2)]);
/** Contesta a una propuesta. Null: se levantó de la mesa. */
export function responder(t: Trato, propone: number, limite: number, rng: Rng): Trato | null {
    if (t.fin) return t;
    const compra = propone < t.pide, tope = compra ? Math.min(limite, t.pide) : Math.max(limite, t.pide);
    if (propone === t.pide || (compra ? propone >= tope : propone <= tope)) return { ...t, pide: propone, fin: true, si: true };
    const lejos = Math.abs(propone - tope) / Math.max(1, t.base);
    if (rng.chance(Math.min(0.7, Math.max(0, lejos * 1.4 - 0.08) + t.n * 0.06))) return null;
    const n = t.n + 1, medio = cinco((t.pide + tope) / 2);
    return { ...t, n, pide: compra ? Math.min(t.pide, Math.max(medio, propone)) : Math.max(t.pide, Math.min(medio, propone)), ...(n >= VUELTAS ? { fin: true as const } : {}) };
}
/** Firmar por más de una temporada sale un poco más. */
export const conAnios = (precio: number, anios: number) => (anios > 1 ? cinco(precio * (1 + 0.1 * (anios - 1))) : precio);
export const sanoTrato = (t: unknown) => { const q = t as Trato; return !!q && [q.n, q.pide, q.base].every((v) => Number.isFinite(v) && v >= 0); };
