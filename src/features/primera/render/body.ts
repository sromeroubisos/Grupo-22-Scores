/*
 * El cuerpo de los jugadores: una sola malla continua, generada por código, con 16 huesos. La placa dobla la
 * malla; acá solo se calculan los huesos y se vuelcan en una textura, una fila por jugador. Sin WebGL.
 */
import { lum, type Sport } from '../data/model.ts';
import { rgb } from '../data/model.ts';
import { beam, ease, ident, mix, move, poseOf, rotX, rotY, rotZ, scale, SPRINT, type Batches, type Dress, type M4, type RGB, type View } from './figure.ts';

/* ---------- huesos ---------- */
export const BONES = 16;
const [PEL, TOR, HEAD, THI, SHI, FOO, UPP, FOR, HAN, TAIL] = [0, 1, 2, 3, 5, 7, 9, 11, 13, 15];
/** Dónde está cada hueso con el cuerpo parado y los brazos colgando. La cadera es el origen. */
const HIP = 0.095, SHO = 0.207;
const BIND: [number, number, number][] = [
    [0, 0, 0], [0, 0, 0], [0.03, 0.75, 0], [0, 0, HIP], [0, 0, -HIP], [0, -0.45, HIP], [0, -0.45, -HIP], [0, -0.9, HIP], [0, -0.9, -HIP],
    [0, 0.485, SHO], [0, 0.485, -SHO], [0, 0.205, SHO], [0, 0.205, -SHO], [0, -0.075, SHO], [0, -0.075, -SHO], [-0.075, 0.805, 0],
];
/** Qué parte del cuerpo es cada vértice, para pintarla. */
export const REGION = { skin: 0, shirt: 1, sleeve: 2, shorts: 3, sock: 4, boot: 5, head: 6, hair: 7, hand: 8 } as const;
/** Piezas que no lleva todo el mundo: cada jugador prende las suyas. */
const TAG = { short: 1, long: 2, cap: 3, tail: 4, shorts: 5, skirt: 6 } as const;

/* ---------- malla ---------- */
/** Vértice: posición 3, normal 3, hueso A, hueso B, peso de A, parte, pieza. */
export const BODY_STRIDE = 11;
export interface BodyGeo { v: Float32Array; i: Uint16Array }
type Ring = [t: number, c: number, r1: number, r2: number, w: number];
interface Loft { rings: Ring[]; seg: number; sub: number; a: number; b: number; region: number; tag?: number; cy?: number; cz?: number; n?: number; axis?: 'x'; at?: (t: number, th: number, p: number[]) => void; w?: (t: number, th: number, w: number) => number }

const cat = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function smooth(l: Ring[], sub: number): Ring[] {
    if (sub < 2) return l;
    const o: Ring[] = [];
    for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < sub; k++) {
        const t = k / sub, a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)];
        const q = [0, 1, 2, 3].map((j) => cat(a[j], b[j], c[j], d[j], t));
        o.push([b[0] + (c[0] - b[0]) * t, q[1], Math.max(0.0008, q[2]), Math.max(0.0008, q[3]), b[4] + (c[4] - b[4]) * t]);
    }
    o.push(l[l.length - 1]);
    return o;
}

class Builder {
    v: number[] = []; i: number[] = [];
    /** Una grilla de puntos cerrada en `seg`; las normales salen de las caras y miran hacia afuera del eje. */
    grid(pts: { p: number[]; c: number[]; w: number }[][], a: number, b: number, region: number, tag: number) {
        const base = this.v.length / BODY_STRIDE, cols = pts[0].length, N = pts.map((r) => r.map(() => [0, 0, 0]));
        for (let j = 0; j < pts.length - 1; j++) for (let k = 0; k < cols - 1; k++) {
            const q = [pts[j][k].p, pts[j + 1][k].p, pts[j + 1][k + 1].p, pts[j][k + 1].p];
            const u = [0, 1, 2].map((x) => q[2][x] - q[0][x]), w = [0, 1, 2].map((x) => q[3][x] - q[1][x]);
            const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
            for (const [y, x] of [[j, k], [j + 1, k], [j + 1, k + 1], [j, k + 1]]) for (let d = 0; d < 3; d++) N[y][x][d] += n[d];
            const o = base + j * cols + k; this.i.push(o, o + cols, o + 1, o + 1, o + cols, o + cols + 1);
        }
        pts.forEach((r, j) => r.forEach((q, k) => {
            // La primera y la última columna son la misma línea del cuerpo: comparten la normal.
            const n = N[j][k].slice(); if (k === 0 || k === cols - 1) { const m = N[j][k ? 0 : cols - 1]; for (let d = 0; d < 3; d++) n[d] += m[d]; }
            const out = [0, 1, 2].map((d) => q.p[d] - q.c[d]), s = out[0] * n[0] + out[1] * n[1] + out[2] * n[2] < 0 ? -1 : 1;
            let l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) { n[0] = out[0]; n[1] = out[1]; n[2] = out[2]; l = Math.hypot(n[0], n[1], n[2]) || 1; }
            this.v.push(...q.p, (n[0] / l) * s, (n[1] / l) * s, (n[2] / l) * s, a, b, q.w, region, tag);
        }));
    }
    loft(o: Loft) {
        const R = smooth(o.rings, o.sub), n = o.n ?? 2, mid = (R[0][0] + R[R.length - 1][0]) / 2, cy = o.cy ?? 0, cz = o.cz ?? 0;
        this.grid(R.map(([t, c, r1, r2, w]) => Array.from({ length: o.seg + 1 }, (_, k) => {
            const th = (k / o.seg) * Math.PI * 2, C = Math.cos(th), S = Math.sin(th), e = 2 / n;
            const x = Math.sign(C) * Math.abs(C) ** e * r1, z = Math.sign(S) * Math.abs(S) ** e * r2, tm = t + (mid - t) * 0.12;
            const p = o.axis === 'x' ? [t, cy + c + x, cz + z] : [c + x, t, cz + z], q = o.axis === 'x' ? [tm, cy + c, cz] : [c, tm, cz];
            o.at?.(t, th, p);
            return { p, c: q, w: o.w ? o.w(t, th, w) : w };
        })), o.a, o.b, o.region, o.tag ?? 0);
    }
    done(): BodyGeo { return { v: new Float32Array(this.v), i: new Uint16Array(this.i) }; }
}

/* La cabeza: perfil de abajo hacia arriba y los relieves de la cara. Coordenadas propias: +x es adelante. */
const SKULL: Ring[] = [
    [-0.136, 0.034, 0.004, 0.004, 1], [-0.128, 0.031, 0.036, 0.029, 1], [-0.104, 0.019, 0.061, 0.048, 1], [-0.07, 0.008, 0.077, 0.06, 1], [-0.035, 0.002, 0.086, 0.067, 1],
    [0, 0, 0.091, 0.071, 1], [0.035, -0.003, 0.095, 0.074, 1], [0.07, -0.006, 0.092, 0.072, 1], [0.1, -0.008, 0.077, 0.061, 1], [0.124, -0.009, 0.05, 0.041, 1], [0.137, -0.009, 0.004, 0.004, 1],
];
const FINE = smooth(SKULL, 4);
function skull(y: number, th: number): [number, number] {
    let k = 0; while (k < FINE.length - 2 && FINE[k + 1][0] < y) k++;
    const a = FINE[k], b = FINE[k + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), m = (j: number) => a[j] + (b[j] - a[j]) * t;
    return [m(1) + Math.cos(th) * m(2), Math.sin(th) * m(3)];
}
const bump = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));
function face(y: number, _th: number, p: number[]) {
    if (p[0] < 0.03) return;
    const z = p[2], az = Math.abs(z);
    p[0] += 0.025 * bump(y, -0.024, 0.015) * bump(z, 0, 0.012) + 0.012 * bump(y, 0.004, 0.018) * bump(z, 0, 0.009); // nariz
    p[0] -= 0.009 * bump(y, 0.006, 0.013) * bump(az, 0.032, 0.015); // cuencas
    p[0] += 0.005 * bump(y, 0.031, 0.01) * bump(az, 0.03, 0.022) + 0.005 * bump(y, -0.062, 0.012) * bump(z, 0, 0.022) + 0.006 * bump(y, -0.108, 0.018) * bump(z, 0, 0.024); // cejas, boca, mentón
}
/** Pelo o casco: una cáscara sobre el cráneo que baja hasta `edge` según para dónde mira. */
function shell(B: Builder, tag: number, thick: number, front: number, side: number, back: number, seg: number, rows: number) {
    const [hx, hy] = BIND[HEAD], pts = [];
    for (let j = 0; j <= rows; j++) {
        const row = [];
        for (let k = 0; k <= seg; k++) {
            const th = (k / seg) * Math.PI * 2, c = Math.cos(th), edge = (c > 0 ? side + (front - side) * c ** 1.3 : side + (back - side) * (-c) ** 1.3) + 0.004 * Math.sin(th * 9 + 1) + 0.003 * Math.sin(th * 17);
            const t = j / rows, y = edge + (0.137 - edge) * Math.sin(t * Math.PI * 0.5), [x, z] = skull(y, th), l = Math.hypot(x, z) || 1, q = thick * Math.min(1, 0.12 + t * 2.4) * (1 + (tag === TAG.cap ? 0 : 0.22 * Math.sin(th * 7 + t * 5) + 0.14 * Math.sin(th * 13 - t * 9)));
            row.push({ p: [hx + x + (x / l) * q, hy + y + q * t * t, z + (z / l) * q], c: [hx, hy, 0], w: 1 });
        }
        pts.push(row);
    }
    B.grid(pts, HEAD, HEAD, REGION.hair, tag);
}

/** `q`: 2 alta, 1 media, 0 baja. */
export function bodyGeo(q: 0 | 1 | 2): BodyGeo {
    const B = new Builder(), seg = [8, 12, 18][q], thin = [6, 9, 14][q], sub = [1, 2, 3][q];
    // Torso: pecho profundo, espalda ancha, cintura.
    B.loft({
        a: TOR, b: PEL, region: REGION.shirt, seg: seg + (q ? 6 : 2), sub, n: 2.35, rings: [
            [-0.03, 0, 0.1, 0.14, 0], [0.03, 0, 0.111, 0.153, 0], [0.075, 0, 0.118, 0.161, 0.12], [0.12, 0, 0.12, 0.164, 0.5], [0.18, 0.002, 0.121, 0.17, 0.85], [0.28, 0.006, 0.134, 0.192, 1],
            [0.38, 0.008, 0.147, 0.212, 1], [0.45, 0.004, 0.142, 0.224, 1], [0.505, -0.004, 0.116, 0.216, 1], [0.545, -0.006, 0.092, 0.168, 1], [0.572, -0.003, 0.073, 0.096, 1], [0.592, 0.002, 0.066, 0.072, 1], [0.584, 0.002, 0.056, 0.06, 1],
        ],
        at: (y, th, p) => {
            const f = Math.cos(th);
            if (f > 0) p[0] += 0.013 * f * bump(y, 0.4, 0.055) * (1 - 0.6 * bump(p[2], 0, 0.03)); // pectorales
            else p[0] += -0.012 * -f * bump(y, 0.43, 0.08) * (1 - 0.7 * bump(p[2], 0, 0.035)); // dorsales
        },
    });
    // Cuello
    B.loft({ a: TOR, b: HEAD, region: REGION.skin, seg: thin, sub, rings: [[0.52, 0, 0.064, 0.076, 1], [0.57, 0.003, 0.059, 0.066, 0.85], [0.62, 0.009, 0.055, 0.059, 0.5], [0.67, 0.014, 0.054, 0.056, 0.1], [0.71, 0.018, 0.05, 0.052, 0]] });
    // Cabeza
    const [hx, hy] = BIND[HEAD];
    B.loft({ a: HEAD, b: HEAD, region: REGION.head, seg: [10, 20, 34][q], sub: [1, 2, 4][q], rings: SKULL.map(([y, c, r1, r2, w]) => [y, c, r1, r2, w] as Ring), at: (y, th, p) => { if (q) face(y, th, p); p[0] += hx; p[1] += hy; } });
    // El eje de la cabeza está corrido: `loft` mide las normales contra el origen, así que se reorientan acá.
    for (let k = 0; k < B.v.length; k += BODY_STRIDE) if (B.v[k + 9] === REGION.head) {
        const d = (B.v[k] - hx) * B.v[k + 3] + (B.v[k + 1] - hy) * B.v[k + 4] + B.v[k + 2] * B.v[k + 5];
        if (d < 0) for (let e = 3; e < 6; e++) B.v[k + e] *= -1;
    }
    if (q) for (const s of [1, -1]) B.loft({ a: HEAD, b: HEAD, region: REGION.skin, seg: 7, sub: 1, cz: s * 0.074, rings: ([[-0.03, 0.002, 0.004], [-0.018, 0.011, 0.007], [0.006, 0.017, 0.009], [0.024, 0.014, 0.008], [0.032, 0.003, 0.003]] as [number, number, number][]).map(([y, r1, r2]) => [hy + y, hx - 0.012, r1, r2, 1] as Ring) });
    const hs = [9, 14, 24][q], hr = [3, 5, 8][q];
    shell(B, TAG.short, 0.011, 0.074, 0.012, -0.05, hs, hr);
    shell(B, TAG.long, 0.019, 0.07, -0.012, -0.095, hs, hr);
    shell(B, TAG.cap, 0.017, 0.05, -0.06, -0.075, hs, hr);
    { const [tx, ty] = BIND[TAIL]; B.loft({ a: TAIL, b: TAIL, region: REGION.hair, tag: TAG.tail, seg: thin, sub, rings: [[ty + 0.02, tx + 0.012, 0.005, 0.005, 1], [ty + 0.005, tx - 0.008, 0.024, 0.024, 1], [ty - 0.06, tx - 0.03, 0.03, 0.034, 1], [ty - 0.15, tx - 0.036, 0.024, 0.028, 1], [ty - 0.24, tx - 0.03, 0.004, 0.005, 1]] }); }
    // Cadera (la camiseta va adentro del pantalón)
    B.loft({ a: PEL, b: PEL, region: REGION.shorts, seg, sub, n: 2.3, rings: [[0.09, 0, 0.12, 0.164, 1], [0.078, 0, 0.127, 0.172, 1], [0, 0, 0.128, 0.175, 1], [-0.06, 0, 0.12, 0.167, 1], [-0.115, 0, 0.07, 0.09, 1]] });
    for (const [s, k] of [[1, 0], [-1, 1]] as const) {
        const side = s * HIP;
        // Pantalón, muslo, rodilla, media, botín
        B.loft({ a: THI + k, b: PEL, region: REGION.shorts, tag: TAG.shorts, seg, sub, cz: s * 0.088, rings: [[0.03, 0, 0.088, 0.078, 0], [-0.03, 0, 0.112, 0.094, 0.25], [-0.09, 0.001, 0.113, 0.098, 0.6], [-0.17, 0.003, 0.108, 0.098, 0.9], [-0.25, 0.004, 0.106, 0.1, 1], [-0.295, 0.004, 0.108, 0.102, 1], [-0.285, 0.004, 0.09, 0.086, 1]] });
        B.loft({
            a: THI + k, b: SHI + k, region: REGION.skin, seg, sub, cz: side, rings: [[-0.2, 0.008, 0.08, 0.075, 1], [-0.3, 0.007, 0.073, 0.069, 1], [-0.38, 0.004, 0.061, 0.058, 1], [-0.42, 0.004, 0.057, 0.054, 0.85], [-0.455, 0.007, 0.058, 0.053, 0.5], [-0.49, 0.004, 0.053, 0.051, 0.15], [-0.53, -0.003, 0.053, 0.052, 0]],
            at: (y, th, p) => { p[2] += s * 0.007 * bump(y, -0.24, 0.08) * Math.max(0, s * Math.sin(th)); },
        });
        B.loft({ a: SHI + k, b: FOO + k, region: REGION.sock, seg, sub, cz: side, rings: [[-0.505, 0, 0.05, 0.048, 1], [-0.515, 0, 0.058, 0.056, 1], [-0.56, -0.005, 0.06, 0.057, 1], [-0.63, -0.012, 0.063, 0.057, 1], [-0.7, -0.01, 0.054, 0.049, 1], [-0.78, -0.005, 0.042, 0.039, 1], [-0.85, -0.002, 0.037, 0.035, 0.6], [-0.9, 0, 0.038, 0.034, 0]] });
        const boot = (x: number, h: number, w: number): Ring => [x, h, h, w, 1];
        B.loft({ a: FOO + k, b: FOO + k, region: REGION.boot, seg: thin, sub, n: 2.6, axis: 'x', cy: -0.97, cz: side, rings: [boot(-0.082, 0.026, 0.008), boot(-0.072, 0.038, 0.027), boot(-0.035, 0.052, 0.036), boot(0.005, 0.054, 0.037), boot(0.05, 0.043, 0.042), boot(0.105, 0.032, 0.046), boot(0.15, 0.024, 0.038), boot(0.178, 0.013, 0.012)] });
        // Manga, brazo, antebrazo, mano
        const z = s * SHO;
        B.loft({ a: UPP + k, b: TOR, region: REGION.sleeve, seg, sub, cz: z, rings: [[0.527, -0.002, 0.003, 0.003, 0.3], [0.522, -0.002, 0.034, 0.03, 0.35], [0.5, -0.001, 0.059, 0.052, 0.5], [0.46, 0, 0.07, 0.062, 0.75], [0.41, 0, 0.07, 0.063, 1], [0.35, 0.002, 0.065, 0.06, 1], [0.295, 0.002, 0.063, 0.059, 1], [0.302, 0.002, 0.05, 0.047, 1]] });
        B.loft({ a: UPP + k, b: FOR + k, region: REGION.skin, seg: thin, sub, cz: z, rings: [[0.36, 0.003, 0.053, 0.048, 1], [0.3, 0.005, 0.053, 0.046, 1], [0.25, 0.003, 0.046, 0.042, 0.95], [0.205, 0, 0.041, 0.041, 0.5], [0.165, 0.002, 0.043, 0.043, 0.1], [0.11, 0.003, 0.043, 0.041, 0], [0.03, 0.002, 0.034, 0.032, 0], [-0.045, 0.001, 0.028, 0.024, 0], [-0.08, 0.001, 0.027, 0.022, 0]] });
        B.loft({ a: HAN + k, b: FOR + k, region: REGION.hand, seg: thin, sub: Math.min(2, sub), cz: z, n: 2.5, rings: [[-0.06, 0.001, 0.024, 0.02, 0.3], [-0.09, 0.003, 0.033, 0.018, 1], [-0.13, 0.006, 0.04, 0.018, 1], [-0.17, 0.009, 0.038, 0.016, 1], [-0.215, 0.016, 0.03, 0.014, 1], [-0.24, 0.022, 0.006, 0.005, 1]], at: (y, _th, p) => { const d = Math.max(0, -0.12 - y); p[2] -= s * d * d * 1.1; } });
        if (q) B.loft({ a: HAN + k, b: HAN + k, region: REGION.hand, seg: 6, sub: 1, cz: z - s * 0.006, rings: [[-0.085, 0.022, 0.012, 0.011, 1], [-0.12, 0.046, 0.013, 0.012, 1], [-0.155, 0.058, 0.01, 0.01, 1], [-0.17, 0.061, 0.002, 0.002, 1]] });
    }
    // Pollera: una sola vuelta de tela. Cada costado sigue a su pierna y el medio queda entre las dos.
    {
        const n = Math.max(12, seg * 2), pts = [];
        for (const [y, r1, r2] of [[0.055, 0.129, 0.176], [0.02, 0.136, 0.183], [-0.04, 0.146, 0.192], [-0.1, 0.162, 0.204], [-0.165, 0.18, 0.217], [-0.235, 0.198, 0.23]]) pts.push(Array.from({ length: n + 1 }, (_, i) => {
            const th = (i / n) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), pl = 1 + 0.03 * Math.cos(th * 14) * Math.min(1, Math.max(0, 0.03 - y) * 5);
            return { p: [c * r1 * pl, y, sn * r2 * pl], c: [0, y, 0], w: 0.5 + 0.5 * Math.max(-1, Math.min(1, sn * 3.6)) };
        }));
        B.grid(pts, THI, THI + 1, REGION.shorts, TAG.skirt);
    }
    return B.done();
}

/* ---------- los huesos de cada jugador ---------- */
type V3 = [number, number, number];
/** Texeles por fila: tres por hueso y seis de colores y datos. */
export const ROW = BONES * 3 + 11;
export const MAX_BODIES = 32;
/** Media pelota de rugby en metros, de largo y de ancho: apenas más grande que la real, para que se lea de lejos. */
export const BALL = [0.165, 0.108] as const;
const S = Array.from({ length: 6 }, ident), SHOES: RGB[] = [[0.08, 0.08, 0.09], [0.93, 0.93, 0.9], [0.95, 0.36, 0.12], [0.75, 0.9, 0.15]];
const copy = (o: M4, m: M4) => { o.set(m); return o; };
const LOOKS = new Map<string, RGB>();
const color = (hex: string) => { let c = LOOKS.get(hex); if (!c) LOOKS.set(hex, c = rgb(hex)); return c; };

/** Gira los tres ejes lo justo para llevar la dirección `a` a la `b`. */
function swing(X: V3, Y: V3, Z: V3, a: V3, b: V3) {
    const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], k = 1 / Math.max(0.02, 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
    for (const w of [X, Y, Z]) {
        const p = y * w[2] - z * w[1], q = z * w[0] - x * w[2], r = x * w[1] - y * w[0];
        w[0] += p + (y * r - z * q) * k; w[1] += q + (z * p - x * r) * k; w[2] += r + (x * q - y * p) * k;
    }
}

export class Rig {
    data = new Float32Array(ROW * MAX_BODIES * 4); n = 0;
    private bone(j: number, m: M4, sx = 1, sz = 1, sy = 1) {
        const o = (this.n * ROW + j * 3) * 4, [bx, by, bz] = BIND[j], d = this.data;
        for (let r = 0; r < 3; r++) { const x = m[r] * sx, y = m[4 + r] * sy, z = m[8 + r] * sz; d[o + r * 4] = x; d[o + r * 4 + 1] = y; d[o + r * 4 + 2] = z; d[o + r * 4 + 3] = m[12 + r] - x * bx - y * by - z * bz; }
    }
    private tint(j: number, c: RGB, w: number) { const o = (this.n * ROW + BONES * 3 + j) * 4; this.data[o] = c[0]; this.data[o + 1] = c[1]; this.data[o + 2] = c[2]; this.data[o + 3] = w; }

    /** La pelota en las manos del que la lleva: posición y giro, pegados al torso. */
    held: M4 | null = null;
    /**
     * Brazo que llega a un punto del mundo: dos huesos y un codo que apunta hacia `pole` (en el torso). Los huesos
     * giran lo mínimo, sin torcerse sobre su eje: si no, la manga y el codo se estrangulan.
     */
    private grip(T: M4, k: number, s: number, sz: number, goal: V3, pole: V3, tall: number, arm: number, fist: boolean) {
        const q = tall * tall, g = [goal[0] - T[12], goal[1] - T[13], goal[2] - T[14]], A = 0.28, F = 0.35, sh: V3 = [0, 0.485, s * sz];
        const d = [0, 1, 2].map((c) => (g[0] * T[c * 4] + g[1] * T[c * 4 + 1] + g[2] * T[c * 4 + 2]) / q - sh[c]) as V3;
        const l = Math.hypot(...d) || 1, r = Math.min(A + F - 0.012, Math.max(0.17, l)); for (let c = 0; c < 3; c++) d[c] /= l;
        const dot = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2], b = pole.map((x, c) => x - d[c] * dot), bl = Math.hypot(...b) || 1;
        const a = (A * A + r * r - F * F) / (2 * r), h = Math.sqrt(Math.max(0, A * A - a * a));
        const e = d.map((x, c) => x * a + (b[c] / bl) * h) as V3, up = e.map((x) => x / A) as V3, fo = d.map((x, c) => (x * r - e[c]) / F) as V3;
        const X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0], Z: V3 = [0, 0, 1], u = S[3];
        const put = (o: V3) => { for (let i = 0; i < 3; i++) { u[i] = T[i] * X[0] + T[4 + i] * X[1] + T[8 + i] * X[2]; u[4 + i] = T[i] * Y[0] + T[4 + i] * Y[1] + T[8 + i] * Y[2]; u[8 + i] = T[i] * Z[0] + T[4 + i] * Z[1] + T[8 + i] * Z[2]; u[12 + i] = T[12 + i] + T[i] * o[0] + T[4 + i] * o[1] + T[8 + i] * o[2]; } };
        swing(X, Y, Z, [0, -1, 0], up); put(sh); this.bone(UPP + k, u, arm, arm);
        swing(X, Y, Z, up, fo); put([sh[0] + e[0], sh[1] + e[1], sh[2] + e[2]]); this.bone(FOR + k, u, arm, arm);
        move(u, 0, -0.28, 0); if (fist) this.bone(HAN + k, u, 1.05, 1.9, 0.66); else this.bone(HAN + k, u);
    }
    begin() { this.n = 0; this.held = null; }

    /** Suma un jugador. `stick` es dónde apoya el palo (la pelota, si la lleva). */
    add(out: Batches, v: View, sport: Sport, d: Dress, holder: boolean, female: boolean, stick: { x: number; y: number; z: number } | null) {
        if (this.n >= MAX_BODIES) return;
        const p = poseOf(v, sport, holder), hk = sport === 'hockey', n = v.num ?? v.slot, fwd = !hk && n < 8, prop = !hk && n < 3, lock = !hk && (n === 3 || n === 4);
        const tall = (female ? 0.97 : 1.045) * (lock ? 1.07 : prop ? 0.985 : 1) * (1 + (((v.i * 37) % 11) - 5) * 0.004);
        const bulk = (female ? 0.9 : 1) * (hk ? 0.93 : 0.97 + v.fue * 0.13 + (fwd ? 0.05 : 0)), belly = bulk * (prop ? 1.09 : 1), leg = bulk * (hk ? 1 : 1.1), arm = bulk * (hk ? 1.04 : 1.15);
        const reach = (l: [number, number]) => 0.45 * Math.cos(l[0]) + 0.45 * Math.cos(l[0] - l[1]) + 0.07;
        const [root, T, m, u, K] = S; root.fill(0); root[0] = root[5] = root[10] = root[15] = 1;
        move(root, v.x, v.lift, v.z); rotY(root, -v.dir); scale(root, tall, tall, tall);
        const sp = Math.hypot(v.vx, v.vz), hop = v.anim === 'joy' && sp < 2.6 ? Math.abs(Math.sin(v.at * 5 + v.i * 1.3)) * 0.22 : 0;
        move(root, 0, (p.h ?? Math.max(reach(p.legR), reach(p.legL))) + hop, 0);
        if (p.roll) rotX(root, p.roll);
        if (p.pitch) rotZ(root, -p.pitch);
        this.bone(PEL, root, belly, bulk);
        for (const [s, l, k] of [[1, p.legR, 0], [-1, p.legL, 1]] as [number, [number, number], number][]) {
            copy(m, root); move(m, 0, 0, s * HIP * bulk); if (p.open[k]) rotX(m, -s * p.open[k]); rotZ(m, l[0]); this.bone(THI + k, m, leg, leg);
            move(m, 0, -0.45, 0); rotZ(m, -l[1]); this.bone(SHI + k, m, leg, leg);
            if (v.gk) { copy(K, m); move(K, 0.05, -0.19, 0); out.limb.add(scale(move(K, 0, 0.27, 0), 0.105, 0.5, 0.125), d.a); }
            // El pie busca quedar plano cuando pisa y cae cuando está en el aire.
            move(m, 0, -0.45, 0); rotZ(m, Math.max(-0.7, Math.min(0.35, l[1] - l[0] > 0.3 ? -0.45 : l[1] - l[0]))); this.bone(FOO + k, m, v.gk ? 1.25 : 1, v.gk ? 1.5 : 1);
        }
        copy(T, root); rotZ(T, -p.lean); rotY(T, p.twist);
        this.bone(TOR, T, belly * (v.gk ? 1.2 : 1), bulk * (v.gk ? 1.12 : 1));
        copy(m, T); move(m, BIND[HEAD][0], BIND[HEAD][1], 0); rotZ(m, p.lean * 0.6 - p.head + p.pitch * 0.4);
        const hd = female ? 0.95 : 1; this.bone(HEAD, m, hd, hd, hd);
        if (v.gk) { copy(K, m); move(K, 0.088, -0.022, 0); out.ball.add(scale(K, 0.045, 0.085, 0.078), [0.13, 0.13, 0.15]); }
        move(m, BIND[TAIL][0] - BIND[HEAD][0], BIND[TAIL][1] - BIND[HEAD][1], 0); rotZ(m, -0.12 - Math.min(0.95, sp * 0.1) + Math.sin(v.phase * 2) * 0.1 * Math.min(1, sp / 4)); this.bone(TAIL, m);
        let hx = 0, hy = 0, hz = 0;
        // Lo que agarran las manos: el palo o la pelota. Los brazos se resuelven hacia ahí.
        const on = (x: number, y: number, z: number): V3 => [T[12] + x * T[0] + y * T[4] + z * T[8], T[13] + x * T[1] + y * T[5] + z * T[9], T[14] + x * T[2] + y * T[6] + z * T[10]];
        const down = v.anim === 'dive' || v.anim === 'save' || v.anim === 'fall', armed = hk && v.anim !== 'joy' && v.anim !== 'sad';
        let right: V3 | null = null, left: V3 | null = null, tip: V3 | null = null, top: V3 | null = null;
        if (armed) {
            const sw = v.anim === 'swing' || v.anim === 'flick' || v.anim === 'back' || v.anim === 'scoop', f = sw ? mix(0.7, 1.1, ease(v.at / 0.24)) : 0.75, sd = sw ? mix(0.2, 0, ease(v.at / 0.24)) : 0.35;
            tip = stick ? [stick.x, stick.y, stick.z] : [v.x + Math.cos(v.dir) * f - Math.sin(v.dir) * sd, sw ? 0.06 + Math.max(0, Math.abs(f) - 0.7) * 1.2 : sp > 3 ? 0.2 : 0.06, v.z + Math.sin(v.dir) * f + Math.cos(v.dir) * sd];
            if (!down && !v.gk) {
                const a = on(0.32, sw ? 0.14 : 0.2, 0.03), d: V3 = [a[0] - tip[0], a[1] - tip[1], a[2] - tip[2]], l = Math.hypot(...d) || 1, max = stick ? 1.35 : 1.15;
                for (let i = 0; i < 3; i++) d[i] /= l;
                if (l > max) tip = [a[0] - d[0] * max, Math.max(0.04, a[1] - d[1] * max), a[2] - d[2] * max];
                const up = Math.max(0, 0.93 - l), low = sw || v.anim === 'pass' ? 0.13 : 0.36, along = (k: number): V3 => [a[0] - d[0] * k, a[1] - d[1] * k, a[2] - d[2] * k];
                top = along(-0.05 - up); left = along(0); right = along(low);
            }
        } else if (!hk && holder && v.anim !== 'pass' && v.anim !== 'kick' && v.anim !== 'dive' && v.anim !== 'jump') {
            const run = (sp > SPRINT || v.anim === 'fend' || v.anim === 'step') && v.anim !== 'fall', h = copy(ident(), T), w = 0.2 * bulk;
            // Corriendo va contra las costillas: el antebrazo por abajo y la mano en la punta. Si no, una palma de cada lado.
            if (run) { move(h, 0.1, 0.265, w + 0.045); rotY(h, 0.16); rotZ(h, -0.12); right = on(0.235, 0.185, w + 0.07); }
            else { move(h, 0.3, 0.2, 0); rotZ(h, 0.3); right = on(0.3, 0.185, BALL[1] + 0.012); left = on(0.3, 0.185, -BALL[1] - 0.012); }
            this.held = h;
        }
        for (const [s, a, k] of [[1, p.armR, 0], [-1, p.armL, 1]] as [number, V3, number][]) {
            const goal = s > 0 ? right : left;
            // El codo va hacia afuera del cuerpo; con la pelota bajo el brazo, hacia atrás.
            if (goal) { this.grip(T, k, s, SHO * bulk, goal, hk ? (s > 0 ? [-0.7, -0.2, 0.75] : [-0.1, 0.1, -1]) : left ? [-0.6, -0.5, s * 0.8] : [-1, 0.1, 0.35], tall, arm, hk); continue; }
            copy(u, T); move(u, 0, 0.485, s * SHO * bulk); rotX(u, -s * (a[0] > 1.57 ? -a[1] : a[1])); // con el brazo arriba, afuera es para el otro lado
            rotZ(u, a[0] + p.lean * (hk ? 0.55 : 0.2)); this.bone(UPP + k, u, arm, arm);
            move(u, 0, -0.28, 0); rotZ(u, a[2]); this.bone(FOR + k, u, arm, arm);
            move(u, 0, -0.28, 0); rotZ(u, 0.12 + a[2] * 0.12); this.bone(HAN + k, u, v.gk ? 1.7 : 1, v.gk ? 2 : 1);
            if (s === 1) { hx = u[12] - u[4] * 0.08; hy = u[13] - u[5] * 0.08; hz = u[14] - u[6] * 0.08; }
        }
        const st = v.look.style, cap = v.gk || (st === 2 && fwd), mask = (cap ? 1 << TAG.cap : st === 0 ? 1 << TAG.short : st === 1 ? 1 << TAG.long : st === 3 ? (1 << TAG.short) | (1 << TAG.tail) : 0) | (hk && female && !v.gk ? 1 << TAG.skirt : 1 << TAG.shorts);
        const beard = !female && (v.i * 7 + v.slot * 3) % 5 < 2 ? 1 : 0;
        this.tint(0, d.a, d.mat); this.tint(1, d.b, v.dorsal ?? v.slot + 1); this.tint(2, d.shorts, mask); this.tint(3, d.sock, beard);
        this.tint(4, color(v.look.skin), v.gk ? 1 : 0); this.tint(5, v.gk ? d.a : cap ? [0.09, 0.09, 0.1] : color(v.look.hair), (v.i * 5) % SHOES.length);
        this.tint(6, d.collar, d.side ? 1 : 0); this.tint(7, d.cuff, 0); this.tint(8, d.side ?? d.a, 0); this.tint(9, d.c, 0); this.tint(10, d.d, 0);
        this.n++;
        if (tip) {
            const [tx, ty, tz] = tip, t0 = top ?? [hx, hy + 0.14, hz];
            beam(out, t0[0], t0[1], t0[2], tx, ty, tz, 0.018, [0.12, 0.12, 0.14]);
            // La empuñadura, más gruesa y del color del equipo.
            if (top) beam(out, t0[0], t0[1], t0[2], t0[0] + (tx - t0[0]) * 0.3, t0[1] + (ty - t0[1]) * 0.3, t0[2] + (tz - t0[2]) * 0.3, 0.023, d.b);
            // La cabeza del palo: el gancho.
            const c = Math.cos(v.dir), sn = Math.sin(v.dir), ink: RGB = lum('#' + d.b.map((q) => Math.round(q * 255).toString(16).padStart(2, '0')).join('')) < 0.2 ? [0.95, 0.95, 0.93] : d.b;
            beam(out, tx + c * 0.1, ty + 0.035, tz + sn * 0.1, tx, ty - 0.01, tz, 0.02, ink);
        }
    }
}
