import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Laid, LAY, LET } from '../render/caida.ts';

test('el que cayó apoya la pelota en el pasto: va del brazo a su lugar sin saltar', () => {
    const l = new Laid(), held = new Float32Array(16), to = { x: 11.2, z: 4.6 }; held[12] = 10; held[13] = 0.5; held[14] = 4;
    l.hold(7, LET - 1 / 60, held); let last: number[] = [10, 0.5, 4], far = 0, steps = 0;
    for (let at = LET; at < LET + LAY + 0.1; at += 1 / 60) {
        const p = l.spot({ i: 7, at }, to, 0.11) ?? [to.x, 0.11, to.z]; far = Math.max(far, Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2])); assert.ok(p[1] >= 0.109 && p[1] <= 0.5); last = p; steps++;
    }
    assert.ok(steps > 10 && far < 0.25, `salta ${far.toFixed(2)} m en un cuadro`); assert.ok(Math.hypot(last[0] - to.x, last[2] - to.z) < 1e-6);
});

test('la pelota que soltó otro, o que quedó lejos, se dibuja donde está', () => {
    const l = new Laid(), held = new Float32Array(16); held[12] = 10; held[13] = 0.5; held[14] = 4; l.hold(7, 0.59, held);
    assert.equal(l.spot({ i: 8, at: 0.65 }, { x: 10.5, z: 4 }, 0.11), null); assert.equal(l.spot(undefined, { x: 10.5, z: 4 }, 0.11), null);
    assert.equal(l.spot({ i: 7, at: 0.65 }, { x: 20, z: 4 }, 0.11), null); assert.equal(l.spot({ i: 7, at: 0.3 }, { x: 10.5, z: 4 }, 0.11), null);
});
