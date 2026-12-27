/*
 * Cómo se tacklea, sacado de mirar tackles de verdad cuadro por cuadro. El que entra va casi acostado, con el hombro en la cadera y la cabeza al costado;
 * cierra los brazos, se resbala hasta las rodillas y le junta las piernas. El que la lleva se dobla para donde venía: rodillas, cadera, antebrazo.
 * Acá están las posturas en el tiempo; `caida.ts` las persigue con el peso y el choque de los cuerpos. Funciones puras.
 */
export const HR = 0, HL = 1, SP = 2, SR = 3, SL = 4, HD = 5, KR = 6, KL = 7, AR = 8, AL = 9, PTS = 10;
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** Las medidas de un cuerpo parado. */
export interface Frame { hip: number; spine: number; chest: number; wide: number; neck: number; thigh: number; shin: number }
export function measure(rest: ArrayLike<number>, size: number): Frame {
    const d = (a: number, b: number) => Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]) * size, y = (a: number, b: number) => ((rest[a * 3 + 1] + rest[b * 3 + 1]) / 2) * size;
    return { hip: d(HR, HL) / 2, spine: y(SP, SP) - y(HR, HL), chest: y(SR, SL) - y(SP, SP), wide: d(SR, SL) / 2, neck: y(HD, HD) - y(SR, SL), thigh: d(HR, KR), shin: d(KR, AR) };
}
/**
 * Una postura. `yaw` es para dónde se inclina el tronco y `pitch` cuánto (0 parado, 1,57 acostado); `spin`, el giro sobre su propio largo: positivo, el lado derecho abajo.
 * `lean` dobla el pecho sobre la panza, `head` tira la cabeza para atrás y cada pierna es [muslo adelante, rodilla, abierta], contra el tronco.
 */
export interface Stance { x: number; y: number; z: number; yaw: number; pitch: number; spin: number; lean: number; head: number; right: number[]; left: number[] }
/** Los diez puntos de esa postura en la cancha. */
export function points(f: Frame, s: Stance, o: Float64Array) {
    const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), cb = Math.cos(s.pitch), sb = Math.sin(s.pitch), cs = Math.cos(s.spin), ss = Math.sin(s.spin);
    const ux = ca * sb, uy = cb, uz = sa * sb, ax = ca * cb, ay = -sb, az = sa * cb, bx = -sa, bz = ca; // tronco, frente y derecha antes de girar
    const fx = ax * cs - bx * ss, fy = ay * cs, fz = az * cs - bz * ss, rx = bx * cs + ax * ss, ry = ay * ss, rz = bz * cs + az * ss;
    const put = (i: number, x: number, y: number, z: number) => { o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z; };
    const cl = Math.cos(s.lean), sl = Math.sin(s.lean), cx = ux * cl + fx * sl, cy = uy * cl + fy * sl, cz = uz * cl + fz * sl, gx = fx * cl - ux * sl, gy = fy * cl - uy * sl, gz = fz * cl - uz * sl, cn = Math.cos(s.head), sn = Math.sin(s.head);
    put(HR, s.x + rx * f.hip, s.y + ry * f.hip, s.z + rz * f.hip); put(HL, s.x - rx * f.hip, s.y - ry * f.hip, s.z - rz * f.hip);
    const px = s.x + ux * f.spine, py = s.y + uy * f.spine, pz = s.z + uz * f.spine, qx = px + cx * f.chest, qy = py + cy * f.chest, qz = pz + cz * f.chest; put(SP, px, py, pz);
    put(SR, qx + rx * f.wide, qy + ry * f.wide, qz + rz * f.wide); put(SL, qx - rx * f.wide, qy - ry * f.wide, qz - rz * f.wide);
    put(HD, qx + (cx * cn - gx * sn) * f.neck, qy + (cy * cn - gy * sn) * f.neck, qz + (cz * cn - gz * sn) * f.neck);
    for (let h = 0; h < 2; h++) {
        const l = h ? s.left : s.right, w = h ? -1 : 1, H = h * 3, out = Math.sin(l[2]) * w, k = Math.cos(l[2]), a = l[0], b = l[0] - l[1];
        const tx = (-ux * Math.cos(a) + fx * Math.sin(a)) * k + rx * out, ty = (-uy * Math.cos(a) + fy * Math.sin(a)) * k + ry * out, tz = (-uz * Math.cos(a) + fz * Math.sin(a)) * k + rz * out;
        const vx = (-ux * Math.cos(b) + fx * Math.sin(b)) * k + rx * out, vy = (-uy * Math.cos(b) + fy * Math.sin(b)) * k + ry * out, vz = (-uz * Math.cos(b) + fz * Math.sin(b)) * k + rz * out;
        const kx = o[H] + tx * f.thigh, ky = o[H + 1] + ty * f.thigh, kz = o[H + 2] + tz * f.thigh; put(KR + h, kx, ky, kz); put(AR + h, kx + vx * f.shin, ky + vy * f.shin, kz + vz * f.shin);
    }
}

/** Cada renglón: segundo, altura de la cadera, tronco, pecho, cabeza, y pierna de adelante y de atrás (muslo, rodilla, abierta). */
type Row = readonly number[];
/** Cae para donde corría: aguanta un paso más con el otro colgado, el pecho pasa por arriba del hombro del otro, las rodillas tocan primero, después la cadera y el costado. */
const AHEAD: Row[] = [
    [0, 0.95, 0.2, 0.12, 0.1, 0.75, 0.6, 0.04, -0.25, 0.6, 0.04],
    [0.13, 0.92, 0.36, 0.2, 0.2, 0.35, 0.45, 0.03, 0.5, 1.15, 0.04],
    [0.28, 0.78, 0.64, 0.3, 0.32, 0.3, 0.55, 0.03, 1.05, 1.15, 0.05],
    [0.43, 0.48, 1.02, 0.22, 0.4, 0.75, 1.3, 0.03, 0.95, 1.4, 0.04],
    [0.57, 0.24, 1.36, 0.1, 0.35, 0.55, 1.1, 0.04, 0.5, 0.95, 0.04],
    [0.76, 0.17, 1.5, 0.12, 0.2, 0.7, 1.0, 0.06, 0.3, 0.7, 0.03],
];
/** Lo llevan para atrás: se dobla sobre el hombro que lo empuja, se sienta y recién ahí apoya la espalda, con el mentón en el pecho. */
const BACK: Row[] = [
    [0, 0.95, -0.12, 0.15, 0, 0.55, 0.5, 0.05, -0.1, 0.4, 0.05],
    [0.12, 0.86, -0.15, 0.5, -0.1, 0.6, 0.65, 0.08, 0.3, 0.6, 0.08],
    [0.26, 0.62, 0.15, 0.62, -0.25, 1.05, 1.05, 0.12, 0.7, 0.95, 0.12],
    [0.4, 0.34, 0.62, 0.6, -0.4, 0.95, 1.15, 0.16, 0.65, 0.95, 0.16],
    [0.54, 0.18, 1.1, 0.42, -0.45, 0.8, 1.3, 0.18, 0.5, 1, 0.18],
    [0.72, 0.14, 1.4, 0.22, -0.3, 0.66, 1.42, 0.16, 0.38, 0.95, 0.14],
];
/** El que tacklea: un pie plantado y el otro empujando de atrás, el tronco casi acostado; lo lleva así un paso, recién ahí baja; se apoya en las rodillas y termina acostado, agarrado. El tronco sale de a qué altura va el hombro. */
const LOW: Row[] = [
    [0, 0.82, 0, 0, 0.55, 1.75, 1.05, 0.06, 0.7, 0.3, 0.08],
    [0.14, 0.75, 0, 0, 0.6, 1.4, 0.6, 0.06, 0.38, 0.75, 0.1],
    [0.3, 0.58, 0, 0, 0.65, 1.15, 0.9, 0.08, 0.32, 0.95, 0.1],
    [0.45, 0.35, 0, 0, 0.6, 0.72, 1.05, 0.1, 0.28, 0.8, 0.12],
    [0.6, 0.19, 0, 0, 0.5, 0.35, 0.75, 0.12, 0.1, 0.7, 0.14],
    [0.8, 0.15, 0, 0, 0.4, 0.35, 0.65, 0.14, 0.02, 0.45, 0.14],
];
/** El que llega segundo y agarra arriba: parado, se va viniendo abajo con ellos y queda de rodillas. */
const HIGH: Row[] = [
    [0, 0.9, 0, 0, 0.3, 0.95, 0.75, 0.08, 0.3, 0.35, 0.08],
    [0.26, 0.8, 0, 0, 0.35, 1.2, 1, 0.1, 0.6, 0.55, 0.1],
    [0.42, 0.66, 0, 0, 0.4, 1.45, 1.25, 0.12, 0.95, 0.95, 0.12],
    [0.6, 0.5, 0, 0, 0.35, 1.5, 1.45, 0.14, 1.3, 1.4, 0.14],
    [0.8, 0.47, 0, 0, 0.3, 1.52, 1.5, 0.14, 1.36, 1.45, 0.14],
];
/** El que se tira a apoyar el try: baja el tronco, empuja con una pierna, vuela con las dos atrás y resbala de panza con el pecho arriba y un pie para el cielo. */
const TRY: Row[] = [
    [0, 0.86, 0.6, 0.12, 0.35, 1.3, 1, 0.04, 0.15, 0.9, 0.04],
    [0.1, 0.74, 0.92, 0.06, 0.45, 0.95, 0.85, 0.05, 0.42, 0.85, 0.05],
    [0.2, 0.58, 1.12, -0.05, 0.5, 0.35, 0.75, 0.08, 0.4, 0.65, 0.08],
    [0.32, 0.36, 1.3, -0.12, 0.5, 0.12, 1.15, 0.1, 0.12, 0.4, 0.1],
    [0.46, 0.17, 1.5, -0.26, 0.55, 0.05, 1.65, 0.12, 0.02, 0.16, 0.1],
    [0.75, 0.14, 1.54, -0.24, 0.5, 0.02, 1.5, 0.12, 0, 0.12, 0.1],
    [1.1, 0.14, 1.56, -0.16, 0.35, 0.02, 0.7, 0.12, 0, 0.12, 0.1],
];
const A = new Float64Array(11), B = new Float64Array(11);
function read(K: Row[], t: number, o: Float64Array) { let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const a = K[i - 1], b = K[i], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); for (let j = 1; j < 11; j++) o[j] = mix(a[j], b[j], k); return o; }
const legs = (s: Stance, k: Float64Array, lead: number) => { const [f, b] = lead ? [s.left, s.right] : [s.right, s.left]; for (let i = 0; i < 3; i++) { f[i] = k[5 + i]; b[i] = k[8 + i]; } };
export const stance = (): Stance => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, spin: 0, lean: 0, head: 0, right: [0, 0, 0], left: [0, 0, 0] });

/** El que cae. `to` es para dónde se va, `face` para dónde miraba, `roll` (1 o -1) de qué lado termina y `lead` qué pierna iba adelante (0 derecha). */
export function faller(s: Stance, t: number, size: number, to: number, face: number, roll: number, lead: number) {
    const off = Math.atan2(Math.sin(to - face), Math.cos(to - face)), w = (1 - Math.cos(off)) / 2, a = read(AHEAD, t, A), b = read(BACK, t, B); for (let j = 1; j < 11; j++) a[j] = mix(a[j], b[j], w);
    // De frente termina de costado; de costado, sobre ese lado; de espaldas gira un poco para dejar la pelota.
    const side = Math.abs(off) < 0.5 ? roll : Math.sign(off), end = side * clamp(Math.abs(off), 0.95, 2.35), k = clamp((t - 0.3) / 0.4, 0, 1);
    s.y = a[1] * size; s.yaw = to; s.pitch = a[2]; s.lean = a[3]; s.head = a[4]; s.spin = mix(off, end, k * k * (3 - 2 * k)); s.y += Math.abs(Math.sin(s.spin)) * 0.04 * clamp((t - 0.4) / 0.2, 0, 1); legs(s, a, lead);
}
/** El que apoya el try: apenas volcado sobre la pelota, que va bajo el brazo derecho. */
export function scorer(s: Stance, t: number, size: number, to: number, lead: number) {
    const a = read(TRY, t, A), k = clamp((t - 0.2) / 0.3, 0, 1); s.y = a[1] * size; s.yaw = to; s.pitch = a[2]; s.lean = a[3]; s.head = a[4]; s.spin = 0.16 * k; legs(s, a, lead);
}
/** El que agarra: el hombro a la altura `y`, el cuerpo atrás en la dirección `yaw`. */
export function holder(s: Stance, t: number, f: Frame, size: number, y: number, yaw: number, high: boolean, spin: number, lead: number) {
    const k = read(high ? HIGH : LOW, t, A); s.y = k[1] * size; s.yaw = yaw; s.pitch = clamp(Math.acos(clamp((y - s.y) / (f.spine + f.chest), -0.35, 0.96)), 0.25, 1.85); s.lean = k[3]; s.head = k[4]; s.spin = spin; legs(s, k, lead);
}
