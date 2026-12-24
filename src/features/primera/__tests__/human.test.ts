import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { batches, type Dress, type View } from '../render/figure.ts';
import { Crew, HBALL, HBONES, HROW, HSTRIDE, humanFiles, parseHuman } from '../render/human.ts';

const file = (u: string) => new URL(`../../../../public${u}`, import.meta.url);
const read = (u: string) => { const b = readFileSync(file(u)); return parseHuman(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); };
const dress = { a: [1, 1, 1], b: [0, 0, 0], shorts: [0, 0, 0], sock: [0, 0, 0], mat: 0, collar: [0, 0, 0], cuff: [0, 0, 0], side: null, c: [0, 0, 0], d: [0, 0, 0] } as unknown as Dress;
const view = (o: Partial<View>): View => ({ i: 9, team: 0, slot: 9, x: 3, z: -4, dir: 0.7, vx: 0, vz: 0, anim: 'move', at: 0, phase: 0, lift: 0, side: 1, fue: 0.6, out: 0, look: { skin: '#c68b5f', hair: '#222222', style: 0 }, gk: false, ...o }) as View;

test('están todos los cuerpos y sus índices apuntan a vértices que existen', () => {
    for (const sex of ['m', 'f'] as const) {
        const f = humanFiles(sex, 2); assert.equal(f.bodies.length, 3); assert.ok(existsSync(file(f.skin)) && existsSync(file(humanFiles(sex, 0).skin)));
        for (const u of f.bodies) { const { meta, mesh } = read(u); assert.equal(meta.bones.length, HBONES); assert.equal(mesh.v.length, meta.n * HSTRIDE); assert.ok(mesh.i.every((i) => i < meta.n)); }
    }
});

test('la mano que lleva la pelota no la atraviesa', () => {
    const { meta, mesh } = read(humanFiles('m', 2).bodies[2]), d = new DataView(mesh.v.buffer, mesh.v.byteOffset, mesh.v.length);
    // Los vértices de la mano derecha en su variante "pelota" (pieza 10) que cuelgan del hueso de la mano.
    const hand: { p: number[]; j: number[]; w: number[] }[] = [];
    for (let k = 0; k < meta.n; k++) { const o = k * HSTRIDE; if ((mesh.v[o + 27] & 15) === 10) hand.push({ p: [0, 2, 4].map((q) => (d.getInt16(o + q, true) / 32767) * 1.25), j: [...mesh.v.subarray(o + 16, o + 20)], w: [...mesh.v.subarray(o + 20, o + 24)] }); }
    assert.ok(hand.length > 100);
    for (const sp of [0, 2, 4, 6, 8]) for (const phase of [0, 1.6, 3.1, 4.7]) {
        const c = new Crew(meta); c.begin(0); c.add(batches(), view({ vx: sp, phase }), 'rugby', dress, true, false, null);
        const M = c.held!; assert.ok(M);
        let min = Infinity;
        for (const v of hand) {
            const q = [0, 0, 0];
            v.j.forEach((b, n) => { for (let r = 0; r < 3; r++) { const o = (b * 3 + r) * 4; q[r] += (v.w[n] / 255) * (c.data[o] * v.p[0] + c.data[o + 1] * v.p[1] + c.data[o + 2] * v.p[2] + c.data[o + 3]); } });
            const e = q.map((x, r) => x - M[12 + r]), loc = [0, 1, 2].map((a) => e[0] * M[a * 4] + e[1] * M[a * 4 + 1] + e[2] * M[a * 4 + 2]);
            min = Math.min(min, Math.hypot(loc[0] / HBALL[0], loc[1] / HBALL[1], loc[2] / HBALL[1]));
        }
        // 1 es el cuero justo. Se tolera menos de 2 mm por el redondeo del archivo y la altura del jugador.
        assert.ok(min > 0.98 && min < 1.1, `a ${sp} m/s la mano queda en ${min.toFixed(3)}`);
    }
});

test('toda pose da números finitos', () => {
    const { meta } = read(humanFiles('f', 0).bodies[0]);
    for (const anim of ['move', 'pass', 'kick', 'dive', 'save', 'fall', 'bind', 'jump', 'grab', 'joy', 'sad', 'swing', 'trap', 'ready'] as View['anim'][]) for (const at of [0, 0.1, 0.4, 1]) {
        const c = new Crew(meta); c.begin(1); c.add(batches(), view({ anim, at, vx: 3 }), 'hockey', dress, false, true, null);
        assert.equal(c.n, 1); assert.ok(c.data.subarray(0, HROW * 4).every(Number.isFinite), `${anim} ${at}`);
    }
});

/** Dónde quedó una articulación en la cancha. */
const joint = (c: Crew, meta: ReturnType<typeof read>['meta'], j: number) => { const r = meta.bones[j], o = j * 12; return [0, 1, 2].map((a) => c.data[o + a * 4] * r[0] + c.data[o + a * 4 + 1] * r[1] + c.data[o + a * 4 + 2] * r[2] + c.data[o + a * 4 + 3]); };
const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const HAND = 9, TOE = 17, still = { x: 0, z: 0, dir: 0 };

test('corriendo, el pie apoyado no patina', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]);
    for (const [sport, holder] of [['rugby', false], ['hockey', true]] as const) for (const sp of [1.5, 4, 6, 7.5]) {
        const c = new Crew(meta), out = batches(), dt = 1 / 60, ys: number[] = [], xs: number[] = [], turns = (sp * Math.PI * 2) / Math.min(4.2, Math.max(1.5, 1.3 + sp * 0.42));
        for (let k = 0; k < 240; k++) { c.begin(k * dt); c.add(out, view({ ...still, x: sp * k * dt, vx: sp, at: k * dt, phase: turns * k * dt }), sport, dress, holder, false, null); const t = joint(c, meta, TOE); xs.push(t[0]); ys.push(t[1]); }
        const floor = Math.min(...ys); let slide = 0, n = 0;
        for (let k = 1; k < 240; k++) if (ys[k] < floor + 0.02 && ys[k - 1] < floor + 0.02) { slide += (xs[k] - xs[k - 1]) / dt; n++; }
        assert.ok(n > 10 && Math.abs(slide / n) < sp * 0.15, `${sport} a ${sp} m/s patina ${(slide / n).toFixed(2)} m/s`);
    }
});

test('de una pose a otra no hay saltos, y una repetición empieza limpia', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches();
    for (const from of ['bind', 'dive', 'fall', 'jump'] as View['anim'][]) {
        const c = new Crew(meta); let was: number[] | null = null, jump = 0, time = 0;
        for (const [anim, start, steps] of [[from, 1, 20], ['move', 0, 30]] as [View['anim'], number, number][]) for (let k = 0; k < steps; k++) {
            c.begin(time += 1 / 60); c.add(out, view({ ...still, anim, at: start + k / 60 }), 'rugby', dress, false, false, null);
            const h = joint(c, meta, HAND); if (was) jump = Math.max(jump, far(h, was)); was = h;
        }
        assert.ok(jump < 0.3, `${from}: la mano salta ${jump.toFixed(2)} m`);
        // El tiempo vuelve atrás: tiene que dibujar lo mismo que uno recién creado.
        const v = view({ ...still, anim: from, at: 0.5 }), n = new Crew(meta); c.begin(0); c.add(out, v, 'rugby', dress, false, false, null); n.begin(0); n.add(out, v, 'rugby', dress, false, false, null);
        assert.ok(far(joint(c, meta, HAND), joint(n, meta, HAND)) < 1e-4, from);
    }
});

test('el pase termina con las manos hacia donde salió la pelota', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches();
    // Mirando a cada lado de la cancha, y girando mientras la suelta.
    for (const dir of [0, Math.PI, 0.6]) for (const to of [1.2, -1.2, 1.7, -1.7]) for (const spin of [0, 1.5]) {
        const c = new Crew(meta), a = dir + to; let chest = [0, 0, 0], hands = [0, 0, 0];
        for (let k = 0; k <= 16; k++) { c.begin(1 + k / 60, { x: Math.cos(a) * k * 0.25, y: 1.2, z: Math.sin(a) * k * 0.25, vx: Math.cos(a) * 15, vy: 0, vz: Math.sin(a) * 15, holder: -1 }); c.add(out, view({ ...still, dir: dir + (spin * k) / 60, anim: 'pass', at: k / 60, side: Math.sign(to), vx: 3 }), 'rugby', dress, false, false, null); }
        chest = joint(c, meta, 3); const r = joint(c, meta, HAND), l = joint(c, meta, HAND + 4); hands = [(r[0] + l[0]) / 2, 0, (r[2] + l[2]) / 2];
        const off = Math.atan2(hands[2] - chest[2], hands[0] - chest[0]) - a, d = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
        assert.ok(d < 0.45, `mirando a ${dir.toFixed(1)} y pasando a ${to}: ${(d * 57.3).toFixed(0)} grados`);
    }
});

test('el medio scrum se agacha a buscar la pelota del ruck', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches(), low = (num: number, y: number) => {
        const c = new Crew(meta);
        for (let k = 0; k < 40; k++) { c.begin(k / 60, { x: 0.9, y, z: 0.3, vx: 0, vy: 0, vz: 0, holder: -1 }); c.add(out, view({ ...still, slot: num, num, at: k / 60 }), 'rugby', dress, false, false, null); }
        return joint(c, meta, HAND)[1];
    };
    assert.ok(low(8, 0.2) < 0.62, `la mano queda a ${low(8, 0.2).toFixed(2)} m`); assert.ok(low(12, 0.2) > 0.7); assert.ok(low(8, 1.2) > 0.7);
});

test('se levanta apoyando los pies, sin quedar sentado en el aire', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches();
    for (const [anim, how, from, to] of [['fall', 3, 1.3, 1.6], ['fall', 0, 1.3, 1.6], ['dive', 0, 0.85, 1.05]] as [View['anim'], number, number, number][]) {
        const c = new Crew(meta);
        for (let k = 0; k < to * 60; k++) {
            c.begin(k / 60); c.add(out, view({ ...still, anim, how, at: k / 60, tie: -1 }), 'rugby', dress, false, false, null);
            const sole = Math.min(joint(c, meta, TOE)[1], joint(c, meta, TOE + 4)[1], joint(c, meta, TOE - 1)[1], joint(c, meta, TOE + 3)[1]);
            if (k / 60 >= from) assert.ok(sole < 0.16 && sole > -0.05, `${anim} ${how} a los ${(k / 60).toFixed(2)} s: el pie a ${sole.toFixed(2)} m`);
        }
    }
});

test('corriendo, el brazo va al revés que la pierna del mismo lado', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches();
    for (const sp of [3, 5.5, 8.4]) {
        const c = new Crew(meta); let sum = 0; const turns = (sp * Math.PI * 2) / Math.min(4.2, Math.max(1.5, 1.3 + sp * 0.42));
        for (let k = 0; k < 180; k++) { c.begin(k / 60); const x = (sp * k) / 60; c.add(out, view({ ...still, x, vx: sp, at: k / 60, phase: (turns * k) / 60 }), 'rugby', dress, false, false, null); if (k > 40) sum += (joint(c, meta, HAND)[0] - joint(c, meta, HAND + 4)[0]) * (joint(c, meta, TOE)[0] - joint(c, meta, TOE + 4)[0]); }
        assert.ok(sum < 0, `a ${sp} m/s`);
    }
});

test('el que va a recibir levanta las manos antes de que llegue la pelota', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches(), reach = (ball: boolean) => {
        const c = new Crew(meta);
        for (let k = 0; k < 24; k++) { c.begin(k / 60, ball ? { x: 0.5, y: 1.2, z: -6 + (k / 60) * 12, vx: 0, vy: 0, vz: 12, holder: -1 } : null); c.add(out, view({ ...still, at: k / 60 }), 'rugby', dress, false, false, null); }
        return far(joint(c, meta, HAND), [0.3, 1.2, -0.4]);
    };
    assert.ok(reach(true) < reach(false) - 0.2);
});
