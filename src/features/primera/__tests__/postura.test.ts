import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AL, AR, HD, HL, HR, KL, KR, PTS, SL, SR, faller, holder, points, stance, type Frame } from '../render/postura.ts';

const F: Frame = { hip: 0.1, spine: 0.24, chest: 0.27, wide: 0.19, neck: 0.24, thigh: 0.43, shin: 0.42 };
const at = (p: ArrayLike<number>, i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], mid = (p: ArrayLike<number>, a: number, b: number) => at(p, a).map((v, k) => (v + at(p, b)[k]) / 2), dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('cualquier postura respeta el largo de los huesos', () => {
    const p = new Float64Array(PTS * 3), s = stance();
    for (let t = 0; t < 1; t += 0.05) for (const face of [0, 1.5, 3.1]) {
        faller(s, t, 1, 0, face, 1, 0); points(F, s, p);
        for (const [a, b, l] of [[HR, KR, F.thigh], [HL, KL, F.thigh], [KR, AR, F.shin], [KL, AL, F.shin], [SR, SL, F.wide * 2], [HR, HL, F.hip * 2]]) assert.ok(Math.abs(dist(at(p, a), at(p, b)) - l) < 1e-9);
    }
});

test('el tackleado se dobla para donde corría: rodillas, cadera y pecho, en ese orden', () => {
    const p = new Float64Array(PTS * 3), s = stance(), first = (low: () => number, h: number) => { for (let t = 0; t < 1; t += 0.01) { faller(s, t, 1, 0, 0, 1, 0); points(F, s, p); if (low() < h) return t; } return 9; };
    const knee = first(() => Math.min(p[KR * 3 + 1], p[KL * 3 + 1]), 0.2), hip = first(() => mid(p, HR, HL)[1], 0.25), chest = first(() => mid(p, SR, SL)[1], 0.3); assert.ok(knee < hip && hip <= chest + 0.03 && chest < 0.75, `${knee} ${hip} ${chest}`);
    for (let t = 0.1; t < 0.8; t += 0.05) { faller(s, t, 1, 0, 0, 1, 0); points(F, s, p); assert.ok(mid(p, SR, SL)[0] > mid(p, HR, HL)[0] + 0.1, 'el pecho va adelante de la cadera'); }
});

test('el que tacklea va con el tronco casi acostado y la cabeza levantada', () => {
    const p = new Float64Array(PTS * 3), s = stance(); holder(s, 0.12, F, 1, 0.85, 0, false, 0, 0); points(F, s, p);
    const h = mid(p, HR, HL), c = mid(p, SR, SL); assert.ok(c[0] - h[0] > Math.abs(c[1] - h[1]) * 1.8, 'el tronco va tendido'); assert.ok(p[HD * 3 + 1] > c[1] + 0.08, 'mira para adelante'); assert.ok(Math.min(p[AR * 3], p[AL * 3]) < h[0] - 0.5, 'una pierna empuja desde atrás');
});
