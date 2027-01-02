/*
 * Los jugadores con modelo humano: carga los cuerpos (public/juegos/primera/cuerpo3-*.bin), arma la pose de cada uno
 * y vuelca los huesos en una textura, una fila por jugador. Los cuerpos salen de MakeHuman y la espera de la
 * Universal Animation Library, las dos CC0. Las corridas son de personas reales: ver gaits.ts. Sin WebGL.
 */
import { lum, type Sport } from '../data/model.ts';
import { APOYA, dragTip, DROP, SPAN, UP } from '../match/core.ts';
import { rgb } from '../data/model.ts';
import { faceOf } from '../data/faces.ts';
import { Heap, Man, PTS, target, POSADA } from './caida.ts';
import { GAITS } from './gaits.ts';
import { GOLPE, patada, type Pie } from './patada.ts';
import { demora, pase } from './gesto.ts';
import { beam, ease, mix, poseOf, type Batches, type Dress, type M4, type RGB, type View } from './figure.ts';

type V3 = [number, number, number];
type Q4 = [number, number, number, number];
/* Los huesos, en el orden del archivo. */
const PEL = 0, SP1 = 1, SP2 = 2, SP3 = 3, NECK = 4, HEAD = 5, TAIL = 22;
/** Primer hueso de cada brazo y de cada pierna: [derecha, izquierda]. Después siguen codo y mano, o rodilla, pie y punta. */
const CLAV = [6, 10], THIGH = [14, 18];
/** El hueso del otro lado. */
const TWIN = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
export const HBONES = 23;
export const HROW = HBONES * 3 + 15;
export const HMAX = 32;
/** Bytes por vértice: posición 8, normal 4, textura 4, huesos 4, pesos 4, datos 4 (luz, borde, volumen, parte*16+pieza). En los que sobran de la posición y la normal va cuánto se corre la carne en un cuerpo pesado. */
export const HSTRIDE = 28;
/** A cuántos metros equivale el máximo de ese corrimiento. */
export const CARNE = 0.08;
/** El físico de cada puesto, del 1 al 15: 1 es un pilar, 0 el cuerpo del archivo, negativo uno más fino. */
const FISICO = [-0.2, -0.35, -0.15, -0.8, -0.85, -0.85, -0.95, -0.7, -1.4, -1.25, -1.2, -0.95, -1, -1.2, -1.2];
export const PART = { skin: 0, shirt: 1, shorts: 2, sock: 3, boot: 4, lace: 5, hair: 6, brow: 7, eye: 8, cap: 9, cage: 10, pad: 11, under: 12 } as const;
const TAG = { hair: 1, cap: 4, shorts: 5, skirt: 6, keeper: 7, hand: 8 } as const;
/** Media pelota de rugby: con esta medida se cerraron los dedos en el modelo. */
export const HBALL = [0.152, 0.1] as const;

interface HandDef { ax: V3; f: V3; n: V3; nud: V3; pc: V3; px: V3 }
interface Meta { v: number; n: number; t: number; bones: V3[]; parents: number[]; suelo: number; clips: { idle: number[][] }; mano: { r: HandDef; l: HandDef }; muslo: number[]; punta: V3[] }
export interface HumanMesh { v: Uint8Array; i: Uint16Array }
export interface Human { meta: Meta; mesh: Partial<Record<0 | 1 | 2, HumanMesh>>; skin: ImageBitmap | HTMLImageElement | null }

export function parseHuman(buf: ArrayBuffer): { meta: Meta; mesh: HumanMesh } {
    const len = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as Meta;
    if (meta.v !== 1 || meta.bones.length !== HBONES) throw new Error('modelo de otra versión');
    const o = 4 + len, v = new Uint8Array(buf, o, meta.n * HSTRIDE), i = new Uint16Array(buf.slice(o + meta.n * HSTRIDE, o + meta.n * HSTRIDE + meta.t * 2));
    return { meta, mesh: { v, i } };
}
const SIN_SOMBRA: number[] = [PART.eye, PART.brow, PART.lace];
/**
 * El mismo cuerpo con muchos menos triángulos, para lo que se ve borroso: la sombra en el piso. Usa los mismos vértices; solo cambia quién se une con quién.
 * Junta los que caen en un mismo cubito y son del mismo hueso y la misma prenda, y tira los triángulos que quedaron aplastados.
 */
export function silueta(m: HumanMesh, cubos = 24): Uint16Array {
    const d = new DataView(m.v.buffer, m.v.byteOffset, m.v.byteLength), n = m.v.byteLength / HSTRIDE, y = (k: number) => d.getInt16(k * HSTRIDE + 2, true);
    let lo = Infinity, hi = -Infinity; for (let k = 0; k < n; k++) { lo = Math.min(lo, y(k)); hi = Math.max(hi, y(k)); }
    const lado = Math.max(1, (hi - lo) / cubos), groups = new Map<string, number[]>(), rep = new Uint16Array(n);
    for (let k = 0; k < n; k++) {
        const o = k * HSTRIDE; let hueso = 0; for (let q = 1; q < 4; q++) if (m.v[o + 20 + q] > m.v[o + 20 + hueso]) hueso = q;
        const id = [0, 2, 4].map((q) => Math.floor(d.getInt16(o + q, true) / lado)).join() + `,${m.v[o + 16 + hueso]},${m.v[o + 27]}`, had = groups.get(id); if (had) had.push(k); else groups.set(id, [k]);
    }
    for (const l of groups.values()) {
        const c = [0, 2, 4].map((q) => l.reduce((a, k) => a + d.getInt16(k * HSTRIDE + q, true), 0) / l.length); let best = l[0], near = Infinity;
        for (const k of l) { const far = [0, 2, 4].reduce((a, q, i) => a + (d.getInt16(k * HSTRIDE + q, true) - c[i]) ** 2, 0); if (far < near) { near = far; best = k; } }
        for (const k of l) rep[k] = best;
    }
    const out: number[] = [], seen = new Set<string>();
    for (let t = 0; t < m.i.length; t += 3) {
        if (SIN_SOMBRA.includes(m.v[m.i[t] * HSTRIDE + 27] >> 4)) continue;
        const a = rep[m.i[t]], b = rep[m.i[t + 1]], c = rep[m.i[t + 2]]; if (a === b || b === c || a === c) continue;
        const id = [a, b, c].sort((p, q) => p - q).join(); if (seen.has(id)) continue; seen.add(id); out.push(a, b, c);
    }
    return new Uint16Array(out);
}
export const HUMAN_DIR = '/juegos/primera/';
/** Los archivos de cada nivel: el celular baja solo los livianos. */
export function humanFiles(sex: 'm' | 'f', level: 0 | 1 | 2) {
    return { bodies: ([0, 1, 2] as const).filter((l) => l <= level).map((l) => `${HUMAN_DIR}cuerpo3-${sex}-${l}.bin`), skin: `${HUMAN_DIR}piel-${sex}${level === 2 ? '' : '-chica'}.webp` };
}
const cache = new Map<string, Promise<Human>>();
export function loadHuman(sex: 'm' | 'f', level: 0 | 1 | 2): Promise<Human> {
    const key = `${sex}${level}`, had = cache.get(key); if (had) return had;
    const files = humanFiles(sex, level);
    const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); return r; };
    const p = Promise.all([...files.bodies.map(async (u) => parseHuman(await (await get(u)).arrayBuffer())), get(files.skin).then(async (r) => createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))]).then((l) => {
        const skin = l.pop() as ImageBitmap, parsed = l as { meta: Meta; mesh: HumanMesh }[], mesh: Human['mesh'] = {};
        parsed.forEach((q, i) => { mesh[i as 0 | 1 | 2] = q.mesh; });
        return { meta: parsed[0].meta, mesh, skin };
    });
    // Sin señal puede faltar el más pesado: se usa el que sigue.
    const safe: Promise<Human> = p.catch((e) => { cache.delete(key); if (level === 0) throw e; return loadHuman(sex, (level - 1) as 0 | 1); });
    cache.set(key, safe); safe.catch(() => {});
    return safe;
}

/* ---------- cuentas ---------- */
const qmul = (a: Q4, b: Q4): Q4 => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q: Q4): Q4 => [-q[0], -q[1], -q[2], q[3]];
const norm = (q: Q4): Q4 => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
function lerp(a: Q4, b: Q4, t: number): Q4 { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, u = 1 - t; return norm([a[0] * u + b[0] * s, a[1] * u + b[1] * s, a[2] * u + b[2] * s, a[3] * u + b[3] * s]); }
const Rx = (a: number): Q4 => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], Ry = (a: number): Q4 => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], Rz = (a: number): Q4 => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
function turn(q: Q4, v: V3): V3 {
    const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerpV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const len = (a: V3) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** El giro más corto que lleva la dirección `a` a la `b`. */
function arc(a: V3, b: V3): Q4 { const p = unit(a), q = unit(b), c = cross(p, q), d = dot(p, q); if (d < -0.9999) { const o = unit(cross(p, Math.abs(p[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])); return [o[0], o[1], o[2], 0]; } return norm([c[0], c[1], c[2], 1 + d]); }
/** El giro que lleva el par (a, b) al par (p, q): `a` cae justo sobre `p` y `b` queda lo más cerca posible de `q`. */
function frame(a: V3, b: V3, p: V3, q: V3): Q4 {
    const r = arc(a, p), P = unit(p), flat = (v: V3) => unit(add(v, P, -dot(v, P))), u = flat(turn(r, b)), w = flat(q), an = Math.atan2(dot(cross(u, w), P), dot(u, w)), s = Math.sin(an / 2);
    return norm(qmul([P[0] * s, P[1] * s, P[2] * s, Math.cos(an / 2)], r));
}

const SHOES = 4, LOOKS = new Map<string, RGB>();
const color = (hex: string) => { let c = LOOKS.get(hex); if (!c) LOOKS.set(hex, c = rgb(hex)); return c; };
const DOWN: V3 = [0, -1, 0];

/** Desde la mano hasta el hombro y desde la cadera hasta la punta: los dos brazos y las dos piernas son tramos seguidos. */
const ARMS = 6, LEGS = 14, STEPS = 16;
/** Una grabación preparada para pisar sin patinar: por pierna, en qué fase del archivo está el pie cuando ya recorrió `u` de la pisada. */
interface Gait { from: [number, number]; to: [number, number]; path: [Float32Array, Float32Array]; sweep: number; /** Alto de la cadera al apoyar y al despegar. */ drop: [number, number] }
/** Largo de una vuelta de zancada. Caminando el motor da pasos muy largos: acá son más cortos y más seguidos. */
const strideOf = (sp: number) => (sp < 4 ? 0.62 + sp * 0.59 : Math.min(4.2, 1.3 + sp * 0.42)), engineStride = (sp: number) => Math.min(4.2, Math.max(1.5, 1.3 + sp * 0.42));
/** Lo último que se dibujó de un jugador: de ahí sale el fundido entre poses. */
class Memo {
    q = new Float32Array(HBONES * 4); q0 = new Float32Array(HBONES * 4); root = new Float32Array(3); root0 = new Float32Array(3);
    /** Tope y punta del palo. */ stick = new Float32Array(6); stick0 = new Float32Array(6); armed = false; armed0 = false;
    /** Corrimiento del dibujo respecto del motor: x, z, giro y altura. */ off = new Float32Array(4); off0 = new Float32Array(4);
    /** Pecho y cadera en la cancha: de ahí se agarran los demás. */ spot = new Float32Array(6); /** Para dónde queda su derecha, y qué tan pesado es. */ wide = [0, 0, 1]; build = 0; /** Cuánto llegó cada mano al que agarra ahora. */ palm = [1, 1];
    /** En el ruck: cuánto está trabado con uno de enfrente y cuánto se corre para apoyarle el hombro. */ press = 0; nudge = 0; /** Cuánto se adelanta para llegar al contacto, en la cancha: x, z. */ rush = [0, 0]; /** A quién le pone la mano. */ foe = -1;
    grip = [-1, -1]; goal = new Float32Array(6); gripping = false;
    /** Los pies en la cancha: dónde está clavado cada uno (x, z y para dónde apunta), cuánto le falta para llegar ahí y, parado, por dónde va el pasito con que se acomoda. */
    pin = new Float32Array(6); slip = new Float32Array(6); down = [false, false]; hop = [-1, -1]; beat = [0, 0];
    anim: View['anim'] = 'move'; mode = -1; at = 0; phase = 0; x = 0; z = 0; dir = 0; time = 0; frame = -9; team = 0;
    /** Cuánto se quedó la pelota en las manos en este pase. */ late = 0; /** Cuánto sube la patada y para dónde se abre. */ loft = NaN; veer = 0; /** Cómo le pega: del piso, de las manos o de drop. */ pie: Pie = 'mano'; /** El tronco echado para el lado de la pierna que pisa. */ ladeo = 0; cycle = 0; /** Por dónde va el paso corto del que empuja trabado. */ tread = 0; /** Venía de un scrum. */ how = 0; /** Cuánto gira la cabeza hacia la pelota. */ gaze = 0; low = -1; /** Para dónde salió su último pase, en la cancha. */ aim = NaN; ready = 0; /** Cuánto mandaba la pose en las piernas. */ legs = 0; legs0 = 0; hot = false; whole = false;
    /** La velocidad que traía antes de cambiar de gesto: con eso arranca una caída. */ ux = 0; uz = 0; /** Recién aparece: lo último dibujado no vale. */ fresh = true; /** Al levantarse: si estaba de espaldas, para dónde quedó tirado y cuánto tarda. */ back = false; yaw = 0; rise = UP.dive;
    t = 1; span = 0; turn = 0; dt = 0; lift = 0; sp = 0; vx = 0; vz = 0; /** Cómo viene cambiando de velocidad, visto desde él: adelante y al costado. */ ax = 0; az = 0; side = 1; /** Hacia dónde va, visto desde él. */ sx = 1; sz = 0;
}

/** Cuánto hay entre el eje de un cuerpo (de la cadera al cuello) y el del otro, en metros. Cada uno viene como pecho y cadera. */
export function trunks(a: ArrayLike<number>, b: ArrayLike<number>): number {
    let best = 9;
    for (let i = 0; i <= 6; i++) {
        const t = (i / 6) * 1.35, x = a[3] + (a[0] - a[3]) * t, y = a[4] + (a[1] - a[4]) * t, z = a[5] + (a[2] - a[5]) * t, ux = b[0] - b[3], uy = b[1] - b[4], uz = b[2] - b[5];
        const q = Math.max(-0.4, Math.min(1.35, ((x - b[3]) * ux + (y - b[4]) * uy + (z - b[5]) * uz) / (ux * ux + uy * uy + uz * uz || 1))); best = Math.min(best, Math.hypot(x - b[3] - ux * q, y - b[4] - uy * q, z - b[5] - uz * q));
    }
    return best;
}

/** Mezcla dos giros y lo deja en `o`. */
function blend(o: Q4, x: number, y: number, z: number, w: number, X: number, Y: number, Z: number, W: number, t: number) {
    const s = x * X + y * Y + z * Z + w * W < 0 ? -t : t, u = 1 - t, a = x * u + X * s, b = y * u + Y * s, c = z * u + Z * s, d = w * u + W * s, l = Math.sqrt(a * a + b * b + c * c + d * d) || 1;
    o[0] = a / l; o[1] = b / l; o[2] = c / l; o[3] = d / l;
}
const TMP: Q4 = [0, 0, 0, 1], WAIT: V3 = [0, 0, 0], SPOT = [0, 0, 0], START = new Float32Array(PTS * 3);
/** Los huesos de los puntos de la caída, en su orden, y la coronilla desde la nuca. */
const BODY = [THIGH[0], THIGH[1], 3, CLAV[0] + 1, CLAV[1] + 1, 5, THIGH[0] + 1, THIGH[1] + 1, THIGH[0] + 2, THIGH[1] + 2], CROWN: V3 = [0.02, 0.09, 0], KR0 = 6, AR0 = 8;
type Pose0 = ReturnType<typeof poseOf>;
const spin = turn; // en `recall`, `turn` es la vuelta del paso
/** Levantarse, en tres apoyos: manos y rodillas (o sentado, si estaba de espaldas), una rodilla con el otro pie plantado, y parado. En partes de medio segundo: 0,2 · 0,36 · 0,5; el que tarda más hace lo mismo más lento. */
const RISE = [
    { pitch: 0.95, lean: 0.4, head: -0.5, h: 0.47, armR: [1.35, 0.15, 0.25], armL: [1.3, 0.2, 0.3], legR: [1.75, 1.75], legL: [0.95, 1.75] },
    { pitch: 0.38, lean: 0.55, head: -0.35, h: 0.6, armR: [0.95, 0.15, 0.5], armL: [0.7, 0.35, 0.4], legR: [1.6, 1.7], legL: [0.15, 1.5] },
    { pitch: 0.05, lean: 0.16, head: 0, h: 0.95, armR: [0.3, 0.18, 0.7], armL: [0.15, 0.2, 0.6], legR: [0.42, 0.6], legL: [-0.05, 0.3] },
], SAT = { pitch: -0.12, lean: 0.62, head: 0.1, h: 0.15, armR: [-0.75, 0.45, 0.1], armL: [0.95, 0.2, 0.7], legR: [2.2, 2.2], legL: [1.95, 2.1] };
/** Cuánto está metido en el quite: entra rápido, aguanta y vuelve. */
const quitK = (t: number) => ease(t / 0.12) * (1 - ease((t - 0.29) / 0.15));
function getUp(p: Pose0, t: number, back: boolean) {
    const k = ease((t - 0.18) / 0.17), q = ease((t - 0.33) / 0.17), A = back ? SAT : RISE[0], B = RISE[1], C = RISE[2], at = (a: number, b: number, c: number) => mix(mix(a, b, k), c, q), all = (a: number[], b: number[], c: number[]) => a.map((x, i) => at(x, b[i], c[i]));
    p.pitch = at(A.pitch, B.pitch, C.pitch); p.roll = 0; p.lean = at(A.lean, B.lean, C.lean); p.head = at(A.head, B.head, C.head); p.h = at(A.h, B.h, C.h); p.twist = p.side = 0;
    p.armR = all(A.armR, B.armR, C.armR) as Pose0['armR']; p.armL = all(A.armL, B.armL, C.armL) as Pose0['armL']; p.legR = all(A.legR, B.legR, C.legR) as Pose0['legR']; p.legL = all(A.legL, B.legL, C.legL) as Pose0['legL'];
}
/** Gestos que no tocan las piernas, y golpes que las tocan solo si va despacio. */
/** Las manos van a la pelota apenas está bien agarrado. */
const kPesca = (at: number) => ease((at - 0.1) / 0.2);
const UPPER = new Set<View['anim']>(['pass', 'grab', 'sad', 'fend', 'charge', 'amague']), STROKES = new Set<View['anim']>(['swing', 'flick', 'back', 'scoop']);
/** La pelota, para el que la espera. */
export interface Flight { x: number; y: number; z: number; vx: number; vy: number; vz: number; holder: number; from?: number; fly?: number }

const unpack = (d: string) => new Int16Array(Uint8Array.from(atob(d), (c) => c.charCodeAt(0)).buffer);

export class Crew {
    data = new Float32Array(HROW * HMAX * 4); n = 0;
    /** La pelota en las manos del que la lleva, en coordenadas de la cancha. */
    held: M4 | null = null;
    /** Dónde estaba la pelota la última vez que se la dibujó en las manos del que la pasa, y quién era. */
    last: { i: number; at: V3 } | null = null;
    private M: Meta;
    private Q: Q4[] = Array.from({ length: HBONES }, () => [0, 0, 0, 1] as Q4); private P: V3[] = Array.from({ length: HBONES }, () => [0, 0, 0] as V3); private root: V3 = [0, 0, 0];
    private rest: V3[]; private down: Q4[] = []; private time = 0;
    private base: Q4[] = Array.from({ length: HBONES }, () => [0, 0, 0, 1] as Q4); private kept: Q4[] = []; private gait: (Gait | null)[] = [null];
    /** De parado a fondo: cada grabación y la velocidad a la que manda sola. */ private clips: number[][][] = []; private pace = [0, ...GAITS.map((g) => g.v)];
    private memo = new Map<number, Memo>(); private frame = 0; /** De quién es el apoyo: 1 la derecha, 0 la izquierda; en el aire pasa de uno al otro. */ private foot = 1; /** Qué parte de la vuelta pasa apoyado cada pie. */ private duty = 0.5; private ball: Flight | null = null; private lastTeam = -1; private lastHolder = -1;
    constructor(meta: Meta) {
        this.M = meta; this.rest = meta.bones;
        // Cada miembro, llevado de como está en el modelo a colgar derecho hacia abajo.
        for (let j = 0; j < HBONES; j++) this.down.push([0, 0, 0, 1]);
        for (const h of [0, 1]) {
            const c = CLAV[h], t = THIGH[h], B = this.rest;
            this.down[c + 1] = arc(sub(B[c + 2], B[c + 1]), DOWN); this.down[c + 2] = arc(sub(B[c + 3], B[c + 2]), DOWN); this.down[c + 3] = arc((h ? meta.mano.l : meta.mano.r).nud, DOWN);
            this.down[t] = arc(sub(B[t + 1], B[t]), DOWN); this.down[t + 1] = arc(sub(B[t + 2], B[t + 1]), DOWN);
        }
        this.clips = [meta.clips.idle, ...GAITS.map((g) => this.load(g))];
        for (const c of this.clips.slice(1)) this.gait.push(this.study(c));
    }
    /** Abre una corrida: los giros vienen contados desde el miembro colgando derecho, así sirven para cualquier cuerpo. */
    private load(g: (typeof GAITS)[number]): number[][] {
        const n = unpack(g.d), half = g.y.length, out: number[][] = [];
        for (let f = 0; f < half * 2; f++) {
            const far = f >= half, row = [0, g.y[f % half], 0];
            for (let j = 0; j < TAIL; j++) {
                const o = ((f % half) * TAIL + (far ? TWIN[j] : j)) * 3, s = far ? -1 : 1, x = (n[o] / 32767) * s, y = (n[o + 1] / 32767) * s, z = n[o + 2] / 32767;
                row.push(...qmul([x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))], this.down[j]));
            }
            out.push(row);
        }
        return out;
    }
    /** Cadera, muslos y rodillas de los que ya se dibujaron, en la cancha: de ahí agarra el que tacklea o levanta. */
    private seen = new Map<number, V3[]>();
    /** `ball` hace falta para que el que va a recibir levante las manos: sin ella, no las levanta. */
    begin(time = 0, ball: Flight | null = null) { this.n = 0; this.held = null; this.time = time; this.ball = ball; this.frame++; this.seen.clear(); }

    /** Posición de cada hueso a partir de los giros. */
    private fk(from = 0) {
        const { P, Q, rest } = this, par = this.M.parents;
        if (!from) P[0] = this.root;
        for (let j = Math.max(1, from); j < HBONES; j++) {
            const p = par[j], o = P[p], q = Q[p], a = rest[j], b = rest[p], dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], x = q[0], y = q[1], z = q[2], w = q[3];
            const tx = 2 * (y * dz - z * dy), ty = 2 * (z * dx - x * dz), tz = 2 * (x * dy - y * dx);
            P[j] = [o[0] + (dx + w * tx + y * tz - z * ty), o[1] + (dy + w * ty + z * tx - x * tz), o[2] + (dz + w * tz + x * ty - y * tx)];
        }
    }
    /** Lo más bajo de los dos botines. */
    private low() { return Math.min(this.sole(0), this.sole(1)); }
    private sole(h: number) {
        const { P, Q, rest } = this, g = this.M.suelo;
        const f = THIGH[h] + 2, b = f + 1, tip = this.M.punta[h];
        return Math.min( add(P[f], turn(Q[f], [-0.055, g - rest[f][1], 0]))[1], add(P[b], turn(Q[b], [0, g - rest[b][1], 0]))[1], add(P[b], turn(Q[b], [tip[0] - rest[b][0], g + 0.012 - rest[b][1], tip[2] - rest[b][2]]))[1]);
    }
    /** Lee la articulación `j` de una grabación en la fase `t`, sin crear nada. */
    private sample(c: number[][], t: number, j: number, o: Q4) {
        const u = (t - Math.floor(t)) * c.length, i = Math.floor(u) % c.length, k = u - Math.floor(u), A = c[i], B = c[(i + 1) % c.length], p = 3 + j * 4;
        blend(o, A[p], A[p + 1], A[p + 2], A[p + 3], B[p], B[p + 1], B[p + 2], B[p + 3], k);
    }
    /** Busca cuándo pisa cada pie en la grabación y arma la tabla para que, apoyado, retroceda siempre a la misma velocidad. */
    private study(c: number[][]): Gait {
        const N = 96, G: Gait = { from: [0, 0], to: [0, 0], path: [new Float32Array(STEPS + 1), new Float32Array(STEPS + 1)], sweep: 0, drop: [0, 0] }, g = this.M.suelo;
        const X: number[][] = [[], []], Y: number[][] = [[], []], R: number[] = [];
        for (let n = 0; n < N; n++) {
            const u = (n / N) * c.length, i = Math.floor(u), k = u - i, y = mix(c[i][1], c[(i + 1) % c.length][1], k);
            this.root = [0, y, 0]; for (let j = 0; j < TAIL; j++) { this.sample(c, n / N, j, this.base[j]); this.Q[j] = this.base[j]; } this.Q[TAIL] = this.Q[HEAD];
            this.fk(); R.push(y); for (const h of [0, 1]) { X[h].push(this.P[THIGH[h] + 3][0]); Y[h].push(this.sole(h)); }
        }
        for (const h of [0, 1]) {
            const x = (n: number) => X[h][((n % N) + N) % N], y = (n: number) => Y[h][((n % N) + N) % N], min = Math.min(...Y[h]);
            // Desde lo más bajo, para los dos lados mientras siga cerca del piso y yendo para atrás.
            let a = Y[h].indexOf(min), b = a; const near = min + 0.055;
            while (b - a < N * 0.7 && y(a - 1) < near && x(a - 1) > x(a)) a--;
            while (b - a < N * 0.7 && y(b + 1) < near && x(b + 1) < x(b)) b++;
            const x0 = x(a), x1 = x(b); let n = a;
            for (let s = 0; s <= STEPS; s++) { const want = x0 + ((x1 - x0) * s) / STEPS; while (n < b - 1 && x(n + 1) > want) n++; G.path[h][s] = (n + Math.min(1, Math.max(0, (x(n) - want) / (x(n) - x(n + 1) || 1)))) / N; }
            G.from[h] = a / N; G.to[h] = b / N; G.sweep += (x0 - x1) / 2;
            G.drop[0] += (R[((a % N) + N) % N] - y(a) + g) / 2; G.drop[1] += (R[((b % N) + N) % N] - y(b) + g) / 2;
        }
        return G;
    }
    /** La fase del archivo para la pierna `h` cuando su paso va por `c`, con `f` de la vuelta apoyada. */
    private warp(G: Gait, h: number, c: number, f: number) {
        c -= Math.floor(c);
        if (c < f) { const u = (c / f) * STEPS, i = Math.min(STEPS - 1, Math.floor(u)); return mix(G.path[h][i], G.path[h][i + 1], u - i); }
        return mix(G.to[h], G.from[h] + 1, (c - f) / (1 - f));
    }
    /** La corrida: mezcla las dos grabaciones más cercanas a la velocidad. El paso avanza los metros `far`. */
    private run(sp: number, m: Memo, far: number, i: number, scale: number) {
        const V = this.pace; let k = 0; while (k < V.length - 2 && sp >= V[k + 1]) k++;
        const w = Math.min(1, (sp - V[k]) / (V[k + 1] - V[k])), A = this.clips[k], B = this.clips[k + 1], ga = this.gait[k], gb = this.gait[k + 1]!;
        // Cuánto de la vuelta pasa apoyado: lo justo para que el pie cubra el terreno que avanza el cuerpo.
        const sweep = mix(ga ? ga.sweep : 0, gb.sweep, w) * scale, stride = Math.max(0.2, Math.min(strideOf(sp), sweep / mix(0.5, 0.2, Math.min(1, Math.max(0, sp - 1.2))))), f = Math.min(0.6, Math.max(0.1, sweep / stride));
        m.cycle += far / stride; m.cycle -= Math.floor(m.cycle); this.duty = f;
        const still = this.time * 0.36 + i * 0.37, c = m.cycle, Q = this.Q, S = this.base;
        const ar = ga ? this.warp(ga, 0, c, f) : still, al = ga ? this.warp(ga, 1, c + 0.5, f) : still, br = this.warp(gb, 0, c, f), bl = this.warp(gb, 1, c + 0.5, f);
        // El torso va con el promedio de las dos piernas.
        const half = (p: number, q: number) => { const d = q - p; return p + (d - Math.round(d)) / 2; }, at = ga ? half(ar, al) : still, bt = half(br, bl);
        for (let j = 0; j < TAIL; j++) {
            const leg = j >= LEGS, left = j >= LEGS + 4, o = S[j];
            this.sample(A, leg ? (left ? al : ar) : at, j, o); this.sample(B, leg ? (left ? bl : br) : bt, j, TMP); blend(o, o[0], o[1], o[2], o[3], TMP[0], TMP[1], TMP[2], TMP[3], w); Q[j] = o;
        }
        Q[TAIL] = Q[HEAD];
        const y = (F: number[][], t: number, a: number) => { const u = (t - Math.floor(t)) * F.length, n = Math.floor(u) % F.length; return mix(F[n][a], F[(n + 1) % F.length][a], u - Math.floor(u)); };
        this.root[0] = 0; this.root[1] = mix(y(A, at, 1), y(B, bt, 1), w); this.root[2] = mix(y(A, at, 2), y(B, bt, 2), w) * 0.6; this.fk();
        // La altura sale del pie que pisa; en el aire, un arco corto de un apoyo al otro.
        const cr = c, cl = (c + 0.5) % 1, g = this.M.suelo, R = cr < f, L = cl < f;
        // Con los dos apoyados reparte el peso; en el aire también, del que salió al que llega.
        this.foot = f > 0.5 ? (cr < f - 0.5 ? cr / (f - 0.5) : cl < f - 0.5 ? 1 - cl / (f - 0.5) : cr < 0.5 ? 1 : 0) : R ? 1 : L ? 0 : cr < cl ? 1 - (cr - f) / (0.5 - f) : (cl - f) / (0.5 - f);
        if (R || L || !ga) this.root[1] += g - (R && L ? this.low() : R ? this.sole(0) : L ? this.sole(1) : this.low());
        else { const t = (Math.min(cr, cl) - f) / (0.5 - f), T = ((0.5 - f) * stride) / Math.max(1, sp), a = mix(ga.drop[1], gb.drop[1], w), b = mix(ga.drop[0], gb.drop[0], w); this.root[1] = mix(a, b, t) + 4 * t * (1 - t) * Math.min(0.06, 1.23 * T * T); }
        this.fk();
    }
    /** Dobla la pierna `h` para que el tobillo llegue a un punto; el pie no gira. `knee`: para dónde apunta la rodilla. */
    private leg(h: number, x: number, y: number, z: number, knee: V3 = [1, 0, 0]) {
        const { P, Q } = this, t = THIGH[h], k = t + 1, a = t + 2, goal: V3 = [x, y, z], A = len(sub(P[k], P[t])), B = len(sub(P[a], P[k])), v = sub(goal, P[t]), D = Math.min((A + B) * 0.998, Math.max(0.3, len(v))), d = unit(v);
        const u = (A * A - B * B + D * D) / (2 * D), w = Math.sqrt(Math.max(0, A * A - u * u)), o = unit(add(knee, d, -dot(knee, d))), K = add(add(P[t], d, u), o, w), W = add(P[t], d, D), q1 = arc(sub(P[k], P[t]), sub(K, P[t])), q2 = arc(sub(P[a], P[k]), sub(W, K));
        Q[t] = norm(qmul(q1, Q[t])); Q[k] = norm(qmul(q2, Q[k]));
    }
    /**
     * El pie que pisa queda clavado en el pasto aunque el cuerpo gire, arranque o frene arriba de él; lo que se corrió lo recupera
     * en el aire. Parado, si el cuerpo giró demasiado, acomoda los pies de a uno con un paso corto.
     */
    private plant(m: Memo, v: View, tall: number, on: boolean) {
        const { P, Q } = this, c = Math.cos(v.dir), s = Math.sin(v.dir), walk = m.sp > 0.35;
        for (const h of [0, 1]) {
            const o = h * 3, a = THIGH[h] + 2, b = a + 1, t = (m.cycle + h * 0.5) % 1, was = m.beat[h]; m.beat[h] = t;
            if (!on) { m.down[h] = false; m.hop[h] = -1; m.slip.fill(0, o, o + 3); continue; }
            const x = v.x + (P[b][0] * c - P[b][2] * s) * tall, z = v.z + (P[b][0] * s + P[b][2] * c) * tall, air = walk && t >= this.duty, S = m.slip;
            if (air || (m.down[h] && Math.hypot(m.pin[o] - x, m.pin[o + 1] - z) > 0.7)) {
                // En el aire vuelve a su lugar justo para cuando le toca pisar.
                const k = air && t > was ? Math.max(0, (1 - t) / Math.max(1e-3, 1 - Math.max(was, this.duty))) : air ? 1 : 0; for (let i = 0; i < 3; i++) S[o + i] *= k; m.down[h] = false; m.hop[h] = -1;
            } else {
                if (!m.down[h]) { m.down[h] = true; m.pin[o] = x + S[o]; m.pin[o + 1] = z + S[o + 1]; m.pin[o + 2] = v.dir + S[o + 2]; }
                S[o] = m.pin[o] - x; S[o + 1] = m.pin[o + 1] - z; S[o + 2] = Math.atan2(Math.sin(m.pin[o + 2] - v.dir), Math.cos(m.pin[o + 2] - v.dir));
                const far = Math.hypot(S[o], S[o + 1]), max = walk ? 0.2 : 0.16, other = m.hop[1 - h];
                if (!walk && m.hop[h] < 0 && other < 0 && (far > 0.1 || Math.abs(S[o + 2]) > 0.42)) m.hop[h] = 0;
                if (walk) m.hop[h] = -1;
                if (m.hop[h] >= 0) {
                    // El pasito: levanta, va a donde corresponde y pisa.
                    const p = Math.min(1, m.hop[h] + m.dt / 0.24), k = (1 - p) / Math.max(1e-3, 1 - m.hop[h]); for (let i = 0; i < 3; i++) S[o + i] *= k; m.hop[h] = p >= 1 ? -1 : p;
                }
                if (far > max && m.hop[h] < 0) { S[o] *= max / far; S[o + 1] *= max / far; }
                S[o + 2] = Math.max(-0.75, Math.min(0.75, S[o + 2]));
                m.pin[o] = x + S[o]; m.pin[o + 1] = z + S[o + 1]; m.pin[o + 2] = v.dir + S[o + 2];
            }
            if (Math.abs(S[o]) + Math.abs(S[o + 1]) + Math.abs(S[o + 2]) < 1e-3) continue;
            const R = Ry(-S[o + 2]), arm = turn(R, sub(P[b], P[a])), up = m.hop[h] >= 0 ? Math.sin(m.hop[h] * Math.PI) * 0.055 : 0;
            this.leg(h, P[b][0] + (S[o] * c + S[o + 1] * s) / tall - arm[0], P[a][1] + up, P[b][2] + (S[o + 1] * c - S[o] * s) / tall - arm[2]);
            Q[a] = qmul(R, Q[a]); Q[b] = qmul(R, Q[b]);
        }
        this.fk(LEGS);
    }
    /** De costado o para atrás los pies van hacia donde va el cuerpo, no hacia donde mira. `x`, `z`: hacia dónde va, visto desde el jugador. */
    private strafe(x: number, z: number) {
        for (const h of [0, 1]) { const a = this.P[THIGH[h] + 2], off = a[0] + 0.06; this.leg(h, -0.06 + off * x, a[1], a[2] + off * z * 0.7); }
        this.fk();
    }
    /** Agacha el cuerpo sin mover los pies: baja la cadera, la lleva un poco atrás y doblan las rodillas. */
    private squat(low: number, deep: number) {
        const r = this.P[THIGH[0] + 2], l = this.P[THIGH[1] + 2];
        this.root[1] -= (0.1 + 0.1 * deep) * low; this.root[0] -= 0.12 * deep * low; this.fk();
        this.leg(0, r[0], r[1], r[2]); this.leg(1, l[0], l[1], l[2]); this.fk();
    }
    /** Funde los huesos [a, b) con lo que se veía antes: `k` es cuánto queda de aquello. */
    private fade(m: Memo, a: number, b: number, k: number) {
        for (let j = a; j < b; j++) { const q = this.Q[j], o = j * 4, F = m.q0, r: Q4 = [0, 0, 0, 1]; blend(r, q[0], q[1], q[2], q[3], F[o], F[o + 1], F[o + 2], F[o + 3], k); this.Q[j] = r; }
    }
    /** Inclina un tramo del cuerpo hacia adelante (positivo) sobre el eje de costado. */
    private tilt(j: number, a: number) { this.Q[j] = qmul(Rz(-a), this.Q[j]); }
    /** Endereza el torso si quedó más volcado que `max`. Devuelve cuánto lo corrigió. */
    private upright(max: number) {
        this.fk(); const d = sub(this.P[NECK], this.P[SP1]), over = Math.atan2(d[0], d[1]) - max; if (over <= 0) return;
        const w: [number, number][] = [[SP1, 0.6], [SP2, 0.95], [SP3, 1.25], [NECK, 0.7], [HEAD, 0.35]];
        for (const h of [0, 1]) { for (let j = 0; j < 4; j++) w.push([CLAV[h] + j, 1]); }
        for (const [j, k] of w) this.tilt(j, -over * k);
        this.fk();
    }
    /** Lleva la muñeca a un punto; el codo apunta hacia `pole`. */
    private reach(h: number, goal: V3, pole: V3) {
        const { P, Q } = this, u = CLAV[h] + 1, l = u + 1, w = u + 2, A = len(sub(P[l], P[u])), B = len(sub(P[w], P[l])), v = sub(goal, P[u]), D = Math.min((A + B) * 0.995, Math.max(0.14, len(v))), d = unit(v);
        const x = (A * A - B * B + D * D) / (2 * D), y = Math.sqrt(Math.max(0, A * A - x * x)), o = unit(add(pole, d, -dot(pole, d))), E = add(add(P[u], d, x), o, y), W = add(P[u], d, D);
        Q[u] = norm(qmul(arc(sub(P[l], P[u]), sub(E, P[u])), Q[u])); this.fk(l);
        Q[l] = norm(qmul(arc(sub(P[w], P[l]), sub(W, P[l])), Q[l])); this.fk(w);
    }
    /** La mitad de la torsión de la mano la toma el antebrazo: si no, la muñeca se estrangula. */
    private twist(h: number) {
        const l = CLAV[h] + 2, w = l + 1, ax = unit(sub(this.rest[w], this.rest[l])), r = qmul(inv(this.Q[l]), this.Q[w]), s = r[0] * ax[0] + r[1] * ax[1] + r[2] * ax[2], a = Math.atan2(s, r[3]), m = Math.atan2(Math.sin(a * 2), Math.cos(a * 2)) / 4;
        this.Q[l] = norm(qmul(this.Q[l], [ax[0] * Math.sin(m), ax[1] * Math.sin(m), ax[2] * Math.sin(m), Math.cos(m)]));
    }

    /** Suma un jugador. `stick` es dónde apoya el palo (la pelota, si la lleva). */
    add(out: Batches, v: View, sport: Sport, d: Dress, holder: boolean, female: boolean, stick: { x: number; y: number; z: number } | null) {
        if (this.n >= HMAX) return;
        const { Q, P, M } = this, hk = sport === 'hockey', num = v.num ?? v.slot, fwd = !hk && num < 8, prop = !hk && num < 3, lock = !hk && (num === 3 || num === 4), sp = Math.hypot(v.vx, v.vz), an = v.anim, act = an !== 'move' || !!v.juez?.cual;
        const tall = (lock ? 1.075 : prop ? 0.985 : num === 8 ? 0.965 : 1.01) * (1 + (((v.i * 37) % 11) - 5) * 0.004) * (female ? 1.01 : 1);
        // Qué toma la pose: todo el cuerpo o solo del torso para arriba.
        /** El quite: 1 palo acostado, 2 toque adelantado con una mano, 3 de revés, 4 acompañando de costado. */
        const quits = hk && !v.gk && !holder && an === 'trap' && v.how > 0 ? v.how : 0;
        /** Qué tan pesado es: el puesto manda, y dentro del puesto cada uno es distinto. */
        const cuerpo = hk ? 0 : Math.max(-1.6, Math.min(0.1, (FISICO[num] ?? 0) + (v.fue - 0.6) * 0.4 + (((v.i * 53) % 7) - 3) * 0.06));
        const legs = act && !v.juez && !UPPER.has(an) && !(an === 'foot' && sp > 2) && !(an === 'joy' && sp > 2.6) && !(STROKES.has(an) && sp > 3.2) && !(an === 'trap' && (sp > 2.5 || quits)), torso = act && an !== 'grab';
        // El medio scrum se agacha a buscarla: la pelota del ruck está en el piso, no en el aire.
        const bl = this.ball, stoop = !hk && num === 8 && !holder && !!bl && bl.holder < 0 && ((an === 'move' && bl.y < 0.5 && sp < 2.4 && Math.hypot(bl.vx, bl.vz) < 1.5 && Math.hypot(bl.x - v.x, bl.z - v.z) < 2.1) || (an === 'pass' && v.at < 0.1 && bl.y < 0.9));
        // El que sale a tacklear baja la cadera antes de llegar: entra desde abajo.
        const prize = !hk && !v.juez && an === 'move' && !holder && bl && bl.holder >= 0 && bl.holder !== v.i ? this.memo.get(bl.holder) : undefined, near = prize && prize.team !== v.team && this.frame - prize.frame < 2 ? Math.hypot(prize.x - v.x, prize.z - v.z) : 9, dip = near < 2.9 && ((prize!.x - v.x) * (v.vx - prize!.vx) + (prize!.z - v.z) * (v.vz - prize!.vz)) / near > 1.2 ? ease((2.9 - near) / 1.3) * 0.95 : 0;
        const crouch = quits ? [0, 1.25, 0.75, 1.1, 0.6][quits] : hk && !v.gk && an !== 'joy' && an !== 'sad' ? (holder ? mix(0.85, 0.5, Math.min(1, sp / 6)) : an === 'pass' || an === 'kick' || an === 'drag' || STROKES.has(an) ? 0.75 : mix(0.62, 0, Math.min(1, sp / 3.6))) : stoop ? 1.25 : dip;
        const tuck = !hk && holder && (sp > 2.6 || ['fall', 'dive', 'fend', 'step', 'charge'].includes(an)), m = this.recall(v, (holder ? 1 : 0) + (tuck ? 2 : 0) + (stick ? 4 : 0) + (hk && !act && !stick && sp > 2.4 ? 8 : 0) + (legs ? 16 : 0) + (v.juez?.cual ? 32 : 0), crouch, sp);
        // Lo que falta del fundido: 1 recién cambió, 0 ya está en la pose nueva.
        const left = m.t < m.span ? 1 - ease(m.t / m.span) : 0, at0 = v; if (m.side !== v.side) v = { ...v, side: m.side }; if (left) v = { ...v, x: v.x + m.off0[0] * left, z: v.z + m.off0[1] * left, dir: v.dir + m.off0[2] * left, lift: v.lift + m.off0[3] * left };
        /** Por dónde va de levantarse, en el reloj de `RISE`. */ const rise = an === 'up' ? (v.at * 0.5) / m.rise : 0;
        if (an === 'up' && m.yaw) v = { ...v, dir: v.dir + m.yaw * (1 - ease((rise - 0.26) / 0.24)) };
        if (quits) v = { ...v, dir: v.dir + Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(v.hug - v.dir), Math.cos(v.hug - v.dir)))) * 0.6 * quitK(v.at) };
        const prey = v.tie >= 0 ? this.seen.get(v.tie) : undefined, lifting = v.anim === 'lift';
        // Cuánto dura el agarre: entra con el golpe y suelta cuando están los dos en el piso.
        const clasp = !prey || v.anim === 'dive' ? 0 : lifting ? ease(v.at / 0.12) : ease(v.at / 0.1) * (1 - ease((v.at - 0.78) / 0.34));
        if (prey) { const turnTo = Math.atan2(Math.sin(v.hug - v.dir), Math.cos(v.hug - v.dir)); v = { ...v, dir: v.dir + turnTo * clasp }; }
        // El pase termina donde fue la pelota: se guarda para dónde salió y el torso y los brazos la siguen.
        if (hk || an !== 'pass') m.aim = NaN; else if (v.at < 0.12 && bl && bl.holder < 0 && Math.hypot(bl.vx, bl.vz) > 3) m.aim = Math.atan2(bl.vz, bl.vx);
        const aim = an !== 'pass' || hk ? 0 : Number.isNaN(m.aim) ? v.side * 1.2 : Math.max(-2, Math.min(2, Math.atan2(Math.sin(m.aim - v.dir), Math.cos(m.aim - v.dir))));
        const ruck = !hk && an === 'bind' && !v.how; if (ruck) this.lean(v, m, bl); else m.press = m.nudge = 0;
        // El montón entero se corre para el que empuja menos: así se ve quién lo gana, sin nada escrito.
        const gana = ruck ? (v.hug ?? 0) * m.press : 0, manos = ruck && at0.side ? kPesca(v.at) : 0, corre = m.nudge + gana * 0.55 + manos * 0.22;
        if (ruck && corre) v = { ...v, x: v.x + Math.cos(v.dir) * corre, z: v.z + Math.sin(v.dir) * corre };
        // El motor cobra el golpe con los cuerpos a un metro: el que llega se adelanta en el dibujo para tocarlo de verdad.
        if (!hk) { this.close(v, m, dip ? prize! : null); if (m.rush[0] || m.rush[1]) v = { ...v, x: v.x + m.rush[0], z: v.z + m.rush[1] }; }
        m.build = cuerpo;
        const deep = mix(0.62 + (v.i % 3) * 0.07, 0.9 + (v.i % 3) * 0.04, m.press) + gana * (gana < 0 ? 0.42 : 0.06), p = poseOf(v, sport, holder, deep); if (!hk && an === 'pass') p.twist = -aim * mix(-0.25, 0.5, ease(v.at / 0.24));
        // De pie, el pase es el de un jugador de verdad. Cuando la levanta del piso queda el de antes: ahí no hay carga.
        if (an !== 'pass') m.late = 0; else if (bl && bl.from === v.i) m.late = demora(bl.fly ?? 0);
        const late = m.late, throws = !hk && an === 'pass' && !stoop && m.low < 0.35 ? pase(v.at, aim, late) : null;
        if (throws) { p.lean = throws.lean + 0.06; p.twist = -throws.turn; }
        // La patada es la de una persona: carga, pisa, descarga la pierna y sigue de largo. En el drop entra cuando la pelota ya va cayendo.
        if (!hk && (an === 'kick' || an === 'drop')) {
            if (v.at < 0.12 || Number.isNaN(m.loft)) { const go = bl && bl.holder < 0 && Math.hypot(bl.vx, bl.vz) > 3; m.loft = an === 'drop' ? 0.6 : go ? Math.max(0, Math.min(1, (bl.vy - 2) / 6)) : 0.7; m.pie = an === 'drop' ? 'drop' : m.pie === 'palos' && v.at > 0.03 ? 'palos' : bl && v.at < 0.06 && bl.y < 0.5 ? 'palos' : 'mano'; m.veer = go && an === 'kick' ? Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(Math.atan2(bl.vz, bl.vx) - v.dir), Math.cos(Math.atan2(bl.vz, bl.vx) - v.dir)))) : 0; }
            const t = v.at - (an === 'kick' ? GOLPE : DROP), g = patada(t, m.loft, m.pie), w = an === 'kick' ? 1 : ease((t + 0.24) / 0.1), to = (a: number[], b: number[]) => a.forEach((x, j) => { a[j] = mix(x, b[j], w); });
            p.lean = mix(p.lean, g.lean, w); p.twist = mix(p.twist, g.twist, w); m.ladeo = g.side * w; p.head = mix(p.head, g.head, w); to(p.legR, g.legR); to(p.legL, g.legL); to(p.armR, g.armR); to(p.armL, g.armL);
            // Patea para donde sale la pelota: el cuerpo gira con ella y después vuelve a la carrera.
            if (m.veer) v = { ...v, dir: v.dir + m.veer * ease(v.at / 0.1) * (1 - ease((v.at - 0.4) / 0.3)) };
        } else { m.loft = NaN; m.ladeo = 0; }
        if (an === 'up') getUp(p, rise, m.back); else if (!hk && an === 'step' && v.how === 3) { const k = Math.sin(Math.PI * Math.min(1, v.at / 0.44)); p.pitch += 0.22 * k; p.lean += 0.5 * k; p.head -= 0.35 * k; p.armR = p.armL = [mix(p.armR[0], 1, k), mix(0.16, 0.75, k), 0.5]; }
        // Cada quite tiene su cuerpo: acostada sobre el palo, estirada, girada para el revés o corriendo al lado.
        if (quits) { const k = quitK(v.at); p.lean = mix(0.55, [0, 0.95, 0.8, 0.9, 0.62][quits], k); p.twist = [0, 0.1, 0.55, 0.5, -0.25][quits] * k; p.head = -0.25 * k; if (quits === 2) p.armR = [-0.35 * k + 0.3, 0.75 * k, 0.5]; }
        const still = sp < 0.8, span = SPAN[an], low = m.low, g = M.suelo;
        // Si venía de otra pose, la nueva entra entera y el fundido hace el resto: pasar por la corrida en el medio era un salto.
        const kIn = act ? (m.hot || (an === 'flick' && v.how === 1) ? 1 : ease((an === 'drop' ? Math.max(v.at, m.t) : v.at) / (span ? 0.08 : 0.14))) * (span ? 1 - ease((v.at - span + 0.13) / 0.13) : 1) : 0;
        this.run(m.sp, m, m.turn * engineStride(sp), v.i, tall);
        // Cae de verdad: los puntos los mueve el peso, el envión y el choque con el otro cuerpo.
        const fell = !hk && (an === 'fall' || an === 'dive') ? this.tumble(v, at0, m, tall) : null; let wait = 0;
        if (!fell) {
        const step = this.low(), soleR = this.sole(0), soleL = this.sole(1);
        if (low && !legs) {
            const k = low * 0.3; this.tilt(PEL, k);
this.squat(low, 1 - Math.min(1, sp / 6) * 0.6);
            [SP1, SP2, SP3].forEach((j, i) => this.tilt(j, k + 0.14 * (i + 1) * low)); this.tilt(NECK, 0.46 * low); this.tilt(HEAD, 0.2 * low);
        } else if (!act && holder && !hk && !tuck) { this.tilt(SP2, 0.05); this.tilt(SP3, 0.06); }
        if (!(legs && kIn === 1) && m.sx < 0.97) { this.fk(); this.strafe(m.sx, m.sz); }
        // Cuánto frena, quiebra o arranca. Las medidas salen de movimientos libres (licencia MIT, Ajian Motion): al frenar endereza el tronco y baja la cadera, al quebrar se sienta sobre la pierna de afuera y al salir va volcado desde el segundo paso.
        const free = !act && !hk && !legs && !low, stop = free ? ease((-m.ax - 1.5) / 6) : 0, cut = free ? ease((Math.abs(m.az) - 1.5) / 6) * Math.min(1, sp / 3) : 0, off = free ? ease((m.ax - 1) / 5) * Math.max(0, 1 - sp / 8) : 0, sit = Math.max(stop * 0.7, cut);
        if (sit > 0.02) this.squat(sit, 0.15);
        if (!act) this.upright(hk ? (holder ? 0.62 : 0.42) : 0.1 + Math.min(1, sp / 7) * 0.38 * (1 - 0.75 * stop) + (hk ? 0 : Math.min(1, low) * 0.95));
        if (off > 0.02) { for (const [j, k] of [[SP1, 0.1], [SP2, 0.2], [SP3, 0.3], [NECK, 0.12], [HEAD, 0.04]]) this.tilt(j, off * k); for (const h of [0, 1]) this.tilt(CLAV[h], off * 0.3); this.fk(); }
        // El peso del cuerpo: se tira hacia adentro en la curva, para atrás al frenar y para adelante al salir.
        if (!legs && (Math.abs(m.ax) > 0.4 || Math.abs(m.az) > 0.4)) {
            const side = free ? 0.15 * Math.tanh(m.az * 0.12) : m.az * 0.0085, R = qmul([Math.sin(side), 0, 0, Math.cos(side)], Rz(-m.ax * (m.ax < 0 ? 0.021 : 0.012)));
            for (let j = 0; j < HBONES; j++) Q[j] = qmul(R, Q[j]);
            const r = turn(R, [this.root[0], this.root[1] - M.suelo, this.root[2]]); this.root = [r[0], r[1] + M.suelo, r[2]];
        }
        let base: Q4 = Q[PEL];
        if (act) {
            const flat = ['ready', 'trap', 'bind', 'pass', 'lift', 'flick', 'drag', 'back', 'scoop'].includes(an), pel = qmul(p.roll ? Rx(p.roll) : [0, 0, 0, 1], Rz(-p.pitch)), put = (j: number, q: Q4) => { Q[j] = lerp(Q[j], q, kIn); };
            if (legs) {
                base = pel; put(PEL, pel);
                for (const h of [0, 1]) { const l = h ? p.legL : p.legR, t = THIGH[h], o = Rx(h ? 0.07 + p.open[1] : -0.07 - p.open[0]), a = l[0], b = l[0] - l[1], f: Q4 = flat ? [0, 0, 0, 1] : qmul(pel, Rz(b + Math.max(-0.7, Math.min(0.35, -b > 0.3 ? -0.45 : -b)))); put(t, qmul(qmul(pel, qmul(o, Rz(a))), this.down[t])); put(t + 1, qmul(qmul(pel, qmul(o, Rz(b))), this.down[t + 1])); put(t + 2, f); put(t + 3, f); }
            }
            if (torso) {
                const T = qmul(qmul(throws ? qmul(Rx(throws.side), base) : m.ladeo ? qmul(Rx(m.ladeo), base) : base, Rz(-p.lean)), Ry(p.twist)), H = qmul(T, Rz(p.lean * 0.6 - p.head + p.pitch * 0.4));
                put(SP1, lerp(base, T, 0.35)); put(SP2, lerp(base, T, 0.7)); put(SP3, T); put(NECK, lerp(T, H, 0.5)); put(HEAD, H);
            }
            const T = Q[SP3];
            for (const h of [0, 1]) {
                const a = h ? p.armL : p.armR, s = h ? -1 : 1, c = CLAV[h], up = a[0] > 1.57, F = qmul(qmul(T, Rx(-s * (up ? -a[1] : a[1]))), Rz(a[0] + p.lean * (hk ? 0.55 : 0.2))), rise = Math.min(0.42, Math.max(0, Math.max(a[0], a[1]) - 1) * 0.28);
                put(c, qmul(T, Rx(-s * rise))); put(c + 1, qmul(F, this.down[c + 1])); put(c + 2, qmul(qmul(F, Rz(a[2])), this.down[c + 2])); put(c + 3, qmul(qmul(F, Rz(a[2] * 1.12 + 0.12)), this.down[c + 3]));
            }
        }
        // La cola del pelo queda atrás cuando corre.
        Q[TAIL] = qmul(Q[HEAD], Rz(-0.1 - Math.min(0.8, sp * 0.09) + Math.sin(v.phase * 2) * 0.12 * Math.min(1, sp / 4)));
        // Las piernas que venían corriendo y siguen corriendo no se tocan: congelarlas las haría patinar.
        const whole = left > 0 && m.hot && (legs || m.legs0 > 0.15); m.whole = whole; if (left) this.fade(m, whole ? PEL : SP1, whole ? TAIL : LEGS, left);
        // El que espera el pase gira hacia la pelota.
        wait = hk || holder ? 0 : this.expect(v, tall, m);
        if (wait) { const yaw = Math.max(-0.6, Math.min(0.6, Math.atan2(WAIT[2], WAIT[0]))) * wait; for (let j = SP2; j < LEGS; j++) Q[j] = qmul(Ry(-yaw * (j === SP2 ? 0.2 : j === NECK ? 0.6 : j === HEAD ? 0.8 : 0.4)), Q[j]); }
        // Los demás siguen la pelota con la cabeza, hasta donde da el cuello. Si quedó atrás, miran para adelante.
        {
            const b = this.ball, a = b && !wait && an === 'move' && !holder ? Math.atan2(Math.sin(Math.atan2(b.z - v.z, b.x - v.x) - v.dir), Math.cos(Math.atan2(b.z - v.z, b.x - v.x) - v.dir)) : 0;
            const to = Math.abs(a) > (m.gaze ? 2.5 : 2.2) ? 0 : Math.max(-1.05, Math.min(1.05, a)); m.gaze += (to - m.gaze) * Math.min(1, m.dt * 5); if (Math.abs(m.gaze) < 0.01) m.gaze = 0;
            // Lo que se está fundiendo ya viene con la cabeza girada: no se gira dos veces.
            const yaw = m.gaze * (1 - left); if (yaw) for (const [j, w] of [[NECK, 0.5], [HEAD, 1], [TAIL, 1]]) Q[j] = qmul(Ry(-yaw * w), Q[j]);
        }
        this.fk();
        // El que pisa, pisa el piso.
        const hop = an === 'joy' && sp < 2.6 ? Math.abs(Math.sin(v.at * 5 + v.i * 1.3)) * 0.22 : 0, onRun = (soleR - this.sole(0)) * this.foot + (soleL - this.sole(1)) * (1 - this.foot), low1 = this.low();
        // Corriendo manda el pie que pisa: si mandara el más bajo, agachado el cuerpo subiría y bajaría a cada paso.
        const byFeet = mix(Math.max(onRun, g - 0.015 - low1), (legs ? g : step) - low1, legs ? kIn : 0);
        this.root[1] += (legs && p.h !== null ? mix(byFeet, p.h + g - this.root[1], kIn) : byFeet) + hop; this.fk();
        if (whole) { this.root[0] = mix(this.root[0], m.root0[0], left); this.root[1] = mix(this.root[1], m.root0[1], left); this.fk(); }
        // Acostado no importa, pero a medida que se para los botines no pueden quedar bajo el pasto.
        if (whole || (legs && p.h !== null)) {
            const q = Q[PEL], up = ease((1 - 2 * (q[0] * q[0] + q[2] * q[2]) - 0.35) / 0.5) * (an === 'up' && m.back ? ease((rise - 0.17) / 0.12) : 1), under = g - this.low();
            if (up && (under > 0 || (v.at > 0.6 && (an === 'fall' || an === 'dive')) || an === 'up')) { this.root[1] += under * up; this.fk(); }
            // Recién se incorpora: los pies que quedarían bajo el pasto se recogen, sin levantar el cuerpo.
            if (an === 'up' && up < 1) { for (const h of [0, 1]) { const sunk = g - this.sole(h), t = THIGH[h], a = P[t + 2]; if (sunk > 0) this.leg(h, a[0], a[1] + sunk, a[2], add(sub(P[t + 1], P[t]), [0, 0.1, 0])); } this.fk(LEGS); }
        }
        }
        // En el scrum trabado cada uno hace fuerza por su cuenta: la espalda sube y baja un poco y los pies buscan agarre.
        const heave = an === 'bind' ? (v.how > 0 ? ease((v.hug - 0.75) / 0.2) : m.press * 0.8) * kIn : 0;
        if (heave) { const a = this.time * 3.1 + v.i * 1.7; this.root[1] += (0.016 * Math.sin(a) + 0.008 * Math.sin(a * 2.3)) * heave; this.root[0] += 0.02 * Math.sin(a * 0.8 + 1) * heave; const k = 0.035 * Math.sin(a * 0.9 + 2) * heave; this.tilt(SP2, k); this.tilt(SP3, k); this.fk(); }
        if (an === 'bind') this.drive(m, v, kIn, (m.turn * engineStride(sp)) / tall, ruck ? m.press * kIn * (0.8 + Math.abs(gana) * 0.7) : heave, deep);
        if (prey && !lifting && !fell) {
            // El hombro va contra el cuerpo del otro: se corre el tackleador entero, así las manos llegan de verdad.
            const L = P[CLAV[0] + 1], O = P[CLAV[1] + 1], cs = Math.cos(v.dir), sn = Math.sin(v.dir), mx = ((L[0] + O[0]) / 2) * tall, mz = ((L[2] + O[2]) / 2) * tall;
            const spot = v.how ? prey[0] : lerpV(prey[3], prey[4], 0.5), far = v.how === 1 ? mix(0.3, 0.9, ease((v.at - 0.3) / 0.32)) : 0.34;
            // Si el otro ya se vino abajo, el que lo abraza de atrás baja con él.
            const oy = v.lift - g * tall, gap = spot[1] + 0.16 - (oy + ((L[1] + O[1]) / 2) * tall); if (v.how === 2 && gap < 0) { this.root[1] = Math.max(Math.min(this.root[1], g + 0.23), this.root[1] + (gap / tall) * clasp * 0.8); this.fk(); for (let k = 0; k < 7 && this.low() < g - 0.01; k++) { for (const t of THIGH) for (let j = 1; j < 4; j++) this.tilt(t + j, 0.22); this.fk(); } }
            v = { ...v, x: v.x + (spot[0] - Math.cos(v.hug) * far - (v.x + mx * cs - mz * sn)) * clasp, z: v.z + (spot[2] - Math.sin(v.hug) * far - (v.z + mx * sn + mz * cs)) * clasp };
        }
        // De la cancha al cuerpo y al revés.
        const c = Math.cos(v.dir), s = Math.sin(v.dir), oy = v.lift - g * tall;
        const local = (x: number, y: number, z: number): V3 => { const dx = (x - v.x) / tall, dz = (z - v.z) / tall; return [dx * c + dz * s, (y - oy) / tall, dz * c - dx * s]; };
        const world = (a: V3): V3 => [v.x + (a[0] * c - a[2] * s) * tall, oy + a[1] * tall, v.z + (a[0] * s + a[2] * c) * tall];
        if (!hk) this.plant(m, v, tall, !legs && !fell && !m.whole && !prey && v.lift < 0.05);
        const T = Q[SP3], from = (o: V3, q: V3) => add(o, turn(T, q)); let hr = 0, hl = 0, tip: V3 | null = null, top: V3 | null = null;
        if (fell) this.arms(fell, v, p, tall, local);
        const down = an === 'dive' || an === 'save' || an === 'fall', armed = hk && an !== 'joy' && an !== 'sad';
        if (armed) {
            const sw = an === 'swing', e = ease(v.at / 0.26), carry = !sw && !act && !stick && sp > 2.4, f = sw ? mix(0.76, 0.95, e) : carry ? 0.62 : 0.72, sd = sw ? mix(0.12, -0.12, e) : carry ? 0.5 : 0.32; hr = 1;
            tip = stick ? local(stick.x, stick.y, stick.z) : [f, g + (sw ? 0.04 + 1.1 * e * e : carry ? 0.42 : 0.05), sd];
            // El motor larga la bocha en el cuadro 0: todos los golpes arrancan en el impacto, con el palo donde estaba la bocha, y siguen de largo.
            const stroke: V3 | null = an === 'drag' ? [dragTip(v.at)[0], g + 0.05, dragTip(v.at)[1]] : an === 'flick' ? (v.how === 1 ? [mix(1.1, 0.95, e), g + 0.05 + 1.05 * e * e, mix(0.22, -0.2, e)] : [mix(0.78, 1.1, e), g + 0.05 + 0.8 * e * e, mix(0.18, 0.02, e)]) : an === 'back' ? [mix(0.74, 0.8, e), g + 0.05 + 0.42 * e * e, mix(0, 0.62, e)] : an === 'scoop' ? [mix(0.76, 0.95, e), g + 0.04 + 1.25 * e * e, 0.12] : an === 'pass' ? [mix(0.76, 0.98, e), g + 0.05 + 0.3 * e * e, mix(0.14, -0.1, e)] : null;
            if (stroke && !stick) tip = stroke;
            // El palo va a buscar la bocha donde estaba, cada gesto por su camino, y vuelve.
            const qk = quits && !stick ? quitK(v.at) : 0, off = Math.atan2(Math.sin(v.hug - v.dir), Math.cos(v.hug - v.dir)), slide = ease(v.at / 0.26); let from1: V3 | null = null;
            if (qk) {
                const y = g + 0.04, to: V3 = quits === 1 ? [0.66, y, 0.44] : quits === 2 ? [1.36 * Math.cos(off * 0.7), y, 1.36 * Math.sin(off * 0.7)] : quits === 3 ? [0.72, y, mix(-0.62, 0.12, slide)] : [mix(0.5, 0.86, slide), y, Math.max(-0.35, Math.min(0.75, Math.sin(off) * 0.95))];
                tip = lerpV(tip, to, qk); from1 = quits === 1 ? [0.42, g + 0.3, -0.42] : quits === 2 ? add(P[CLAV[1] + 1], [0.4, -0.34, 0.12]) : quits === 3 ? [0.38, g + 0.52, 0.12] : null;
            }
            if (stick) tip = add(tip, unit([-tip[0], 0, -tip[2]]), 0.07);
            const from0 = left && m.armed0 ? left : 0; if (from0) tip = lerpV(tip, [m.stick0[3], m.stick0[4], m.stick0[5]], stick ? from0 * from0 : from0);
            if (!down && !v.gk) {
                hl = 1; const L = 1, arm = 0.52, goal = tip, grip = sw || an === 'pass' ? 0.17 : 0.4; let ax: V3 = [0, -1, 0];
                // El palo mide siempre lo mismo. Si las manos no llegan, se agacha un poco más; si tampoco, el palo queda corto.
                for (let k = 0; k < 6; k++) {
                    const a0 = add(lerpV(P[7], P[11], 0.62), turn(Q[SP1], sw ? [mix(0.26, 0.34, e), -0.42 + 0.2 * e, mix(0.03, -0.02, e)] : carry ? [0.24, -0.3, -0.06] : [0.24, -0.42, 0])); if (from1) for (let q = 0; q < 3; q++) a0[q] = mix(a0[q], from1[q], qk); ax = unit(sub(goal, a0));
                    top = add(a0, ax, Math.min(0.1, Math.max(-0.12, len(sub(goal, a0)) - L))); if (from0) { top = lerpV(top, [m.stick0[0], m.stick0[1], m.stick0[2]], from0); ax = unit(sub(goal, top)); }
                    const miss = Math.max(len(sub(add(top, ax, 0.07), P[11])), len(sub(add(top, ax, grip), P[7])), len(sub(goal, top)) - L + arm) - arm;
                    if (miss < 0.01 || k === 5 || sw || carry) break;
                    const b = Math.min(0.07, miss * 0.45); this.tilt(SP1, b * 0.6); this.tilt(SP2, b); this.tilt(SP3, b * 1.3); for (const h of [0, 1]) for (let j = 0; j < 4; j++) this.tilt(CLAV[h] + j, b); this.tilt(NECK, b * 0.7); this.tilt(HEAD, b * 0.35); this.fk();
                }
                tip = add(top!, ax, L); if (tip[1] < g + 0.03) { tip[1] = g + 0.03; ax = unit(sub(tip, top!)); }
                // La mano de abajo sube por el palo lo que haga falta para llegar.
                let low = grip; while (low > 0.16 && len(sub(add(top!, ax, low), P[7])) > arm + 0.03) low -= 0.02;
                this.hold(1, add(top!, ax, 0.07), ax, [-0.1, -0.25, -1]); if (quits === 2 && qk > 0.5) hr = 0; else this.hold(0, add(top!, ax, low), ax, [-0.55, -0.3, 0.8]);
            } else {
                const w = CLAV[0] + 3; top = add(add(P[w], turn(Q[w], M.mano.r.nud), 0.7), turn(Q[w], M.mano.r.n), 0.026); const ax = unit(sub(tip, top)); if (!down) { this.hold(0, top, ax, [-0.6, -0.4, 0.7]); } tip = add(top, ax, 0.8); top = add(top, ax, -0.14);
                if (tip[1] < g + 0.03) tip[1] = g + 0.03;
            }
        } else if (!hk && holder && an === 'amague') {
            // Las dos manos la sacan para el compañero y la vuelven a guardar.
            const k = ease(v.at / 0.13) * (1 - ease((v.at - 0.27) / 0.18)), d = v.side || 1, X = unit(turn(T, [0.94, 0.34, 0])), at = from(P[SP3], [mix(0.3, 0.4, k), mix(0, 0.02, k), d * 0.2 * k]);
            this.cup(0, at, X, turn(T, [0, 0.3, -1]), turn(T, [-0.5, -0.55, 0.65])); this.cup(1, at, X, turn(T, [0, 0.3, 1]), turn(T, [-0.5, -0.55, -0.65])); hr = hl = 2;
        } else if (!hk && holder && !['pass', 'kick', 'jump', 'drop'].includes(an)) {
            const X = unit(turn(T, tuck ? [0.8, 0.58, -0.14] : [0.94, 0.34, 0])), at = from(P[SP3], tuck ? [0.07, -0.03, 0.235] : [0.3, 0, 0]);
            // La mano se calcula desde la pelota: queda apoyada en el cuero, nunca adentro.
            this.cup(0, at, X, turn(T, tuck ? [-0.1, 0.8, -0.6] : [0, 0.3, -1]), turn(T, tuck ? [-1, -0.25, 0.35] : [-0.5, -0.55, 0.65])); hr = 2;
            if (!tuck) { this.cup(1, at, X, turn(T, [0, 0.3, 1]), turn(T, [-0.5, -0.55, -0.65])); hl = 2; }
        }

        if (prey && clasp > 0.05 && !fell) {
            const fx = Math.cos(v.hug), fz = Math.sin(v.hug), th = Math.hypot(prey[3][0] - v.x, prey[3][2] - v.z) < Math.hypot(prey[4][0] - v.x, prey[4][2] - v.z) ? prey[3] : prey[4];
            const tight = v.how === 1 && !lifting ? clasp * (1 - ease((v.at - 0.4) / 0.2)) : clasp; // de frente, suelta al caer
            for (const h of [0, 1]) {
                const s = h ? -1 : 1, C = lifting ? th : v.how ? prey[0] : lerpV(prey[3], prey[4], 0.5), on = lifting ? 0 : 0.17, w = lifting ? 0.11 : 0.1, now = P[CLAV[h] + 3];
                const goal = local(C[0] + fx * on - fz * s * w, Math.max(0.1, C[1] + (lifting ? -0.05 : v.how ? 0.08 : 0)), C[2] + fz * on + fx * s * w);
                this.reach(h, lerpV(now, goal, tight), [-0.2, lifting ? -0.2 : 0.1, s]);
            }
        }
        if (wait) {
            // Las dos manos a donde va a llegar la pelota, una de cada lado.
            const c0 = add(P[SP3], [0, 0.12, 0]), d: V3 = [WAIT[0] - c0[0], WAIT[1] - c0[1], WAIT[2] - c0[2]], n = len(d), q = unit(d), R = Math.min(0.56, Math.max(0.42, n)), y = Math.max(-0.45, Math.min(0.75, q[1])), side = unit([-q[2], 0, q[0]]);
            for (const h of [0, 1]) { const now = P[CLAV[h] + 3], k = h ? -0.12 : 0.12; this.reach(h, lerpV(now, [c0[0] + q[0] * R + side[0] * k, c0[1] + y * R, c0[2] + q[2] * R + side[2] * k], wait), [-0.3, -0.9, h ? -0.5 : 0.5]); }
        }
        if (throws) {
            const o = lerpV(P[CLAV[0] + 1], P[CLAV[1] + 1], 0.5), arm = len(sub(P[CLAV[0] + 2], P[CLAV[0] + 1])) + len(sub(P[CLAV[0] + 3], P[CLAV[0] + 2])), w = 1 - ease((v.at - 0.36) / 0.14);
            const goal = [throws.r, throws.l].map((q): V3 => [o[0] + q[0] * arm, o[1] + q[1] * arm, o[2] + q[2] * arm]), 
                // La mano que cruza lleva el codo por delante del cuerpo; si no, se mete en el pecho.
                pole = (h: number): V3 => { const s = h ? -1 : 1, k = Math.max(0, Math.min(1, 0.35 - (h ? throws.l : throws.r)[2] * s * 1.6)); return [mix(-0.35, 0.9, k), -0.6, s * mix(0.8, 0.5, k)]; }, open = late ? ease((v.at - late) / 0.07) : 1;
            if (open < 1) {
                // Con la pelota entre las dos palmas; al soltarla, cada mano sigue hasta donde termina el gesto.
                const n = unit(sub(goal[1], goal[0])), X = unit(cross(n, [0, 1, 0])), c = lerpV(goal[0], goal[1], 0.5), ax: V3 = X[0] < 0 ? [-X[0], -X[1], -X[2]] : X;
                this.cup(0, c, ax, n, pole(0)); this.cup(1, c, ax, [-n[0], -n[1], -n[2]], pole(1));
                if (v.at < late) hr = 2;
            }
            if (open > 0) for (const h of [0, 1]) this.reach(h, lerpV(P[CLAV[h] + 3], goal[h], open * w), pole(h));
        } else if (!hk && an === 'drop' && v.at < 0.22 && this.ball && this.ball.holder < 0) {
            // La tiene con las dos manos adelante y las abre para soltarla.
            const q = local(this.ball.x, 0, this.ball.z), at: V3 = [q[0], (1.02 - oy) / tall, q[2]], k = 1 - ease((v.at - 0.08) / 0.14), was = [0, 1].map((h) => P[CLAV[h] + 3]);
            if (v.at < 0.08) { this.cup(0, at, [1, 0, 0], [0, 0.3, -1], [-0.5, -0.6, 0.6]); this.cup(1, at, [1, 0, 0], [0, 0.3, 1], [-0.5, -0.6, -0.6]); }
            else for (const h of [0, 1]) this.reach(h, lerpV(was[h], add(at, [-0.06, 0, h ? -0.16 : 0.16]), k), [-0.5, -0.6, h ? -0.6 : 0.6]);
        } else if (!hk && an === 'pass') {
            // Manos juntas y dedos apuntando al compañero, con los brazos ya estirados.
            const o = lerpV(P[CLAV[0] + 1], P[CLAV[1] + 1], 0.5), w = ease((v.at - 0.03) / 0.16) * (1 - ease((v.at - 0.36) / 0.14)), x = Math.cos(aim), z = Math.sin(aim), y = 0.02 - 0.3 * Math.min(1, m.low) - 0.1 * (1 - ease(v.at / 0.24));
            for (const h of [0, 1]) { const k = h ? -0.09 : 0.09; this.reach(h, lerpV(P[CLAV[h] + 3], [o[0] + x * 0.52 - z * k, o[1] + y, o[2] + z * 0.52 + x * k], w), [-0.2, -0.8, h ? -0.5 : 0.5]); }
        }
        if (stoop && an === 'move') {
            const g0 = local(this.ball!.x, 0.25, this.ball!.z), n = Math.hypot(g0[0], g0[2]) || 1, r = Math.min(n, 0.62), w = Math.min(1, m.low);
            for (const h of [0, 1]) { const now = P[CLAV[h] + 3], k = h ? -0.1 : 0.1; this.reach(h, lerpV(now, [(g0[0] / n) * r - (g0[2] / n) * k, g + 0.34, (g0[2] / n) * r + (g0[0] / n) * k], w), [-0.5, 0.2, h ? -0.6 : 0.6]); }
        }
        // El que llega a tacklear abre los brazos y los lleva a los costados del otro antes de tocarlo.
        if (dip && prize && !wait) {
            const w = ease((2 - near) / 0.75) * Math.min(1, dip * 1.3), q = local(mix(prize.spot[3], prize.spot[0], 0.3), mix(prize.spot[4], prize.spot[1], 0.3), mix(prize.spot[5], prize.spot[2], 0.3)), l = Math.hypot(q[0], q[2]) || 1;
            // El otro sigue viniendo: la mano va a donde va a estar, y queda del lado de acá del cuerpo.
            const back = Math.min(0.8, (0.12 + Math.max(0, ((prize.x - v.x) * (v.vx - prize.vx) + (prize.z - v.z) * (v.vz - prize.vz)) / (near || 1)) * m.dt * 1.5) / l); q[0] *= 1 - back; q[2] *= 1 - back;
            if (w > 0.01) for (const h of [0, 1]) {
                const e = h ? -1 : 1, S = P[CLAV[h] + 1], to: V3 = [q[0] - (q[2] / l) * e * 0.24, q[1], q[2] + (q[0] / l) * e * 0.24], d = sub(to, S), n = len(d);
                this.reach(h, lerpV(P[CLAV[h] + 3], n > 0.47 ? add(S, d, 0.47 / n) : to, w), [-0.3, -0.3, e]);
            }
        }
        if (!hk && an === 'fend') this.palm(v, m, local);
        if (an === 'bind' && v.how > 0) this.pack(v.how - 1, v.hug, kIn); else if (an === 'bind') { this.bind(v, m, world, local, kIn, c, s); if (manos && bl && bl.holder < 0 && Math.hypot(bl.x - v.x, bl.z - v.z) < 1.9) for (const h of [0, 1]) { const e = h ? -1 : 1, to = local(bl.x, bl.y + 0.06, bl.z); this.reach(h, lerpV(P[CLAV[h] + 3], [to[0], to[1], to[2] + e * 0.12], manos), [-0.3, -0.4, e]); } } if (an !== 'bind' || v.how > 0) m.gripping = false;
        if (left && !armed) { this.fade(m, ARMS, LEGS, left); this.fk(); }
        if (hr === 2) {
            // La pelota va donde quedó la mano, también a mitad del fundido.
            const w = CLAV[0] + 3, C = world(add(P[w], turn(Q[w], M.mano.r.pc))), D = turn(Q[w], M.mano.r.px), W = (q: V3): V3 => [q[0] * c - q[2] * s, q[1], q[0] * s + q[2] * c], a = W(D), b = unit(cross(Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a)), e = cross(a, b);
            this.held = new Float32Array([a[0], a[1], a[2], 0, e[0], e[1], e[2], 0, b[0], b[1], b[2], 0, C[0], C[1], C[2], 1]);
            this.last = throws ? { i: v.i, at: C } : null;
        }
        this.keep(m, v, at0, tip, top, legs ? kIn : 0, world);
        this.seen.set(v.i, [P[PEL], P[THIGH[0] + 1], P[THIGH[1] + 1], lerpV(P[THIGH[0]], P[THIGH[0] + 1], 0.6), lerpV(P[THIGH[1]], P[THIGH[1] + 1], 0.6)].map(world));

        // Los huesos a la textura: giro, tamaño y lugar en la cancha.
        const o0 = this.n * HROW * 4, D = this.data;
        for (let j = 0; j < HBONES; j++) {
            const [x, y, z, w] = Q[j], b = this.rest[j], q = P[j], o = o0 + j * 12;
            const r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
            const t = [0, 1, 2].map((k) => q[k] - r[k * 3] * b[0] - r[k * 3 + 1] * b[1] - r[k * 3 + 2] * b[2]);
            for (let k = 0; k < 3; k++) { D[o + k] = (r[k] * c - r[6 + k] * s) * tall; D[o + 4 + k] = r[3 + k] * tall; D[o + 8 + k] = (r[k] * s + r[6 + k] * c) * tall; }
            D[o + 3] = v.x + (t[0] * c - t[2] * s) * tall; D[o + 7] = oy + t[1] * tall; D[o + 11] = v.z + (t[0] * s + t[2] * c) * tall;
        }
        const tint = (k: number, q: RGB, w: number) => { const o = o0 + (HBONES * 3 + k) * 4; D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = w; };
        const st = v.look.style, cap = !v.gk && !hk && st === 2 && fwd && !v.photo, face = faceOf(v.look, female), hair = face.hair;
        const mask = (v.gk ? 1 << TAG.keeper : cap ? 1 << TAG.cap : hair < 3 ? 1 << (TAG.hair + hair) : 0) | (hk && female && !v.gk ? 1 << TAG.skirt : 1 << TAG.shorts) | (1 << (TAG.hand + hr)) | (1 << (TAG.hand + 3 + hl));
        tint(0, d.a, d.mat); tint(1, d.b, v.dorsal ?? v.slot + 1); tint(2, d.shorts, mask); tint(3, d.sock, face.beard + (hair === 3 || cap ? 8 : 0));
        tint(4, color(v.look.skin), v.gk ? 1 : 0); tint(5, color(v.look.hair), (v.i * 5) % SHOES);
        // Volumen: los pilares más anchos, los tres cuartos más finos.
        const bulk = hk ? (female ? -0.003 : -0.011) : (v.fue - 0.6) * 0.008;
        tint(14, [hk ? (v.gk ? 0 : -0.7) : cuerpo, 0, 0], 0);
        tint(6, [Math.max(-0.014, bulk), v.gk ? 0.022 : 0, (v.i * 0.37) % 1], still ? 0 : 1);
        tint(7, d.collar, d.side ? 1 : 0); tint(8, d.cuff, v.tag ?? 0); tint(9, d.side ?? d.a, 0); tint(10, d.c, 0); tint(11, d.d, 0);
        tint(12, [face.wide, face.long, face.jaw], face.chin); tint(13, [face.nose, face.brow, face.eyes], face.lips);
        this.n++;
        if (tip && top) {
            const a = world(top), b = world(tip), dir = unit(sub(b, a)), L = len(sub(b, a)), ink: RGB = lum('#' + d.b.map((q) => Math.round(q * 255).toString(16).padStart(2, '0')).join('')) < 0.2 ? [0.95, 0.95, 0.93] : d.b;
            const at = (k: number): V3 => add(a, dir, L * k), seg = (x: V3, y: V3, r: number, q: RGB) => beam(out, x[0], x[1], x[2], y[0], y[1], y[2], r, q);
            seg(a, at(0.46), 0.0155, [0.1, 0.1, 0.12]); seg(at(0.44), b, 0.0145, ink);
            // El gancho, hacia adelante.
            const f: V3 = [c, 0, s], n = unit(add(f, dir, -dot(f, dir))); let was = b;
            for (let k = 1; k <= 5; k++) { const t = (k / 5) * 2.9, q = add(add(b, n, 0.036 * (1 - Math.cos(t))), dir, 0.034 * Math.sin(t)); seg(was, q, 0.018, ink); was = q; }
        }
    }
    /** Los diez puntos de la caída, en la cancha, tal como quedó dibujado. */
    private points(world: (a: V3) => V3, o: Float32Array) {
        const { P, Q } = this; let i = 0; const put = (p: V3) => { const w = world(p); o[i++] = w[0]; o[i++] = w[1]; o[i++] = w[2]; };
        for (const j of BODY) put(j === HEAD ? add(P[HEAD], turn(Q[HEAD], CROWN)) : P[j]);
    }
    private heaps = new Map<number, Heap>(); private still0: Float32Array | null = null;
    /** Busca (o arranca) la caída del jugador, la avanza hasta su reloj y le pone los huesos donde quedaron los puntos. */
    private tumble(v: View, real: View, m: Memo, tall: number): { heap: Heap; man: Man } {
        const key = v.tie >= 0 && this.heaps.get(v.tie)?.find(v.tie) && this.seen.has(v.tie) ? v.tie : v.i; let heap = this.heaps.get(key), man = heap?.find(v.i) ?? null;
        if (heap && man && (v.at < man.at - 0.06 || v.at > man.at + 1.5)) { if (key === v.i) heap = undefined; else heap.men.splice(heap.men.indexOf(man), 1); man = null; }
        if (!heap) this.heaps.set(key, heap = new Heap(key));
        if (!man) {
            const c = Math.cos(v.dir), s = Math.sin(v.dir), y = v.lift - this.M.suelo * tall, world = (a: V3): V3 => [v.x + (a[0] * c - a[2] * s) * tall, y + a[1] * tall, v.z + (a[0] * s + a[2] * c) * tall];
            // Arranca de lo último que se dibujó; si recién aparece, de la corrida.
            if (!m.fresh) { for (let j = 0; j < HBONES; j++) this.Q[j] = [m.q0[j * 4], m.q0[j * 4 + 1], m.q0[j * 4 + 2], m.q0[j * 4 + 3]]; this.root = [m.root0[0], m.root0[1], m.root0[2]]; } this.fk(); this.points(world, START);
            if (!this.still0) { this.still0 = new Float32Array(PTS * 3); BODY.forEach((j, i) => this.still0!.set(j === HEAD ? add(this.rest[HEAD], CROWN) : this.rest[j], i * 3)); }
            const mode = v.anim === 'fall' ? (v.how === 3 ? 'espaldas' : 'cae') : v.how === APOYA && v.tie < 0 ? 'try' : key !== v.i ? 'tacklea' : 'falla';
            man = new Man(v.i, { pts: START, vx: mode === 'espaldas' ? real.vx : m.ux, vz: mode === 'espaldas' ? real.vz : m.uz, size: tall, mass: 90 + (v.fue - 0.6) * 40 + ((v.num ?? v.slot) < 8 ? 12 : 0), tie: key !== v.i ? key : -1, how: v.how, mode, side: v.side, face: v.dir, hug: v.hug, fx: real.vx, fz: real.vz }, this.still0);
            heap.join(man, v.at);
        }
        man.x = real.x; man.z = real.z; const b = this.ball; man.to = man.e.mode === 'cae' && b && b.holder < 0 && b.y < 0.5 && Math.hypot(b.x - real.x, b.z - real.z) < 1.6 ? [b.x, b.z] : null; const w = heap.run(man, v.at, this.frame), c = Math.cos(v.dir), s = Math.sin(v.dir), y0 = v.lift - this.M.suelo * tall;
        const at = (i: number): V3 => { const dx = (w[i * 3] - v.x) / tall, dz = (w[i * 3 + 2] - v.z) / tall; return [dx * c + dz * s, (w[i * 3 + 1] - y0) / tall, dz * c - dx * s]; };
        const [hr, hl, sp, sr, sl, hd] = [0, 1, 2, 3, 4, 5].map(at), { Q, rest } = this, R = rest, mid = lerpV(hr, hl, 0.5), top = lerpV(sr, sl, 0.5), rm = lerpV(R[THIGH[0]], R[THIGH[1]], 0.5), rt = lerpV(R[CLAV[0] + 1], R[CLAV[1] + 1], 0.5), X: V3 = [0, 0, 1];
        const pel = frame(sub(R[SP3], rm), X, sub(sp, mid), sub(hr, hl)), chest = frame(sub(rt, R[SP3]), X, sub(top, sp), sub(sr, sl)), nb = add(top, turn(chest, sub(R[NECK], rt))), H = frame(sub(add(R[HEAD], CROWN), R[NECK]), X, sub(hd, nb), turn(chest, X));
        Q[PEL] = pel; Q[SP1] = lerp(pel, chest, 0.35); Q[SP2] = lerp(pel, chest, 0.7); Q[SP3] = chest; Q[NECK] = lerp(chest, H, 0.5); Q[HEAD] = H; Q[TAIL] = qmul(H, Rz(-0.2));
        const side = turn(pel, X);
        for (const h of [0, 1]) {
            const t = THIGH[h], H0 = h ? hl : hr, K = at(KR0 + h), A = at(AR0 + h), a = sub(K, H0), b = sub(A, K), n = cross(unit(b), unit(a)), pole = add([n[0] * 2.5, n[1] * 2.5, n[2] * 2.5], side, 0.6), T = frame(DOWN, X, a, pole), S = frame(DOWN, X, b, pole), up = Math.max(0, -unit(b)[1]);
            Q[t] = qmul(T, this.down[t]); Q[t + 1] = qmul(S, this.down[t + 1]); Q[t + 2] = Q[t + 3] = qmul(S, Rz(mix(-0.75, 0, ease((up - 0.5) / 0.4))));
        }
        this.root = add(mid, turn(pel, sub(R[PEL], rm))); this.fk();
        return { heap, man };
    }
    /** Los brazos del que cae: abraza mientras dura el agarre, y después se apoya o presenta la pelota. */
    private arms(f: { heap: Heap; man: Man }, v: View, p: Pose0, tall: number, local: (x: number, y: number, z: number) => V3) {
        const { P, Q, M } = this, g = M.suelo, T = Q[SP3], t = v.at, e = f.man.e, set = (h: number, a: number[], k: number) => {
            const s = h ? -1 : 1, c = CLAV[h], F = qmul(qmul(T, Rx(-s * (a[0] > 1.57 ? -a[1] : a[1]))), Rz(a[0])), put = (j: number, q: Q4) => { Q[j] = lerp(Q[j], q, k); };
            put(c, T); put(c + 1, qmul(F, this.down[c + 1])); put(c + 2, qmul(qmul(F, Rz(a[2])), this.down[c + 2])); put(c + 3, qmul(qmul(F, Rz(a[2] * 1.1 + 0.1)), this.down[c + 3]));
        };
        const d = ease((t - 0.35) / 0.35), m3 = (a: number[], b: number[], k: number) => a.map((x, i) => mix(x, b[i], k));
        if (e.mode === 'cae') { set(0, m3([1.1, 0.2, 1.3], [1.25, 0.35, 1.1], d), 1); set(1, m3([0.7, 0.3, 0.8], [0.95, 0.45, 1.4], d), 1); }
        else if (e.mode === 'falla') { const k = ease(t / 0.18); set(0, m3([1.2, 0.3, 0.8], m3([2.25, 0.3, 0.35], [1.5, 0.6, 1.3], d), k), 1); set(1, m3([1.2, 0.3, 0.8], m3([2.35, 0.25, 0.3], [1.7, 0.7, 1.2], d), k), 1); }
        else if (e.mode === 'espaldas') { set(0, m3([0.75, 0.4, 0.7], [0.1, 0.75, 0.5], d), 1); set(1, m3([0.6, 0.45, 0.8], [0, 0.65, 0.7], d), 1); }
        else { set(0, m3([1.5, 0.45, 0.5], [1.2, 0.5, 1.5], ease((t - 0.8) / 0.25)), 1); set(1, m3([1.5, 0.45, 0.5], [1.3, 0.45, 1.6], ease((t - 0.8) / 0.25)), 1); }
        if (e.mode === 'try') {
            // Un brazo abraza la pelota y el otro va a buscar el pasto, estirado adelante.
            set(0, [1.1, 0.2, 1.3], 1); set(1, m3([0.5, 0.35, 0.9], [2.1, 0.25, 0.35], ease(t / 0.22)), 1); this.fk();
            const S = P[CLAV[1] + 1], F = turn(T, [0, 1, 0]), l = Math.hypot(F[0], F[2]) || 1, k = ease((t - 0.08) / 0.2), low = Math.max(g + 0.07, S[1] - 0.42);
            this.reach(1, lerpV(P[CLAV[1] + 3], [S[0] + (F[0] / l) * 0.42, low, S[2] + (F[2] / l) * 0.42 - 0.08], k), [-0.3, 0.6, -0.8]);
            if (t > POSADA) { const b = this.ball, q: V3 = b ? local(b.x, 0.2, b.z) : P[CLAV[0] + 3]; if (len(sub(q, P[CLAV[0] + 1])) < 0.6) this.reach(0, q, [-0.4, 0.4, 0.8]); }
            return;
        }
        void p; this.fk();
        if (e.mode === 'cae' && t < 0.75) {
            // La mano libre: primero empuja al que lo agarra y después busca el pasto; si cae de espaldas, abraza la pelota con las dos.
            const S = P[CLAV[1] + 1], H0 = P[CLAV[1] + 3], by = f.heap.men[1]?.out, back = Math.cos(f.man.fall - e.face) < -0.3, out = 1 - ease((t - 0.6) / 0.15);
            if (back) this.reach(1, lerpV(H0, add(P[SP3], turn(T, [0.25, -0.12, 0.05])), ease(t / 0.15) * out), [-0.2, -0.5, -0.5]);
            else {
                if (by) { const q = local((by[9] + by[12]) / 2, (by[10] + by[13]) / 2 + 0.13, (by[11] + by[14]) / 2), far = len(sub(q, S)); this.reach(1, lerpV(H0, far > 0.5 ? add(S, sub(q, S), 0.5 / far) : q, ease(t / 0.12) * (1 - ease((t - 0.2) / 0.14)) * 0.9), [0, 0.2, -0.8]); }
                const F = turn(T, [1, 0, 0]), l = Math.hypot(F[0], F[2]) || 1, k = ease((t - 0.2) / 0.16) * out; if (k > 0) this.reach(1, lerpV(P[CLAV[1] + 3], [S[0] + (F[0] / l) * 0.24, Math.max(g + 0.07, S[1] - 0.52), S[2] + (F[2] / l) * 0.24], k), [-0.4, 0.3, -0.7]);
            }
        }
        if (e.tie >= 0) {
            // Las manos se cierran del otro lado del cuerpo que abraza.
            const k = ease((t + 0.05) / 0.11) * (1 - ease((t - 0.8) / 0.22)); if (k > 0.02) {
                target(f.heap, f.man, SPOT); const w = f.heap.men[0].out, pt = (i: number) => local(w[i * 3], w[i * 3 + 1], w[i * 3 + 2]), C = local(SPOT[0], SPOT[1], SPOT[2]), O = lerpV(P[CLAV[0] + 1], P[CLAV[1] + 1], 0.5), side = turn(T, [0, 0, 1]), feet = e.how === 3;
                // Por los costados y hacia atrás: cada mano rodea el cuerpo de su lado, sin atravesarlo.
                const hips = lerpV(pt(0), pt(1), 0.5), legs = lerpV(pt(feet ? 8 : 6), pt(feet ? 9 : 7), 0.5), ax = e.how === 4 ? sub(lerpV(pt(3), pt(4), 0.5), pt(2)) : e.how === 0 || feet ? sub(hips, legs) : sub(pt(2), hips), wide = e.how === 4 ? sub(pt(3), pt(4)) : sub(pt(0), pt(1)), a = unit(ax), out = sub(O, C), u = unit(add(out, a, -dot(out, a))), v0 = add(add(side, a, -dot(side, a)), u, -dot(side, u)), z = unit(v0), fat = 0.012 * (this.memo.get(f.heap.men[0].id)?.build ?? 0);
                const [A, B, back] = feet ? [0.15, 0.1, 0.4] : e.how === 4 ? [0.225, 0.18, 0.15] : e.how === 0 ? [0.225, 0.175, 0.15] : [0.215, 0.18, 0.15];
                for (const h of [0, 1]) { const s = h ? -1 : 1, d = add([z[0] * s, z[1] * s, z[2] * s], u, -back); this.lay(h, C, ax, wide, A + fat, B + fat, d, add([z[0] * s, z[1] * s, z[2] * s], u, 0.4), k, add([-u[0], -u[1], -u[2]], a, 0.1)); }
            }
        }
        if (e.mode === 'cae' && t > 0.55 && this.ball && this.ball.holder < 0 && this.ball.y < 0.5) { const b = this.ball, q = local(b.x, 0.14, b.z), k = ease((t - 0.55) / 0.2), gone = ease((t - 1.5) / 0.3); for (const h of [0, 1]) {
            const far = len(sub(q, P[CLAV[h] + 1])), up = turn(T, [1, 0, 0])[1]; let to = add(q, [0, 0.05, 0], 1), w = h ? k * 0.7 : k;
            if (far > 0.85) { const c = add(P[SP3], turn(T, up > 0.2 ? [0.2, h ? 0.02 : -0.04, h ? 0.02 : -0.02] : [0.34, 0.1, h ? -0.2 : 0.2])); to = up > 0.2 ? c : [c[0], g + 0.09, c[2]]; w = ease((t - 0.45) / 0.3) * 0.9; }
            // Ya la soltó: los brazos descansan en el pasto, no quedan en el aire.
            if (gone > 0) { const r = add(P[SP3], turn(T, [0.36, h ? 0.14 : 0.02, h ? -0.2 : 0.22])); to = lerpV(to, [r[0], g + 0.09, r[2]], gone); w = mix(w, 0.85, gone); }
            this.reach(h, lerpV(P[CLAV[h] + 3], to, w), [-0.2, 0.4, h ? -0.6 : 0.6]);
        } }
        // En el piso los brazos quedan adelante del pecho, apoyados; no en el aire.
        else if (e.mode !== 'espaldas' && d > 0) for (const h of [0, 1]) { const q = add(P[SP3], turn(T, [0.36, h ? 0.14 : 0.02, h ? -0.2 : 0.22])); this.reach(h, lerpV(P[CLAV[h] + 3], [q[0], g + 0.09, q[2]], (e.tie >= 0 ? ease((t - 0.85) / 0.25) : d) * 0.85), [-0.3, 0.5, h ? -0.6 : 0.6]); }
        // Nada de brazos bajo el pasto.
        for (const h of [0, 1]) { const w = CLAV[h] + 3, q = P[w]; if (q[1] < g + 0.06 || P[w - 1][1] < g + 0.05) this.reach(h, [q[0], Math.max(q[1], g + 0.07), q[2]], [0, 1.2, h ? -0.4 : 0.4]); }
    }
    /** Trae lo último que se dibujó del jugador y decide si hay que fundir. Si la imagen saltó (repetición, corte), empieza de cero. */
    private recall(v: View, mode: number, crouch: number, sp: number): Memo {
        let m = this.memo.get(v.i); if (!m) this.memo.set(v.i, m = new Memo());
        const same = m.anim === v.anim && v.at >= m.at - 1e-6, dt = same ? v.at - m.at : v.at, turn = (v.phase - m.phase) / (Math.PI * 2);
        if (m.mode < 0 || this.time < m.time || this.frame - m.frame > 1 || dt > 0.25 || Math.hypot(v.x - m.x, v.z - m.z) > 1.2 || turn < -1e-4 || turn > 0.5) {
            m.ax = m.az = 0; m.t = 1; m.span = 0; m.hot = false; m.legs = 0; m.armed = m.gripping = false; m.press = m.nudge = m.rush[0] = m.rush[1] = 0; m.foe = -1; m.ready = 0; m.cycle = v.phase / (Math.PI * 2); m.turn = 0; m.low = crouch; m.sp = sp; m.side = v.side; m.sx = 1; m.sz = 0; m.ux = v.vx; m.uz = v.vz; m.fresh = true;
        } else {
            if (dt > 1e-4) {
                const lim = (q: number) => Math.max(-13, Math.min(13, q)), fx = lim((v.vx - m.vx) / dt), fz = lim((v.vz - m.vz) / dt), c = Math.cos(v.dir), s = Math.sin(v.dir), k = Math.min(1, dt * 9), run = Math.min(1, Math.max(sp, m.sp) / 4);
                m.ax += ((fx * c + fz * s) * run - m.ax) * k; m.az += ((fz * c - fx * s) * run - m.az) * k;
            }
            if (!same) { m.ux = m.vx; m.uz = m.vz; }
            // El que espera para patear de sobrepique tiene el reloj del gesto quieto: el fundido corre igual.
            m.t += v.anim === 'drop' && dt < 1e-6 && same ? 1 / 60 : dt; m.turn = turn; m.low += (crouch - m.low) * Math.min(1, dt * 9); m.dt = dt;
            // Un choque lo frena de golpe, pero el paso no puede saltar de una fase a otra.
            m.sp += Math.max(-16 * dt, Math.min(16 * dt, sp - m.sp));
            const to = sp > 0.25 ? Math.atan2(v.vz, v.vx) - v.dir : 0, k = Math.min(1, dt * 9); m.sx += (Math.cos(to) - m.sx) * k; m.sz += (Math.sin(to) - m.sz) * k;
            // El costado se da vuelta cuando el que gira cruza la línea de costado: en medio de un gesto vale el del principio.
            if (!same) m.side = v.side;
            const d = Math.atan2(Math.sin(m.dir - v.dir), Math.cos(m.dir - v.dir)), spun = Math.abs(d) > 0.15 + dt * 11;
            if (!same || mode !== m.mode || spun) {
                const busy = m.t < m.span && m.whole; // si lo agarra a mitad de otro fundido, sigue siendo de cuerpo entero
                // Del piso o del montón se sale más despacio que de un gesto.
                const was = m.anim;
                m.span = same && busy ? Math.max(0.16, m.span - m.t) : !same && (was === 'fall' || was === 'dive' || was === 'save' || was === 'jump' || was === 'bind') ? (was === 'bind' ? (m.how ? 0.62 : 0.42) : was === 'fall' && v.anim === 'up' ? 0.4 : 0.28) : !same && (v.anim === 'pass' || v.anim === 'kick') ? 0.08 : 0.16; m.t = 0; m.hot = same ? m.hot || busy || ((mode ^ m.mode) & 16) > 0 : was !== 'move';
                m.legs0 = busy ? 1 : m.legs; m.armed0 = m.armed; m.q0.set(m.q); m.root0.set(m.root); m.stick0.set(m.stick); m.off0.set(m.off);
                if (!same && v.anim === 'up') {
                    m.rise = was === 'fall' ? UP.fall : UP.dive;
                    // Se levanta mirando para donde quedó tirado, y recién parado gira.
                    const q = [m.q0[SP3 * 4], m.q0[SP3 * 4 + 1], m.q0[SP3 * 4 + 2], m.q0[SP3 * 4 + 3]] as Q4, u = spin(q, [0, 1, 0]), n = spin(q, [1, 0, 0]); m.back = n[1] > 0.25; const s = m.back ? -1 : 1; m.yaw = Math.hypot(u[0], u[2]) > 0.3 ? Math.atan2(u[2] * s, u[0] * s) : 0;
                    const R = Ry(m.yaw), c = Math.cos(m.yaw), k = Math.sin(m.yaw), x = m.root0[0], z = m.root0[2]; for (let j = 0; j < HBONES; j++) m.q0.set(qmul(R, [m.q0[j * 4], m.q0[j * 4 + 1], m.q0[j * 4 + 2], m.q0[j * 4 + 3]]), j * 4);
                    m.root0[0] = x * c + z * k; m.root0[2] = z * c - x * k;
                }
                if (spun) m.off0[2] = Math.atan2(Math.sin(m.off0[2] + d), Math.cos(m.off0[2] + d));
                if (Math.abs(m.lift - v.lift) > 0.08) m.off0[3] += m.lift - v.lift;
            }
        }
        m.how = v.how; m.anim = v.anim; m.at = v.at; m.mode = mode; m.phase = v.phase; m.vx = v.vx; m.vz = v.vz; m.x = v.x; m.z = v.z; m.dir = v.dir; m.lift = v.lift; m.time = this.time; m.frame = this.frame; m.team = v.team;
        return m;
    }
    /** Guarda lo que se dibujó. `v` es la vista corrida y `real`, la del motor. */
    private keep(m: Memo, v: View, real: View, tip: V3 | null, top: V3 | null, legs: number, world: (a: V3) => V3) {
        for (let j = 0; j < HBONES; j++) { const q = this.Q[j], o = j * 4; m.q[o] = q[0]; m.q[o + 1] = q[1]; m.q[o + 2] = q[2]; m.q[o + 3] = q[3]; }
        m.root.set(this.root); m.legs = legs; m.armed = !!tip && !!top; if (tip && top) { m.stick.set(top, 0); m.stick.set(tip, 3); }
        m.off[0] = v.x - real.x; m.off[1] = v.z - real.z; m.off[2] = Math.atan2(Math.sin(v.dir - real.dir), Math.cos(v.dir - real.dir)); m.off[3] = v.lift - real.lift;
        m.fresh = false;
        m.spot.set(world(this.P[SP3]), 0); m.spot.set(world(this.P[PEL]), 3); { const a = world([0, 0, 0]), b = world(turn(this.Q[SP3], [0, 0, 1])); m.wide = unit(sub(b, a)); }
        if (this.ball?.holder === v.i) { this.lastTeam = v.team; this.lastHolder = v.i; }
    }
    /** Cuánto levanta las manos el que va a recibir, de 0 a 1. Deja en WAIT dónde va a llegar la pelota, visto desde el jugador. */
    private expect(v: View, tall: number, m: Memo): number {
        const b = this.ball; let want = 0;
        if (b && b.holder < 0 && v.anim === 'move' && v.i !== this.lastHolder) {
            const rx = v.x - b.x, rz = v.z - b.z, ux = b.vx - v.vx, uz = b.vz - v.vz, uu = ux * ux + uz * uz, t = (rx * ux + rz * uz) / (uu || 1), y = b.y + b.vy * t - 4.9 * t * t;
            // Solo si viene hacia él, de un compañero o de arriba.
            if (uu > 9 && (t > 0 || rx * rx + rz * rz < 2) && t < 0.55 && Math.hypot(rx - ux * t, rz - uz * t) < 1.7 && y > 0.3 && y < 2.9 && (v.team === this.lastTeam || this.lastTeam < 0 || b.y > 2.6)) {
                want = ease((0.55 - t) / 0.25); const k = Math.max(0, t - 0.12), dx = b.x + ux * k - v.x, dz = b.z + uz * k - v.z, c = Math.cos(v.dir), s = Math.sin(v.dir);
                WAIT[0] = (dx * c + dz * s) / tall; WAIT[1] = y / tall + this.M.suelo; WAIT[2] = (dz * c - dx * s) / tall; m.goal.set(WAIT, 0);
            }
        }
        m.ready += (want - m.ready) * Math.min(1, m.dt * 16); if (m.ready < 0.02) { m.ready = 0; return 0; }
        if (!want) { WAIT[0] = m.goal[0]; WAIT[1] = m.goal[1]; WAIT[2] = m.goal[2]; }
        return m.ready;
    }
    /** En el ruck busca a quién tiene enfrente: si hay alguien, baja, le apoya el hombro y empuja. En el maul la pelota va en las manos y se va más alto. */
    private lean(v: View, m: Memo, b: Flight | null) {
        const c = Math.cos(v.dir), s = Math.sin(v.dir), k = Math.min(1, m.dt * 7); let want = 0, gap = 0;
        if (b && b.holder < 0 && b.y < 0.6) for (const o of this.memo.values()) {
            if (o.team === v.team || o.anim !== 'bind' || this.frame - o.frame > 1) continue;
            const x = o.x - v.x, z = o.z - v.z, on = x * c + z * s, d = Math.abs(z * c - x * s);
            if (on > 0.3 && on < 2.1 && d < 0.75 && (!want || on < gap)) { want = 1; gap = on; }
        }
        // Los dos se corren lo mismo, así que cada uno pone la mitad de lo que falta para tocarse.
        m.press += (want - m.press) * k; m.nudge += ((want ? Math.max(-0.12, Math.min(0.38, (gap - 1.12) / 2)) : 0) - m.nudge) * k;
        if (m.press < 0.01) m.press = 0; if (Math.abs(m.nudge) < 0.002) m.nudge = 0;
    }
    /**
     * Apoya la palma de la mano `h` en un cuerpo, por afuera: `C` es un punto de su eje, `ax` el eje, `wide` su derecha, `A` y `B` el medio ancho y el medio fondo,
     * y `to` para qué lado del eje va la mano. Los dedos siguen la curva del cuerpo. Todo visto desde el jugador.
     */
    private lay(h: number, C: V3, ax: V3, wide: V3, A: number, B: number, to: V3, pole: V3, w: number, F0: V3 | null = null) {
        const { P, Q } = this, H = h ? this.M.mano.l : this.M.mano.r, j = CLAV[h] + 3, a = unit(ax), x = unit(add(wide, a, -dot(wide, a))), y = cross(a, x), d = unit(add(to, a, -dot(to, a))), dx = dot(d, x), dy = dot(d, y), r = 1 / Math.hypot(dx / A, dy / B);
        const n = unit(add([x[0] * dx / (A * A), x[1] * dx / (A * A), x[2] * dx / (A * A)], y, dy / (B * B))), p = add(C, d, r), go = F0 ?? sub(p, P[CLAV[h] + 1]), F = unit(add(go, n, -dot(go, n)));
        this.reach(h, lerpV(P[j], add(add(p, n, 0.03), F, -0.075), w), pole); Q[j] = lerp(Q[j], frame(H.f, H.n, F, [-n[0], -n[1], -n[2]]), w); this.twist(h);
    }
    /** Lo que se adelanta el que va a golpear: el tackleador en los últimos metros y el que choca con el hombro. */
    private close(v: View, m: Memo, prize: Memo | null) {
        const hits = v.anim === 'charge' || v.anim === 'fend'; let to = hits && v.at < 0.3 ? null : v.anim === 'move' ? prize : null, near = 1.55;
        if (hits && v.at < 0.3) for (const o of this.memo.values()) {
            if (o.team === v.team || this.frame - o.frame > 1) continue; const dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz) || 1; if (d >= near || dx * Math.cos(v.dir) + dz * Math.sin(v.dir) < 0.1) continue; near = d; to = o;
        }
        let x = 0, z = 0; const was = Math.hypot(m.rush[0], m.rush[1]);
        if (to) {
            // Frena cuando el cuerpo llega al otro cuerpo: se apoya, no lo atraviesa. Cuenta también lo que los dos se acercan en los dos cuadros que vienen.
            const dx = to.x - v.x, dz = to.z - v.z, d = Math.hypot(dx, dz) || 1, shut = Math.max(0, ((v.vx - to.vx) * dx + (v.vz - to.vz) * dz) / d) * m.dt * 2, k = Math.max(0, Math.min(0.42, was + trunks(m.spot, to.spot) - shut - (v.anim === 'fend' ? 0.44 : 0.31))) * (hits ? 1 : ease((1.95 - d) / 0.75)) / d; x = dx * k; z = dz * k;
        }
        const k = to && Math.hypot(x, z) < was ? 1 : Math.min(1, m.dt * (hits ? 20 : to ? 13 : 7)); m.rush[0] += (x - m.rush[0]) * k; m.rush[1] += (z - m.rush[1]) * k;
        if (Math.hypot(m.rush[0], m.rush[1]) < 0.003) m.rush[0] = m.rush[1] = 0;
    }
    /** El hand-off: la mano libre va al pecho del que lo viene a buscar, lo empuja y lo suelta cuando queda atrás. */
    private palm(v: View, m: Memo, local: (x: number, y: number, z: number) => V3) {
        if (v.at < 0.02) m.foe = -1;
        if (m.foe < 0) { let near = 1.7; for (const [i, o] of this.memo) { if (o.team === v.team || this.frame - o.frame > 1) continue; const d = Math.hypot(o.x - v.x, o.z - v.z), q = local(o.x, 1, o.z); if (d < near && q[0] > -0.3) { near = d; m.foe = i; } } }
        const o = this.memo.get(m.foe); if (!o || this.frame - o.frame > 1) return;
        const S = this.P[CLAV[1] + 1], q = local(o.spot[0], o.spot[1] + 0.04, o.spot[2]), d = Math.hypot(q[0] - S[0], q[2] - S[2]) || 1, dir: V3 = [S[0] - q[0], 0, S[2] - q[2]], O = local(0, 0, 0), wide = sub(local(o.wide[0], o.wide[1], o.wide[2]), O);
        const w = ease(v.at / 0.08) * (1 - ease((v.at - 0.36) / 0.18)) * ease((1.25 - d) / 0.35) * ease((q[0] - S[0] + 0.55) / 0.35);
        // Cuando ya no lo toca, el brazo no queda duro en el aire: se dobla y vuelve a la carrera.
        const gone = ease((v.at - 0.14) / 0.14) * (1 - w), rest: V3 = [S[0] + 0.22, S[1] - 0.24, S[2] - 0.1];
        if (gone > 0.01) this.reach(1, lerpV(this.P[CLAV[1] + 3], rest, gone), [-0.7, -0.5, -0.5]);
        if (w > 0.01) this.lay(1, [q[0], Math.max(q[1], this.M.suelo + 0.5), q[2]], sub(q, local(o.spot[3], o.spot[4], o.spot[5])), wide, 0.19, 0.15 + 0.012 * o.build, dir, [-0.3, -0.5, -0.8], w, [0.25, 1, 0]);
    }
    /** Las piernas del que empuja trabado: los pies atrás de la cadera, en puntas, con pasos cortos que acompañan lo que avanza o retrocede. */
    private drive(m: Memo, v: View, k: number, far: number, work = 0, flat = 0.62) {
        const { P, Q, rest } = this, deep = v.how ? v.hug : flat, S = 0.44, F = 0.62, go = Math.max(Math.min(1, m.sp / 0.25), work * 0.6);
        // Trabado en el scrum los pies no paran: pasos cortos en el lugar, cada uno a su ritmo.
        m.tread += ((m.sx < 0 ? -1 : 1) * far) / S + work * m.dt * (0.55 + ((v.i * 7) % 5) * 0.06); m.tread -= Math.floor(m.tread);
        for (const h of [0, 1]) {
            const e = h ? -1 : 1, c = (m.tread + h * 0.5) % 1, air = c < F ? 0 : (c - F) / (1 - F), u = c < F ? 0.5 - c / F : air - 0.5, a = THIGH[h] + 2, b = a + 1;
            const heel = (0.25 + 0.5 * deep) * Math.min(1, deep * 1.6), q = Rz(-heel), y = rest[b][1] - turn(q, sub(rest[b], rest[a]))[1] + Math.sin(air * Math.PI) * 0.06 * go;
            // El pilar y el hooker van con los pies casi parejos; los de atrás, uno bien adelante del otro.
            const apart = (v.how > 0 && v.how < 4 ? 0.05 : 0.1) * e * (v.i % 2 ? 1 : -1) * (1 - go);
            const x = this.root[0] - (0.02 + 0.44 * deep) + apart + u * S * F * (0.35 + 0.65 * go), z = P[THIGH[h]][2] + e * 0.05;
            const from = P[a]; this.leg(h, mix(from[0], x, k), mix(from[1], y, k), mix(from[2], z, k)); this.fk();
            Q[a] = lerp(Q[a], q, k); Q[b] = lerp(Q[b], Rz(-heel * 0.25), k);
        }
        this.fk();
    }
    /** De dónde se toma cada uno en el scrum. Los lugares son fijos: cada compañero está siempre en el mismo hueco. */
    private pack(r: number, down: number, k: number) {
        const y = this.root[1], on = ease((down - 0.58) / 0.14);
        for (const h of [0, 1]) {
            const e = h ? -1 : 1, front = r < 3, inner = r === 1 || r === 7 || (r === 0 || r === 3 || r === 5 ? h === 0 : h === 1), now = this.P[CLAV[h] + 3];
            // Por arriba de la espalda del de al lado, o por afuera: al rival los pilares, a la cadera de adelante los demás.
            const goal: V3 = r === 7 ? [0.62, y + 0.06, e * 0.44] : inner ? [0.3, y + 0.16, e * 0.52]
                : front ? lerpV([0.34, y - 0.12, e * 0.24], [0.94, y + 0.13, r === 0 ? 0.02 : 0.5], on) : r > 4 ? [0.7, y + 0.12, e * -0.02] : [0.64, y + 0.02, e * 0.34];
            this.reach(h, lerpV(now, goal, k), inner && r !== 7 ? [-0.75, 0.22, e * 0.6] : [-0.25, -0.1, e]);
        }
    }
    /** En el ruck y el maul cada mano agarra al que tiene más cerca, por la espalda o el costado, con la palma apoyada. Si no hay nadie, van a los muslos. */
    private bind(v: View, m: Memo, world: (a: V3) => V3, local: (x: number, y: number, z: number) => V3, k: number, c: number, s: number) {
        const { P } = this, O = local(0, 0, 0);
        for (const h of [0, 1]) {
            const e = h ? -1 : 1, S = P[CLAV[h] + 1], sh = world(S), nx = sh[0] + c * 0.34 - s * e * 0.12, ny = sh[1] - 0.02, nz = sh[2] + s * 0.34 + c * e * 0.12; let best = 0.62, pick = -1, on: Memo | null = null, t = 0;
            for (const [i, o] of this.memo) {
                if (i === v.i || this.frame - o.frame > 1 || Math.abs(o.spot[0] - sh[0]) > 1.2 || Math.abs(o.spot[2] - sh[2]) > 1.2) continue;
                // El punto de su tronco que le queda más a mano, entre el pecho y la cintura.
                const p = o.spot, ax = p[3] - p[0], ay = p[4] - p[1], az = p[5] - p[2], q = Math.max(-0.1, Math.min(0.8, ((nx - p[0]) * ax + (ny - p[1]) * ay + (nz - p[2]) * az) / (ax * ax + ay * ay + az * az || 1)));
                const x = p[0] + ax * q, y = p[1] + ay * q, z = p[2] + az * q; if (Math.hypot(x - sh[0], y - sh[1], z - sh[2]) > 0.72) continue;
                const cost = Math.hypot(x - nx, y - ny, z - nz) - (o.team === v.team ? 0.06 : 0) - (i === m.grip[h] ? 0.14 : 0); if (cost < best) { best = cost; pick = i; on = o; t = q; }
            }
            const j = h * 3, q = m.gripping ? Math.min(1, m.dt * 10) : 1, K = lerpV(P[THIGH[h]], P[THIGH[h] + 1], 0.72), to = m.goal; let goal: V3 = [K[0] + 0.05, K[1] + 0.09, K[2] + e * 0.02];
            if (on) {
                const p = on.spot; goal = lerpV(local(p[0], p[1], p[2]), local(p[3], p[4], p[5]), t);
                const ax = sub(local(p[0], p[1], p[2]), local(p[3], p[4], p[5])), wide = sub(local(on.wide[0], on.wide[1], on.wide[2]), O), up: V3 = [-0.15, 0.75, e * 0.8];
                if (m.grip[h] !== pick) m.palm[h] = 0; m.palm[h] = Math.min(1, m.palm[h] + m.dt * 7); if (!m.gripping) m.palm[h] = 1;
                this.lay(h, goal, ax, wide, 0.17 + 0.012 * on.build, 0.128 + 0.012 * on.build, up, [-0.3, -0.4, e], k * ease(m.palm[h])); goal = P[CLAV[h] + 3];
                for (let a = 0; a < 3; a++) to[j + a] = goal[a];
            } else {
                // Sin nadie de quién agarrarse, apoya las manos en los muslos, cerca de la rodilla.
                for (let a = 0; a < 3; a++) to[j + a] += (goal[a] - to[j + a]) * q;
                this.reach(h, lerpV(P[CLAV[h] + 3], [to[j], to[j + 1], to[j + 2]], k), [-0.3, -0.5, e]);
            }
            m.grip[h] = pick;
        }
        m.gripping = true;
    }
    /** La mano `h` cerrada sobre el palo en `at`; `ax` va del tope a la pelota. */
    private hold(h: number, at: V3, ax: V3, pole: V3) {
        const H = h ? this.M.mano.l : this.M.mano.r, l = CLAV[h] + 2, w = l + 1, c = add([H.nud[0] * 0.7, H.nud[1] * 0.7, H.nud[2] * 0.7], H.n, 0.026); let goal = add(at, [-0.05, 0.03, 0]);
        for (let k = 0; k < 4; k++) {
            this.reach(h, goal, pole);
            const a = unit(sub(this.P[w], this.P[l])), f = unit(add(add(a, ax, -dot(a, ax)), ax, h ? 0.16 : 0.25));
            this.Q[w] = frame(H.f, H.ax, f, [-ax[0], -ax[1], -ax[2]]); goal = sub(at, turn(this.Q[w], c));
        }
        this.reach(h, goal, pole); this.twist(h);
    }
    /** La mano `h` apoyada en la pelota: `c` es el centro, `X` la punta de adelante y `N` hacia dónde empuja la palma. */
    private cup(h: number, c: V3, X: V3, N: V3, pole: V3) {
        const H = h ? this.M.mano.l : this.M.mano.r, w = CLAV[h] + 3, q = frame(H.px, H.n, X, N);
        this.reach(h, sub(c, turn(q, H.pc)), pole); this.Q[w] = q; this.twist(h);
    }
}
