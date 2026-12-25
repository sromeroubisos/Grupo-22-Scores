/*
 * Cuánto hay que alejar y correr una cámara para que entren varios puntos, sin girarla. Los fijos entran siempre: si
 * todo junto pide irse más lejos que el tope, se pierde primero lo demás. Puro, sin pantalla.
 */
export type P3 = [number, number, number];
/** `edge`: qué parte de la pantalla puede usar desde el centro, de 0 a 1: a los costados, arriba y abajo. */
export interface Spot { at: P3; fixed?: boolean; edge: [number, number, number] }
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
/** Lo más cerca que puede quedar un punto del ojo. */
const NEAR = 5;
/** Cuánto se mueven el ojo y la mira, los dos igual. `fov` es el alto que abarca y `most`, lo más lejos que puede quedar el ojo de la mira. */
export function framing(eye: P3, look: P3, fov: number, asp: number, spots: Spot[], most: number): P3 {
    const v: P3 = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]], n = Math.hypot(...v), F: P3 = [v[0] / n, v[1] / n, v[2] / n], g = Math.hypot(F[0], F[2]) || 1e-6;
    const R: P3 = [-F[2] / g, 0, F[0] / g], U: P3 = [-R[2] * F[1], g, R[0] * F[1]], tan = Math.tan(fov / 2);
    // Cada punto visto desde el ojo: adelante, a la derecha y hacia arriba, con lo que puede abrirse por metro de distancia.
    const l = spots.map(({ at, fixed, edge }) => { const d: P3 = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]; return { fixed, f: dot(d, F), r: dot(d, R), u: dot(d, U), X: tan * asp * edge[0], T: tan * edge[1], B: tan * edge[2] }; });
    const need = (q: typeof l) => { let t = 0; for (const a of q) { t = Math.max(t, NEAR - a.f); for (const b of q) t = Math.max(t, (a.r - b.r - a.X * a.f - b.X * b.f) / (a.X + b.X), (a.u - b.u - a.T * a.f - b.B * b.f) / (a.T + b.B)); } return t; };
    const hard = l.filter((q) => q.fixed), t = Math.max(need(hard), Math.min(need(l), Math.max(0, most - n)));
    // Entre qué valores se puede correr para un lado sin que se salga ninguno.
    const across = (q: typeof l): [number, number] => [Math.max(...q.map((a) => a.r - a.X * (a.f + t))), Math.min(...q.map((a) => a.r + a.X * (a.f + t)))], up = (q: typeof l): [number, number] => [Math.max(...q.map((a) => a.u - a.T * (a.f + t))), Math.min(...q.map((a) => a.u + a.B * (a.f + t)))];
    const slide = (of: typeof across) => { const all = clamp(0, ...of(l)); return hard.length ? clamp(all, ...of(hard)) : all; };
    if (!l.length) return [0, 0, 0];
    const a = slide(across), b = slide(up);
    return [R[0] * a + U[0] * b - F[0] * t, U[1] * b - F[1] * t, R[2] * a + U[2] * b - F[2] * t];
}
