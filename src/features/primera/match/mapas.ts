import type { Marca } from './mando.ts';

/* Cómo se lee cada joystick. El navegador ordena solo los que conoce; al resto hay que decirle qué número es cada botón.
   Sale de las tablas que usan Chrome y Firefox, y de lo que la persona configuró apretando uno por uno. */

/** Lo que se usa de un joystick del navegador. */
export interface Crudo { id: string; mapping: string; axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] }
/** De dónde sale un botón: de otro botón, o de un eje que se mueve para ese lado desde su reposo. */
export type Fuente = ['b', number] | ['a', number, 1 | -1, number];
export interface Lectura { /** En el orden estándar. */ b: (Fuente | null)[]; /** Los dos sticks: número de eje y sentido. */ ejes: ([number, 1 | -1] | null)[]; /** El eje que trae la cruceta entera, si es de esos. */ cruz?: number }

/** Marca y modelo, como los escribe cada navegador: "Vendor: 054c Product: 09cc" o "054c-09cc-". */
export function codigo(id: string): [string, string] | null {
    const q = /vendor:\s*([0-9a-f]+)\s+product:\s*([0-9a-f]+)/i.exec(id) ?? /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(id);
    return q ? [q[1].toLowerCase().padStart(4, '0'), q[2].toLowerCase().padStart(4, '0')] : null;
}
const SONY: Record<string, Marca> = { '0268': 'ps3', '05c4': 'ps', '09cc': 'ps', '0ba0': 'ps', '0ce6': 'ps5', '0df2': 'ps5' };
export function marcaDe(id: string): Marca {
    const c = codigo(id); if (c?.[0] === '054c') return SONY[c[1]] ?? 'ps'; if (c?.[0] === '045e' || /xbox|xinput/i.test(id)) return 'xbox';
    if (/dualsense|ps5|playstation.{0,4}5/i.test(id)) return 'ps5'; if (/dualshock.{0,4}3|sixaxis|ps3|playstation.{0,4}3/i.test(id)) return 'ps3';
    return /playstation|dualshock|ps4|^wireless controller/i.test(id) ? 'ps' : 'xbox';
}
/** El nombre para mostrar. */
export function modelo(id: string): string {
    const c = codigo(id), m = marcaDe(id); if (c?.[0] === '054c' || m !== 'xbox') return { ps3: 'DualShock 3', ps: 'DualShock 4', ps5: 'DualSense', xbox: '' }[m];
    return c?.[0] === '045e' || /xbox|xinput/i.test(id) ? 'Xbox' : id.replace(/\(.*$/, '').replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, '').trim().slice(0, 40) || 'Joystick';
}

const de = (...l: number[]): (Fuente | null)[] => l.map((n) => (n < 0 ? null : ['b', n]));
/** Los de Sony cuando el navegador no los ordena. */
export function conocido(g: Crudo): Lectura | null {
    const c = codigo(g.id), m = c?.[0] === '054c' ? SONY[c[1]] : undefined; if (!m) return null;
    if (m === 'ps3') return g.buttons.length < 16 ? null : { b: de(14, 13, 15, 12, 10, 11, 8, 9, 0, 3, 1, 2, 4, 6, 7, 5, 16), ejes: [[0, 1], [1, 1], [2, 1], [g.axes.length > 5 ? 5 : 3, 1]] };
    return g.buttons.length < 13 || g.axes.length < 10 ? null : { b: de(1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12), ejes: [[0, 1], [1, 1], [2, 1], [5, 1]], cruz: 9 };
}

const tope = (v: number) => Math.max(0, Math.min(1, v));
/** Cuánto está apretado, de 0 a 1. Un gatillo que es eje descansa en -1 y llega a 1. */
export function valor(g: Crudo, f: Fuente | null | undefined): number {
    if (!f) return 0;
    if (f[0] === 'b') { const q = g.buttons[f[1]]; return q ? (q.pressed ? Math.max(q.value, 0.51) : q.value) : 0; }
    return tope((((g.axes[f[1]] ?? f[3]) - f[3]) * f[2]) / Math.max(0.5, Math.abs(f[2] - f[3])));
}
/** La cruceta en un solo eje: da la vuelta desde arriba (-1) en ocho pasos. Afuera de -1 a 1, o en 0 justo, está suelta. */
export function cruceta(v: number | undefined): [arriba: boolean, abajo: boolean, izq: boolean, der: boolean] {
    if (v === undefined || v === 0 || Math.abs(v) > 1.05) return [false, false, false, false];
    const n = Math.round(((v + 1) * 7) / 2); return [n === 7 || n < 2, n > 2 && n < 6, n > 4, n > 0 && n < 4];
}
/** El mismo joystick, con los botones y los sticks en el orden estándar. */
export function ordenar<T extends Crudo>(g: T, l: Lectura): Crudo {
    const b = Array.from({ length: 17 }, (_, i) => { const v = valor(g, l.b[i]); return { pressed: v > 0.5, value: v }; });
    if (l.cruz !== undefined) cruceta(g.axes[l.cruz]).forEach((on, i) => { if (on) b[12 + i] = { pressed: true, value: 1 }; });
    return { id: g.id, mapping: 'standard', buttons: b, axes: [0, 1, 2, 3].map((i) => { const e = l.ejes[i]; return e ? Math.max(-1, Math.min(1, (g.axes[e[0]] ?? 0) * e[1])) : 0; }) };
}

/* Configurar uno: se pide de a un botón y se mira qué cambió respecto del reposo. */
export interface Reposo { axes: number[] }
export const reposo = (g: Crudo): Reposo => ({ axes: [...g.axes] });
const fuera = (v: number) => Math.abs(v) > 1.05; // la cruceta suelta: no es un stick
export const suelto = (g: Crudo, r: Reposo) => g.buttons.every((b) => !b.pressed) && g.axes.every((v, i) => fuera(r.axes[i]) || fuera(v) || Math.abs(v - r.axes[i]) < 0.3);
/** Qué se tocó. Para un stick, solo ejes; para un botón, primero botones. `usados` son los que ya tienen trabajo. */
export function tocado(g: Crudo, r: Reposo, stick: boolean, usados: Fuente[]): Fuente | null {
    const ya = (k: 'a' | 'b', n: number) => usados.some((q) => q[0] === k && q[1] === n);
    if (!stick) { const n = g.buttons.findIndex((b, i) => b.pressed && !ya('b', i)); if (n >= 0) return ['b', n]; if (g.buttons.some((b) => b.pressed)) return null; }
    let best = -1, far = 0.6; g.axes.forEach((v, i) => { const d = Math.abs(v - r.axes[i]); if (!fuera(r.axes[i]) && !fuera(v) && !ya('a', i) && d > far) { far = d; best = i; } });
    return best < 0 ? null : ['a', best, g.axes[best] > r.axes[best] ? 1 : -1, r.axes[best]];
}
/** Arma la lectura con lo que se fue tocando: los cuatro ejes primero, los botones por su número estándar. */
export function armar(g: Crudo, r: Reposo, sticks: (Fuente | null)[], botones: Partial<Record<number, Fuente>>): Lectura {
    const b: (Fuente | null)[] = Array.from({ length: 17 }, (_, i) => botones[i] ?? null), usado = (n: number) => b.some((q) => q?.[0] === 'b' && q[1] === n);
    const cruz = g.axes.length > 9 && (r.axes[9] === 0 || fuera(r.axes[9])) ? 9 : undefined;
    if (cruz === undefined && g.buttons.length > 15 && ![12, 13, 14, 15].some(usado)) for (const i of [12, 13, 14, 15]) b[i] = ['b', i];
    return { b, ejes: [0, 1, 2, 3].map((i) => { const q = sticks[i]; return q?.[0] === 'a' ? [q[1], q[2]] : null; }), ...(cruz === undefined ? {} : { cruz }) };
}
