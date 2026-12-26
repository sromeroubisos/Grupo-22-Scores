/*
 * El quite del hockey: palo contra bocha, nunca cuerpo contra cuerpo. Según de dónde viene la rival y de qué lado queda la bocha sale un gesto u otro,
 * y cada uno tiene lo suyo: qué tan fácil es, cuánto arriesga y para dónde manda la bocha. Funciones puras: el sorteo lo hace el partido.
 */
import { clamp } from '../data/model.ts';

/** bloqueo: palo acostado en el piso, de frente · jab: toque corto adelantado, con una mano · reves: del lado del revés · costado: acompaña la carrera y le mete el palo. */
export type Touch = 'bloqueo' | 'jab' | 'reves' | 'costado';
/** El número con el que viaja al dibujo (`how` en la pose de quite; 0 es dominar una bocha). */
export const TOUCH: Record<Touch, number> = { bloqueo: 1, jab: 2, reves: 3, costado: 4 };
export interface Stick { x: number; z: number; vx: number; vz: number; dir: number }
export interface Tackle {
    kind: Touch;
    /** De qué lado del cuerpo queda la bocha: 1 el derecho, -1 el del revés. */
    side: 1 | -1;
    /** Lo que suma o resta a la chance de sacarla. */
    edge: number;
    /** Si la saca: la chance de quedársela, y si no, para dónde sale. */
    keep: number; vx: number; vz: number;
    /** Si no la saca: la chance de tocar palo o cuerpo, y cuánto queda pasada. */
    foul: number; lock: number;
    /** Llegó lanzada: si falla la pasan de largo. */
    rash: boolean;
}
const OF: Record<Touch, { edge: number; keep: number; foul: number; lock: number }> = {
    bloqueo: { edge: 0.05, keep: 0.7, foul: 0.08, lock: 0.5 }, jab: { edge: -0.03, keep: 0.42, foul: 0.09, lock: 0.24 },
    reves: { edge: -0.09, keep: 0.52, foul: 0.2, lock: 0.62 }, costado: { edge: 0.02, keep: 0.64, foul: 0.13, lock: 0.42 },
};
/** `q` la que quita, `c` la que la lleva, `b` la bocha; `r` es un número de -1 a 1 que abre un poco el ángulo con el que sale. */
export function quite(q: Stick, c: Stick, b: { x: number; z: number }, r = 0): Tackle {
    const dx = b.x - q.x, dz = b.z - q.z, gap = Math.hypot(dx, dz) || 0.01, sc = Math.hypot(c.vx, c.vz), sq = Math.hypot(q.vx, q.vz);
    const ux = sc > 0.8 ? c.vx / sc : Math.cos(c.dir), uz = sc > 0.8 ? c.vz / sc : Math.sin(c.dir), cx = q.x - c.x, cz = q.z - c.z, far = Math.hypot(cx, cz) || 0.01;
    /** 1 la tiene de frente, 0 al costado, -1 la corre de atrás. */
    const front = (cx * ux + cz * uz) / far, right = -dx * Math.sin(q.dir) + dz * Math.cos(q.dir), ahead = (dx * Math.cos(q.dir) + dz * Math.sin(q.dir)) / gap, side: 1 | -1 = right < -0.12 ? -1 : 1, with_ = q.vx * ux + q.vz * uz;
    const kind: Touch = front < -0.35 || (front < 0.62 && with_ > 1.5) ? (side < 0 && front > -0.35 ? 'reves' : 'costado') : gap > 0.92 && ahead > 0.6 ? 'jab' : side < 0 ? 'reves' : 'bloqueo';
    const o = OF[kind], rash = kind !== 'costado' && sq > 3.8 && -(q.vx * ux + q.vz * uz) > 2.6;
    // Para dónde empuja el palo.
    let vx: number, vz: number, v: number; const a = r * (kind === 'jab' ? 0.35 : 0.55);
    if (kind === 'bloqueo') { v = 1.5 + 0.3 * sc; vx = -ux; vz = -uz; } // rebota en el palo acostado y vuelve por donde venía
    else if (kind === 'jab') { v = 3.4 + 0.12 * sq; vx = dx / gap; vz = dz / gap; } // la empuja lejos de ella
    else if (kind === 'reves') { v = 2.9; const s = Math.sin(q.dir), k = Math.cos(q.dir); vx = -s * 0.85 + k * 0.5; vz = k * 0.85 + s * 0.5; } // de izquierda a derecha, por delante del cuerpo
    else { v = 2.4 + 0.22 * sc; const lx = cx - ux * front * far, lz = cz - uz * front * far, l = Math.hypot(lx, lz) || 1; vx = ux * 0.8 + (lx / l) * 0.6; vz = uz * 0.8 + (lz / l) * 0.6; } // se la lleva para su lado, siguiendo la carrera
    const m = Math.hypot(vx, vz) || 1, ca = Math.cos(a), sa = Math.sin(a); vx /= m; vz /= m;
    return { kind, side, rash, edge: o.edge - (rash ? 0.09 : 0) - (kind === 'jab' ? clamp((gap - 1.5) * 0.12, 0, 0.08) : 0), keep: o.keep, foul: o.foul + (rash ? 0.05 : 0) + (front < -0.35 ? 0.14 : 0), lock: o.lock + (rash ? 0.28 : 0), vx: (vx * ca - vz * sa) * v, vz: (vx * sa + vz * ca) * v };
}
/** Hasta dónde llega el palo estirado. Se mide a la bocha, no al cuerpo de la que la lleva: de frente está más cerca, y de atrás la tapa ella. */
export const REACH = 1.75;
/** Hasta dónde la bocha queda cómoda: ahí conviene entrar. */
export const SWEET = 1.3;
/** El pulso de una persona: `gap`, los metros a la bocha cuando apretó, y `rush`, cuántas veces más tocó en el último segundo. A tiempo y una sola vez rinde más; estirarse o apretar sin parar resta y es más falta. */
export function pulse(gap: number, rush: number): { edge: number; foul: number } {
    const far = clamp((gap - SWEET) / (REACH - SWEET), 0, 1), r = Math.min(3, rush);
    return { edge: 0.12 - far * 0.2 - r * 0.13, foul: -0.04 + far * 0.05 + r * 0.06 };
}
