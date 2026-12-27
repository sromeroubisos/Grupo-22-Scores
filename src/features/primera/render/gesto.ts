/*
 * El pase, tomado de cómo pasa un jugador en carrera: carga la pelota a la cadera de atrás, los hombros quedan mirando para ese lado y recién salen
 * cuando los brazos ya cruzaron; termina con las manos apuntando al compañero. Solo el movimiento: tronco y manos cada 0,04 segundos. Funciones puras.
 */
/** Pase a la derecha: [tronco adelante, tronco al costado, giro de hombros, mano derecha x y z, mano izquierda x y z]. Las manos, desde el medio de los hombros y en largos de brazo. */
const PASE: readonly number[][] = [
    [0.08, -0.1, -0.42, 0.23, -0.67, 0.06, 0.5, -0.6, -0.45],
    [0.14, -0.1, -0.46, 0.15, -0.73, -0.14, 0.48, -0.56, -0.62],
    [0.21, -0.08, -0.47, 0.06, -0.78, -0.28, 0.41, -0.54, -0.75],
    [0.27, -0.05, -0.47, 0.03, -0.8, -0.35, 0.35, -0.55, -0.81],
    [0.29, 0.01, -0.48, 0.07, -0.84, -0.31, 0.34, -0.57, -0.72],
    [0.25, 0.07, -0.49, 0.18, -0.88, -0.1, 0.37, -0.57, -0.48],
    [0.2, 0.12, -0.36, 0.3, -0.84, 0.28, 0.5, -0.56, -0.18],
    // De acá en más, estirado a mano: la grabación suavizada dejaba los brazos cortos.
    [0.17, 0.15, -0.05, 0.38, -0.7, 0.7, 0.62, -0.52, 0.08],
    [0.14, 0.15, 0.25, 0.42, -0.58, 0.88, 0.7, -0.48, 0.28],
    [0.11, 0.13, 0.48, 0.43, -0.52, 0.92, 0.7, -0.46, 0.35],
    [0.09, 0.1, 0.55, 0.42, -0.52, 0.9, 0.68, -0.48, 0.34],
];
/** En qué renglón larga la pelota, y para dónde salió ese pase. */
const SALE = 6, RUMBO = 0.72;
/** Cuánto se la queda en las manos después de que el motor la largó: es solo dibujo, así se ve la carga. En el pase corto, menos. */
export const demora = (fly: number) => Math.min(0.16, Math.max(0, fly) * 0.4);
/** Cuánto tarda la pelota dibujada en alcanzar a la de verdad. Siempre llega antes que el pase. */
export const alcanza = (fly: number) => Math.min(0.18, Math.max(0, fly) * 0.45);
export interface Gesto { lean: number; side: number; turn: number; r: [number, number, number]; l: [number, number, number] }
/** El gesto a los `at` segundos para un pase que sale hacia `aim` (positivo, la derecha). `late` es la demora de ese pase. */
export function pase(at: number, aim: number, late: number): Gesto {
    const u = Math.max(0, Math.min(PASE.length - 1, at < late ? 2 + (at / late) * (SALE - 2) : SALE + (at - late) * 25)), n = Math.min(PASE.length - 2, Math.floor(u)), k = u - n, q = PASE[n].map((v, i) => v + (PASE[n + 1][i] - v) * k);
    // Hacia dónde se tira cambia: el final del gesto gira hasta ahí, sin que las manos pasen para atrás del cuerpo.
    const s = aim < 0 ? -1 : 1, w = Math.max(0, Math.min(1, (u - 4) / 4)), more = Math.max(-0.9, Math.min(1.25, Math.abs(aim) - RUMBO)) * w, c = Math.cos(more), d = Math.sin(more), hand = (x: number, y: number, z: number): [number, number, number] => [x * c - z * d, y, (x * d + z * c) * s];
    const a = hand(q[3], q[4], q[5]), b = hand(q[6], q[7], q[8]);
    return { lean: q[0], side: q[1] * s, turn: (q[2] + more * 0.6) * s, r: s > 0 ? a : b, l: s > 0 ? b : a };
}
