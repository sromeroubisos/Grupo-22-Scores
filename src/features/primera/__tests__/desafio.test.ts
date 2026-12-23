import assert from 'node:assert/strict';
import test from 'node:test';
import { ovrIn } from '../data/model.ts';
import { armar, desafioDe, fechaLarga, historia, objetivo, puntos } from '../daily/desafio.ts';
import { HISTORIA } from '../daily/historia.ts';
import { emptyInput } from '../match/core.ts';
import { createMatch, runMatch } from '../match/run.ts';
import type { RugbyMatch } from '../match/rugby.ts';

const dias = Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(0, 10));

test('hay un desafío distinto para cada día del año, también el 29 de febrero', () => {
    assert.equal(HISTORIA.length, 366);
    assert.equal(new Set(HISTORIA.map((f) => `${f[1]}${f[4]}${f[5]}`)).size, 366);
    for (const dia of dias) assert.ok(desafioDe(dia), dia);
});

test('se empieza abajo o empatados, a una jugada de lograrlo, y el texto se lee', () => {
    for (const dia of dias) {
        const d = desafioDe(dia)!, falta = d.marcador[d.vos ? 0 : 1] - d.marcador[d.vos];
        assert.ok(falta >= 0 && falta <= 7, `${dia}: ${falta}`);
        assert.ok(d.ganar || falta > 0, `${dia}: empatado y con el empate alcanza`);
        for (const i of [0, 1]) assert.ok(d.final[i] >= d.marcador[i], dia);
        const t = `${objetivo(d)} ${historia(d)} ${fechaLarga(d.fecha)}`;
        assert.doesNotMatch(t, /undefined|NaN|[!¡{}[\]|]/, dia);
        if (d.tipo === 'fue') { const m = d.final[d.vos] - d.final[d.vos ? 0 : 1]; assert.ok(m > 0 || (!d.ganar && m === 0), `${dia}: no fue`); }
    }
});

test('los dos equipos salen parejos', () => {
    for (const dia of dias.filter((_, i) => i % 23 === 0)) {
        const { home, away } = armar(desafioDe(dia)!), v = (t: typeof home) => t.players.slice(0, 15).reduce((n, p) => n + ovrIn(p.sk, p.pos), 0) / 15;
        assert.ok(Math.abs(v(home) - v(away)) < 1.5, `${dia}: ${v(home)} ${v(away)}`);
    }
});

test('el partido entra en el minuto y con el marcador que tocan, y la misma fecha da lo mismo', () => {
    for (const dia of dias.filter((_, i) => i % 61 === 0)) {
        const play = () => { const d = desafioDe(dia)!, { home, away, opt } = armar(d), m = createMatch('rugby', home, away, opt) as RugbyMatch; assert.deepEqual(m.score, d.marcador); assert.equal(m.minute, d.minuto); assert.equal(m.period, 2); m.human = -1; m.opt.human = -1; runMatch(m, 600); assert.ok(m.over, dia); return [m.score.join('-'), m.live, m.made]; };
        assert.deepEqual(play(), play());
    }
});

test('cuando se cumple, el partido termina ahí y el tiempo queda anotado', () => {
    const { home, away, opt } = armar(desafioDe('2026-12-24')!), m = createMatch('rugby', home, away, opt) as RugbyMatch, inp = emptyInput();
    for (let i = 0; i < 300; i++) m.step(inp);
    const at = m.live; m.score[opt.start.poss] += 5;
    for (let i = 0; i < 400 && !m.over; i++) m.step(inp);
    assert.ok(m.over && m.made); assert.ok(m.live - at < 0.1);
});

test('antes es más: los puntos bajan con el tiempo y nunca quedan en cero', () => {
    assert.ok(puntos(10_000) > puntos(20_000)); assert.equal(puntos(0), 1000); assert.equal(puntos(500_000), 100);
});
