/* Lo que el juego guarda en la memoria del celular mientras se juega, y a cuántos cuadros dibuja. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ajuste } from '../../../app/juegos/minijuegos/primera/ajuste.ts';
import { Cinta } from '../../../app/juegos/minijuegos/primera/cinta.ts';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { snap, type Frame } from '../render/scene.ts';

const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
const partido = () => createMatch('rugby', team('A'), team('B'), { seed: 7, seconds: 360, difficulty: 'normal', human: -1 });
/** Con la precisión con la que se guarda: seis cifras, menos de un milímetro en la cancha. */
const igual = (a: Frame, b: Frame) => {
    assert.equal(a.views.length, b.views.length); assert.deepEqual(a.ball, b.ball); assert.deepEqual(a.n, b.n);
    a.views.forEach((v, i) => { const w = b.views[i]; for (const k of Object.keys(w) as (keyof typeof w)[]) if (typeof w[k] === 'number') assert.ok(Math.abs((v[k] as number) - (w[k] as number)) < 1e-3, `${k}: ${v[k]} y ${w[k]}`); else assert.deepEqual(v[k], w[k], k); });
};

test('la cinta devuelve los últimos treinta segundos tal como se vieron, con un cambio en el medio', () => {
    const m = partido(), c = new Cinta(), l: Frame[] = [], I = emptyInput(); m.resume();
    for (let i = 0; i < 2600; i++) {
        m.step(I); if (m.phase === 'half') m.resume(); if (i === 1500) m.substitute(0, 9, 16);
        if (i % 2 === 0) { const f = snap(m); f.n = [m.score[0], m.score[1]]; l.push(f); c.mete(f); }
    }
    const t = c.todo(), want = l.slice(-900); assert.equal(t.length, 900); assert.ok(c.alcanza); t.forEach((f, i) => igual(f, want[i]));
    assert.ok(new Set(want.map((f) => f.views.find((v) => v.team === 0 && v.slot === 9)?.name)).size > 1, 'el cambio tiene que haber entrado');
    // Los datos fijos van una vez por jugador, no una por cuadro: si no, crecería todo el partido.
    assert.ok((c as unknown as { fijos: unknown[] }).fijos.length <= 40);
    c.borra(); assert.equal(c.alcanza, false); assert.equal(c.todo().length, 0);
});
test('en una pantalla de 120, el celular dibuja a 60 aunque pueda más; la computadora sigue a 120', () => {
    const anda = (a: Ajuste, hz: number) => { for (let t = 0; t < 12; t += a.cada / hz) a.paso(a.cada / hz); return a.cada; };
    assert.equal(anda(new Ajuste('media', null, true), 120), 2); assert.equal(anda(new Ajuste('media'), 120), 1);
    for (const hz of [30, 60, 90]) assert.equal(anda(new Ajuste('media', null, true), hz), 1, `${hz}`);
});
