/*
 * Las caídas de un tackle: cada cuerpo son diez puntos con peso que se frenan contra el pasto y contra el otro cuerpo.
 * Lo que decide el partido (quién gana, cuánto corren) ya viene hecho del motor: acá solo se ve cómo caen. No sabe nada de huesos ni de WebGL,
 * no sortea nada y avanza a paso fijo con el reloj del motor: la repetición muestra la misma caída.
 */
import { AL, AR, HD, HL, HR, KL, KR, PTS, SL, SP, SR, faller, holder, measure, points, scorer, stance, type Frame } from './postura.ts';
// Los puntos: cadera derecha e izquierda, panza, hombros, cabeza, rodillas y tobillos.
export { PTS };
const RAD = [0.105, 0.105, 0.12, 0.115, 0.115, 0.12, 0.06, 0.06, 0.08, 0.08], INV = [0.9, 0.9, 0.8, 1, 1, 2, 1.7, 1.7, 2.6, 2.6];
const STICKS = [[HR, HL], [HR, SP], [HL, SP], [SR, SL], [SP, SR], [SP, SL], [HD, SR], [HD, SL], [HR, KR], [HL, KL], [KR, AR], [KL, AL]];
/** Hasta dónde da el cuerpo: mínimo y máximo, contra la medida de pie, y cuánto se resiste. */
const RANGE: [number, number, number, number, number][] = [
    [HR, SR, 0.74, 1.04, 0.5], [HL, SL, 0.74, 1.04, 0.5], [HR, SL, 0.82, 1.03, 0.5], [HL, SR, 0.82, 1.03, 0.5], [HD, SP, 0.86, 1.02, 0.6],
    [HR, AR, 0.46, 0.995, 0.6], [HL, AL, 0.46, 0.995, 0.6], [SR, KR, 0.56, 1.02, 0.5], [SL, KL, 0.56, 1.02, 0.5], [SR, AR, 0.56, 1.02, 0.5], [SL, AL, 0.56, 1.02, 0.5], [KR, KL, 0.55, 2.3, 0.4], [AR, AL, 0.42, 2.2, 0.4], [SR, KL, 0.58, 1.04, 0.35], [SL, KR, 0.58, 1.04, 0.35],
];
/** Los que chocan: tronco, cabeza, muslos y piernas. */
const PIPES: [number, number, number, number, number][] = [[HR, HL, SR, SL, 0.145], [HD, HD, HD, HD, 0.115], [HR, HR, KR, KR, 0.085], [HL, HL, KL, KL, 0.085], [KR, KR, AR, AR, 0.06], [KL, KL, AL, AL, 0.06]];
const DT = 1 / 60, G = 9.8 * DT * DT, FAST = 9.5 * DT, REACH = [0.2, 0.245, 0.235, 0.14, 0.24];
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** Cómo entra uno a la caída. `pts` son sus puntos en la cancha, `v` la velocidad que traía antes del golpe. */
export interface Entry { pts: ArrayLike<number>; vx: number; vz: number; size: number; mass: number; /** A quién agarra y de dónde: 0 piernas, 1 de frente, 2 cintura de atrás, 3 tobillos, 4 arriba. */ tie: number; how: number; /** Se tira a tacklear y no agarró a nadie, o cae de espaldas. */ mode: 'cae' | 'tacklea' | /** Se tira a apoyar el try. */ 'try' | 'falla' | 'espaldas'; side: number; /** Para dónde mira, para dónde está el que agarra y hacia dónde lo lleva el golpe. */ face: number; hug: number; fx: number; fz: number }
export class Man {
    p = new Float64Array(PTS * 3); o = new Float64Array(PTS * 3); out = new Float64Array(PTS * 3); at = 0; x = 0; z = 0; /** Dónde queda la pelota: el que la llevaba gira en el piso para dejarla de su lado. */ to: [number, number] | null = null;
    /** Con qué hombro entra. */ arm = SR; calm = 0;
    /** Cuánto tardó en llegarle el golpe: recién ahí empieza a caer. */ hit = 0;
    /** Cuánto manda la postura (1) y cuánto el peso (0). */ led = 0; /** Para dónde se va el que cae. */ fall = 0; private roll = 1; private lead = 0; private body: Frame; private s = stance(); private aim = new Float64Array(PTS * 3); private was = new Float64Array(PTS * 3); private aimed = false; private gx = 0; private gz = 0;
    private len = new Float64Array(STICKS.length); private far = new Float64Array(RANGE.length);
    readonly id: number; readonly e: Entry;
    constructor(id: number, e: Entry, rest: ArrayLike<number>) {
        this.id = id; this.e = e;
        const d = (a: number, b: number) => Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]) * e.size;
        STICKS.forEach(([a, b], i) => { this.len[i] = d(a, b); }); RANGE.forEach(([a, b], i) => { this.far[i] = d(a, b); });
        const { p, o } = this; for (let i = 0; i < PTS * 3; i++) p[i] = e.pts[i]; const foot = p[AR * 3 + 1] < p[AL * 3 + 1] ? AR : AL;
        for (let i = 0; i < PTS; i++) {
            // El pie que pisaba queda clavado; al que lo llevan puesto se le va el pecho primero.
            const k = i === foot ? 0.15 : i === AR || i === AL ? 1.1 : e.mode === 'espaldas' ? (i === SR || i === SL || i === HD ? 1.35 : i === KR || i === KL ? 0.35 : 0.9) : 1;
            o[i * 3] = p[i * 3] - e.vx * k * DT; o[i * 3 + 1] = p[i * 3 + 1]; o[i * 3 + 2] = p[i * 3 + 2] - e.vz * k * DT;
        }
        this.out.set(p); this.body = measure(rest, e.size); this.gx = (p[0] + p[3]) / 2; this.gz = (p[2] + p[5]) / 2;
        // Si casi no se mueve, cae para donde miraba; si lo frenaron de frente, se va de costado.
        const c = Math.cos(e.face), s = Math.sin(e.face), front = e.mode === 'cae' && e.how === 1 && Math.hypot(e.fx, e.fz) < 1.2, q = id % 2 ? 1 : -1; this.fall = Math.atan2(e.fz + (front ? c * q : s) * 0.6, e.fx + (front ? -s * q : c) * 0.6); if (e.mode === 'espaldas') this.fall = Math.atan2(e.fz - s, e.fx - c);
        this.lead = (p[AR * 3] - p[AL * 3]) * c + (p[AR * 3 + 2] - p[AL * 3 + 2]) * s > 0 ? 0 : 1; this.roll = q;
    }
    /** Lo agarran: cae sobre el costado de enfrente. */
    met(from: number) { const a = Math.sin(from - this.fall); if (Math.abs(a) > 0.35) this.roll = a > 0 ? 1 : -1; }
    /** Persigue la postura del tackle: `c` es el que lleva la pelota (él mismo, si es él). `n`, los pasos que faltan para llegar al reloj del motor. */
    follow(c: Man, n: number) {
        const { e, s, p, o, aim, was, body } = this, t = c === this ? Math.max(0, this.at - this.hit * (1 - ease((this.at - 0.3) / 0.35))) : this.at; this.gx += (this.x - this.gx) / n; this.gz += (this.z - this.gz) / n;
        this.led = e.mode === 'falla' || (c === this) !== (e.tie < 0) ? 0 : ease(t / 0.1) * (1 - ease((t - (e.mode === 'try' ? 1.2 : 0.73)) / 0.24)); if (!this.led) return;
        if (e.mode === 'try') { scorer(s, t, e.size, e.face, this.lead); s.x = this.gx; s.z = this.gz; points(body, s, aim); }
        else if (c === this) { faller(s, t, e.size, this.fall, e.face, this.roll, this.lead); s.x = this.gx; s.z = this.gz; points(body, s, aim); }
        else {
            // Del lado del hombro que entra; si el otro se le viene encima, el cuerpo le queda al costado y no abajo.
            const q = c.p, u = this.arm === SR ? 1 : -1, d = Math.atan2(Math.sin(e.hug + Math.PI - c.fall), Math.cos(e.hug + Math.PI - c.fall)), yaw = e.hug + (Math.abs(d) < 1.4 ? u * 1.4 - d : 0) * ease((t - 0.06) / 0.4), high = e.how === 4, W = [0, 0, 0];
            if (high) for (let k = 0; k < 3; k++) W[k] = q[SP * 3 + k] * 0.5 + (q[SR * 3 + k] + q[SL * 3 + k]) * 0.25;
            else { const down = e.how === 3 ? 1.75 : e.how === 1 && Math.cos(c.fall - c.e.face) < -0.3 ? mix(0, 0.3, ease(t / 0.5)) : mix(0.04, 0.72, ease(t / 0.5)), a = down < 1 ? HR : KR, b = down < 1 ? KR : AR, k0 = down < 1 ? down : down - 1; for (let k = 0; k < 3; k++) W[k] = mix(q[a * 3 + k] + q[a * 3 + 3 + k], q[b * 3 + k] + q[b * 3 + 3 + k], k0) / 2; }
            const late = ease((t - 0.35) / 0.3), y = Math.max(high ? W[1] + 0.08 : e.how === 3 ? mix(0.42, 0.14, ease(t / 0.3)) : W[1] - 0.03, (0.14 + 0.08 * late) * e.size), R = (high ? 0.24 : e.how === 3 ? 0.42 : 0.165) * e.size;
            holder(s, e.how === 3 ? t * 1.5 : t, body, e.size, y, yaw, high, high ? 0 : u * 0.45 * ease((t - 0.25) / 0.35), this.lead); s.x = s.z = 0; points(body, s, aim);
            const dx = W[0] - Math.cos(yaw) * R - aim[this.arm * 3], dz = W[2] - Math.sin(yaw) * R - aim[this.arm * 3 + 2]; for (let i = 0; i < PTS * 3; i += 3) { aim[i] += dx; aim[i + 2] += dz; }
        }
        for (let i = 0; i < PTS; i++) {
            const j = i * 3, k = this.led * (i >= AR ? mix(0.35, 0.8, ease((t - 0.1) / 0.2)) : i >= KR ? 0.85 : 1); let x = (aim[j] - p[j]) * k * 0.24, y = (aim[j + 1] - p[j + 1]) * k * 0.24, z = (aim[j + 2] - p[j + 2]) * k * 0.24; const l = Math.hypot(x, y, z), g = l > 0.055 ? 0.055 / l : 1; x *= g; y *= g; z *= g;
            for (let a = 0; a < 3; a++) { let v = p[j + a] - o[j + a]; if (this.aimed) v += (clamp(aim[j + a] - was[j + a], -FAST, FAST) - v) * k * 0.6; p[j + a] += a === 0 ? x : a === 1 ? y : z; o[j + a] = p[j + a] - v; }
        }
        was.set(aim); this.aimed = true;
    }
    /** Mueve el punto `i`. */
    add(i: number, x: number, y: number, z: number) { const p = this.p, o = i * 3; p[o] += x; p[o + 1] += y; p[o + 2] += z; }
    fly() {
        const { p, o } = this, k = this.at < 0.9 ? 0.992 : 0.93, up = this.e.mode === 'falla' ? 0.85 : mix(0.62, 1, ease(this.at / 0.3)); let v = 0;
        for (let i = 0; i < PTS * 3; i += 3) {
            let x = (p[i] - o[i]) * k, y = (p[i + 1] - o[i + 1]) * k, z = (p[i + 2] - o[i + 2]) * k; const s = Math.hypot(x, y, z); if (s > FAST) { const q = FAST / s; x *= q; y *= q; z *= q; } v = Math.max(v, s);
            o[i] = p[i]; o[i + 1] = p[i + 1]; o[i + 2] = p[i + 2]; p[i] += x; p[i + 1] += y - G * up; p[i + 2] += z;
        }
        this.calm = v < 0.35 * DT + G ? this.calm + 1 : 0;
    }
    /** Huesos, topes de las articulaciones y rodillas que solo doblan para atrás. */
    joints() {
        const { p, len, far } = this;
        for (let i = 0; i < STICKS.length; i++) this.span(STICKS[i][0], STICKS[i][1], len[i], len[i], 1);
        for (let i = 0; i < RANGE.length; i++) { const [a, b, lo, hi, k] = RANGE[i]; this.span(a, b, far[i] * lo, far[i] * hi, k); }
        // Para adelante del cuerpo: el tronco para arriba por el lado derecho.
        const zx = p[0] - p[3], zy = p[1] - p[4], zz = p[2] - p[5], yx = p[6] - (p[0] + p[3]) / 2, yy = p[7] - (p[1] + p[4]) / 2, yz = p[8] - (p[2] + p[5]) / 2; let fx = yy * zz - yz * zy, fy = yz * zx - yx * zz, fz = yx * zy - yy * zx; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
        for (let h = 0; h < 2; h++) {
            const H = h, K = KR + h, A = AR + h, bend = (p[K * 3] - (p[H * 3] + p[A * 3]) / 2) * fx + (p[K * 3 + 1] - (p[H * 3 + 1] + p[A * 3 + 1]) / 2) * fy + (p[K * 3 + 2] - (p[H * 3 + 2] + p[A * 3 + 2]) / 2) * fz, want = 0.025 - bend;
            if (want > 0) { const q = want * 0.5; this.add(K, fx * q, fy * q, fz * q); this.add(H, -fx * q * 0.3, -fy * q * 0.3, -fz * q * 0.3); this.add(A, -fx * q, -fy * q, -fz * q); }
            // La cadera no se abre para atrás.
            const back = (p[K * 3] - p[H * 3]) * fx + (p[K * 3 + 1] - p[H * 3 + 1]) * fy + (p[K * 3 + 2] - p[H * 3 + 2]) * fz, w2 = -0.13 - back; if (w2 > 0) { const q = w2 * 0.4; this.add(K, fx * q, fy * q, fz * q); this.add(H, -fx * q * 0.5, -fy * q * 0.5, -fz * q * 0.5); }
        }
    }
    span(a: number, b: number, lo: number, hi: number, k: number) {
        const p = this.p, i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = Math.hypot(x, y, z) || 1e-6, w = d < lo ? lo : d > hi ? hi : d; if (w === d) return;
        const q = ((d - w) / d) * k / (INV[a] + INV[b]), A = q * INV[a], B = q * INV[b]; p[i] += x * A; p[i + 1] += y * A; p[i + 2] += z * A; p[j] -= x * B; p[j + 1] -= y * B; p[j + 2] -= z * B;
    }
    /** Lo que hace el cuerpo vivo: se agacha al entrar, dobla las piernas, se pone de costado en el piso y cuida la cabeza. */
    will() {
        const { p, e, at: t } = this, s = e.size; if (this.led > 0.35) return;
        if (e.mode === 'tacklea' && t < 0.34) for (const h of [HR, HL]) { const d = 0.62 * s - p[h * 3 + 1]; if (d > 0) p[h * 3 + 1] += d * 0.2; }
        if (e.mode === 'falla' && t < 0.25) { for (const h of [SR, SL]) p[h * 3 + 1] -= 0.0011; }
        if (e.mode === 'espaldas' && t < 0.3) { p[HD * 3 + 1] += 0.004; }
        if (e.mode === 'cae' && t < 0.22) for (const h of [HR, HL]) { const d = 0.6 * s - p[h * 3 + 1]; if (d > 0) p[h * 3 + 1] += d * 0.15; }
        // Piernas recogidas, cada una distinta.
        const soft = 0.04 * ease((t - 0.15) / 0.35), own = e.mode === 'cae' ? [0.64, 0.52] : e.mode === 'espaldas' ? [0.72, 0.9] : [0.86, 0.72];
        this.span(HR, AR, 0, 0.93 * s * own[0], soft); this.span(HL, AL, 0, 0.93 * s * own[1], soft);
        if (e.mode === 'cae') { this.span(SR, KR, 0, 0.72 * s, soft); this.span(SL, KL, 0, 0.66 * s, soft); }
        // En el piso el que la llevaba queda de costado, no como una tabla: un hombro y una cadera arriba.
        if (e.mode === 'cae' && t > 0.4) { const up = p[SR * 3 + 1] + p[HR * 3 + 1] * 0.6 > p[SL * 3 + 1] + p[HL * 3 + 1] * 0.6 ? 1 : -1, k = 0.022 * ease((t - 0.4) / 0.25); this.lean(SR, SL, up * 0.3 * s, k); this.lean(HR, HL, up * 0.17 * s, k); }
        if (e.mode === 'tacklea' && t > 0.45) { const up = this.arm === SR ? -1 : 1; this.lean(SR, SL, up * 0.16 * s, 0.012); }
        // Nadie cae de cabeza ni con los pies para arriba: la cadera no pasa a los hombros y las piernas pesan.
        const high = (p[1] + p[4] - p[SR * 3 + 1] - p[SL * 3 + 1]) / 2 - 0.02; if (high > 0) { const q = Math.min(0.02, high * 0.3); for (const h of [HR, HL]) p[h * 3 + 1] -= q; for (const h of [SR, SL]) p[h * 3 + 1] += q * 0.8; }
        for (const h of [0, 1]) { const over = p[(AR + h) * 3 + 1] - Math.max(p[h * 3 + 1], 0.12) - 0.06; if (over > 0) { const q = Math.min(0.03, over * 0.3); p[(AR + h) * 3 + 1] -= q; p[(KR + h) * 3 + 1] -= q * 0.3; } }
        // La cabeza no pega contra el pasto.
        if (t > 0.15) { const d = 0.2 * s - p[HD * 3 + 1]; if (d > 0) p[HD * 3 + 1] += d * 0.1; }
    }
    /** En el piso, gira sobre la cadera hasta que los brazos queden del lado de la pelota. */
    present() {
        if (!this.to || this.at < 0.36 || this.at > 1.4) return; const { p, o } = this, hx = (p[0] + p[3]) / 2, hz = (p[2] + p[5]) / 2, ax = (p[SR * 3] + p[SL * 3]) / 2 - hx, az = (p[SR * 3 + 2] + p[SL * 3 + 2]) / 2 - hz, bx = this.to[0] - hx, bz = this.to[1] - hz, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 0.12 || lb < 0.1) return;
        const off = Math.atan2(ax * bz - az * bx, ax * bx + az * bz), k = Math.sign(off) * Math.min(1, Math.max(0, Math.abs(off) - 0.35) / 0.5) * 4.2 * DT * ease((this.at - 0.36) / 0.2) * ease((1.4 - this.at) / 0.25); if (!k) return;
        for (let i = 0; i < PTS * 3; i += 3) { const w = i >= KR * 3 ? 0.7 : 1, x = p[i] - hx, z = p[i + 2] - hz, dx = -z * k * w, dz = x * k * w; p[i] += dx; p[i + 2] += dz; o[i] += dx; o[i + 2] += dz; }
    }
    private lean(a: number, b: number, want: number, k: number) { const p = this.p, d = (want - (p[a * 3 + 1] - p[b * 3 + 1])) * k; p[a * 3 + 1] += d; p[b * 3 + 1] -= d; }
    ground() { const p = this.p; for (let i = 0; i < PTS; i++) { const r = RAD[i] * (i >= AR ? this.e.size : 1); if (p[i * 3 + 1] < r) p[i * 3 + 1] = r; } }
    /** El pasto frena lo que toca. */
    grip() {
        const { p, o } = this, slow = ease((this.at - 0.55) / 0.5);
        for (let i = 0; i < PTS; i++) { const j = i * 3; if (p[j + 1] > RAD[i] * this.e.size + 0.012) continue; const k = i >= AR ? 0.5 : mix(0.16, 0.5, slow); o[j] += (p[j] - o[j]) * k; o[j + 1] = p[j + 1]; o[j + 2] += (p[j + 2] - o[j + 2]) * k; }
    }
}
/** Los que cayeron juntos: el que la llevaba y los que lo agarran. */
export class Heap {
    men: Man[] = []; private frame = -1; private left = 1;
    readonly id: number;
    constructor(id: number) { this.id = id; }
    find(id: number) { for (const m of this.men) if (m.id === id) return m; return null; }
    /** Avanza hasta `at`, el reloj del motor del que se dibuja; un cuadro largo son varios pasos y uno corto, una fracción. */
    run(m: Man, at: number, frame: number) {
        if (this.frame !== frame) {
            this.frame = frame; let n = 0; while (m.at < at - 1e-6 && n++ < 150) { this.left = Math.max(1, Math.round((at - m.at) / DT)); this.step(); }
        }
        const f = clamp(1 - (m.at - at) / DT, 0, 1); for (let i = 0; i < PTS * 3; i++) m.out[i] = m.o[i] + (m.p[i] - m.o[i]) * f;
        return m.out;
    }
    /** Uno que llega cuando la imagen ya estaba empezada (repetición): cae solo hasta alcanzar a los demás. */
    join(m: Man, at: number) { this.men.push(m); const c = this.men[0]; if (m.e.tie >= 0 && c !== m) { this.pick(c, m); if (this.men.length === 2) c.met(m.e.hug + Math.PI); } if (c === m) return; if (m.e.tie >= 0) this.clear(c, m, 0.2); if (at > DT * 2) while (m.at < c.at - 1e-6) { m.at += DT; this.solve([m]); } else m.at = c.at; }
    /** Mete el hombro de adentro: la cabeza queda del lado de atrás del que corre, nunca adelante. */
    private pick(c: Man, d: Man) { const nx = c.p[0] - d.p[0], nz = c.p[2] - d.p[2], side = -nz * c.e.vx + nx * c.e.vz; d.arm = Math.abs(side) < 0.8 ? (d.id % 2 ? SR : SL) : side > 0 ? SR : SL; }
    private step() { let still = true; for (const m of this.men) { m.at += DT; if (m.at < 1.45 && (m.calm < 8 || m.at < 0.8)) still = false; } if (still) { for (const m of this.men) m.o.set(m.p); return; } this.solve(this.men); }
    /** Mientras el primero que llega no lo toca, el que la lleva sigue de pie: nadie se cae antes del golpe. */
    private wait() {
        const c = this.men[0]; if (c.e.mode !== 'cae' || c.at > 0.13 || c.hit < c.at - DT * 1.5) return; let near = 9;
        for (const d of this.men) if (d !== c && d.e.tie >= 0) { const w = WRAP[d.e.how] ?? WRAP[0], s = d.arm * 3, g = [0, 1, 2].map((a) => w.reduce((n, [i, k]) => n + c.p[i * 3 + a] * k, 0) - d.p[s + a]); near = Math.min(near, Math.hypot(g[0], g[1], g[2]) - (REACH[d.e.how] ?? 0.2) * d.e.size); }
        if (near < 9 && near > 0.06) c.hit = c.at;
    }
    /** Del tronco de `d` al de `c`: cuánto hay entre los dos ejes y para qué lado queda, en el piso. */
    private facing(c: Man, d: Man): [number, number, number] {
        const mid = (m: Man, i: number, a: number) => (m.p[i * 3 + a] + m.p[i * 3 + 3 + a]) / 2; let near = 9, x = 0, z = 0;
        for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) {
            const g = [0, 1, 2].map((a) => mix(mid(c, HR, a), mid(c, SR, a), j / 5) - mix(mid(d, HR, a), mid(d, SR, a), (i / 5) * 1.25)), l = Math.hypot(g[0], g[1], g[2]); if (l < near) { near = l; x = g[0]; z = g[2]; }
        }
        // Con los ejes cruzados el lado no sale de ahí: vale el de los cuerpos enteros.
        if (Math.hypot(x, z) < 0.08) { x = mid(c, HR, 0) - mid(d, HR, 0); z = mid(c, HR, 2) - mid(d, HR, 2); } const l = Math.hypot(x, z) || 1; return [near, x / l, z / l];
    }
    /** El golpe: cuando los troncos se tocan dejan de acercarse y siguen con la velocidad de los dos juntos, según el peso. Sin esto, a la carrera se atravesaban en dos cuadros. */
    private crash() {
        const c = this.men[0];
        for (const d of this.men) {
            if (d === c || d.e.tie < 0 || d.at > 0.3) continue; this.clear(c, d, 0.06); const [near, nx, nz] = this.facing(c, d); if (near > 0.75) continue;
            const pace = (m: Man) => { let v = 0; for (let i = 0; i < 6; i++) if (i !== HD) v += (m.p[i * 3] - m.o[i * 3]) * nx + (m.p[i * 3 + 2] - m.o[i * 3 + 2]) * nz; return v / 5; };
            const over = pace(d) - pace(c) - Math.max(0, near - 0.32 * d.e.size); if (over <= 0) continue;
            const w = c.e.mass / (c.e.mass + d.e.mass), kick = (m: Man, k: number) => { for (let i = 0; i < PTS; i++) { const u = i >= AR ? 0.4 : 1; m.o[i * 3] -= nx * k * u; m.o[i * 3 + 2] -= nz * k * u; } }; kick(d, -over * w); kick(c, over * (1 - w));
        }
    }
    /** Si quedó metido en el otro, sale entero para atrás, sin ganar velocidad. */
    private clear(c: Man, d: Man, most: number) {
        const [near, nx, nz] = this.facing(c, d), k = Math.min(most, 0.29 * d.e.size - near); if (k <= 0) return;
        for (let i = 0; i < PTS * 3; i += 3) { d.p[i] -= nx * k; d.p[i + 2] -= nz * k; d.o[i] -= nx * k; d.o[i + 2] -= nz * k; }
    }
    private solve(men: Man[]) {
        this.wait(); if (men === this.men) this.crash();
        for (const m of men) { m.fly(); m.present(); m.follow(this.men[0], this.left); this.hold(m); }
        // En el golpe se separan en cada vuelta: es cuando más rápido vienen.
        const hot = men.some((m) => m.e.tie >= 0 && m.at < 0.3);
        for (let k = 0; k < 7; k++) {
            for (const m of men) { if (k < 5) m.will(); m.joints(); if (m.e.tie >= 0) this.grab(m); }
            if (k === 3 || k === 6 || (hot && k !== 0)) for (let a = 0; a < men.length; a++) for (let b = a + 1; b < men.length; b++) this.apart(men[a], men[b]);
            for (const m of men) m.ground();
        }
        for (const m of men) m.grip();
    }
    /** El motor dice dónde está cada uno: el cuerpo lo sigue sin saltos. */
    private hold(m: Man) {
        if (m.led > 0.35) return; const p = m.p, dx = m.x - (p[0] + p[3]) / 2, dz = m.z - (p[2] + p[5]) / 2, d = Math.hypot(dx, dz), free = m.e.tie >= 0 ? 0.35 : 0.1; if (d <= free) return;
        const k = ((d - free) / d) * (m.at < 0.75 ? 0.07 : 0.02), o = m.o; for (let i = 0; i < PTS * 3; i += 3) { p[i] += dx * k; p[i + 2] += dz * k; o[i] += dx * k * 0.6; o[i + 2] += dz * k * 0.6; }
    }
    /** El hombro del que tacklea contra el cuerpo del otro mientras dura el abrazo. */
    private grab(d: Man) {
        const c = this.men[0]; if (c === d || d.at > 0.82 || d.led > 0.35) return; const w = WRAP[d.e.how] ?? WRAP[0], q = c.p, p = d.p, s = d.arm * 3; let x = 0, y = 0, z = 0; for (const [i, k] of w) { x += q[i * 3] * k; y += q[i * 3 + 1] * k; z += q[i * 3 + 2] * k; }
        const dx = x - p[s], dy = y - p[s + 1], dz = z - p[s + 2], l = Math.hypot(dx, dy, dz) || 1, R = (REACH[d.e.how] ?? 0.22) * d.e.size, over = l - R; if (over <= 0) return;
        const k = Math.min(over * mix(0.22, 0.42, ease(d.at / 0.1)), mix(mix(0.009, 0.026, ease((over - 0.18) / 0.3)), 0.045, ease((d.at - 0.08) / 0.12))) / l, mc = c.e.mass, md = d.e.mass, a = (k * 2 * mc) / (mc + md), b = (k * 2 * md) / (mc + md);
        p[s] += dx * a; p[s + 1] += dy * a; p[s + 2] += dz * a; const o = (SR + SL - d.arm) * 3; p[o] += dx * a * 0.5; p[o + 1] += dy * a * 0.7; p[o + 2] += dz * a * 0.5;
        for (const [i, u] of w) { q[i * 3] -= dx * b * u * 1.6; q[i * 3 + 1] -= Math.max(0, dy) * b * u * 0.6; q[i * 3 + 2] -= dz * b * u * 1.6; }
    }
    /** Dos cuerpos no ocupan el mismo lugar. */
    private apart(A: Man, B: Man) {
        const a = A.p, b = B.p; if (Math.abs(a[6] - b[6]) > 1.9 || Math.abs(a[8] - b[8]) > 1.9) return;
        const rise = mix(0.25, 1, ease((A.at - 0.25) / 0.35));
        for (const [i, i2, j, j2, r] of PIPES) for (const [k, k2, l, l2, q] of PIPES) {
            const R = (r + q) * 0.94;
            const px = (a[i * 3] + a[i2 * 3]) / 2, py = (a[i * 3 + 1] + a[i2 * 3 + 1]) / 2, pz = (a[i * 3 + 2] + a[i2 * 3 + 2]) / 2, ux = (a[j * 3] + a[j2 * 3]) / 2 - px, uy = (a[j * 3 + 1] + a[j2 * 3 + 1]) / 2 - py, uz = (a[j * 3 + 2] + a[j2 * 3 + 2]) / 2 - pz;
            const sx = (b[k * 3] + b[k2 * 3]) / 2, sy = (b[k * 3 + 1] + b[k2 * 3 + 1]) / 2, sz = (b[k * 3 + 2] + b[k2 * 3 + 2]) / 2, vx = (b[l * 3] + b[l2 * 3]) / 2 - sx, vy = (b[l * 3 + 1] + b[l2 * 3 + 1]) / 2 - sy, vz = (b[l * 3 + 2] + b[l2 * 3 + 2]) / 2 - sz;
            const wx = px - sx, wy = py - sy, wz = pz - sz, aa = ux * ux + uy * uy + uz * uz, ee = vx * vx + vy * vy + vz * vz, ff = vx * wx + vy * wy + vz * wz, cc = ux * wx + uy * wy + uz * wz; let s = 0, t = 0;
            if (aa < 1e-8) t = ee < 1e-8 ? 0 : clamp(ff / ee, 0, 1); else if (ee < 1e-8) s = clamp(-cc / aa, 0, 1); else { const bb = ux * vx + uy * vy + uz * vz, n = aa * ee - bb * bb; s = n > 1e-9 ? clamp((bb * ff - cc * ee) / n, 0, 1) : 0; t = (bb * s + ff) / ee; if (t < 0) { t = 0; s = clamp(-cc / aa, 0, 1); } else if (t > 1) { t = 1; s = clamp((bb - cc) / aa, 0, 1); } }
            let nx = px + ux * s - sx - vx * t, ny = py + uy * s - sy - vy * t, nz = pz + uz * s - sz - vz * t; const d = Math.hypot(nx, ny, nz); if (d >= R) continue;
            if (d < 1e-5) { nx = 0; ny = 1; nz = 0; } else { nx /= d; ny /= d; nz /= d; } ny *= rise; // de pie se empujan para el costado, no se levantan
            const push = Math.min(0.06, (R - d) * 0.8), wa = B.e.mass / (A.e.mass + B.e.mass), g = push * wa, h = push * (1 - wa), s0 = 1 - s, t0 = 1 - t, one = (m: Man, e: number, e2: number, k: number) => { if (e === e2) m.add(e, nx * k, ny * k, nz * k); else { m.add(e, nx * k, ny * k, nz * k); m.add(e2, nx * k, ny * k, nz * k); } };
            one(A, i, i2, g * s0); if (j !== i) one(A, j, j2, g * s); one(B, k, k2, -h * t0); if (l !== k) one(B, l, l2, -h * t);
        }
    }
}
/** Cuándo la suelta el que cayó, en segundos desde el golpe, y cuánto tarda en apoyarla. */
export const LET = 0.6, LAY = 0.2;
/** Hasta cuándo la tiene abrazada el que apoya el try. */
export const POSADA = 0.85;
/** La pelota que el que cayó apoya en el pasto: va de su brazo a donde queda para el ruck. Fuera de ese ratito no dice nada. */
export class Laid {
    private i = -1; private at = 0; private x = 0; private y = 0; private z = 0;
    /** La tiene todavía en el brazo: `m` es la pelota dibujada. */
    hold(i: number, at: number, m: ArrayLike<number>) { this.i = i; this.at = at; this.x = m[12]; this.y = m[13]; this.z = m[14]; }
    spot(who: { i: number; at: number } | undefined, to: { x: number; z: number }, floor: number): [number, number, number] | null {
        if (!who || who.i !== this.i || who.at < this.at || who.at - this.at > LAY + 0.1 || Math.hypot(to.x - this.x, to.z - this.z) > 2.6) return null;
        const t = clamp((who.at - this.at) / LAY, 0, 1), k = ease(t); return t >= 1 ? null : [mix(this.x, to.x, k), mix(this.y, floor, t * t), mix(this.z, to.z, k)];
    }
}
/** De qué parte del otro se agarra, según `how`. */
const WRAP: [number, number][][] = [[[HR, 0.27], [HL, 0.27], [KR, 0.23], [KL, 0.23]], [[HR, 0.35], [HL, 0.35], [SP, 0.3]], [[HR, 0.45], [HL, 0.45], [SP, 0.1]], [[KR, 0.15], [KL, 0.15], [AR, 0.35], [AL, 0.35]], [[SP, 0.6], [SR, 0.2], [SL, 0.2]]];
/** Dónde está, en la cancha, lo que abraza `d`. */
export function target(h: Heap, d: Man, o: number[]) { const w = WRAP[d.e.how] ?? WRAP[0], q = h.men[0].out; o[0] = o[1] = o[2] = 0; for (const [i, k] of w) for (let a = 0; a < 3; a++) o[a] += q[i * 3 + a] * k; return o; }
