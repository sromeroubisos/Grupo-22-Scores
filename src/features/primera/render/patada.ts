/*
 * La patada, medida sobre tres de verdad: a los palos, de sobrepique y de drop. Carga la pierna atrás con la rodilla bien doblada, planta la otra, la
 * destraba al llegar a la pelota y termina estirada bien arriba. El tronco se echa para atrás y para el lado de la que pisa. Funciones puras.
 *
 * Medidas tomadas de Booca All Sports, de Booca, Inc. (booca.org), licencia CC BY 4.0, adaptadas a los cuerpos del juego:
 * https://github.com/marcohildebrandmh-ops/booca-all-sports
 */
/** Segundo contra el golpe, tronco adelante y al costado, giro, cabeza, pierna que patea [muslo, rodilla], la que pisa, brazo derecho e izquierdo [adelante, afuera, codo]. */
type Tabla = number[][];
const PALOS: Tabla = [
    [-0.12, -0.05, -0.22, 0.2, 0.35, -0.4, 1.66, 0.7, 0.95, 0.74, 0.9, 0.6, 0.54, 1.15, 0.3],
    [-0.06, -0.12, -0.28, 0.1, 0.4, 0.23, 1.75, 0.55, 0.85, -0.31, 1.05, 0.5, 0.78, 1.1, 0.3],
    [-0.03, -0.14, -0.28, 0, 0.4, 0.61, 1.27, 0.48, 0.78, -0.7, 1, 0.48, 0.85, 0.95, 0.33],
    [0, -0.15, -0.27, -0.1, 0.4, 0.8, 0.8, 0.45, 0.75, -0.82, 1, 0.46, 0.87, 0.86, 0.34],
    [0.03, -0.14, -0.25, -0.18, 0.36, 0.95, 0.35, 0.45, 0.78, -0.9, 1, 0.43, 0.9, 0.72, 0.37],
    [0.06, -0.13, -0.2, -0.26, 0.3, 1.12, 0.13, 0.48, 0.85, -0.88, 1, 0.4, 0.9, 0.6, 0.41],
    [0.12, -0.08, -0.11, -0.38, 0.2, 1.39, 0.07, 0.5, 0.95, -0.5, 1.05, 0.35, 0.8, 0.44, 0.49],
    [0.2, -0.02, -0.06, -0.42, 0.1, 1.5, 0.12, 0.45, 0.95, 0.25, 1, 0.36, 0.6, 0.38, 0.56],
    [0.34, 0.08, -0.05, -0.4, 0.05, 0.91, 0.44, 0.3, 0.8, 0.45, 0.8, 0.52, 0.26, 0.41, 0.65],
    [0.5, 0.12, -0.05, -0.3, 0.05, 0.5, 0.6, 0.25, 0.7, 0.3, 0.5, 0.69, 0.05, 0.4, 0.7],
];
const MANO: Tabla = [
    [-0.24, 0.1, -0.05, 0.15, 0.3, -0.24, 1.6, 0.4, 0.9, 0.65, 0.6, 0.56, 1.2, 0.5, 0.39],
    [-0.12, -0.02, -0.09, 0.15, 0.42, 0.2, 1.95, 0.25, 0.85, -0.1, 0.85, 0.46, 1.3, 0.7, 0.3],
    [-0.06, -0.08, -0.09, 0.1, 0.42, 0.68, 1.74, 0.14, 0.75, -0.61, 0.85, 0.42, 1.3, 0.7, 0.28],
    [-0.03, -0.1, -0.08, 0.05, 0.4, 0.9, 1.21, 0.05, 0.65, -0.78, 0.8, 0.42, 1.3, 0.7, 0.28],
    [0, -0.1, -0.07, -0.02, 0.38, 1.09, 0.6, 0.05, 0.62, -0.88, 0.76, 0.42, 1.28, 0.7, 0.28],
    [0.03, -0.09, -0.06, -0.06, 0.34, 1.29, 0.12, 0.06, 0.64, -0.93, 0.75, 0.42, 1.25, 0.7, 0.28],
    [0.06, -0.08, -0.05, -0.1, 0.3, 1.47, 0.06, 0.08, 0.66, -0.96, 0.77, 0.42, 1.2, 0.65, 0.29],
    [0.12, -0.06, -0.04, -0.14, 0.22, 1.68, 0.06, 0.08, 0.7, -0.97, 0.82, 0.43, 1.1, 0.55, 0.3],
    [0.2, -0.04, -0.03, -0.16, 0.14, 1.78, 0.12, 0.06, 0.68, -0.86, 0.9, 0.46, 1, 0.4, 0.35],
    [0.34, 0.05, -0.02, -0.12, 0.06, 1.2, 0.4, -0.05, 0.5, -0.46, 0.85, 0.61, 0.7, 0.4, 0.54],
    [0.5, 0.12, 0, -0.05, 0.05, 0.6, 0.5, -0.1, 0.35, -0.05, 0.6, 0.84, 0.4, 0.45, 0.83],
];
const PIQUE: Tabla = [
    [-0.24, 0.12, -0.08, 0.3, 0.35, -0.58, 0.7, 0.6, 0.95, 0.28, 0.8, 0.35, 1.25, 0.5, 0.25],
    [-0.12, -0.02, -0.12, 0.28, 0.42, -0.44, 1.69, 0.5, 0.9, -0.42, 0.8, 0.42, 1.35, 0.6, 0.25],
    [-0.06, -0.05, -0.17, 0.2, 0.42, -0.02, 1.82, 0.42, 0.82, -0.73, 0.79, 0.42, 1.3, 0.6, 0.25],
    [-0.03, -0.06, -0.2, 0.14, 0.4, 0.4, 1.49, 0.38, 0.78, -0.92, 0.82, 0.42, 1.21, 0.6, 0.26],
    [0, -0.06, -0.23, 0.06, 0.38, 0.72, 0.77, 0.36, 0.75, -1, 0.85, 0.42, 1.14, 0.6, 0.27],
    [0.06, -0.07, -0.18, -0.06, 0.3, 1.18, 0.17, 0.42, 0.85, -1.1, 0.9, 0.39, 1.09, 0.5, 0.3],
    [0.12, -0.05, -0.13, -0.12, 0.2, 1.39, 0.12, 0.46, 0.9, -1.08, 0.95, 0.36, 1.04, 0.36, 0.33],
    [0.2, -0.01, -0.06, -0.14, 0.12, 1.55, 0.12, 0.42, 0.9, -0.95, 1, 0.35, 0.9, 0.18, 0.4],
    [0.34, 0.08, -0.02, -0.1, 0.05, 1.07, 0.43, 0.35, 0.8, -0.37, 0.9, 0.48, 0.57, 0.22, 0.54],
    [0.5, 0.12, 0, -0.05, 0.05, 0.6, 0.7, 0.3, 0.7, -0.04, 0.55, 0.69, 0.26, 0.36, 0.68],
];
export type Pie = 'palos' | 'mano' | 'drop';
const TABLAS: Record<Pie, Tabla> = { palos: PALOS, mano: MANO, drop: PIQUE };
/** Cuándo le pega, en segundos desde que el motor la largó: es solo dibujo, así se ve la carga. */
export const GOLPE = 0.12;
/** Cuánto tarda después la pelota dibujada en alcanzar a la de verdad. */
export const ALCANZA = 0.22;
type Tres = [number, number, number];
export interface Patada { lean: number; side: number; twist: number; head: number; legR: [number, number]; legL: [number, number]; armR: Tres; armL: Tres }
/** El cuerpo a los `t` segundos del golpe (antes, negativo). `alta`: 0 al ras, 1 a cargar; cuanto más alta, más sube la pierna después de pegarle. */
export function patada(t: number, alta: number, pie: Pie = 'mano'): Patada {
    const T = TABLAS[pie]; let i = 1; while (i < T.length - 1 && t > T[i][0]) i++; const a = T[i - 1], b = T[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), q = a.map((v, j) => v + (b[j] - v) * k);
    const sube = 1 - 0.3 * (1 - alta) * Math.max(0, Math.min(1, t / 0.08));
    return { lean: q[1], side: q[2], twist: q[3], head: q[4], legR: [q[5] * sube, q[6]], legL: [q[7], q[8]], armR: [q[9], q[10], q[11]], armL: [q[12], q[13], q[14]] };
}
