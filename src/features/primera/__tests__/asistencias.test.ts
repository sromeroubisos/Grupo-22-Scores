import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../match/run.ts';
import { emptyInput } from '../match/core.ts';
import { findClub, toMatchTeam } from '../data/model.ts';
import { figuraDe, puntuaciones } from '../season/puntuaciones.ts';

for (const [sport, h, a] of [['rugby', 'ar-hindu-club', 'ar-casi'], ['hockey', 'nd-arg', 'nd-uru']] as const) test(`${sport}: las asistencias se anotan y las puntuaciones salen de lo que se jugó`, () => {
    const input = emptyInput(); let total = 0, tantos = 0;
    for (const seed of [3, 8, 21]) {
        const m = createMatch(sport, toMatchTeam(sport, findClub(sport, h)!), toMatchTeam(sport, findClub(sport, a)!), { seed, seconds: 300, difficulty: 'normal', human: -1, knockout: false });
        for (let i = 0; i < 90000 && !m.over; i++) { if (m.phase === 'half' || m.phase === 'break') m.resume(); m.step(input); }
        assert.ok(m.over);
        const filas = puntuaciones(m), l = filas.flat(), asis = l.reduce((v, q) => v + q.q.asistencias, 0), n = l.reduce((v, q) => v + q.n, 0);
        assert.ok(asis <= n, `${asis} asistencias para ${n} tantos`); total += asis; tantos += n;
        assert.ok(l.every((q) => q.nota === null || (q.nota >= 1 && q.nota <= 10)));
        assert.ok(l.every((q) => q.q.palos <= q.q.tiros), 'nadie mete más de las que patea');
        assert.ok(filas.every((q) => q.filter((x) => x.nota !== null).length >= 11));
        const f = figuraDe(filas, -1); assert.ok(f && l.includes(f));
        assert.deepEqual(puntuaciones(m), filas);
    }
    assert.ok(tantos > 0 && total > 0, `${total} de ${tantos}`);
});
