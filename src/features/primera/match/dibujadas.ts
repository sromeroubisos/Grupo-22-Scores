/*
 * Las jugadas que dibuja la persona: dónde se paran tres backs, por dónde corre cada uno y en qué orden la reciben. Acá está el dibujo y
 * cómo se lee en la cancha; quién la pide y quién tira los dados, en `rugby.ts`. Un pase engaña por lo que es —cruzarse, devolverla,
 * saltear a uno— y con los números de las jugadas de siempre: dibujar no da ventaja, da otra forma de llegar.
 */
import { clamp, type Dibujada, type Tactics } from '../data/model.ts';

export type Punto = [number, number];
export type IdPropia = 'd1' | 'd2' | 'd3';
export const PROPIAS: IdPropia[] = ['d1', 'd2', 'd3'];
/** Los tres que la juegan, del que se para más cerca de la pelota al más abierto. */
export const QUIENES = ['10', '12', '13'];
export const MAX_PASES = 4, MAX_NOMBRE = 14;
/** Hasta dónde se puede dibujar, en metros: al costado, y para atrás (de) o para adelante (a) de la pelota. */
export const CAJA = { de: { z: [3, 24], x: [2.5, 12] }, a: { z: [-6, 30], x: [-3, 14] } } as const;

const punto = (v: unknown, c: { z: readonly [number, number]; x: readonly [number, number] }): Punto | null => (Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n)) ? [clamp(v[0], ...c.z), clamp(v[1], ...c.x)] : null);
/** Una jugada guardada, con todo en su lugar. Null si está rota: no se ofrece. */
export function sana(v: unknown): Dibujada | null {
    const q = v as Partial<Dibujada> | null; if (!q || !PROPIAS.includes(q.id as IdPropia) || !Array.isArray(q.de) || !Array.isArray(q.a) || !Array.isArray(q.pases)) return null;
    const de = q.de.map((p) => punto(p, CAJA.de)), a = q.a.map((p) => punto(p, CAJA.a)), pases = q.pases.slice(0, MAX_PASES);
    if (de.length !== 3 || a.length !== 3 || [...de, ...a].includes(null) || pases.length < 2 || pases.some((n, i) => ![0, 1, 2].includes(n) || n === pases[i - 1])) return null;
    return { id: q.id as IdPropia, n: String(q.n ?? '').slice(0, MAX_NOMBRE).trim() || 'Mi jugada', de: de as Punto[], a: a as Punto[], pases };
}
/** Las que tiene dibujadas, una por lugar y siempre en el mismo orden. */
export function propiasDe(t: Pick<Tactics, 'propias'> | undefined): Dibujada[] {
    const l = (Array.isArray(t?.propias) ? t.propias : []).flatMap((q) => sana(q) ?? []); return PROPIAS.flatMap((id) => l.find((q) => q.id === id) ?? []);
}
/** La que se ofrece para empezar a dibujar: el 10 juega con el 13, y el 12 entra de señuelo. */
export const nueva = (id: IdPropia, n: string): Dibujada => ({ id, n, de: [[6.5, 5], [12, 5.5], [17, 8]], a: [[9, 5], [12, 7], [19, 9]], pases: [0, 2] });
/** Tocar a uno le suma un pase; el que la tiene no se la puede dar a sí mismo. */
export const suma = (q: Dibujada, k: number): Dibujada => (q.pases.length >= MAX_PASES || q.pases[q.pases.length - 1] === k ? q : { ...q, pases: [...q.pases, k] });
/** Lo que recuerda la defensa es el orden de los pases: dos dibujos con los mismos pases le enseñan lo mismo. */
export const clave = (q: Dibujada) => `d:${orden(q).map((k) => q.pases.map((p) => (p === k ? 1 : 0)).join('')).join('-')}`;
/** Los lugares, del más cercano a la pelota al más abierto: así cada uno camina lo menos posible. */
export const orden = (q: Dibujada) => [0, 1, 2].sort((a, b) => q.de[a][0] - q.de[b][0] || a - b);

/** El dibujo puesto en la cancha: desde dónde salió la pelota, para dónde ataca y cuánto hubo que apretarlo contra la raya. */
export interface Plan { d: Dibujada; /** Quién hace cada papel. */ trio: [number, number, number]; x: number; z: number; at: number; k: number; /** Los engaños que ya hizo esta vez. */ trucos: number }
interface Uno { i: number; x: number; z: number; vx: number; vz: number }
/** Cuántos metros por delante de donde está mira el que corre su línea. */
const MIRA = 3.5;
/** El punto de su línea al que corre ahora, en la cancha. Pasado el final, sigue derecho. */
export function destino(p: Plan, s: number, q: Uno): { x: number; z: number } {
    const k = p.trio.indexOf(q.i), [z0, b0] = p.d.de[k], [z1, f1] = p.d.a[k], ax = -b0, az = z0 * p.k, dx = f1 - ax, dz = (z1 - z0) * p.k, D = Math.hypot(dx, dz) || 1;
    const x = (q.x - p.x) * p.at, z = (q.z - p.z) * s, u = ((x - ax) * dx + (z - az) * dz) / D + MIRA, over = Math.max(0, u - D), v = clamp(u, 0, D);
    return { x: p.x + p.at * (ax + (dx * v) / D + over), z: p.z + s * (az + (dz * v) / D) };
}
/** Hacia dónde corre el que la lleva si no se toca el stick: [adelante, para el costado de la jugada, a cuánto]. Nunca para atrás. */
export function rumbo(p: Plan, s: number, c: Uno): [number, number, number] {
    const t = destino(p, s, c), f = Math.max(0.35, (t.x - c.x) * p.at), l = (t.z - c.z) * s, D = Math.hypot(f, l) || 1; return [f / D, l / D, 0.85];
}
/** Por dónde corre cada uno de los otros: sigue su línea sin pasar la pelota. El señuelo llega pegado a ella; el que la va a recibir, un paso atrás. */
export function corre(p: Plan, s: number, paso: number, q: Uno, c: Uno): { back: number; z: number } {
    const t = destino(p, s, q), k = p.trio.indexOf(q.i), falta = p.d.pases.indexOf(k, paso) - paso, min = falta < 0 ? 0.3 : falta === 0 ? 1.4 : 2.6;
    return { back: clamp((c.x - t.x) * p.at, min, 9), z: t.z };
}
/** Qué engaño es este pase, si es alguno, y a quién hay que mirar para creerlo. */
export function engano(p: Plan, paso: number, c: Uno, to: Uno, todos: Uno[]): { id: 'cruz' | 'redoble' | 'salteo'; bait: number } | null {
    const lat = to.z - c.z, d = Math.sign(lat) || 1, bait = todos.find((q) => q.i !== c.i && q.i !== to.i && (q.z - c.z) * d > 1.5 && (q.z - c.z) * d < Math.abs(lat) - 1.5 && (q.x - c.x) * p.at > -2.5);
    if (bait) return { id: 'salteo', bait: bait.i };
    if (p.d.pases.slice(0, paso).includes(p.trio.indexOf(to.i))) return { id: 'redoble', bait: -1 };
    return Math.abs(lat) < 6 && c.vz * to.vz < 0 && Math.abs(c.vz - to.vz) > 2.5 ? { id: 'cruz', bait: -1 } : null;
}
