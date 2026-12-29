/*
 * Lo que comparten los dibujos: matrices, lotes de piezas instanciadas y las poses de cada animación del motor.
 * El cuerpo está en body.ts. No sabe nada de WebGL.
 */
import type { Anim, Seña } from '../match/core.ts';
import { dibujo, lum, PATTERNS, rgb, tercero, type Kit, type Look, type Sport } from '../data/model.ts';

/* ---------- matrices (columna mayor) ---------- */
export type M4 = Float32Array;
export const ident = (): M4 => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
export function mul(a: M4, b: M4, o: M4 = new Float32Array(16)): M4 {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
}
export function move(m: M4, x: number, y: number, z: number): M4 { for (let i = 0; i < 4; i++) m[12 + i] += m[i] * x + m[4 + i] * y + m[8 + i] * z; return m; }
export function scale(m: M4, x: number, y: number, z: number): M4 { for (let i = 0; i < 4; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; } return m; }
function rot(m: M4, a: number, p: number, q: number): M4 {
    const c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < 4; i++) { const u = m[p + i], v = m[q + i]; m[p + i] = u * c + v * s; m[q + i] = v * c - u * s; }
    return m;
}
/** Alrededor del eje lateral: positivo lleva un miembro colgante hacia adelante. */
export const rotZ = (m: M4, a: number) => rot(m, a, 0, 4);
export const rotX = (m: M4, a: number) => rot(m, a, 4, 8);
export const rotY = (m: M4, a: number) => rot(m, a, 8, 0);

/* ---------- lotes ---------- */
export type RGB = [number, number, number];
export const STRIDE = 24; // matriz 16 + color 3 + material + color 3 + dato
export class Batch {
    data: Float32Array; n = 0;
    constructor(cap = 256) { this.data = new Float32Array(cap * STRIDE); }
    add(m: M4, a: RGB, mat = 0, b: RGB = a, extra = 0) {
        if ((this.n + 1) * STRIDE > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
        const o = this.n * STRIDE, d = this.data;
        d.set(m, o); d[o + 16] = a[0]; d[o + 17] = a[1]; d[o + 18] = a[2]; d[o + 19] = mat; d[o + 20] = b[0]; d[o + 21] = b[1]; d[o + 22] = b[2]; d[o + 23] = extra;
        this.n++;
    }
}
export type MeshId = 'limb' | 'ball' | 'fan' | 'box' | 'ring';
export type Batches = Record<MeshId, Batch>;
export const batches = (): Batches => ({ limb: new Batch(1024), ball: new Batch(512), fan: new Batch(64), box: new Batch(256), ring: new Batch(8) });

/** Lo que hace falta de un cuerpo para dibujarlo (y para guardarlo en la repetición). */
export interface View { i: number; team: 0 | 1; slot: number; x: number; z: number; dir: number; vx: number; vz: number; anim: Anim; at: number; phase: number; lift: number; side: number; tie: number; how: number; hug: number; fue: number; out: number; look: Look; gk: boolean; /** El árbitro: qué seña hace y con qué brazo (1 derecho). */ juez?: { cual: Seña | null; at: number; brazo: number }; /** El número de la espalda. Sin él, `slot` + 1. */ dorsal?: number; /** El puesto como en el XV (0 pilar, 8 medio scrum): manda en la contextura. Sin él, vale `slot`. */ num?: number; /** Posa para la foto: sin casquito. */ photo?: boolean; /** El apellido, para la espalda, y en qué celda de la textura quedó pintado (desde 1). */ name?: string; tag?: number }

const DARK: RGB = [0.07, 0.07, 0.08];
export interface Dress { a: RGB; b: RGB; shorts: RGB; sock: RGB; mat: number; /** Cuello, puños, costado (si lleva) y los otros dos colores. */ collar: RGB; cuff: RGB; side: RGB | null; c: RGB; d: RGB }
export function dressOf(kit: Kit): Dress {
    const pat = dibujo(kit);
    return { a: rgb(kit.a), b: rgb(kit.b), shorts: rgb(kit.shorts), sock: rgb(kit.sock ?? kit.a), mat: 1 + Math.max(0, PATTERNS.findIndex((p) => p.id === pat)),
        collar: rgb(kit.collar ?? kit.b), cuff: rgb(kit.cuff ?? kit.b), side: kit.side ? rgb(kit.side) : null, c: rgb(kit.c ?? (pat === 'cuartos' ? kit.b : pat === 'tres' || pat === 'tresb' ? tercero(kit) : kit.a)), d: rgb(kit.d ?? kit.a) };
}
/** El árbitro, del color que menos se parezca a los dos equipos y al arquero. */
export function judgeDress(kits: Kit[]): Dress {
    const gk = keeperDress(kits).a, d = (x: string, q: RGB) => { const p = rgb(x); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, near = (x: string) => Math.min(...kits.flatMap((k) => [d(x, rgb(k.a)), d(x, rgb(k.b))]), d(x, gk));
    const c = ['#f2d21b', '#e8447c', '#22b7cf', '#8bd346'].sort((x, y) => near(y) - near(x))[0];
    return { a: rgb(c), b: DARK, shorts: DARK, sock: DARK, mat: 1, collar: DARK, cuff: DARK, side: null, c: DARK, d: DARK };
}
/** El arquero va de un color que no se confunda con ninguno de los dos. */
export function keeperDress(kits: Kit[]): Dress {
    const opts = ['#e8ff3c', '#ff7a1a', '#ff4fa3', '#33e0c8'];
    const d = (x: string, y: string) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
    const c = opts.slice().sort((x, y) => Math.min(...kits.map((k) => d(y, k.a))) - Math.min(...kits.map((k) => d(x, k.a))))[0];
    return { a: rgb(c), b: DARK, shorts: DARK, sock: DARK, mat: 1, collar: DARK, cuff: DARK, side: null, c: DARK, d: DARK };
}

export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface Pose {
    pitch: number; roll: number; h: number | null; lean: number; twist: number; side: number; head: number;
    /** [adelante, afuera, codo] */ armR: [number, number, number]; armL: [number, number, number];
    /** [muslo, rodilla] */ legR: [number, number]; legL: [number, number];
    /** Cuánto se abre cada pierna: [derecha, izquierda]. */ open: [number, number];
}

/** Las señas del reglamento, de la cintura para arriba: las piernas siguen corriendo si está en movimiento. Cada brazo es [adelante, afuera, codo]. */
function seña(p: Pose, j: NonNullable<View['juez']>) {
    if (!j.cual) return;
    const k = ease(j.at / 0.28), up: Pose['armR'] = [2.95, 0.12, 0.08], out: Pose['armR'] = [0.1, 1.5, 0.05], rest: Pose['armR'] = [0.05, 0.14, 0.2];
    const wave = Math.sin(j.at * 7) * 0.35, card = j.cual === 'amarilla' || j.cual === 'roja' || j.cual === 'verde';
    const one: Pose['armR'] = j.cual === 'try' || card ? up : j.cual === 'penal' ? [0.2, 2.25, 0.05] : j.cual === 'libre' ? [0.1, 1.5, 1.55] : j.cual === 'ventaja' ? [0.35, 1.25, 0.05] : j.cual === 'knock' ? [2.8 + wave * 0.5, 0.2 + wave, 0.25] : j.cual === 'forward' ? [1.3 + wave, 0.35, 0.6] : out;
    // Hockey: en el gol y en el corto van los dos brazos juntos hacia el lugar; en el penal, uno al punto y el otro arriba.
    const other: Pose['armR'] = j.cual === 'gol' || j.cual === 'corto' ? [1.45, -0.55, 0.05] : j.cual === 'stroke' ? up : rest;
    const set = (a: Pose['armR'], b: Pose['armR']) => { for (let i = 0; i < 3; i++) a[i] = mix(a[i], b[i], k); };
    set(j.brazo > 0 ? p.armR : p.armL, one); set(j.brazo > 0 ? p.armL : p.armR, other); p.lean = mix(p.lean, 0.02, k); p.head = mix(p.head, 0, k); p.twist = mix(p.twist, j.cual === 'gol' || j.cual === 'corto' ? -j.brazo * 0.6 : 0, k);
}
/** Desde esta velocidad la pelota va bajo un brazo y el otro corre libre. */
export const SPRINT = 5.2;
/** A mitad de camino entre el piso y estar parado: boca abajo, manos al piso y una rodilla adelante; de espaldas, primero se sienta. */
function rise(p: Pose, w: number, back: boolean) {
    if (w <= 0) return;
    const to = (a: number[], b: number[]) => { for (let k = 0; k < b.length; k++) a[k] = mix(a[k], b[k], w); };
    p.pitch = mix(p.pitch, back ? 0.05 : 0.72, w); p.roll = mix(p.roll, 0, w); p.lean = mix(p.lean, back ? 0.95 : 0.62, w); p.head = mix(p.head, back ? 0 : -0.45, w); p.h = mix(p.h ?? 0.9, back ? 0.3 : 0.54, w);
    to(p.armR, back ? [-0.5, 0.5, 0.2] : [1.35, 0.15, 0.2]); to(p.armL, back ? [0.9, 0.2, 0.8] : [1.35, 0.15, 0.2]); to(p.legR, back ? [1.75, 2.3] : [1.95, 1.6]); to(p.legL, back ? [1.45, 2.35] : [0.6, 1.75]);
}

export function poseOf(v: View, sport: Sport, holder: boolean, /** Cuánto baja en el ruck. */ deep = 0.62 + (v.i % 3) * 0.07): Pose {
    const sp = Math.hypot(v.vx, v.vz), s = Math.min(1, sp / 7.5), ph = v.phase, t = v.at;
    const hk = sport === 'hockey';
    const sw = Math.sin(ph), A = 0.12 + 0.85 * s;
    const idle = Math.sin(ph * 0.3 + v.i) * 0.02;
    const p: Pose = {
        pitch: 0, roll: 0, h: null, open: [0, 0], lean: 0.06 + 0.26 * s + idle, twist: sw * 0.22 * s, side: 0, head: 0.05,
        armR: [-sw * A * 0.95, 0.16, 0.45 + 1.1 * s], armL: [sw * A * 0.95, 0.16, 0.45 + 1.1 * s],
        legR: [sw * A + 0.08, 0.16 + s * (0.75 - Math.cos(ph) * 0.75)], legL: [-sw * A + 0.08, 0.16 + s * (0.75 + Math.cos(ph) * 0.75)],
    };
    if (hk) {
        // Con la pelota va agachado sobre el palo; sin ella corre erguido.
        const low = holder ? 1 : 0.35; p.lean += 0.34 * low; p.legR[1] += 0.3 * low; p.legL[1] += 0.3 * low; p.legR[0] += 0.18 * low; p.legL[0] += 0.18 * low; p.head = 0.3 * low;
        p.twist *= 0.5;
        p.armR = [0.55, -0.1, 0.35]; p.armL = [0.95, -0.25, 0.55];
    } else if (holder) { p.armR = [0.55, -0.05, 1.75]; if (sp <= SPRINT) p.armL = [0.35 + sw * 0.3 * s, 0.1, 1.6]; }
    if (v.juez) { seña(p, v.juez); return p; }
    switch (v.anim) {
        case 'pass': {
            const k = ease(t / 0.28), d = v.side || 1;
            if (hk) { p.twist = mix(-0.05, 0.6, k); // la bocha ya salió: del impacto para adelante
                p.armR = [0.9, -0.1, 0.2]; p.armL = [1, -0.2, 0.3]; break; }
            p.twist = -d * mix(-0.5, 0.8, k); p.armR = [mix(0.5, 1.35, k), d > 0 ? 0.35 : -0.35, mix(1.3, 0.15, k)]; p.armL = [mix(0.5, 1.35, k), d > 0 ? -0.35 : 0.35, mix(1.3, 0.15, k)];
            break;
        }
        case 'kick': {
            const k = ease((t + (hk ? 0 : 0.13)) / 0.3), back = ease((t - 0.35) / 0.4); // el pie ya va en camino cuando sale la pelota
            if (hk) { p.twist = mix(-1, 0.9, k); p.armR = [1, 0, 0.1]; p.armL = [1.1, -0.2, 0.2]; break; }
            p.legR = [mix(mix(-0.8, 1.55, k), 0.1, back), mix(mix(1.3, 0.1, k), 0.2, back)]; p.legL = [0, 0.2];
            p.lean = mix(0.2, -0.25, k) * (1 - back); p.armL = [mix(0.4, 1.3, k), 0.9, 0.2]; p.armR = [mix(0.6, -0.8, k), 0.7, 0.3];
            break;
        }
        case 'dive': case 'save': {
            // El que falló se levanta antes; el que tackleó espera a soltar.
            const k = ease(t / 0.22), t0 = v.tie >= 0 ? 0.78 : 0.6, up = ease((t - t0 - 0.2) / 0.27);
            if (v.tie >= 0 && v.how) {
                // De frente: clava el hombro, lo aguanta y cae para atrás. De atrás: lo abraza y se le cuelga.
                const front = v.how === 1, d = ease((t - (front ? 0.3 : 0)) / (front ? 0.32 : 0.24)) * (1 - up);
                p.pitch = d * (front ? -1.2 : 1.15); p.h = mix(front ? 0.7 : 0.8, front ? 0.22 : 0.3, d); p.lean = mix(front ? 1.2 : 0.7, front ? -0.05 : 0.15, d) * k; p.head = front ? 0.25 : -0.2; p.twist = 0;
                p.armR = p.armL = front ? [mix(1.4, 0.5, d), mix(0.4, 0.8, d), 0.5] : [1.4, 0.4, 0.5]; p.legR = [mix(1, front ? 0.5 : -0.05, d), mix(1.3, front ? 0.9 : 0.3, d)]; p.legL = [mix(-0.35, front ? 0.15 : -0.2, d), 0.5];
            } else if (v.anim === 'save') {
                p.roll = v.side * 1.35 * k * (1 - up); p.h = mix(0.9, 0.42, k * (1 - up));
                p.armR = p.armL = [mix(0.4, 0.6, up), mix(1.9, 0.4, up), mix(0.1, 0.6, up)]; p.legR = [0.2, 0.3]; p.legL = [mix(0.5, 0.1, up), mix(0.9, 0.25, up)]; p.lean = 0.1;
            } else {
                p.pitch = 1.42 * k * (1 - up); p.h = mix(0.88, 0.24, k * (1 - up)); p.lean = 0.12 * up; p.head = -0.5 * (1 - up);
                p.armR = p.armL = [mix(2.5, 0.7, up), 0.35, mix(0.3, 0.7, up)]; p.legR = [mix(-0.1, 0.25, up), 0.35]; p.legL = [mix(0.15, 0, up), mix(0.6, 0.15, up)]; p.twist = 0;
            }
            if (v.anim === 'dive') rise(p, ease((t - t0) / 0.22) * (1 - up), v.tie >= 0 && v.how === 1);
            break;
        }
        case 'fall': {
            const k = ease(t / 0.3), up = ease((t - 1.3) / 0.3);
            p.pitch = 1.35 * k * (1 - up); p.roll = v.side * 0.5 * k; p.h = mix(0.88, 0.26, k * (1 - up));
            if (v.how === 1) { const d = ease((t - 0.26) / 0.32) * (1 - up); p.pitch = 1.2 * d; p.h = mix(0.84, 0.27, d); p.roll *= 1.6; } // primero se dobla sobre el hombro
            if (v.how === 3) { p.pitch = -1.35 * k * (1 - up); p.roll = 0; } // lo llevaron puesto: cae de espaldas
            p.lean = (v.how === 3 ? -0.25 : v.how === 1 ? mix(0.8, 0.35, ease((t - 0.26) / 0.32)) : 0.35) * k; p.legR = [mix(0.9, 0.35, up), mix(1.3, 0.5, up)]; p.legL = [mix(0.4, 0, up), mix(0.8, 0.15, up)]; p.armR = [mix(1.1, 0.6, up), 0.2, 0.9]; p.armL = [mix(1.2, 0.6, up), 0.1, mix(1.2, 0.9, up)]; p.twist = 0;
            if (v.how === 3) { const d = ease((t - 0.2) / 0.35); p.armR = [mix(1.2, 0.25, d), mix(0.4, 1.1, d), 0.5]; p.armL = [mix(1.3, 0.1, d), mix(0.4, 0.9, d), 0.7]; } // manotea y abre los brazos en el piso
            rise(p, ease((t - 1.05) / 0.25) * (1 - up), v.how === 3);
            break;
        }
        case 'bind': {
            // La espalda va derecha y casi acostada, con la cadera a la altura de los hombros: se dobla en la cadera, no en la cintura.
            // En el scrum `how` es el puesto (desde uno) y `hug` cuánto bajó, de parado a trabado. En el ruck se entra a media altura.
            const r = v.how - 1, k = v.how ? v.hug : deep, low = v.how ? [0.8, 0.79, 0.8, 0.74, 0.74, 0.7, 0.7, 0.78][r] ?? 0.78 : 0.8;
            p.pitch = mix(0.12, 1.14, k); p.lean = mix(0.22, 0.32, k); p.twist = 0; p.h = mix(0.93, low, k);
            p.head = mix(0.1, r < 0 ? 0.1 : r < 3 ? 0.22 : r === 5 || r === 6 ? 0.12 : 0.5, k);
            p.legR = [p.pitch + 0.45 * k, 0.15 + 1.05 * k]; p.legL = [p.pitch + 0.1 * k, 0.15 + 0.75 * k];
            p.armR = [1.5, 0.3, 0.5]; p.armL = [1.5, 0.3, 0.5];
            break;
        }
        case 'jump': p.lean = -0.05; p.armR = [2.95, 0.1, 0.15]; p.armL = [2.95, 0.1, 0.15]; p.legR = [0.15, 0.25]; p.legL = [0.05, 0.35]; p.twist = 0; p.head = -0.35; break;
        case 'grab': if (!hk) { p.armR = [1.25, 0.05, 0.35]; p.armL = [1.25, 0.05, 0.35]; } break;
        case 'joy': {
            if (!hk && s > 0.35) {
                // Cada uno festeja a su manera: el puño arriba, los brazos abiertos o los dos en alto.
                const b = Math.sin(t * 9 + v.i) * 0.12, k = v.i % 3; p.head = -0.15;
                if (k === 0) p.armR = [2.8 + b, 0.15, 0.4 + b * 2]; else if (k === 1) { p.armR = [0.35, 1.4 + b, 0.25]; p.armL = [0.35, 1.4 + b, 0.25]; } else { p.armR = [2.85 + b, 0.5, 0.25]; p.armL = [2.85 - b, 0.5, 0.25]; }
                break;
            }
            if (s > 0.35) { p.armR = [2.6, 0.7, 0.15]; p.armL = [2.6, 0.7, 0.15]; break; }
            const j = Math.abs(Math.sin(t * 5 + v.i * 1.3));
            p.h = null; p.lean = -0.08; p.armR = [2.6 + j * 0.3, 0.45, 0.3]; p.armL = [2.6 + j * 0.3, 0.45, 0.3]; p.legR = [0.3 * (1 - j), 0.6 * (1 - j) + 0.1]; p.legL = [0.3 * (1 - j), 0.6 * (1 - j) + 0.1]; p.head = -0.3; p.twist = 0;
            break;
        }
        case 'sad': p.lean = 0.16; p.head = 0.7; p.armR = [-0.35, 0.75, 1.5]; p.armL = [-0.35, 0.75, 1.5]; break;
        case 'swing': {
            const k = ease(t / 0.24);
            p.twist = mix(-0.1, 1.15, k); p.lean = 0.5; p.armR = [1.1, 0.1, 0.05]; p.armL = [1.25, -0.2, 0.1]; p.legL = [0.6, 0.5]; p.legR = [-0.45, 0.5];
            break;
        }
        case 'step': case 'dribble': {
            // Clava la pierna de afuera y el cuerpo se va para el otro lado.
            const d = v.side || 1, n = v.anim === 'step' ? 0.44 : 0.46, fake = Math.sin(Math.min(1, t / 0.15) * Math.PI) * 0.6, k = Math.sin(ease((t - 0.06) / (n - 0.06)) * Math.PI), out: [number, number] = [0.05, 0.22], inn: [number, number] = [1.25, 1.95];
            p.roll = d * (0.3 * k - 0.14 * fake); p.twist = -d * (0.35 * k - 0.4 * fake); p.lean = hk ? 0.62 : 0.34; p.head = hk ? 0.1 : -0.05;
            p.legR = d > 0 ? inn : out; p.legL = d > 0 ? out : inn; p.open = d > 0 ? [0.1, 0.3 * k] : [0.3 * k, 0.1]; p.armL = [0.5, 0.95, 0.6];
            if (!hk) {
                // Primero vende el otro lado con los hombros y la cabeza; después clava, baja la cadera y sale empujando con toda la pierna.
                const sold = Math.sin(Math.min(1, t / 0.19) * Math.PI), push: [number, number] = [mix(0.05, -0.12, k), 0.22 + 0.38 * sold + 0.1 * k];
                p.roll = d * (0.4 * k - 0.24 * sold); p.twist = -d * (0.42 * k - 0.5 * sold); p.lean = 0.34 + 0.16 * sold + 0.06 * k; p.head = -0.12;
                if (d > 0) { p.legL = push; p.open = [0.1, 0.44 * k + 0.12 * sold]; } else { p.legR = push; p.open = [0.44 * k + 0.12 * sold, 0.1]; }
                p.armL = [0.45 + 0.3 * sold, 0.85 + 0.35 * k, 0.55];
            }
            break;
        }
        case 'amague': { const k = ease(t / 0.13) * (1 - ease((t - 0.27) / 0.18)); p.twist = -(v.side || 1) * 0.6 * k; p.lean = 0.3; p.armR = p.armL = [mix(0.6, 1.3, k), 0, mix(1.4, 0.3, k)]; break; }
        case 'fend': { const k = ease(t / 0.12) * (1 - ease((t - 0.46) / 0.16)); p.twist = -0.5 * k; p.lean = 0.3; p.armL = [mix(0.6, 2, k), -0.05, mix(1.4, 0.04, k)]; break; }
        case 'charge': { const k = ease(t / 0.1) * (1 - ease((t - 0.42) / 0.18)); // Entra con el hombro libre y la pelota del otro lado; el antebrazo adelante del pecho y la vista arriba.
            p.twist = -0.42 * k; p.roll = -0.1 * k; p.lean = mix(0.3, 0.6, k); p.head = -0.42 * k; p.h -= 0.1 * k; p.armL = [mix(0.6, 1.25, k), -0.1 * k, mix(1.4, 1.95, k)]; p.armR = [mix(0.6, 0.9, k), 0.1, mix(1.4, 1.8, k)]; break; }
        case 'lift': { const k = ease(t / 0.3); p.lean = mix(0.35, -0.02, k); p.head = -0.45 * k; p.twist = 0; p.legR = [mix(0.8, 0.12, k), mix(1.2, 0.15, k)]; p.legL = [mix(0.8, -0.1, k), mix(1.2, 0.12, k)]; p.armR = [mix(1.2, 2.8, k), 0.1, 0.2]; p.armL = [mix(1.2, 2.8, k), 0.1, 0.2]; break; }
        case 'boot': {
            // La pelota sale en el acto: arranca con la pierna ya bajando.
            const k = ease((t + 0.08) / 0.2), end = ease((t - 0.3) / 0.24);
            p.legR = [mix(mix(-0.5, 1.15, k), 0.1, end), mix(mix(1, 0.05, k), 0.2, end)]; p.legL = [0.08, 0.25]; p.lean = mix(0.15, -0.18, k) * (1 - end); p.twist = 0.3 * k * (1 - end); p.armL = [0.9, 1.1, 0.3]; p.armR = [0.1, 0.75, 0.5];
            break;
        }
        case 'foot': {
            // Le pegó en el botín: lo levanta, lo mira y abre los brazos.
            const k = ease(t / 0.14) * (1 - ease((t - 0.66) / 0.24));
            p.legR = [0.7 * k, 1.05 * k + 0.1]; p.legL = [0.02, 0.12]; p.open = [0.18 * k, 0]; p.lean = 0.3 * k; p.head = 0.6 * k; p.twist = 0.15 * k; p.armL = [0.3, 1.05 * k, 0.5]; p.armR = [0.4, 0.7 * k, 0.4];
            break;
        }
        case 'drop': {
            // La suelta con las dos manos, la mira picar y le pega de abajo: la pierna sube menos que en la patada al aire.
            const w = ease(t / 0.28), k = ease((t - 0.24) / 0.2), back = ease((t - 0.62) / 0.3), go = t > 0.24;
            p.legR = go ? [mix(mix(-0.75, 1.05, k), 0.1, back), mix(mix(1.25, 0.12, k), 0.2, back)] : [-0.75 * w, 0.15 + 1.1 * w]; p.legL = [0.08, 0.28];
            p.lean = mix(mix(0.12, 0.34, w), -0.05, k) * (1 - back * 0.6); p.head = 0.45 * (1 - k); p.twist = 0.25 * k * (1 - back);
            p.armR = go ? [mix(0.7, -0.5, k), 0.6, 0.35] : [mix(0.95, 0.7, w), 0.08 + 0.4 * w, mix(0.75, 0.4, w)]; p.armL = go ? [mix(0.7, 1.15, k), 0.8, 0.25] : [mix(0.95, 0.7, w), 0.08 + 0.5 * w, mix(0.75, 0.4, w)];
            break;
        }
        case 'drag': {
            // Tranco largo y bien abajo, con el torso cerrado: la bocha viaja desde el pie de atrás hasta adelante del otro.
            const k = ease(t / 0.36); p.twist = mix(-1.3, -0.45, k); p.lean = mix(0.98, 1.02, k); p.head = -0.05;
            p.legL = [mix(0.35, 1.2, k), mix(0.9, 1.25, k)]; p.legR = [mix(0.5, -0.6, k), mix(1.1, 0.5, k)]; break;
        }
        case 'flick': if (v.how === 1) { const k = ease(t / 0.3); p.twist = mix(-0.45, 0.85, k); p.lean = mix(1.02, 0.35, k); p.head = -0.1; p.legL = [mix(1.2, 0.95, k), mix(1.25, 0.6, k)]; p.legR = [mix(-0.6, -0.35, k), mix(0.5, 0.7, k)]; break; } else { const k = ease(t / 0.28); p.twist = mix(-0.2, 0.75, k); p.lean = mix(0.8, 0.4, k); p.head = 0; p.legL = [1.05, mix(1.15, 0.8, k)]; p.legR = [-0.5, 0.45]; break; }
        case 'back': { const k = ease(t / 0.24); p.twist = mix(0.4, -0.6, k); p.lean = 0.95; p.head = -0.1; p.legR = [1.1, 1.35]; p.legL = [-0.35, 0.95]; break; }
        case 'scoop': { const k = ease(t / 0.3); p.twist = mix(-0.15, 0.2, k); p.lean = mix(0.9, 0.02, k); p.head = -0.15; p.legL = [0.6, mix(1, 0.3, k)]; p.legR = [-0.15, mix(0.8, 0.25, k)]; break; }
        case 'trap':
            // La arquera cruza la pierna larga: la bocha pega en el pad.
            if (v.gk) { const d = v.side || 1, k = ease(t / 0.12); p.lean = 0.4; p.head = 0.35; p.legR = d > 0 ? [0.35, 0.15] : [0.7, 1.2]; p.legL = d > 0 ? [0.7, 1.2] : [0.35, 0.15]; p.open = d > 0 ? [0.75 * k, 0.05] : [0.05, 0.75 * k]; p.armR = [0.5, 0.6, 0.6]; p.armL = [0.6, 0.9, 0.6]; break; }
            p.lean = 0.85; p.legR = [0.8, 1.15]; p.legL = [0.25, 0.95]; p.armR = [0.75, 0, 0.1]; p.armL = [1.05, -0.2, 0.3]; break;
        case 'ready':
            if (!hk) {
                // Esperan el tiro del line con los codos doblados y las manos arriba, cada uno a su ritmo.
                const b = Math.sin(t * 2.6 + v.i * 1.9), n = 0.42 + (v.i % 3) * 0.06 + 0.04 * b;
                p.legR = [n, n * 1.6]; p.legL = [n - 0.06, n * 1.5]; p.lean = 0.22 + 0.03 * b; p.head = -0.08; p.armR = [0.42 + 0.06 * b, 0.28, 1.75 + (v.i % 2) * 0.25]; p.armL = [0.42 - 0.06 * b, 0.28, 1.9 - (v.i % 2) * 0.2]; break;
            }
            p.legR = [0.5, 0.8]; p.legL = [0.5, 0.8]; p.lean = 0.3; p.armR = [0.25, 0.45, 0.6]; p.armL = [0.35, 0.5, 0.95]; break;
    }
    return p;
}

/** Un caño entre dos puntos. */
export function beam(out: Batches, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, c: RGB, mat = 0) {
    const dx = x0 - x1, dy = y0 - y1, dz = z0 - z1, l = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / l, uy = dy / l, uz = dz / l;
    let ax = 0, ay = 1; const az = 0; if (Math.abs(uy) > 0.95) { ax = 1; ay = 0; }
    let sx = ay * uz - az * uy, sy = az * ux - ax * uz, sz = ax * uy - ay * ux; const q = Math.hypot(sx, sy, sz); sx /= q; sy /= q; sz /= q;
    const fx = sy * uz - sz * uy, fy = sz * ux - sx * uz, fz = sx * uy - sy * ux;
    out.limb.add(new Float32Array([sx * r, sy * r, sz * r, 0, dx, dy, dz, 0, fx * r, fy * r, fz * r, 0, x0, y0, z0, 1]), c, mat);
}
export const contrast = (hex: string) => (lum(hex) > 0.55 ? '#111418' : '#ffffff');
