import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { L, RugbyMatch, W } from '../match/rugby.ts';

const mk = (id: string) => ({ id, name: id, short: id, kit: { a: '#c8202c', b: '#fff', shorts: '#fff', pattern: 'aros' }, players: makeSquad('rugby', id, 70, 'm', defaultTactics('rugby').formation), tactics: defaultTactics('rugby'), stadium: 3 });
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
type Any = any;
/** Un penal propio a `d` metros del ingoal rival y a `z` del medio, ya listo para patear al touch. */
function penal(d: number, z: number, seed = 3): Any {
    const m: Any = new RugbyMatch(mk('Rojo') as Any, mk('Azul') as Any, { seed, seconds: 360, difficulty: 'normal', human: 0 });
    for (let i = 0; i < 60; i++) m.step(emptyInput());
    m.penalty(0, m.att(0) * (L - d), z, 'Offside'); for (let i = 0; i < 60 * 6 && m.phase !== 'penalty'; i++) m.step(emptyInput());
    assert.equal(m.phase, 'penalty'); m.choose('touch'); assert.equal(m.phase, 'touch'); return m;
}
const patea = (m: Any, held: number, mx = 0, mz = 0) => { for (let t = 0; t < held; t += 1 / 60) { const i = emptyInput(); i.mx = mx; i.mz = mz; i.b = { down: true, hit: t === 0, up: false, held: t }; m.step(i); } const i = emptyInput(); i.mx = mx; i.mz = mz; i.b = { down: false, hit: false, up: true, held }; m.step(i); };
const quieto = (m: Any, n = 30, mx = 0, mz = 0) => { for (let k = 0; k < n; k++) { const i = emptyInput(); i.mx = mx; i.mz = mz; m.step(i); } };

test('penal al touch: el círculo no salta al apretar y cae donde se veía', () => {
    for (const [d, z] of [[40, 22], [30, -25], [60, 15], [5, 20]]) {
        const m = penal(d, z); quieto(m); const a = { ...m.mark }; const i = emptyInput(); i.b = { down: true, hit: true, up: false, held: 0 }; m.step(i);
        assert.ok(Math.hypot(m.mark.x - a.x, m.mark.z - a.z) < 0.6, `${d} ${z}`); assert.ok(Math.abs(a.z) > W, 'de un toque se va afuera');
        patea(m, 0.1); for (let k = 0; k < 600 && m.phase !== 'line'; k++) m.step(emptyInput());
        assert.equal(m.phase, 'line'); assert.ok(Math.abs(m.line.x - a.x) < 5.5, `${m.line.x} ${a.x}`);
    }
});
test('penal desde las cinco: sin tocar nada queda el line a cinco metros, y se puede patear para atrás', () => {
    for (const z of [0, 20, -30]) { const m = penal(5, z); quieto(m); assert.ok(m.mark.x * m.att(0) < L - 3); patea(m, 1.05); for (let k = 0; k < 600 && m.phase !== 'line'; k++) m.step(emptyInput()); assert.equal(m.phase, 'line', String(z)); assert.equal(m.line.team, 0); assert.ok(m.line.x * m.att(0) > L - 12); }
    const m = penal(5, 20); quieto(m, 90, -m.att(0), 0.8); assert.ok(m.mark.x * m.att(0) < L - 12, 'atrás'); assert.ok(m.mark.z > W);
});
test('sigue pudiendo irse atrás del ingoal si la mandan para ahí', () => { const m = penal(5, 20); quieto(m, 90, m.att(0), 0.3); assert.ok(m.mark.x * m.att(0) > L); });
/** Un rival que acaba de agarrar una patada nuestra pegado a la raya, con el envión para afuera. */
function enLaRaya(kind: string, bounced: boolean, espera = 0): Any {
    const m: Any = new RugbyMatch(mk('Rojo') as Any, mk('Azul') as Any, { seed: 4, seconds: 360, difficulty: 'normal', human: 0 }); m.setRestart(0, 0, false); m.enterPlay();
    const b = m.squad(1)[13], at = m.att(0); for (const q of m.squad(0)) { q.x = -at * 30; q.z = -20; } b.x = at * 24; b.z = W - 1.2; b.vx = 0; b.vz = 6; b.lock = 0;
    m.kick = { team: 0, x0: -at * 0.4, z0: 0, kind, bounced, lx: b.x, lz: W, t: 2, T: 2 }; m.give(b); if (espera) m.baja.t = 0; b.z = W + 0.1; m.step(emptyInput()); return m;
}
test('la salida que se va afuera nunca es line del que la pateó, aunque un rival la toque en la raya', () => {
    const line = (m: Any) => { for (let k = 0; k < 400 && !['line', 'scrum'].includes(m.phase); k++) m.step(emptyInput()); return [m.phase, m.poss]; };
    assert.deepEqual(line(enLaRaya('restart', true)), ['line', 1]); assert.deepEqual(line(enLaRaya('restart', false)), ['scrum', 1]); assert.deepEqual(line(enLaRaya('punt', true)), ['line', 1]);
    // El que la tuvo un rato y salió solo sí la pierde.
    assert.deepEqual(line(enLaRaya('punt', true, 1)), ['line', 0]);
});
test('el 50:22 es de una patada en juego: una salida que pica y se va en las 22 es line del rival', () => {
    for (const [kind, de] of [['restart', 1], ['punt', 0]] as const) {
        const m: Any = new RugbyMatch(mk('Rojo') as Any, mk('Azul') as Any, { seed: 4, seconds: 360, difficulty: 'normal', human: 0 }); m.setRestart(0, 0, false); m.enterPlay(); const at = m.att(0);
        m.ball = { ...m.ball, x: at * (L - 15), y: 0.3, z: W + 0.2, holder: -1 }; m.kick = { team: 0, x0: -at * 0.4, z0: 0, kind, bounced: true, lx: 0, lz: 0, t: 2, T: 2 }; m.kickOut(m.kick);
        for (let k = 0; k < 400 && m.phase !== 'line'; k++) m.step(emptyInput()); assert.equal(m.line.team, de, kind);
    }
});
