/*
 * El clima de cada jugador: cómo viene en los últimos tres partidos comparado con cómo venía antes. De cada partido queda
 * un puntaje, de 2 a 10, contra lo que hace uno de su puesto. Cuenta solo lo que se juega: de un partido simulado se sabe
 * el resultado y nada más, y un puntaje inventado ensuciaría el de verdad. Informa: no cambia lo que rinde nadie. Puro.
 */
import type { Player, Pos, Sport } from '../data/model.ts';
import type { Planilla } from '../match/core.ts';
import { aporte } from './premios.ts';

/** Lo que aporta cada puesto en un partido entero y cuánto varía de uno a otro. Medido en partidos jugados por el motor. */
const NORMAL: Record<Pos, [number, number]> = {
    PI: [2.8, 4.1], HO: [2.6, 3.4], SL: [6.2, 6.5], TL: [5.8, 6.7], MS: [3.6, 3.8], AP: [2.1, 3.1], CE: [2.1, 3.4], WI: [1.5, 2.9], FB: [1.5, 2.5],
    AR: [0.4, 1.5], DF: [3.5, 2.9], VO: [4.8, 3.6], DL: [6, 6],
};
/** Cuántos puntajes se guardan, cuántos son «los últimos» y cuántos hacen falta antes para comparar. */
export const GUARDA = 10, ULTIMOS = 3, ANTES = 2;
/** Con menos que esto en la cancha no hay con qué juzgarlo. */
const MINIMO = 0.25;

/** El puntaje de uno en un partido, con un decimal, o null si casi no jugó. `mins`: qué parte jugó. `n` y `pts`: tries (o goles) y puntos. */
export function puntaje(sport: Sport, p: Pick<Player, 'pos'>, q: Planilla, mins = 1, n = 0, pts = 0): number | null {
    if (!(mins >= MINIMO)) return null;
    const [mean, sd] = NORMAL[p.pos], part = Math.min(1, mins), v = aporte(sport, { id: '', name: '', team: '', ...q, in: 1, n, pts });
    return Math.round((6 + 4 * Math.tanh((v - mean * part) / (2.2 * sd * Math.sqrt(part)))) * 10) / 10;
}
export const anotarPuntaje = (l: number[] | undefined, v: number): number[] => [...(l ?? []), v].slice(-GUARDA);

export type Cielo = 'sol' | 'claro' | 'nubes' | 'lluvia' | 'tormenta';
export const CIELOS: Record<Cielo, string> = { sol: 'Sol pleno', claro: 'Despejado', nubes: 'Nublado', lluvia: 'Lluvia', tormenta: 'Tormenta' };
export interface Clima { cielo: Cielo; /** El promedio de los últimos, el de antes y la diferencia. */ hoy: number; antes: number; dif: number }
const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
/** Cómo viene, o null si todavía no jugó lo suficiente para comparar. */
export function climaDe(l: number[] | undefined): Clima | null {
    if (!l || l.length < ULTIMOS + ANTES) return null;
    const hoy = media(l.slice(-ULTIMOS)), antes = media(l.slice(0, -ULTIMOS)), dif = Math.round((hoy - antes) * 10) / 10;
    return { cielo: dif >= 1.3 ? 'sol' : dif >= 0.5 ? 'claro' : dif > -0.5 ? 'nubes' : dif > -1.3 ? 'lluvia' : 'tormenta', hoy, antes, dif };
}
/** Un puntaje o una diferencia, como se lee. */
export const conComa = (v: number) => v.toFixed(1).replace('.', ',');
