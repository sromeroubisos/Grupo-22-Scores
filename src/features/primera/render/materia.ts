/*
 * De qué están hechas las cosas: el pasto y la tela, en dos texturas chicas que se repiten sin que se note.
 * Se pintan al vuelo, una sola vez por visita: nada para bajar. Puro, sin WebGL.
 */
/** El lado de las dos, en píxeles. */
export const GRAIN = 256;
const N = GRAIN, W = N - 1;
type Field = Float32Array;
/** Azar propio y siempre igual: el pasto no puede cambiar de un partido a otro. */
function dice(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
/** Suma en `o` manchas suaves que empalman en los bordes: `cx` por `cy` en todo el paño, con fuerza `k`. */
const LO = new Uint16Array(N), HI = new Uint16Array(N), AT = new Float32Array(N);
function blotch(o: Field, cx: number, cy: number, seed: number, k: number) {
    const r = dice(seed), g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = r() * k;
    for (let x = 0; x < N; x++) { const u = (x / N) * cx, i = u | 0, f = u - i; LO[x] = i; HI[x] = (i + 1) % cx; AT[x] = f * f * (3 - 2 * f); }
    for (let y = 0, n = 0; y < N; y++) {
        const v = (y / N) * cy, j = v | 0, f = v - j, t = f * f * (3 - 2 * f), a = j * cx, b = ((j + 1) % cy) * cx;
        for (let x = 0; x < N; x++) { const i = LO[x], h = HI[x], s = AT[x], p = g[a + i] + (g[a + h] - g[a + i]) * s, q = g[b + i] + (g[b + h] - g[b + i]) * s; o[n++] += p + (q - p) * t; }
    }
}
/** Varias capas de manchas, cada una el doble de fina y la mitad de fuerte. El promedio queda en un medio. */
function layers(cx: number, cy: number, n: number, seed: number): Field {
    const o = new Float32Array(N * N); let sum = 0; for (let i = 0; i < n; i++) sum += 0.55 ** i;
    for (let i = 0; i < n; i++) blotch(o, cx << i, cy << i, seed + i * 71, 0.55 ** i / sum); return o;
}
/** Estira el contraste hasta que casi todo entre de 0 a 255, con el promedio en el medio. */
function put(out: Uint8Array, ch: number, f: Field, gain = 1) {
    const n = f.length; let m = 0, d = 0; for (let p = 0; p < n; p++) m += f[p]; m /= n; for (let p = 0; p < n; p++) { const q = f[p] - m; d += q * q; }
    const k = (46 * gain) / (Math.sqrt(d / n) || 1); for (let p = 0; p < n; p++) { const v = 128 + (f[p] - m) * k; out[p * 4 + ch] = v < 0 ? 0 : v > 255 ? 255 : v; }
}
let turf: Uint8Array | null = null, cloth: Uint8Array | null = null;
/** El pasto. Rojo: hebras una por una. Verde: matas. Azul: manchas grandes. Alfa: otras manchas, para lo gastado y la tierra. */
export function turfGrain(): Uint8Array {
    if (turf) return turf;
    const r = dice(11), out = new Uint8Array(N * N * 4), h = new Float32Array(N * N).fill(0.3);
    for (let i = 0; i < 9500; i++) {
        // Cada hebra nace oscura, abajo de las otras, y aclara hacia la punta.
        const a = r() * 6.283, l = 5 + r() * 9, b = 0.25 + r() * 0.75, c = Math.cos(a), s = Math.sin(a), bend = (r() - 0.5) * 0.09; let x = r() * N, y = r() * N;
        for (let t = 0; t < l; t++) { h[((y | 0) & W) * N + ((x | 0) & W)] = b * (0.35 + (0.65 * t) / l); x += c - s * bend * t; y += s + c * bend * t; }
    }
    put(out, 0, h, 1.05); put(out, 1, layers(14, 14, 3, 23)); put(out, 2, layers(4, 4, 5, 37)); put(out, 3, layers(5, 5, 4, 59));
    return (turf = out);
}
/** La tela. Rojo: caída, pliegues a lo largo. Verde: arrugas a lo ancho, donde el cuerpo dobla. Azul: arrugas chicas. Alfa: manchas, para el barro y la transpiración. */
export function clothGrain(): Uint8Array {
    if (cloth) return cloth;
    const out = new Uint8Array(N * N * 4), warp = layers(3, 3, 3, 5), warp2 = layers(4, 3, 3, 17);
    /** Suma en `o` el lomo de los pliegues: angosto arriba y ancho abajo, torcido por `w`. */
    const folds = (o: Field, f: Field, w: Field, dx: number, dy: number, g: number) => { for (let y = 0, n = 0; y < N; y++) for (let x = 0; x < N; x++, n++) { const k = w[n] + 7.5, q = Math.abs(f[((y + ((k * dy) | 0)) & W) * N + ((x + ((k * dx) | 0)) & W)] * 2 - 1); o[n] -= g * q * (1.35 - 0.35 * q); } return o; };
    const a = folds(folds(new Float32Array(N * N), layers(9, 2, 1, 101), warp, 70, 26, 1), layers(17, 4, 1, 131), warp2, 34, 30, 0.45), b = folds(folds(new Float32Array(N * N), layers(3, 11, 1, 151), warp2, 30, 74, 1), layers(6, 19, 1, 173), warp, 40, 36, 0.45);
    put(out, 0, a); put(out, 1, b); put(out, 2, folds(new Float32Array(N * N), layers(12, 12, 2, 191), warp, 20, 20, 1)); put(out, 3, layers(5, 5, 4, 211), 1.15);
    return (cloth = out);
}
