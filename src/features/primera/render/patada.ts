/*
 * La patada, sacada de una de verdad cuadro por cuadro: carga la pierna atrás con la rodilla bien doblada, planta la otra, la destraba al llegar a la
 * pelota y sigue de largo. El brazo de enfrente sale para adelante y el otro para atrás. Funciones puras.
 */
/** Segundo contra el golpe, tronco, giro, cabeza, pierna que patea [muslo, rodilla], la que pisa, brazo derecho e izquierdo [adelante, afuera, codo]. */
const PATADA = [
    [-0.24, 0.38, 0.1, 0.3, -0.5, 0.85, 0.6, 0.75, 0.9, 0.1, 0.8, 0.95, 0.1, 0.75],
    [-0.12, 0.32, 0.28, 0.4, -0.38, 1.5, 0.4, 0.55, 0.45, 0.35, 0.7, 0.95, 0.3, 0.5],
    [-0.06, 0.26, 0.12, 0.45, 0.25, 1.85, 0.12, 0.6, -0.2, 0.5, 0.55, 1.15, 0.55, 0.3],
    [-0.02, 0.2, -0.15, 0.42, 0.72, 1.3, -0.08, 0.6, -0.6, 0.55, 0.45, 1.3, 0.62, 0.22],
    [0, 0.18, -0.25, 0.38, 0.9, 0.7, -0.16, 0.56, -0.72, 0.55, 0.42, 1.34, 0.62, 0.2],
    [0.05, 0.12, -0.4, 0.3, 1.02, 0.28, -0.26, 0.5, -0.85, 0.55, 0.45, 1.38, 0.55, 0.22],
    [0.12, 0.16, -0.42, 0.2, 0.92, 0.4, -0.26, 0.55, -0.8, 0.5, 0.55, 1.2, 0.5, 0.35],
    [0.22, 0.3, -0.25, 0.08, 0.7, 0.85, -0.12, 0.75, -0.5, 0.4, 0.8, 0.85, 0.35, 0.65],
    [0.34, 0.32, -0.08, 0.05, 0.42, 0.9, 0.05, 0.6, -0.15, 0.25, 1, 0.5, 0.22, 0.95],
    [0.5, 0.2, 0, 0.05, 0.12, 0.45, 0.05, 0.35, 0.15, 0.18, 0.9, 0.3, 0.18, 0.9],
];
/** Cuándo le pega, en segundos desde que el motor la largó: es solo dibujo, así se ve la carga. */
export const GOLPE = 0.12;
/** Cuánto tarda después la pelota dibujada en alcanzar a la de verdad. */
export const ALCANZA = 0.22;
type Tres = [number, number, number];
export interface Patada { lean: number; twist: number; head: number; legR: [number, number]; legL: [number, number]; armR: Tres; armL: Tres }
/** El cuerpo a los `t` segundos del golpe (antes, negativo). `alta`: 0 al ras, 1 a cargar; cuanto más alta, más sube la pierna. */
export function patada(t: number, alta: number): Patada {
    let i = 1; while (i < PATADA.length - 1 && t > PATADA[i][0]) i++; const a = PATADA[i - 1], b = PATADA[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), q = a.map((v, j) => v + (b[j] - v) * k);
    const up = alta * Math.max(0, 1 - Math.abs(t - 0.12) / 0.13);
    return { lean: q[1] - 0.26 * up, twist: q[2], head: q[3], legR: [q[4] + 0.6 * up, q[5] - 0.2 * up], legL: [q[6], q[7] - 0.2 * up], armR: [q[8], q[9], q[10]], armL: [q[11], q[12], q[13]] };
}
