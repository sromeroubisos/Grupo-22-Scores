/*
 * La entrada a la cancha: el estadio desde arriba y los dos planteles que salen trotando en fila. Es solo imagen: el
 * partido todavía no empezó y nada de esto lo toca.
 */
import type { Frame } from './scene.ts';

/** Cuánto dura cada toma, en segundos. */
const ALTO = 2.6, FILA = 3.4;
export const DURA = ALTO + FILA;
/** ¿Cambió de toma entre un momento y el otro? Ahí la cámara corta: no barre la cancha. */
export const corta = (antes: number, ahora: number) => antes < ALTO && ahora >= ALTO;
const TROTE = 3.3;
const suave = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
const mezcla = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];

/** Cómo se ve a los `t` segundos. `borde` es la raya de touch por donde salen y `asp`, el ancho de la pantalla sobre el alto. */
export function entrada(t: number, f: Frame, borde: number, asp: number): { frame: Frame; fly: { eye: [number, number, number]; look: [number, number, number]; fov: number } } {
    const abre = asp < 1 ? 1.25 : 1, turno = [0, 0], paso = Math.max(0, t - 0.4) * TROTE;
    // Primero el capitán: el orden es el de la planilla, así que sale siempre igual.
    const views = f.views.slice().sort((a, b) => a.i - b.i).map((v) => {
        const k = turno[v.team]++, x = (v.team ? 1 : -1) * 1.7, z = -borde + 1 - k * 1.7 + paso;
        return { ...v, x, z, dir: Math.PI / 2, vx: 0, vz: TROTE, anim: 'move' as const, at: 0, phase: (paso / 2.7) * Math.PI * 2 + k * 1.9, lift: 0, tie: -1, how: 0, hug: 0 };
    // El que todavía no salió del túnel no se ve.
    }).filter((v) => v.z > -borde - 3);
    const frame: Frame = { ...f, juez: undefined, views, ball: { x: 0, y: 0.15, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 } };
    if (t < ALTO) { const k = suave(t / ALTO); return { frame, fly: { eye: mezcla([-56, 17, 34], [-20, 8, 16], k), look: mezcla([14, 3, -24], [0, 1, -34], k), fov: 0.72 * abre } }; }
    // Después abajo, delante de los que salen: la cámara retrocede con ellos.
    const k = suave((t - ALTO) / FILA), punta = -borde + 1 + paso;
    return { frame, fly: { eye: [2.2 - 3.4 * k, 1.5 + 0.7 * k, punta + 5.2 + 1.6 * k], look: [0, 1.15, punta - 3], fov: 0.66 * abre } };
}
