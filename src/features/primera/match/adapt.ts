/*
 * La dificultad que se acomoda: si vas perdiendo por mucho, la máquina afloja; si ganás fácil, aprieta.
 * Sale del marcador y de cómo venís jugando, nunca del azar: el mismo partido con las mismas jugadas da lo mismo.
 */
import type { Difficulty } from './core.ts';

export type Pace = 'rugby' | 'seven' | 'hockey';
/** Diferencia que todavía es partido parejo, y desde cuál ya no lo es. */
const GAP: Record<Pace, [number, number]> = { rugby: [4, 17], seven: [5, 21], hockey: [0.5, 3] };
const ORDER: Difficulty[] = ['facil', 'aficionado', 'casual', 'normal', 'dificil', 'leyenda', 'extremo'];
/** Cuánto se puede mover, en escalones de dificultad. Nunca llega a la de al lado: la que elegiste sigue mandando. De Difícil para arriba no aflojan: se ganan jugando mejor, no perdiendo. Al que le gana fácil a Leyenda también se le aprieta: la cuenta sigue de largo. */
const DOWN: Record<Difficulty, number> = { facil: 0.75, aficionado: 0.6, casual: 0.6, normal: 0.6, dificil: 0, leyenda: 0, extremo: 0 }, UP = 0.35;
const cap = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Qué parte de la ventaja de tu plantel se borra en una carrera. Un club que creció le saca diez puntos a casi todos: sin esto, Difícil se jugaba como Normal. */
const NEAR: Record<Difficulty, number> = { facil: 0, aficionado: 0, casual: 0, normal: 0, dificil: 0.65, leyenda: 0.9, extremo: 1 };
/** Cuántos puntos sube el rival de una carrera en la cancha. `mine` y `his`: lo que valen los que arrancan. Nunca pasa al tuyo, y al que ya es mejor no se lo toca. */
export const seArrima = (level: Difficulty, mine: number, his: number) => Math.max(0, mine - his) * NEAR[level];

/** Para dónde tendría que ir la máquina, de -1 (afloja del todo) a 1 (aprieta del todo). `lead` es lo que ganás; `lean`, cómo venís. */
export function goalOf(sport: Pace, lead: number, lean: number): number {
    const [from, to] = GAP[sport], far = cap((Math.abs(lead) - from) / (to - from), 0, 1);
    return cap(lean * 0.8 + Math.sign(lead) * far, -1, 1);
}
/** El valor de una tabla entre dos dificultades. Con `tilt` en 0 es el de la elegida, exacto. */
export function between(table: Record<Difficulty, number>, level: Difficulty, tilt: number): number {
    if (!tilt) return table[level];
    const x = cap(ORDER.indexOf(level) + tilt * (tilt < 0 ? DOWN[level] : UP), -0.4, ORDER.length - 1 + UP), i = Math.min(ORDER.length - 2, Math.max(0, Math.floor(x))), a = table[ORDER[i]], b = table[ORDER[i + 1]];
    return a + (b - a) * (x - i);
}
/** Cómo venís después de un partido, de -1 a 1. `lead` es por cuánto ganaste. */
export function nextLean(sport: Pace, lean: number, lead: number): number {
    const [from, to] = GAP[sport], big = cap((Math.abs(lead) - from) / (to - from), 0, 1);
    return cap(Math.round((lean * 0.85 + Math.sign(lead) * (0.12 + 0.3 * big)) * 100) / 100, -1, 1);
}
