import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { between, goalOf, nextLean } from '../match/adapt.ts';
import { CPU, DIFFICULTIES, emptyInput, type Difficulty, type MatchOptions } from '../match/core.ts';
import { createMatch } from '../match/run.ts';

const make = (sport: Sport, o: Partial<MatchOptions> = {}) => {
    const l = CLUBS[sport].filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam(sport, c));
    return createMatch(sport, l[0], l[1], { seed: 5, seconds: 240, difficulty: 'normal', human: 0, ...o });
};
const play = (m: ReturnType<typeof make>, secs: number, each?: () => void) => { const i = emptyInput(); for (let n = 0; n < secs * 60 && !m.over; n++) { if (m.phase === 'half') m.resume(); if (m.choices) m.choose(m.choices[0].id); each?.(); m.step(i); } return m; };

test('el partido parejo no se mueve, y perder afloja lo que ganar aprieta', () => {
    for (const s of ['rugby', 'seven', 'hockey'] as const) {
        assert.equal(goalOf(s, 0, 0), 0); assert.ok(goalOf(s, -30, 0) === -1 && goalOf(s, 30, 0) === 1); assert.ok(goalOf(s, 30, 1) <= 1);
        assert.ok(nextLean(s, 0, -30) < nextLean(s, 0, -1) && nextLean(s, 0, -1) < 0 && nextLean(s, 0, 30) > 0);
    }
});
test('las dificultades no se pisan: de Difícil para arriba no aflojan, y la de abajo apretando no llega a la de arriba', () => {
    for (const s of ['rugby', 'seven', 'hockey'] as const) for (const k of ['speed', 'tackle', 'brain'] as const) {
        const T = Object.fromEntries(DIFFICULTIES.map(({ id }) => [id, CPU[s][id][k]])) as Record<Difficulty, number>, hard = DIFFICULTIES.findIndex((d) => d.id === 'dificil');
        DIFFICULTIES.forEach(({ id }, i) => {
            assert.equal(between(T, id, 0), T[id]);
            const up = DIFFICULTIES[i + 1], down = DIFFICULTIES[i - 1];
            if (up) assert.ok(between(T, id, 1) > T[id] && between(T, id, 1) < T[up.id]); else { assert.ok(between(T, id, 1) > T[id], 'al que le sobra Extremo también se le aprieta'); assert.ok(between(T, id, 1) - T[id] < T[id] - T[down.id]); }
            if (i >= hard) assert.equal(between(T, id, -1), T[id]); else assert.ok(between(T, id, -1) < T[id]); if (down) assert.ok(between(T, id, -1) > between(T, down.id, 1), `${s} ${id} ${k}`);
        });
    }
});
for (const sport of ['rugby', 'hockey'] as Sport[]) test(`${sport}: afloja si vas perdiendo por mucho, de a poco y siempre igual`, () => {
    const run = (o: Partial<MatchOptions>, mine: number, his: number) => { const m = make(sport, o); let top = 0, was = 0; play(m, 70, () => { m.score[0] = mine; m.score[1] = his; top = Math.max(top, Math.abs(m.tilt - was)); was = m.tilt; }); assert.ok(top < 0.01); return m; };
    const lose = run({ adapt: 0 }, 0, 40), win = run({ adapt: 0 }, 40, 0), base = CPU[sport].normal;
    assert.ok(lose.tilt < -0.8 && lose.cpu.speed < base.speed && lose.cpu.brain < base.brain); assert.ok(win.tilt > 0.8 && win.cpu.tackle > base.tackle);
    assert.deepEqual(run({ adapt: 0 }, 0, 40).bodies.map((b) => [b.x, b.z]), lose.bodies.map((b) => [b.x, b.z]));
    // Apagada, o en el desafío del día y la práctica, la dificultad es la que elegiste.
    assert.equal(run({}, 0, 40).tilt, 0); assert.equal(run({}, 0, 40).cpu, base); assert.equal(run({ adapt: -1, practice: 'cancha' }, 0, 40).tilt, 0);
});
test('los golpes tienen fuerza y dirección, y no son todos iguales', () => {
    const m = make('rugby', { human: -1 }), v: number[] = []; let id = 0;
    play(m, 200, () => { const q = m.blow; if (q.id !== id) { id = q.id; v.push(q.v); assert.ok(q.v >= 0 && q.v <= 1 && Math.abs(Math.hypot(q.dx, q.dz) - 1) < 1e-6); } });
    assert.ok(v.length > 15); assert.ok(Math.max(...v) > 0.6 && Math.min(...v) < 0.45, `${Math.min(...v)} a ${Math.max(...v)}`);
});
