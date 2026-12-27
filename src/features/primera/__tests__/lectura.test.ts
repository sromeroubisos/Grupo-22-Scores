import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AVISO, anotada, espera } from '../match/lectura.ts';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { createMatch } from '../match/run.ts';
import { emptyInput } from '../match/core.ts';

const T = (id: string) => toMatchTeam('rugby', CLUBS.rugby.find((c) => c.id === id)!);
interface Adentro { mostro(h: string, c: string): number; leido(h: string, c: string): number }
const arma = (o: object = {}) => createMatch('rugby', T('nat-arg'), T('nat-nzl'), { seed: 5, seconds: 240, difficulty: 'normal', human: 0, knockout: false, weather: 'seco', ...o } as never);

test('las dos primeras iguales no dicen nada, desde la tercera la esperan, y variar la borra', () => {
    let l: string[] = []; const va: number[] = [];
    for (let i = 0; i < 6; i++) { va.push(espera(l, 'a')); l = anotada(l, 'a'); }
    assert.deepEqual(va, [0, 0, 1, 2, 3, 3]);
    for (const q of ['b', 'c']) l = anotada(l, q);
    assert.ok(espera(l, 'a') < 1);
    assert.equal(espera(['a', 'b', 'a', 'b'], 'a'), 0, 'alternando no lo leen');
});

test('avisa una sola vez, y en la práctica no lee nadie', () => {
    const m = arma(), x = m as unknown as Adentro; let n = 0, antes = m.notice?.id;
    for (let i = 0; i < 8; i++) { x.mostro('finta', 'lado1'); if (m.notice?.id !== antes) { antes = m.notice?.id; n++; assert.equal(m.notice?.sub, AVISO.finta); } }
    assert.equal(n, 1);
    assert.ok(x.leido('finta', 'lado1') > 0); assert.equal(x.leido('finta', 'lado-1'), 0);
    const p = arma({ practice: 'libre' }) as unknown as Adentro; for (let i = 0; i < 6; i++) assert.equal(p.mostro('finta', 'lado1'), 0);
});

test('más difícil, más te leen; y sin nadie jugando no cambia nada', () => {
    const lee = (difficulty: string) => { const x = arma({ difficulty }) as unknown as Adentro; for (let i = 0; i < 5; i++) x.mostro('line', '0'); return x.leido('line', '0'); };
    assert.ok(lee('facil') < lee('normal') && lee('normal') < lee('leyenda'));
    const m = arma({ human: -1 }) as unknown as Adentro; for (let i = 0; i < 5; i++) assert.equal(m.mostro('line', '0'), 0);
});

test('el try y el gol se festejan: el autor queda parado de cara a la cámara, con compañeros cerca y sin nadie encima', () => {
    for (const [sport, a, b, seed] of [['rugby', 'nat-rsa', 'nat-nzl', 20], ['hockey', 'nd-ned', 'nc-ned', 49]] as const) {
        const eq = (id: string) => toMatchTeam(sport, CLUBS[sport].find((c) => c.id === id)!);
        const m = createMatch(sport, eq(a), eq(b), { seed, seconds: 240, difficulty: 'normal', human: -1, knockout: false, weather: 'seco' } as never), i = emptyInput();
        for (let n = 0; n < 60 * 40 && !m.fiesta; n++) m.step(i);
        assert.ok(m.fiesta, `${sport}: hubo festejo`); const f = m.fiesta!;
        for (let n = 0; n < 60 * 3.9; n++) m.step(i);
        const c = m.bodies[f.i]; assert.equal(m.fiesta, f); assert.equal(c.anim, 'joy');
        assert.ok(Math.cos(c.dir) * f.dx > 0.8, `${sport}: mira a la cámara`);
        assert.ok(f.mates.some((q) => Math.hypot(m.bodies[q].x - c.x, m.bodies[q].z - c.z) < 2.2), `${sport}: lo van a buscar`);
        for (let n = 0; n < 60 * 2 && m.fiesta; n++) m.step(i);
        assert.equal(m.fiesta, null, `${sport}: se termina solo`);
    }
});
