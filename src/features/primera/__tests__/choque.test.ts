import test from 'node:test';
import assert from 'node:assert/strict';
import { AFTER, crash, kilos, missed, shape, type Hitter } from '../match/choque.ts';

const man = (o: Partial<Hitter> = {}): Hitter => ({ x: 0, z: 0, vx: 0, vz: 0, dir: 0, num: 11, fue: 0.65, st: 1, ...o });
/** El que la lleva corre para la derecha; `a` es de dónde viene el otro, en grados desde adelante. */
const meet = (a: number, vc: number, vd: number, c: Partial<Hitter> = {}, d: Partial<Hitter> = {}, o = {}) => { const r = (a * Math.PI) / 180, x = Math.cos(r), z = Math.sin(r); return crash(man({ vx: vc, ...c }), man({ x, z, vx: a > 135 ? vd : -x * vd, vz: a > 135 ? 0 : -z * vd, dir: r + Math.PI, ...d }), { at: 1, ...o }); };

test('el que llega con más envión y más peso gana el golpe', () => {
    const slow = meet(0, 2, 6.5, { num: 8, fue: 0.5 }, { num: 0, fue: 0.85 }), even = meet(0, 5, 4), fast = meet(0, 7.5, 1, { num: 7, fue: 0.85 }, { num: 9, fue: 0.5 });
    assert.equal(slow.kind, 'atras'); assert.ok(slow.mx < 0, `lo lleva para atrás: ${slow.mx}`);
    assert.ok(even.mx > slow.mx && even.mx < fast.mx); assert.equal(fast.kind, 'adelante'); assert.ok(fast.mx > 0.8, `pasa por arriba: ${fast.mx}`);
    assert.ok(slow.won > even.won && even.won > fast.won);
});
test('caen para donde iba el envión de los dos', () => {
    const side = meet(90, 6, 5); assert.equal(side.kind, 'costado'); assert.ok(side.mx > 0.5, 'sigue para adelante'); assert.ok(side.mz < -0.5, 'y se va para el lado del golpe');
    const other = meet(-90, 6, 5); assert.ok(Math.abs(other.mz + side.mz) < 1e-9 && Math.abs(other.mx - side.mx) < 1e-9, 'espejado del otro lado');
    const back = meet(180, 6, 7.5); assert.equal(back.kind, 'cintura'); assert.ok(back.mx > side.mx && Math.abs(back.mz) < 0.01);
});
test('de los tobillos lo frena menos que de lleno', () => {
    const c = man({ vx: 7 }), feet = crash(c, man({ x: -0.9, z: 0.5, vx: 5, dir: 0 }), { at: 1 }), full = crash(c, man({ x: 0.2, z: 0.9, vz: -5, dir: -1.6 }), { at: 1 });
    assert.equal(feet.kind, 'tobillos'); assert.ok(feet.mx > full.mx); assert.ok(feet.offload > full.offload);
});
test('de a dos lo frenan más, y chocar siempre igual rinde cada vez menos', () => {
    const one = meet(0, 5.5, 4), two = meet(0, 5.5, 4, {}, {}, { pals: 1 }), spent = meet(0, 5.5, 4, {}, {}, { spent: 3 }), lead = meet(0, 5.5, 4, {}, {}, { crash: true });
    assert.ok(two.mx < one.mx && spent.mx < one.mx && lead.mx > one.mx); assert.ok(two.offload < one.offload);
});
test('los números quedan en medidas de cancha para cualquier encuentro', () => {
    for (let a = 0; a <= 180; a += 15) for (const vc of [0, 3, 6, 9]) for (const vd of [0, 4, 9]) for (const p of [0, 1, 2]) { const q = meet(a, vc, vd, { fue: 0.3 }, { fue: 0.95 }, { pals: p }); assert.ok(Number.isFinite(q.mx + q.mz + q.won)); assert.ok(Math.hypot(q.mx, q.mz) < 2.5, `${a} ${vc} ${vd}: ${q.mx}`); }
    assert.ok(kilos(0, 0.7) > kilos(13, 0.7) + 15);
});
test('llegar a tiempo y de frente vale más que tirarse de lejos o pasado', () => {
    const c = man({ vx: 5 }), good = shape(c, man({ x: 1.2, vx: -4, dir: Math.PI })), far = shape(c, man({ x: 2.3, vx: -4, dir: Math.PI })), away = shape(c, man({ x: 1.2, vx: 4, dir: 0 })), mad = shape(c, man({ x: 1.2, vx: -8.6, dir: Math.PI }));
    assert.equal(good.why, 'bien'); assert.equal(far.why, 'lejos'); assert.equal(away.why, 'cruzado'); assert.ok(good.v > far.v + 0.25 && good.v > away.v + 0.25 && good.v > mad.v + 0.1);
});
test('escaparse también tiene formas: la finta ni lo toca, de atrás trastabilla', () => {
    const c = man({ vx: 6 }); assert.equal(missed(c, man({ x: 1 }), true), 'zafa'); assert.equal(missed(c, man({ x: 1 }), false), 'sacude'); assert.equal(missed(c, man({ x: -1 }), false), 'tropieza');
    assert.ok(AFTER.tropieza < AFTER.sacude && AFTER.sacude < AFTER.zafa);
});
