import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { batches, type Dress, type View } from '../render/figure.ts';
import { alcanza, demora } from '../render/gesto.ts';
import { CARNE, Crew, HBALL, HBONES, HROW, HSTRIDE, humanFiles, parseHuman, trunks } from '../render/human.ts';
import { APOYA, UP } from '../match/core.ts';
import { GOLPE } from '../render/patada.ts';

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
    for (const anim of ['move', 'pass', 'kick', 'dive', 'save', 'fall', 'bind', 'jump', 'grab', 'joy', 'sad', 'swing', 'trap', 'ready', 'amague', 'fend'] as View['anim'][]) for (const at of [0, 0.1, 0.4, 1]) {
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
    // Cae, queda un rato en el piso y se levanta (`up`): los botines nunca bajo el pasto, y al final está parado de verdad.
    for (const [anim, how] of [['fall', 3], ['fall', 0], ['dive', 0]] as [View['anim'], number][]) {
        const c = new Crew(meta), rise = UP[anim as 'fall' | 'dive']; let hip = 0;
        for (let k = 0; k <= (1.1 + rise) * 60; k++) {
            const t = k / 60, up = t > 1.1; c.begin(t); c.add(out, view({ ...still, x: 5 * 0.33 * (1 - Math.exp(-t / 0.33)), vx: up ? 0 : 5 * Math.exp(-t / 0.33), anim: up ? 'up' : anim, how, at: up ? t - 1.1 : t, tie: -1 }), 'rugby', dress, false, false, null);
            const sole = Math.min(joint(c, meta, TOE)[1], joint(c, meta, TOE + 4)[1], joint(c, meta, TOE - 1)[1], joint(c, meta, TOE + 3)[1]); hip = joint(c, meta, 0)[1];
            if (t > 0.7) assert.ok(sole > -0.05 && (sole < 0.12 || t < 1.1 + rise * 0.6), `${anim} ${how} a los ${t.toFixed(2)} s: el pie a ${sole.toFixed(2)} m`);
            if (t > 0.8 && t < 1.05) assert.ok(hip < 0.42, `${anim} ${how}: en el piso, la cadera a ${hip.toFixed(2)} m`);
        }
        assert.ok(hip > 0.82, `${anim} ${how}: terminó con la cadera a ${hip.toFixed(2)} m`);
    }
});
test('en un tackle los cuerpos no se meten, los brazos abrazan y nadie queda bajo el pasto', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches();
    // De frente, de costado y de atrás; el que tacklea llega a 5 m/s y el otro corre a 6 para la derecha.
    for (const [a, how] of [[0, 1], [Math.PI / 2, 0], [Math.PI, 2], [Math.PI, 3]]) {
        const c = new Crew(meta), dx = Math.cos(a), dz = Math.sin(a); let hold = 9, deep = 0, low = 9;
        for (let k = -20; k <= 66; k++) {
            const t = k / 60, hit = k >= 0, run = hit ? 0.9 * (1 - 0.94 ** k) : t * 6, back = hit ? 0 : -t * 5; c.begin(t + 5, { x: run, y: 1, z: 0, vx: 0, vy: 0, vz: 0, holder: 0 }); const row = c.n;
            c.add(out, view({ ...still, i: 0, x: run, vx: 6 * 0.94 ** Math.max(0, k), anim: hit ? 'fall' : 'move', at: Math.max(0, t), how, tie: -1, phase: t * 9 }), 'rugby', dress, k < 30, false, null);
            c.add(out, view({ ...still, i: 1, team: 1, x: run + dx * (0.75 + back), z: dz * (0.75 + back), vx: -dx * 5 * 0.94 ** Math.max(0, k), vz: -dz * 5 * 0.94 ** Math.max(0, k), dir: a + Math.PI, hug: a + Math.PI, anim: hit ? 'dive' : 'move', at: Math.max(0, t), how, tie: hit ? 0 : -1, phase: t * 9 + 1 }), 'rugby', dress, false, false, null);
            const at = (r: number, j: number) => { const o0 = r * HROW * 4 + j * 12, b = meta.bones[j], d = c.data; return [0, 1, 2].map((q) => d[o0 + q * 4] * b[0] + d[o0 + q * 4 + 1] * b[1] + d[o0 + q * 4 + 2] * b[2] + d[o0 + q * 4 + 3]); };
            for (const r of [row, row + 1]) for (const j of [0, 3, 5, 14, 15, 18, 19]) if (hit) low = Math.min(low, at(r, j)[1]);
            if (t > 0.2 && t < 0.6) { const h = Math.min(...[9, 13].map((w) => Math.min(...[0, 1, 3, 14, 15, 16, 18, 19, 20].map((j) => far(at(row + 1, w), at(row, j)))))); hold = Math.min(hold, h); }
            if (t > 0.5) deep = Math.max(deep, 0.2 - Math.min(far(at(row, 3), at(row + 1, 3)), far(at(row, 0), at(row + 1, 0)), far(at(row, 5), at(row + 1, 5))));
        }
        assert.ok(low > -0.02, `${how}: un hueso a ${low.toFixed(2)} m`); assert.ok(hold < 0.3, `${how}: las manos a ${hold.toFixed(2)} m`); assert.ok(deep < 0.05, `${how}: se meten ${(deep * 100).toFixed(0)} cm`);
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

test('en el pase la pelota se carga con las dos manos y el antebrazo no cruza por adentro del pecho', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches();
    for (const to of [1.2, -1.2, 1.7, -1.7]) {
        const c = new Crew(meta), s = Math.sign(to), far = s > 0 ? HAND + 4 : HAND; let load = 0;
        for (let k = 0; k < 20; k++) { c.begin(k / 60, { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, holder: 9 }); c.add(out, view({ ...still, dir: 0, side: s, at: k / 60, vx: 3 }), 'rugby', dress, true, false, null); }
        for (let k = 0; k <= 20; k++) {
            c.begin(0.34 + k / 60, { x: Math.cos(to) * k * 0.25, y: 1.2, z: Math.sin(to) * k * 0.25, vx: Math.cos(to) * 15, vy: 0, vz: Math.sin(to) * 15, holder: -1, from: 9, fly: 0.5 }); c.add(out, view({ ...still, dir: 0, side: s, anim: 'pass', at: k / 60, vx: 3 }), 'rugby', dress, false, false, null);
            // Mientras carga, la pelota está dibujada en las manos y del lado contrario al pase.
            if (k / 60 < demora(0.5)) { assert.ok(c.held, `cuadro ${k}`); load = Math.min(load, (c.held[14] - joint(c, meta, 3)[2]) * s); }
            if (k < 12) continue;
            assert.equal(c.held, null);
            const chest = joint(c, meta, 3), elbow = joint(c, meta, far - 1), hand = joint(c, meta, far);
            for (const u of [0, 0.25, 0.5]) assert.ok(Math.hypot(elbow[0] + (hand[0] - elbow[0]) * u - chest[0], elbow[2] + (hand[2] - elbow[2]) * u - chest[2]) > 0.17, `pasando a ${to}, cuadro ${k}`);
        }
        assert.ok(load < -0.08, `la carga llega a ${load.toFixed(2)} m`);
    }
});

test('la pelota dibujada alcanza a la de verdad antes de que termine el pase', () => { for (const fly of [0.2, 0.3, 0.5, 1, 1.6]) assert.ok(demora(fly) + alcanza(fly) < fly); });

test('el que apoya el try cae con la pelota abrazada, el otro brazo adelante y resbala de panza', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches(), c = new Crew(meta); let x = 0, sp = 7;
    for (let k = -20; k <= 48; k++) {
        const hit = k >= 0; if (hit) sp *= k < 24 ? 0.965 : 0.9; x += sp / 60; c.begin(5 + k / 60, { x: x + 0.5, y: 0.2, z: 0.24, vx: 0, vy: 0, vz: 0, holder: hit ? -1 : 9 });
        c.add(out, view({ ...still, x, vx: sp, anim: hit ? 'dive' : 'move', at: Math.max(0, k / 60), how: hit ? APOYA : 0, tie: -1, phase: k * 0.15 }), 'rugby', dress, true, false, null);
        assert.ok(c.held, 'la tiene'); const M = c.held!, chest = joint(c, meta, 3), hip = joint(c, meta, 0), left = joint(c, meta, HAND + 4);
        assert.ok(far([M[12], M[13], M[14]], chest) < 0.5, `la pelota a ${far([M[12], M[13], M[14]], chest).toFixed(2)} m del pecho`);
        if (k > 32) { assert.ok(hip[1] < 0.35, `cadera a ${hip[1].toFixed(2)}`); assert.ok(left[0] > chest[0] + 0.15 && left[1] < 0.25, 'la mano libre va adelante, en el pasto'); assert.ok(chest[0] > hip[0] + 0.2 && Math.max(joint(c, meta, TOE - 1)[1], joint(c, meta, TOE + 3)[1]) > 0.35, 'estirado, con un pie arriba'); }
    }
});
test('la patada carga atrás, le pega adelante y sigue para arriba, con la otra pierna en el piso', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches(), c = new Crew(meta), toe: number[][] = [], foot: number[][] = [], hip: number[][] = [];
    for (let k = -10; k <= 30; k++) {
        const hit = k >= 0; c.begin(5 + k / 60, { x: 0.6 + Math.max(0, k) * 0.3, y: 1, z: 0, vx: hit ? 18 : 0, vy: hit ? 9 : 0, vz: 0, holder: hit ? -1 : 9 });
        c.add(out, view({ ...still, anim: hit ? 'kick' : 'move', at: Math.max(0, k / 60), phase: 0 }), 'rugby', dress, !hit, false, null); if (hit) { toe.push(joint(c, meta, TOE)); foot.push(joint(c, meta, TOE + 4)); hip.push(joint(c, meta, 0)); }
    }
    const g = Math.round(GOLPE * 60), dx = toe.map((q, k) => q[0] - hip[k][0]); assert.ok(Math.min(...dx.slice(0, g)) < -0.2, `carga ${Math.min(...dx.slice(0, g)).toFixed(2)}`); assert.ok(dx[g] > 0.3, `golpe ${dx[g].toFixed(2)}`); assert.ok(Math.max(...toe.slice(g).map((q) => q[1])) > 0.6, 'sigue de largo');
    for (let k = g; k < g + 8; k++) assert.ok(foot[k][1] < 0.16, `el de apoyo a ${foot[k][1].toFixed(2)}`);
});
test('en el ruck, los que se encuentran bajan y se apoyan; el que no tiene a nadie apoya las manos en los muslos', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches(), c = new Crew(meta), rows: number[] = [];
    for (let k = 0; k <= 90; k++) {
        c.begin(5 + k / 60, { x: 0.4, y: 0.15, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 }); rows.length = 0;
        for (const q of [{ i: 0, x: 0, dir: 0 }, { i: 1, team: 1 as const, x: 1.7, dir: Math.PI }, { i: 2, x: 8, z: 6, dir: 0 }]) { rows.push(c.n); c.add(out, view({ ...still, ...q, slot: 4, anim: 'bind', at: k / 60 }), 'rugby', dress, false, false, null); }
    }
    const at = (r: number, j: number) => { const o0 = rows[r] * HROW * 4 + j * 12, b = meta.bones[j], d = c.data; return [0, 1, 2].map((q) => d[o0 + q * 4] * b[0] + d[o0 + q * 4 + 1] * b[1] + d[o0 + q * 4 + 2] * b[2] + d[o0 + q * 4 + 3]); };
    const gap = far(at(0, 3), at(1, 3)); assert.ok(gap < 0.8 && gap > 0.3, `los pechos a ${gap.toFixed(2)} m`);
    assert.ok(at(0, 3)[1] < at(2, 3)[1] - 0.05, 'el trabado va más bajo');
    for (const h of [0, 1]) { const hip = at(2, 14 + h * 4), knee = at(2, 15 + h * 4), d = far(at(2, HAND + h * 4), hip.map((q, k) => q + (knee[k] - q) * 0.72)); assert.ok(d < 0.2, `la mano a ${d.toFixed(2)} m del muslo`); }
});
test('en el hand-off la mano libre llega al rival y no queda en el aire cuando ya pasó', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]), out = batches(), c = new Crew(meta); let touch = 9, late = 0;
    for (let k = -6; k <= 26; k++) {
        const x = k * 0.09; c.begin(5 + k / 60, { x, y: 1, z: 0.2, vx: 5.4, vy: 0, vz: 0, holder: 0 }); const a = c.n;
        c.add(out, view({ ...still, i: 0, x, vx: 5.4, anim: k < 0 ? 'move' : 'fend', at: Math.max(0, k / 60), side: 0, phase: k * 0.15 }), 'rugby', dress, true, false, null); const b = c.n;
        c.add(out, view({ ...still, i: 1, team: 1, x: 1.2, z: -0.45, dir: Math.PI, phase: 1 }), 'rugby', dress, false, false, null);
        const at = (r: number, j: number) => { const o0 = r * HROW * 4 + j * 12, w = meta.bones[j], d = c.data; return [0, 1, 2].map((q) => d[o0 + q * 4] * w[0] + d[o0 + q * 4 + 1] * w[1] + d[o0 + q * 4 + 2] * w[2] + d[o0 + q * 4 + 3]); };
        const hand = at(a, HAND + 4); if (k > 0) touch = Math.min(touch, far(hand, at(b, 3))); if (k === 26) late = hand[0] - at(a, 3)[0];
    }
    assert.ok(touch < 0.32, `la mano a ${touch.toFixed(2)} m del pecho`); assert.ok(late < 0.55, `el brazo quedó ${late.toFixed(2)} m adelante`);
});

test('cada puesto tiene su físico: el pilar es más ancho que el wing, y el esqueleto es el mismo', () => {
    for (const sex of ['m', 'f'] as const) {
        const { meta, mesh } = read(humanFiles(sex, 0).bodies[0]), d = new DataView(mesh.v.buffer, mesh.v.byteOffset, mesh.v.length), c = new Crew(meta), out = batches(); c.begin(0);
        const deep = (slot: number, sport: 'rugby' | 'hockey') => {
            const row = c.n; c.add(out, view({ i: slot, slot, x: slot * 3 }), sport, dress, false, false, null); const k = c.data[row * HROW * 4 + (HBONES * 3 + 14) * 4]; let lo = 9, hi = -9;
            for (let v = 0; v < meta.n; v++) { const o = v * HSTRIDE; if (mesh.v[o + 16] !== 3 || mesh.v[o + 20] < 200) continue; const x = (d.getInt16(o, true) / 32767) * 1.25 + (d.getInt8(o + 6) / 127) * CARNE * k; lo = Math.min(lo, x); hi = Math.max(hi, x); }
            return hi - lo;
        };
        const prop = deep(0, 'rugby'), wing = deep(13, 'rugby'); assert.ok(prop > wing * 1.05, `${sex}: pilar ${prop.toFixed(3)}, wing ${wing.toFixed(3)}`); assert.ok(deep(9, 'hockey') < prop, 'el de hockey no es un pilar');
    }
});

test('en un tackle a la carrera los cuerpos llegan a tocarse y no se atraviesan', () => {
    const { meta } = read(humanFiles('m', 0).bodies[0]);
    // De frente, de costado y de atrás: velocidad del que tacklea (x, z) y a qué distancia lo cobra el motor.
    for (const [how, vx, vz, gap] of [[1, -5, 0, 1.12], [0, 0, 5.5, 1.15], [2, 8, 0, 1.15]] as const) {
        const c = new Crew(meta), out = batches(), run = 6, dir = Math.atan2(vz, vx), ux = Math.cos(dir), uz = Math.sin(dir); let least = 9, hit = 9;
        for (let k = -40; k <= 30; k++) {
            const t = k / 60, at = Math.max(0, t), x = run * Math.min(0, t) + 2.5 * (at - at * at * 0.4), tx = Math.min(0, t) * vx - ux * gap, tz = Math.min(0, t) * vz - uz * gap; c.begin(5 + t, { x, y: 1, z: 0, vx: run, vy: 0, vz: 0, holder: 0 });
            c.add(out, view({ ...still, i: 0, slot: 11, x, vx: k < 0 ? run : 2, dir: 0, anim: k < 0 ? 'move' : 'fall', at, how, phase: t * 12 }), 'rugby', dress, true, false, null);
            c.add(out, view({ ...still, i: 1, slot: 6, team: 1, x: tx + (k < 0 ? 0 : x), z: tz, vx: k < 0 ? vx : 2, vz: k < 0 ? vz : 0, dir, anim: k < 0 ? 'move' : 'dive', at, how, tie: k < 0 ? -1 : 0, hug: dir, phase: t * 12 }), 'rugby', dress, false, false, null);
            const memo = (c as unknown as { memo: Map<number, { spot: Float32Array }> }).memo, d = trunks(memo.get(1)!.spot, memo.get(0)!.spot); if (k > -12) least = Math.min(least, d); if (k >= 0 && k <= 8) hit = Math.min(hit, d);
        }
        assert.ok(least > 0.19, `tackle ${how}: los troncos quedaron a ${least.toFixed(2)} m`); assert.ok(hit < 0.62, `tackle ${how}: al golpe estaban a ${hit.toFixed(2)} m`);
    }
});
