/*
 * El club alrededor del estadio: la sede, la segunda cancha, el museo, las inferiores, el gimnasio, la calle.
 * Cada mejora se ve. Solo se dibuja al mirar el estadio desde el menú: en el partido no hace falta.
 * Es geometría pura: no sabe nada de WebGL.
 */
import type { Sport } from '../data/model.ts';
import type { Precinct, Site } from '../data/ground.ts';
import type { RGB } from './figure.ts';

type V3 = [number, number, number];
/** Lo que se le presta para dibujar. `p` es lo que va pegado al piso y `x`, lo que tiene alto y da sombra. */
export interface Pen {
    on: (g: 'p' | 'x') => void;
    /** De qué parte es lo que sigue: al mirar una sola, las demás no se dibujan. */ of: (a: Area) => void;
    box: (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB, mat?: number, ry?: number, ex?: number) => void;
    beam: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, c: RGB, mat?: number) => void;
    ball: (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB, mat?: number) => void;
    /** Una placa inclinada: el centro y sus dos lados. */
    slab: (at: V3, u: V3, v: V3, thick: number, c: RGB, mat?: number) => void;
    person: (x: number, y: number, z: number, ry: number, c: RGB, size: number) => void;
    tree: (x: number, z: number, h: number) => void;
    rnd: () => number;
}
/** Dónde termina cada tribuna, contando desde el centro de la cancha. */
export interface Edges { n: number; s: number; w: number; e: number }
export type Place = 'estadio' | 'pasto' | 'luces' | 'n' | 's' | 'w' | 'e' | 'sede' | 'cancha' | 'entrenamiento' | 'medico' | 'inferiores' | 'todo';
/** De quién es cada cosa de afuera. `calle` es lo que no es del club. */
export type Area = Exclude<Place, 'todo'> | 'calle';
/** Adónde mira la cámara para mostrar cada parte. */
export function spotOf(at: Edges, place: Place, /** Sin nada alrededor se la ve entera, de más lejos. */ alone = false, /** Lo que ya tiene la sede: crece hacia un costado. */ sede = 3): { at: V3; yaw: number; pitch: number; far: number } {
    const H = Math.PI / 2;
    if (alone && (place === 'n' || place === 's')) return { at: [0, 6, place === 'n' ? -at.n + 10 : at.s - 10], yaw: place === 'n' ? H - 0.5 : -H + 0.5, pitch: 0.3, far: 124 };
    if (alone && (place === 'w' || place === 'e')) return { at: [place === 'w' ? -at.w + 8 : at.e - 8, 6, 0], yaw: place === 'w' ? 0.5 : Math.PI + 0.5, pitch: 0.3, far: 92 };
    // Las tribunas, de costado: así se nota lo que tienen de alto y de hondo. La platea, desde más abajo, para ver bajo el techo.
    if (place === 'n') return { at: [0, 9, -at.n + 8], yaw: H - 0.5, pitch: 0.13, far: 64 };
    if (place === 's') return { at: [0, 6, at.s - 6], yaw: -H + 0.5, pitch: 0.24, far: 74 };
    if (place === 'w') return { at: [-at.w + 5, 6, 0], yaw: 0.48, pitch: 0.24, far: 66 };
    if (place === 'e') return { at: [at.e - 5, 8, 0], yaw: Math.PI + 0.48, pitch: 0.24, far: 70 };
    // El estadio solo: cuanto más alto, más desde arriba, así el techo de adelante no tapa la cancha.
    if (place === 'estadio') { const deep = Math.min(1, Math.max(0, (at.n + at.s - 96) / 60)); return { at: [0, 0, 0], yaw: 0.9, pitch: 0.56 + deep * 0.24, far: 122 + deep * 42 }; }
    if (place === 'pasto') return { at: [6, 0, 0], yaw: H - 0.55, pitch: 0.62, far: 78 };
    // Las luces, de lejos y más bajo: tienen que entrar las cuatro torres.
    if (place === 'luces') return { at: [0, 13, -6], yaw: H - 0.3, pitch: 0.27 + Math.min(0.2, Math.max(0, at.s - 48) / 90), far: 150 + Math.max(0, at.n - 46) * 0.8 };
    if (place === 'sede') return { at: [alone ? [-55, -70, -58, -54][sede] ?? -54 : [-55, -64, -52, -48][sede] ?? -48, alone ? 1 : 3, -(at.n + 17)], yaw: -H - 0.2, pitch: alone ? 0.36 : 0.46, far: alone ? [76, 74, 88, 92][sede] ?? 92 : 82 };
    if (place === 'entrenamiento') return { at: [-at.w - 25, 2, -27], yaw: Math.PI - 0.5, pitch: 0.5, far: 62 };
    if (place === 'medico') return { at: [-at.w - 23, 2, 22], yaw: H - 0.4, pitch: 0.4, far: 44 };
    if (place === 'inferiores') return { at: [at.e + 27, 0, -6], yaw: 0.45, pitch: 0.52, far: 84 };
    if (place === 'cancha') return { at: [0, 0, at.s + 38], yaw: H - 0.35, pitch: 0.56, far: 92 };
    return { at: [-4, 0, (at.s - at.n) / 2 - 8], yaw: -1.95, pitch: 0.52, far: 124 + (at.n + at.s) * 0.6 };
}

const WHITE: RGB = [0.92, 0.92, 0.94], STEEL: RGB = [0.6, 0.62, 0.66], ASPHALT: RGB = [0.15, 0.155, 0.17], WOOD: RGB = [0.5, 0.36, 0.22], BRICK: RGB = [0.52, 0.26, 0.19], DIRT: RGB = [0.3, 0.22, 0.13], AMBER: RGB = [0.96, 0.72, 0.12], GOLD: RGB = [0.95, 0.72, 0.2], CONE: RGB = [1, 0.45, 0.08], GLASS: RGB = [0.1, 0.13, 0.17];
const PAINT: RGB[] = [[0.82, 0.83, 0.85], [0.12, 0.13, 0.15], [0.62, 0.12, 0.12], [0.14, 0.26, 0.5], [0.45, 0.47, 0.5], [0.86, 0.85, 0.8], [0.12, 0.34, 0.26]];
const TILES: RGB[] = [[0.56, 0.27, 0.18], [0.46, 0.24, 0.18], [0.34, 0.34, 0.37], [0.6, 0.36, 0.22]], WALLS: RGB[] = [[0.86, 0.82, 0.74], [0.8, 0.72, 0.6], [0.88, 0.88, 0.86], [0.7, 0.42, 0.32], [0.74, 0.78, 0.76]];
const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** Techo a dos aguas, con la cumbrera a lo largo de x. */
function gable(p: Pen, x: number, y: number, z: number, sx: number, sz: number, h: number, c: RGB, end: RGB) {
    for (const s of [-1, 1]) p.slab([x, y + h / 2, z + (s * sz) / 4], [sx + 0.8, 0, 0], [0, -h * 1.12, (s * sz * 1.12) / 2], 0.22, c);
    // Los triángulos de las puntas, en escalones que quedan tapados por el techo.
    for (let k = 0; k < 4; k++) p.box(x, y + (h * (k + 0.4)) / 4.4, z, sx - 0.1, h / 4.4, sz * (1 - (k + 1) / 4.6), end);
}
function car(p: Pen, x: number, z: number, along: boolean, c: RGB) {
    const b = (y: number, l: number, w: number, h: number, q: RGB) => p.box(x, y, z, along ? l : w, h, along ? w : l, q);
    b(0.34, 4, 1.7, 0.5, [0.06, 0.06, 0.07]); b(0.78, 4.3, 1.86, 0.56, c); b(1.3, 2.3, 1.62, 0.52, GLASS); b(1.6, 1.9, 1.56, 0.1, c);
}
const line = ([x, z]: [number, number], y: number): V3 => [x, y, z];
/** La grúa de obra: la torre reticulada, el brazo con su contrapeso y la carga colgando. */
export function crane(p: Pick<Pen, 'box' | 'beam'>, x: number, z: number, h: number, yaw: number, lit: boolean) {
    const c = Math.cos(yaw), s = Math.sin(yaw), r = 0.8;
    p.box(x, 0.4, z, 4, 0.8, 4, [0.6, 0.6, 0.6]);
    for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) p.beam(x + a, h, z + b, x + a, 0.6, z + b, 0.1, AMBER);
    for (let y = 1; y < h - 2; y += 2.4) for (const [a, b, d, e] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) p.beam(x + a, y, z + b, x + d, y + 2.2, z + e, 0.055, AMBER);
    p.box(x + c * 1.2, h + 0.5, z + s * 1.2, 1.6, 1.9, 1.6, WHITE, 0, -yaw); p.box(x + c * 2.05, h + 0.7, z + s * 2.05, 0.1, 1.2, 1.3, [0.12, 0.2, 0.28], 0, -yaw);
    const at = (d: number, o = 0): [number, number] => [x + c * d - s * o, z + s * d + c * o];
    for (const o of [-0.6, 0.6]) p.beam(...line(at(-9, o), h + 1.4), ...line(at(26, o), h + 1.4), 0.09, AMBER);
    p.beam(...line(at(-1), h + 2.7), ...line(at(26), h + 1.6), 0.09, AMBER);
    for (let d = 0; d < 25; d += 2.2) for (const o of [-0.6, 0.6]) p.beam(...line(at(d, o), h + 1.4), ...line(at(d + 1.1), h + 2.65 - d * 0.04), 0.05, AMBER);
    p.beam(x, h + 6, z, x, h + 1, z, 0.16, AMBER); p.beam(x, h + 6, z, ...line(at(18), h + 1.9), 0.04, STEEL); p.beam(x, h + 6, z, ...line(at(-8), h + 1.6), 0.04, STEEL);
    p.box(...line(at(-8), h + 0.6), 2, 1.9, 1.6, [0.5, 0.5, 0.52], 0, -yaw); p.box(x, h + 6.2, z, 0.4, 0.4, 0.4, [1, 0.2, 0.15], lit ? 8 : 0, 0, 2);
    const load = at(17); p.beam(...line(load, h + 1.3), ...line(load, h * 0.52), 0.035, [0.2, 0.2, 0.22]); p.box(...line(load, h * 0.52 - 0.4), 3.4, 0.5, 1.4, [0.66, 0.66, 0.68], 0, -yaw);
}
/** Los andamios contra una tribuna: suben a medida que la obra avanza. */
export function scaffold(p: Pick<Pen, 'box' | 'beam' | 'person' | 'rnd'>, put: (u: number, v: number) => [number, number], ry: number, len: number, v: number, h: number, done: number) {
    const levels = Math.max(1, Math.round((h / 2.2) * (0.45 + 0.55 * done))), pole: RGB = [0.72, 0.74, 0.78];
    for (let u = -len / 2; u <= len / 2 + 0.01; u += len / 12) for (const d of [0, 1.5]) p.beam(...line(put(u, v + d), levels * 2.2 + 1), ...line(put(u, v + d), 0), 0.055, pole);
    for (let k = 1; k <= levels; k++) {
        for (const d of [0, 1.5]) p.beam(...line(put(-len / 2, v + d), k * 2.2), ...line(put(len / 2, v + d), k * 2.2), 0.05, pole);
        p.box(...line(put(0, v + 0.75), k * 2.2 - 0.06), len, 0.08, 1.4, WOOD, 0, ry);
        for (let i = 0; i < 12; i += 2) p.beam(...line(put(-len / 2 + (i * len) / 12, v + 1.5), (k - 1) * 2.2), ...line(put(-len / 2 + ((i + 1) * len) / 12, v + 1.5), k * 2.2), 0.04, pole);
        // La media sombra naranja, en paños.
        for (let i = 0; i < 6; i++) if (p.rnd() < 0.55) p.box(...line(put(-len / 2 + ((i + 0.5) * len) / 6, v + 1.62), k * 2.2 - 1.1), len / 6 - 0.2, 2, 0.05, i % 2 ? [0.95, 0.47, 0.14] : [0.18, 0.5, 0.36], 0, ry);
        p.person(...line(put((p.rnd() - 0.5) * len * 0.9, v + 0.7), k * 2.2), p.rnd() * 6, [1, 0.5, 0.08], 1);
    }
}
/** El vallado, la tierra removida y los caños de una obra a nivel del piso. */
function works(p: Pen, x: number, z: number, sx: number, sz: number, lit: boolean) {
    p.on('p'); p.box(x, 0.02, z, sx, 0.04, sz, DIRT); p.on('x');
    for (const k of [-1, 1]) { for (let a = -sx / 2 + 1.5; a < sx / 2; a += 3) p.box(x + a, 0.75, z + (k * sz) / 2, 2.8, 1.3, 0.08, k > 0 ? AMBER : WHITE); for (let a = -sz / 2 + 1.5; a < sz / 2; a += 3) p.box(x + (k * sx) / 2, 0.75, z + a, 0.08, 1.3, 2.8, AMBER); }
    for (let k = 0; k < 3; k++) p.ball(x - sx * 0.3 + k * 3.1, 0.1, z + sz * 0.24, 2.3 - k * 0.4, 1.5 - k * 0.3, 2 - k * 0.3, dim(DIRT, 1.25));
    for (let k = 0; k < 5; k++) { const y = 0.25 + (k > 2 ? 0.4 : 0), w = z + 2 + (k % 3) * 0.5; p.beam(x + sx * 0.12, y, w, x + sx * 0.12 + 6, y, w, 0.2, [0.82, 0.45, 0.2]); }
    for (let k = 0; k < 6; k++) p.person(x + (p.rnd() - 0.5) * sx * 0.7, 0, z + (p.rnd() - 0.5) * sz * 0.6, p.rnd() * 6, [1, 0.5, 0.08], 1);
    crane(p, x + sx * 0.32, z - sz * 0.2, 24, 2.7, lit);
}

/** Un cartel con el nombre del club: el centro, el ancho, el alto y hacia qué lado mira. */
export interface Sign { x: number; y: number; z: number; w: number; h: number; dir: 1 | -1; of: Area }
/** Todo lo de afuera. Devuelve dónde van los carteles. */
export function precinct(p: Pen, at: Edges, q: { sport: Sport; size: number; fill: number; club: Precinct; museum: boolean; site?: Site; kit: RGB[]; lit: boolean }): Sign[] {
    const { size, club, kit: H, lit, sport } = q, big = size >= 3, signs: Sign[] = [];
    const floor = (x: number, z: number, sx: number, sz: number, c: RGB, up = 0) => p.box(x, 0.015 + up, z, sx, 0.03, sz, c);
    const pave: RGB = big ? [0.4, 0.4, 0.42] : [0.34, 0.29, 0.21], edge = 8, X0 = -(at.w + edge), X1 = at.e + edge, midX = (X0 + X1) / 2, back = -(at.n + 18), road = -(at.n + 34);
    const flag = (x: number, z: number, h: number) => { p.beam(x, h, z, x, 0, z, 0.08, WHITE); for (let k = 0; k < 3; k++) p.box(x + 1.1, h - 0.4 - k * 0.5, z, 2.1, 0.5, 0.05, H[k === 1 ? 1 : 0]); };
    const anyone = () => PAINT[Math.floor(p.rnd() * PAINT.length)];

    /* ---------- el piso ---------- */
    p.of('calle');
    p.on('p');
    floor(midX, -(at.n + edge / 2), X1 - X0, edge, pave); floor(midX, at.s + edge / 2, X1 - X0, edge, pave); floor(X0 + edge / 2, (at.s - at.n) / 2, edge, at.s + at.n, pave); floor(X1 - edge / 2, (at.s - at.n) / 2, edge, at.s + at.n, pave);
    floor(0, -(at.n + 19), big ? 16 : 9, 22, pave);
    floor(0, road, 420, 9, ASPHALT); for (const s of [-1, 1]) floor(0, road + s * 5.6, 420, 2.2, [0.44, 0.44, 0.45]); for (let x = -200; x < 200; x += 7) floor(x, road, 3, 0.22, [0.8, 0.78, 0.66], 0.014);
    p.on('x');

    /* ---------- el portón y la gente que llega ---------- */
    const door = -(at.n + edge + 1), wide = big ? 9 : 5, top = big ? 6.2 : 3.4, tall = big ? 2.2 : 0.95;
    for (const s of [-1, 1]) { p.box(s * wide, big ? 3.4 : 1.8, door, big ? 1.8 : 0.7, big ? 6.8 : 3.6, big ? 1.8 : 0.7, big ? H[0] : WOOD); if (big) p.box(s * wide, 7, door, 2.2, 0.4, 2.2, H[1]); for (let k = 0; k < 7; k++) p.beam(s * (wide + 2 + k * 3), 2.1, door, s * (wide + 2 + k * 3), 0, door, 0.07, STEEL); for (const y of [0.9, 1.9]) p.box(s * (wide + 11), y, door, 20, 0.12, 0.1, STEEL); }
    p.box(0, top, door, wide * 2, tall + 0.3, 0.5, dim(H[0], 0.7)); for (const dir of [-1, 1] as const) signs.push({ x: 0, y: top, z: door + dir * 0.33, w: wide * 2 - 1, h: tall, dir, of: 'calle' });
    if (big) for (const x of [-4.4, -1.5, 1.5, 4.4]) p.box(x, 0.6, door, 0.5, 1.2, 1.4, STEEL);
    for (let i = 0, n = Math.round(size * 11 * q.fill); i < n; i++) p.person((p.rnd() - 0.5) * (i % 3 ? 12 : 64), 0, i % 3 ? -(at.n + 10 + p.rnd() * 18) : -(at.n + 1 + p.rnd() * 6), Math.PI * (0.8 + p.rnd() * 0.4), p.rnd() < 0.65 ? H[p.rnd() < 0.7 ? 0 : 1] : anyone(), 1);
    for (let x = -130; x <= 130; x += 52) { p.beam(x, 6, road + 7.4, x, 0, road + 7.4, 0.09, STEEL); p.box(x, 6, road + 6.9, 0.4, 0.2, 1.4, [1, 0.95, 0.8], lit ? 8 : 0, 0, 1.5); }

    /* ---------- la sede social ---------- */
    p.of('sede');
    if (!club.sede) { p.box(-30, 1.4, back, 6, 2.8, 4.4, WOOD); gable(p, -30, 2.8, back, 6.4, 5, 1.3, [0.42, 0.44, 0.46], WOOD); p.box(-29, 1, back - 2.24, 1, 2, 0.08, [0.2, 0.13, 0.08]); }
    if (club.sede >= 1) {
        // El quincho, con la parrilla prendida, y los vestuarios.
        p.on('p'); floor(-85, back, 17, 12, [0.42, 0.33, 0.25]); p.on('x');
        for (const x of [-92, -85, -78]) for (const z of [-4.4, 4.4]) p.beam(x, 3, back + z, x, 0, back + z, 0.16, WOOD);
        gable(p, -85, 2.9, back, 16, 11, 2.7, [0.56, 0.44, 0.22], [0.42, 0.32, 0.17]); p.box(-90.5, 0.8, back + 3.6, 3.4, 1.6, 1.5, BRICK); p.box(-90.5, 3.8, back + 3.9, 1.1, 5.4, 0.9, BRICK); p.box(-90.5, 1.65, back + 3.2, 2.4, 0.12, 0.8, [1, 0.42, 0.1], 8, 0, 0.6);
        for (const x of [-87, -83, -79.6]) { p.box(x, 0.75, back - 0.6, 1.1, 0.1, 5, WOOD); for (const s of [-1, 1]) p.box(x + s * 0.95, 0.42, back - 0.6, 0.35, 0.08, 5, dim(WOOD, 0.8)); }
        for (let i = 0; i < 7; i++) p.person(-88 + p.rnd() * 9, 0, back - 3 + p.rnd() * 5, p.rnd() * 6, H[i % 2], 1);
        p.box(-66, 1.7, back + 1, 15, 3.4, 8, WHITE); p.box(-66, 3.55, back + 1, 15.8, 0.34, 8.8, H[0]); for (const x of [-71, -67.6, -64.4, -61]) p.box(x, 1.1, back - 3.05, 1.2, 2.2, 0.08, dim(H[0], 0.8));
    }
    if (club.sede >= 2) {
        // El gimnasio: paredes ciegas, la hilera de ventanas arriba y la franja del club.
        p.box(-46, 3.8, back + 0.5, 19, 7.6, 14, [0.74, 0.75, 0.78]); p.box(-46, 6, back + 0.5, 19.2, 1.7, 14.2, WHITE, 10, 0, 5.15); p.box(-46, 2.7, back + 0.5, 19.15, 0.7, 14.15, H[0]); gable(p, -46, 7.6, back + 0.5, 19.4, 14.6, 1.8, [0.34, 0.36, 0.41], [0.6, 0.61, 0.64]);
        p.box(-46, 1.4, back - 6.55, 3.4, 2.8, 0.2, GLASS); for (const x of [-52.5, -39.5]) p.box(x, 1.3, back - 6.55, 3.4, 1.5, 0.12, GLASS);
    }
    if (club.sede >= 3) {
        // El edificio propio: tres pisos de vidrio, el cuerpo con los colores y los mástiles.
        p.box(-20, 6, back + 1, 21, 12, 13, WHITE, 10, 0, 0); for (const y of [0.3, 4, 8, 12]) p.box(-20, y, back + 1, 22, 0.6, 14, WHITE);
        p.box(-31.5, 7.2, back + 1, 4.4, 14.4, 12, H[0]); p.box(-31.5, 10.4, back - 5.06, 2.8, 3.4, 0.14, H[1]); p.box(-31.5, 10.5, back - 5.14, 2, 2.5, 0.12, dim(H[0], 0.85)); p.box(-31.5, 10.5, back - 5.2, 0.5, 2.3, 0.1, H[1]);
        p.box(-18, 3.4, back - 7.4, 7, 0.3, 4, H[0]); for (const x of [-21, -15]) p.beam(x, 3.3, back - 9, x, 0, back - 9, 0.1, STEEL); p.box(-18, 13.6, back - 5, 17, 2.6, 0.3, dim(H[0], 0.7)); signs.push({ x: -18, y: 13.6, z: back - 5.23, w: 16, h: 2.2, dir: -1, of: 'sede' });
        for (const x of [-27, -24.4, -12]) flag(x, back - 9.6, 9);
    }
    if (q.site?.at === 'sede') { const k = Math.min(2, club.sede); works(p, [-76, -46, -20][k], back, [36, 22, 25][k], 17, lit); }

    /* ---------- el museo de la platea, con la copa en la puerta ---------- */
    p.of('n');
    if (q.museum) {
        p.box(27, 3.2, back + 1, 15, 6.4, 11, WHITE, 10, 0, 0); p.box(27, 6.6, back + 1, 17, 0.6, 13, WHITE); p.box(27, 0.25, back + 1, 16, 0.5, 12, STEEL); p.box(20, 3.2, back + 1, 1.2, 6.4, 11.4, H[0]);
        const z = back - 7.4; p.box(27, 1, z, 2.6, 2, 2.6, [0.16, 0.17, 0.2]); p.beam(27, 3.6, z, 27, 2, z, 0.24, GOLD); p.ball(27, 4.5, z, 1, 1.25, 1, GOLD); p.box(27, 5.4, z, 2.2, 0.16, 2.2, GOLD); for (const s of [-1, 1]) p.beam(27 + s * 1.5, 5.1, z, 27 + s * 0.7, 3.7, z, 0.12, GOLD);
    }

    /* ---------- los autos ---------- */
    p.of('calle');
    {
        const lots = 16, x0 = 44; p.on('p'); floor(x0 + 24, back, 52, 17, big ? ASPHALT : DIRT); if (big) for (let i = 0; i <= lots; i++) for (const s of [-1, 1]) floor(x0 + i * 3, back + s * 5.6, 0.12, 5, WHITE, 0.014); p.on('x');
        const n = Math.round(lots * 2 * Math.min(1, 0.2 + size * 0.17) * (0.35 + q.fill * 0.65)); for (let i = 0; i < n; i++) car(p, x0 + 1.5 + (i >> 1) * 3, back + (i % 2 ? 5.6 : -5.6), false, anyone());
        for (const [x, s] of [[-118, 1], [-64, -1], [38, 1], [96, -1], [138, 1]]) car(p, x, road + s * 2.2, true, anyone());
        // El micro del plantel.
        if (big) { const z = road + 2.6; p.box(16, 1.8, z, 11, 2.7, 2.5, H[0]); p.box(16, 2.2, z, 11.06, 1, 2.56, GLASS); p.box(16, 0.4, z, 10.4, 0.6, 2.3, [0.06, 0.06, 0.07]); p.box(16, 1.2, z, 11.04, 0.3, 2.54, H[1]); }
    }

    /* ---------- la segunda cancha ---------- */
    p.of('cancha');
    {
        const cz = at.s + 39, L = 88, D = 50, k = club.cancha, water = sport === 'hockey', a: RGB = k >= 3 ? (water ? [0.1, 0.32, 0.56] : lit ? [0.12, 0.33, 0.12] : [0.17, 0.46, 0.17]) : k ? [0.16, 0.31, 0.11] : [0.24, 0.27, 0.11], b: RGB = k >= 3 ? (water ? [0.11, 0.34, 0.6] : lit ? [0.135, 0.365, 0.135] : [0.19, 0.51, 0.19]) : k ? [0.185, 0.355, 0.125] : a;
        p.on('p'); if (k >= 3) floor(0, cz, L + 8, D + 8, water ? [0.1, 0.3, 0.22] : [0.3, 0.09, 0.08], -0.006);
        for (let i = 0; i < 8; i++) floor(-L / 2 + (i + 0.5) * (L / 8), cz, L / 8, D, i % 2 ? a : b, k >= 3 ? 0.004 : 0);
        if (!k) for (let i = 0; i < 26; i++) p.ball((p.rnd() - 0.5) * L * 0.86, 0.03, cz + (p.rnd() - 0.5) * D * 0.8, 1.6 + p.rnd() * 5, 0.012 + i * 0.0006, 1.2 + p.rnd() * 3, dim(DIRT, 1.1 + p.rnd() * 0.3));
        if (k) { for (const s of [-1, 1]) { floor(0, cz + s * (D / 2 - 1), L - 2, 0.3, WHITE, 0.018); floor(s * (L / 2 - 1), cz, 0.3, D - 2, WHITE, 0.018); floor(s * (L / 2 - 15), cz, 0.3, D - 2, WHITE, 0.018); } floor(0, cz, 0.3, D - 2, WHITE, 0.018); }
        p.on('x');
        const post = k ? WHITE : WOOD; for (const s of [-1, 1]) { const x = s * (L / 2 - 1), w = water ? 1.8 : 2.8, y = water ? 2.1 : k ? 9 : 5, bar = water ? 2.1 : 3; for (const z of [-w, w]) p.beam(x, y, cz + z, x, 0, cz + z, 0.09, post); p.beam(x, bar, cz - w, x, bar, cz + w, 0.08, post); }
        // El riego: el agua sale en arco de cada pico.
        if (k === 1 || k === 2) for (const x of [-30, 0, 30]) for (const s of [-1, 1]) { const z = cz + s * (D / 2 + 1.4); p.beam(x, 0.7, z, x, 0, z, 0.08, STEEL); for (const f of [-1, 0, 1]) for (let i = 1; i < 9; i++) p.ball(x + f * i * 0.62, 0.7 + i * 0.5 - i * i * 0.056, z - s * i * 0.95, 0.09, 0.09, 0.09, [0.86, 0.94, 1], 8); }
        if (k >= 2) for (const x of [-34, 0, 34]) for (const s of [-1, 1]) { const z = cz + s * (D / 2 + 5); p.beam(x, 15, z, x, 0, z, 0.2, STEEL); p.box(x, 15.4, z, 4.4, 1.5, 0.4, [0.3, 0.31, 0.34]); for (let i = 0; i < 4; i++) p.box(x - 1.6 + i * 1.07, 15.4, z - s * 0.24, 0.84, 1.1, 0.1, [1, 0.98, 0.9], lit ? 8 : 0, 0, 3); }
        if (k >= 3) {
            for (const s of [-1, 1]) { const z = cz + s * (D / 2 + 3.4); for (let i = 0; i <= 16; i++) { const x = -L / 2 - 3 + i * ((L + 6) / 16); p.beam(x, 1.5, z, x, 0, z, 0.05, WHITE); } p.box(0, 1.5, z, L + 6, 0.09, 0.09, WHITE); }
            // Los bancos de suplentes, con su techito.
            for (const x of [-12, 12]) { const z = cz + D / 2 + 2; p.box(x, 0.5, z, 7, 0.4, 0.8, H[0]); p.box(x, 1.4, z + 0.7, 7.4, 2.2, 0.1, [0.6, 0.66, 0.72]); p.slab([x, 2.5, z], [7.6, 0, 0], [0, 0.4, 1.9], 0.08, [0.6, 0.66, 0.72]); }
        }
        if (q.site?.at === 'cancha') works(p, -6, cz, 40, 26, lit);
        else if (k) { for (let i = 0; i < 16; i++) p.person((i < 8 ? -18 : 20) + ((i % 4) - 1.5) * 4 + p.rnd() * 2, 0, cz + (Math.floor((i % 8) / 4) - 0.5) * 9 + p.rnd() * 3, p.rnd() * 6, H[i < 8 ? 0 : 1], 1); for (let i = 0; i < 10; i++) p.box(-6 + i * 1.4, 0.2, cz - 14, 0.34, 0.4, 0.34, CONE); }
    }

    /* ---------- entrenamiento y cuerpo médico, al oeste ---------- */
    p.of('entrenamiento');
    {
        const x = -(at.w + 25), z = -20, lv = club.entrenamiento; p.on('p'); for (let i = 0; i < 4; i++) floor(x, z - 9 + i * 6, 26, 6, i % 2 ? [0.16, 0.31, 0.11] : [0.185, 0.355, 0.125]); p.on('x');
        // Bolsas de tackle, conos y los que entrenan: hay más con cada nivel.
        for (let i = 0; i < 3 + lv * 2; i++) { const bx = x - 10 + (i % 6) * 3.4, bz = z + 6 - Math.floor(i / 6) * 4; p.beam(bx, 1.4, bz, bx, 0.1, bz, 0.34, H[i % 2]); }
        for (let i = 0; i < 8; i++) p.box(x - 9 + i * 2.4, 0.2, z + 9.6, 0.34, 0.4, 0.34, CONE);
        for (let i = 0; i < 2 + lv; i++) p.person(x - 8 + p.rnd() * 16, 0, z + 1 + p.rnd() * 7, p.rnd() * 6, H[0], 1);
        if (lv >= 2 && lv < 4) { const l = 8 + lv * 3; p.box(x, 2.2, z - 14, l, 4.4, 7, [0.74, 0.75, 0.78]); p.box(x, 3.4, z - 14, l + 0.1, 1, 7.1, WHITE, 10, 0, 2.9); gable(p, x, 4.4, z - 14, l, 7.4, 1.3, H[0], [0.6, 0.61, 0.64]); }
        // La cancha cubierta: un domo.
        if (lv >= 4) { p.ball(x, 0, z - 14, 7 + lv * 1.6, 7.4, 8.4, dim(WHITE, lit ? 0.42 : 0.85)); p.box(x, 0.5, z - 14, 15 + lv * 3, 1, 17.4, H[0]); p.box(x, 1.4, z - 5.2, 3, 2.8, 1.4, dim(H[0], 0.7)); }
    }
    p.of('medico');
    {
        const x = -(at.w + 24), z = 22, lv = club.medico, l = 7 + lv * 2.2, h = lv >= 4 ? 6.8 : 3.6, green: RGB = [0.1, 0.62, 0.3], side = x + l / 2; p.on('p'); floor(x, z, l + 7, 15, pave); p.on('x');
        p.box(x, h / 2, z, l, h, 8, WHITE); p.box(x, h + 0.15, z, l + 0.8, 0.3, 8.8, STEEL); p.box(x, h - 1.5, z, l + 0.1, 1.3, 8.1, WHITE, 10, 0, h - 2.15); if (lv >= 4) p.box(x, 1.9, z, l + 0.1, 1.3, 8.1, WHITE, 10, 0, 1.25);
        for (const [a, b] of [[2.8, 0.9], [0.9, 2.8]]) p.box(x, h + 1.9, z, 0.3, a, b, green, lit ? 8 : 0, 0, 0.4); p.box(side + 0.06, 1.1, z + 1, 0.1, 2.2, 1.6, GLASS);
        // La ambulancia.
        if (lv >= 3) { p.box(side + 2, 1.3, z - 2, 2, 2, 5, WHITE); p.box(side + 2, 1.2, z - 2, 2.06, 0.4, 5.06, green); p.box(side + 2, 1.7, z - 4.4, 1.9, 0.8, 0.4, GLASS); p.box(side + 2, 2.4, z - 3.6, 1.2, 0.2, 0.3, [0.2, 0.4, 1], lit ? 8 : 0, 0, 1); }
    }

    /* ---------- las inferiores, al este ---------- */
    p.of('inferiores');
    {
        const lv = club.inferiores, n = lv >= 4 ? 3 : lv >= 2 ? 2 : 1, x = at.e + 26, z0 = -22;
        for (let i = 0; i < n; i++) {
            const z = z0 + i * 21; p.on('p'); floor(x, z, 30, 17, lv >= 5 && !lit ? [0.17, 0.46, 0.17] : [0.165, 0.32, 0.115]); for (const s of [-1, 1]) { floor(x, z + s * 8, 28, 0.22, WHITE, 0.014); floor(x + s * 14, z, 0.22, 16, WHITE, 0.014); } floor(x, z, 0.22, 16, WHITE, 0.014); p.on('x');
            for (const s of [-1, 1]) { for (const w of [-1.3, 1.3]) p.beam(x + s * 14, sport === 'rugby' ? 4 : 1.4, z + w, x + s * 14, 0, z + w, 0.06, WHITE); p.beam(x + s * 14, 1.4, z - 1.3, x + s * 14, 1.4, z + 1.3, 0.05, WHITE); }
            // Los chicos, más petisos.
            for (let j = 0; j < 9; j++) p.person(x - 11 + p.rnd() * 22, 0, z - 6 + p.rnd() * 12, p.rnd() * 6, H[j % 2], 0.72);
        }
        // Con todo al máximo, luces propias y una tribunita para los padres.
        if (lv >= 5) {
            for (const z of [z0 - 10, z0 + 31]) for (const s of [-1, 1]) { p.beam(x + s * 15.6, 9, z, x + s * 15.6, 0, z, 0.12, STEEL); p.box(x + s * 15.6, 9.4, z, 0.4, 0.9, 2.2, [0.3, 0.31, 0.34]); p.box(x + s * 15.35, 9.4, z, 0.12, 0.7, 1.9, [1, 0.98, 0.9], lit ? 8 : 0, 0, 2); }
            for (let r = 0; r < 3; r++) { p.box(x + 17.4 + r * 0.8, 0.3 + r * 0.3, z0 + 10, 0.8, 0.6 + r * 0.6, 26, [0.62, 0.63, 0.66]); for (let i = 0; i < 9; i++) if (p.rnd() < q.fill) p.person(x + 17.4 + r * 0.8, 0.6 + r * 0.6, z0 - 2 + i * 2.8, -Math.PI / 2, anyone(), 1); }
        }
        if (lv >= 3) { const z = z0 + n * 21 - 3; p.box(x, 1.6, z, 14, 3.2, 6, WHITE); p.box(x, 3.3, z, 14.8, 0.3, 6.8, H[0]); for (const d of [-4, 0, 4]) p.box(x + d, 1.1, z - 3.05, 1.2, 2.2, 0.08, dim(H[0], 0.8)); }
    }

    /* ---------- las obras del pasto y de las luces ---------- */
    p.of('pasto');
    if (q.site?.at === 'pasto') {
        const x = -14 + q.site.done * 40, z = 6; p.on('x');
        // El tractor con el rodillo, los panes de césped y los regadores.
        p.box(x, 1.15, z, 2.6, 0.9, 1.3, [0.14, 0.44, 0.2]); p.box(x - 1, 2.2, z, 1.1, 1.3, 1.2, GLASS); p.box(x - 1, 2.95, z, 1.4, 0.14, 1.4, [0.9, 0.78, 0.14]);
        for (const s of [-0.75, 0.75]) { p.ball(x - 1, 0.75, z + s, 0.75, 0.75, 0.2, [0.06, 0.06, 0.07]); p.ball(x + 1, 0.5, z + s, 0.5, 0.5, 0.18, [0.06, 0.06, 0.07]); }
        p.beam(x - 4, 0.6, z - 1.8, x - 4, 0.6, z + 1.8, 0.6, STEEL); for (const s of [-1.9, 1.9]) p.beam(x - 4, 0.6, z + s, x - 1.6, 0.8, z + s * 0.3, 0.07, AMBER);
        for (let i = 0; i < 12; i++) p.beam(x + 9 + (i % 4) * 1.5, 0.35 + Math.floor(i / 4) * 0.55, z - 9, x + 9 + (i % 4) * 1.5, 0.35 + Math.floor(i / 4) * 0.55, z - 7.4, 0.32, [0.2, 0.42, 0.14]);
        for (const [a, b] of [[-30, -14], [-6, 16], [22, 14]]) { p.beam(a, 0.9, b, a, 0, b, 0.06, STEEL); for (let i = 0; i < 26; i++) { const t = i / 26, w = (i % 2 ? 1 : -1) * 0.5 + 0.4; p.ball(a + Math.cos(w) * t * 7, 0.9 + t * 3.4 - t * t * 4.2, b + Math.sin(w) * t * 7, 0.08, 0.08, 0.08, [0.82, 0.92, 1]); } }
        for (let i = 0; i < 6; i++) p.person(x + 7 + p.rnd() * 9, 0, z - 5 + (p.rnd() - 0.5) * 6, p.rnd() * 6, [1, 0.5, 0.08], 1);
    }
    p.of('luces');
    if (q.site?.at === 'luces') { p.on('x'); const x = at.w + 5, z = -at.n - 4; crane(p, Math.min(x, 84), Math.max(z, -at.n - 6), 30, 2.4, lit); for (let i = 0; i < 5; i++) p.person(Math.min(x, 84) - 5 + p.rnd() * 3, 0, z + 3 + i, p.rnd() * 6, [1, 0.5, 0.08], 1); }

    /* ---------- el barrio y los árboles ---------- */
    p.of('calle');
    const floor2 = (z: number) => { p.on('p'); floor(0, z, 420, 7, ASPHALT); for (const s of [-1, 1]) floor(0, z + s * 4.4, 420, 1.6, [0.44, 0.44, 0.45]); p.on('x'); };
    floor2(road - 34);
    for (let i = 0; i < 51; i++) {
        const row = Math.floor(i / 17), x = -152 + (i % 17) * 19 + (p.rnd() - 0.5) * 3, z = road - [14, 24, 45][row] - p.rnd() * 2, wall = WALLS[Math.floor(p.rnd() * WALLS.length)], sx = 9 + p.rnd() * 4;
        // Los edificios altos, lejos de la sede: si no, la tapan.
        if (size >= 4 && i % 3 === 1 && Math.abs(x) > (row ? 60 : 96)) { const h = 12 + p.rnd() * (size === 5 ? 20 : 9); p.box(x, h / 2, z, sx + 1, h, 11, wall, 10, 0, 0); p.box(x, h + 0.4, z, sx + 1.6, 0.8, 11.6, WHITE); p.box(x + 2, h + 1.6, z, 3, 2, 3, STEEL); continue; }
        const h = 3.2 + (p.rnd() < 0.35 ? 2.8 : 0); p.box(x, h / 2, z, sx, h, 8.6, wall); gable(p, x, h, z, sx, 9.2, 2, TILES[Math.floor(p.rnd() * TILES.length)], wall); const front = row === 1 ? -1 : 1; p.box(x - 1, 1.05, z + front * 4.35, 1.1, 2.1, 0.1, dim(WOOD, 0.7)); p.box(x + 2.4, 1.6, z + front * 4.34, 1.8, 1.3, 0.1, lit ? [1, 0.82, 0.5] : [0.2, 0.27, 0.33], lit ? 8 : 0); p.tree(x + sx / 2 + 2.6, z - 2, 4 + p.rnd() * 3);
    }
    const far = Math.max(at.w, at.e) + 50, end = at.s + 74;
    for (let i = 0; i < 26; i++) { const t = i / 25; for (const s of [-1, 1]) p.tree(s * (far + p.rnd() * 12), -(at.n + 24) + t * (end + at.n + 24), 5 + p.rnd() * 6); p.tree(-far + t * far * 2, end + p.rnd() * 12, 5 + p.rnd() * 6); }
    for (let i = 0; i < 20; i++) { const x = -96 + i * 10.4; if (Math.abs(x) > 14 && (x > 0 || !club.sede)) p.tree(x, road + 8 + p.rnd() * 0.6, 3.6 + p.rnd() * 1.6); }
    return signs;
}
