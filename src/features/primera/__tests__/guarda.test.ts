import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, type Match, type MatchOptions } from '../match/core.ts';
import { copiar, retomar } from '../match/guarda.ts';
import { createMatch } from '../match/run.ts';

const paso = (m: Match, n: number) => { const e = emptyInput(); for (let i = 0; i < n && !m.over; i++) { if (m.phase === 'half') m.resume(); e.x = Math.sin(i / 90); e.z = 1; e.b.run = i % 200 < 120; m.step(e); } return m; };
const foto = (m: Match) => JSON.stringify([m.score, m.scores, m.stats, m.phase, m.rng.state, m.bodies.map((b) => [b.x, b.z]), m.ball, [...m.injured], m.minutes()]);
for (const sport of ['rugby', 'hockey'] as Sport[]) test(`${sport}: el partido guardado en cualquier momento sigue igual que el que no se cortó`, () => {
    const l = CLUBS[sport].filter((q) => q.group !== 'sel'), par = [toMatchTeam(sport, l[0]), toMatchTeam(sport, l[3])] as [ReturnType<typeof toMatchTeam>, ReturnType<typeof toMatchTeam>], opt: MatchOptions = { seed: 11, seconds: 120, difficulty: 'normal', human: 0, knockout: true };
    for (const corte of [0, 400, 1900, 4300, 7200]) {
        const m = paso(createMatch(sport, ...par, opt), corte), guardado = copiar(m, par, opt), antes = foto(m), o = retomar(guardado)!;
        assert.ok(o); assert.equal(foto(o), antes); paso(m, 3000); assert.equal(foto(retomar(guardado)!), antes, 'la copia no se mueve con el partido'); assert.equal(foto(paso(o, 3000)), foto(m), `corte en ${corte}`);
    }
});
test('lo que no se puede seguir no rompe nada', () => { assert.equal(retomar(undefined), null); assert.equal(retomar({ v: 0 } as never), null); assert.equal(retomar({ v: 1, sport: 'rugby' } as never), null); });
