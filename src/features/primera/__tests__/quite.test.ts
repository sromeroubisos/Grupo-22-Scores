import test from 'node:test';
import assert from 'node:assert/strict';
import { pulse, quite, REACH, SWEET, type Stick } from '../match/quite.ts';

/** La rival corre para la derecha con la bocha adelante; la defensora está donde digan. */
const c: Stick = { x: 0, z: 0, vx: 5, vz: 0, dir: 0 }, ball = { x: 0.6, z: 0.2 };
const at = (x: number, z: number, o: Partial<Stick> = {}): Stick => ({ x, z, vx: 0, vz: 0, dir: Math.atan2(ball.z - z, ball.x - x), ...o });

test('de frente y plantada, palo acostado: la bocha vuelve por donde venía', () => {
    const q = quite(at(1.5, 0.1), c, ball); assert.equal(q.kind, 'bloqueo'); assert.equal(q.rash, false); assert.ok(q.vx < -1.5 && Math.abs(q.vz) < 0.3);
});
test('de más lejos la pincha: sale para adelante de ella y arriesga poco', () => {
    const q = quite(at(2.1, 0.2), c, ball), b = quite(at(1.5, 0.1), c, ball); assert.equal(q.kind, 'jab'); assert.ok(q.vx < -2.5); assert.ok(q.lock < b.lock && q.keep < b.keep);
});
test('si le queda del lado del revés cuesta más y es más falta', () => {
    const q = quite(at(1.5, -0.1, { dir: Math.PI + 0.8 }), c, ball), b = quite(at(1.5, 0.1), c, ball); assert.equal(q.side, -1); assert.equal(q.kind, 'reves'); assert.ok(q.edge < b.edge && q.foul > b.foul);
});
test('corriendo al lado se la lleva para su costado, y de atrás del todo es la más peligrosa', () => {
    const q = quite(at(0.3, -0.9, { vx: 5, dir: 0.5 }), c, ball), a = quite(at(-1, 0.1, { vx: 6, dir: 0 }), c, ball);
    assert.equal(q.kind, 'costado'); assert.ok(q.vx > 1 && q.vz < -1, 'para adelante y para su lado');
    // Del otro lado la bocha le queda a la izquierda: ahí solo llega con el revés.
    assert.equal(quite(at(0.3, 1.1, { vx: 5, dir: -0.5 }), c, ball).kind, 'reves'); assert.equal(a.kind, 'costado'); assert.ok(a.foul > q.foul + 0.1);
});
test('si llega lanzada y falla, queda más pasada', () => {
    const q = quite(at(1.5, 0.1, { vx: -5 }), c, ball), b = quite(at(1.5, 0.1), c, ball); assert.ok(q.rash && q.lock > b.lock + 0.2 && q.edge < b.edge && q.foul > b.foul);
});
test('siempre da números sanos y la bocha sale con una fuerza creíble', () => {
    for (let a = 0; a < 6.3; a += 0.4) for (const d of [0.3, 1, 2.1]) for (const v of [0, 6]) for (const r of [-1, 0, 1]) { const q = quite({ x: Math.cos(a) * d, z: Math.sin(a) * d, vx: v, vz: 0, dir: a + 2 }, c, ball, r), s = Math.hypot(q.vx, q.vz); assert.ok(s > 1 && s < 5 && q.keep > 0.3 && q.keep < 0.8 && q.foul < 0.4 && q.lock < 1, `${a} ${d} ${v}`); }
});
test('el pulso premia entrar cerca y una vez: estirarse o apretar sin parar resta y es más falta', () => {
    const ok = pulse(1, 0), far = pulse(REACH, 0), mash = pulse(1, 3);
    assert.ok(ok.edge > 0 && ok.foul < 0); assert.deepEqual(pulse(SWEET, 0), ok, 'adentro del aro da lo mismo');
    assert.ok(far.edge < ok.edge - 0.15 && far.foul > ok.foul); assert.ok(mash.edge < far.edge && mash.foul > far.foul); assert.deepEqual(pulse(1, 9), mash, 'tiene piso');
});
