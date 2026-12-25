import test from 'node:test';
import assert from 'node:assert/strict';
import { clothGrain, GRAIN, turfGrain } from '../render/materia.ts';
import { Wear } from '../render/tela.ts';
import type { Frame } from '../render/scene.ts';

const view = (o: object) => ({ i: 0, team: 0, slot: 4, name: 'A. Uno', x: 0, z: 0, dir: 0, vx: 0, vz: 0, anim: 'move', at: 0, ...o });
const frame = (...v: object[]) => ({ views: v.map(view), ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 } }) as unknown as Frame;
const read = (w: Wear, v: object, rugby = true) => { const d = new Float32Array(60); w.put(d, 0, view(v) as Frame['views'][number], rugby); return { dirt: d[39], sweat: d[43], tape: d[47], rest: d.filter((q, i) => q && i !== 39 && i !== 43 && i !== 47).length }; };

test('el pasto y la tela salen siempre iguales, completos y sin costura en los bordes', () => {
    for (const make of [turfGrain, clothGrain]) {
        const d = make(); assert.equal(d.length, GRAIN * GRAIN * 4); assert.equal(make(), d);
        for (let c = 0; c < 4; c++) {
            let sum = 0, edge = 0, inside = 0; for (let i = c; i < d.length; i += 4) sum += d[i];
            assert.ok(Math.abs(sum / (GRAIN * GRAIN) - 128) < 8, `promedio ${sum / (GRAIN * GRAIN)}`);
            for (let y = 0; y < GRAIN; y++) { edge += Math.abs(d[(y * GRAIN + GRAIN - 1) * 4 + c] - d[y * GRAIN * 4 + c]); inside += Math.abs(d[(y * GRAIN + 101) * 4 + c] - d[(y * GRAIN + 100) * 4 + c]); }
            assert.ok(edge < inside * 2.2 + GRAIN * 2, `costura ${edge} contra ${inside}`);
        }
    }
});

test('el que se cae termina más sucio, y todo queda entre cero y uno', () => {
    const w = new Wear(); for (let t = 0; t < 360; t += 0.1) w.feed(frame({ i: 0, vx: 3 }, { i: 1, name: 'B. Dos', vx: 3, anim: t % 30 < 1.5 ? 'fall' : 'move' }), 0.1, 0);
    const a = read(w, { i: 0 }), b = read(w, { i: 1 }); assert.ok(b.dirt > a.dirt + 0.3 && a.dirt > 0.1); assert.ok(a.sweat > 0.6 && a.sweat <= 1 && b.dirt <= 1); assert.equal(a.rest, 0);
});

test('el que entra del banco entra limpio, y en una repetición no se ensucia nadie', () => {
    const w = new Wear(); w.feed(frame({ anim: 'fall' }), 4, 1); assert.ok(read(w, {}).dirt > 0.1); w.feed(frame({ name: 'C. Tres' }), 0.01, 1); assert.ok(read(w, {}).dirt < 0.01); const was = read(w, {}); w.feed(frame({ name: 'C. Tres', anim: 'fall' }), 0, 1); assert.deepEqual(read(w, {}), was);
});

test('las vendas de la pierna son del rugby', () => { const w = new Wear(); assert.ok(read(w, { slot: 4 }).tape & 4); assert.equal(read(w, { slot: 4 }, false).tape & 12, 0); });
