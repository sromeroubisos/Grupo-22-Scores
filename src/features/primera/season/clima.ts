/*
 * El clima de cada jugador: cómo viene en los últimos tres partidos comparado con cómo venía antes. De cada partido queda
 * un puntaje, de 2 a 10, contra lo que hace uno de su puesto. Cuenta solo lo que se juega: de un partido simulado se sabe
 * el resultado y nada más, y un puntaje inventado ensuciaría el de verdad. Informa: no cambia lo que rinde nadie. Puro.
 */
import type { Player, Pos, Sport } from '../data/model.ts';
import type { Planilla } from '../match/core.ts';
import { aporte } from './premios.ts';

/** Lo que aporta cada puesto en un partido entero de seis minutos y cuánto varía de uno a otro. Medido en partidos jugados por el motor. */
const NORMAL: Record<Pos, [number, number]> = {
    PI: [9, 8], HO: [8.6, 7.6], SL: [8.4, 7], TL: [10, 7.6], MS: [8.6, 4.6], AP: [9, 6.4], CE: [3, 4.4], WI: [2.4, 3.8], FB: [3, 3.4],
    AR: [0.6, 1.4], DF: [5.6, 3.4], VO: [7.2, 4.6], DL: [9.6, 7],
};
/** Lo que se espera de un partido más corto o más largo que ese. */
const largo = (seg: number) => Math.max(0.4, Math.min(3, (seg / 360) ** 0.8));
/** Cuántos puntajes se guardan, cuántos son «los últimos» y cuántos hacen falta antes para comparar. */
export const GUARDA = 10, ULTIMOS = 3, ANTES = 2;
/** Con menos que esto en la cancha no hay con qué juzgarlo. */
const MINIMO = 0.25;

/** Dos tries, o los pases de dos, ya son un buen partido aunque lo demás haya salido flojo: de ahí no baja. Con uno solo no hay piso. */
export const piso = (tantos: number, asistencias = 0, erradas = 0) => (tantos + asistencias >= 2 ? Math.min(9, 5.6 + 0.75 * (tantos + asistencias)) - 0.2 * erradas : 1);
/** El puntaje de uno en un partido, con un decimal, o null si casi no jugó. `mins`: qué parte jugó. `n` y `pts`: tries (o goles) y puntos. El pase del try vale casi como hacerlo, y la patada errada descuenta poco. */
export function puntaje(sport: Sport, p: Pick<Player, 'pos'>, q: Planilla, mins = 1, n = 0, pts = 0, /** Lo que dura el partido, en segundos. */ seg = 360): number | null {
    if (!(mins >= MINIMO)) return null;
    const [mean, sd] = NORMAL[p.pos], part = Math.min(1, mins) * largo(seg), v = aporte(sport, { id: '', name: '', team: '', asistencias: 0, palos: 0, tiros: 0, ...q, in: 1, n, pts });
    return Math.round(Math.max(piso(n, q.asistencias, (q.tiros ?? 0) - (q.palos ?? 0)), 6 + 4 * Math.tanh((v - mean * part) / (2 * sd * Math.sqrt(part)))) * 10) / 10;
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
