import assert from 'node:assert/strict';
import test from 'node:test';
import { ponerApodos } from '../data/apellidos.ts';
import { applyEdits, findClub, ovrIn, ponerNombres } from '../data/model.ts';
import { armar, cumple, desafioDe, fechaLarga, historia, objetivo, puntos } from '../daily/desafio.ts';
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

test('cumplirlo no termina el partido: hay que aguantar hasta el final', () => {
    const { home, away, opt } = armar(desafioDe('2026-12-24')!), m = createMatch('rugby', home, away, opt) as RugbyMatch, inp = emptyInput();
    for (let i = 0; i < 300; i++) m.step(inp);
    assert.equal(m.first, -1); assert.equal(m.held, 0);
    const at = m.live; m.score[opt.start.poss] += 40;
    for (let i = 0; i < 400; i++) m.step(inp);
    assert.ok(!m.over); assert.ok(m.first >= at && m.first - at < 0.1); assert.ok(m.held > 3);
    // Si lo dan vuelta deja de contar, y lo aguantado queda.
    m.score[opt.start.poss ? 0 : 1] += 80; for (let i = 0; i < 30; i++) m.step(inp);
    const held = m.held, first = m.first; for (let i = 0; i < 300; i++) m.step(inp);
    assert.equal(m.held, held); assert.equal(m.first, first); assert.ok(!m.made);
});

test('los puntos: cumplirlo vale siempre más que perderlo, y suman lo rápido y la diferencia', () => {
    const d = desafioDe(dias.find((q) => desafioDe(q)!.ganar)!)!, p = (dif: number, seg: number, arriba = 60) => puntos(d, { dif, ms: seg * 1000, arriba: arriba * 1000 });
    assert.ok(p(3, 10) > p(3, 30)); assert.ok(p(10, 30) > p(3, 30)); assert.equal(p(50, 0), 1000);
    assert.ok(p(-2, 5, 40) > p(-2, 5, 10)); assert.ok(p(-2, 5, 500) < p(1, 500)); assert.equal(p(-2, 5, 0), 0);
    assert.equal(cumple(d, 0), false); const e = desafioDe(dias.find((q) => !desafioDe(q)!.ganar)!)!; assert.ok(cumple(e, 0)); assert.ok(puntos(e, { dif: 0, ms: 20_000, arriba: 9 }) >= 400);
});

test('sacarla y correr derecho casi nunca alcanza', () => {
    let n = 0, tries = 0;
    for (const dia of dias.filter((_, i) => i % 15 === 0)) {
        const d = desafioDe(dia)!, { home, away, opt } = armar(d), m = createMatch('rugby', home, away, opt) as RugbyMatch, inp = emptyInput(), was = m.score[d.vos]; assert.equal(opt.difficulty, 'dificil');
        n++; inp.mx = d.vos ? -1 : 1; inp.sprint = true;
        for (let s = 0; s < 60 * 20 && !m.over && m.score[d.vos] === was; s++) { const go = m.phase === 'base' ? s % 10 === 0 : m.phase === 'scrum' || m.phase === 'line' ? s % 30 === 0 : false; inp.c.hit = go; inp.a.hit = go; m.step(inp); }
        if (m.score[d.vos] - was >= 5) tries++;
    }
    assert.ok(tries <= n * 0.2, `${tries} de ${n}`);
});

test('los clubes salen con el nombre y la camiseta que tiene puestos el usuario, y el partido es el mismo', () => {
    const f = HISTORIA.find((q) => q[4].startsWith('ar-'))!, dia = `2028-${f[0]}`, juego = desafioDe(dia)!, sk = (d: typeof juego) => { const { home, away, opt } = armar(d); return JSON.stringify([home, away].map((x) => [x.id, x.tactics, x.players]).concat([opt as never])); }, antes = sk(juego);
    try {
        ponerNombres('rugby', { [f[4]]: ['Club del Complemento', 'CDC'] });
        const d = desafioDe(dia)!; assert.equal(d.home.name, 'Club del Complemento'); assert.equal(armar(d).home.name, 'Club del Complemento'); assert.equal(sk(d), antes);
        const kit = { a: '#123456', b: '#654321', shorts: '#123456', pattern: 'aros' as const };
        applyEdits('rugby', [{ ...findClub('rugby', f[4])!, name: 'A mano', kit, level: 99 }]);
        const e = desafioDe(dia)!; assert.equal(e.home.name, 'A mano'); assert.deepEqual(armar(e).home.kit, kit); assert.equal(sk(e), antes);
    } finally { ponerNombres('rugby'); }
    assert.equal(desafioDe(dia)!.home.name, juego.home.name);
});
test('el que lo resolvió se lee como en el juego, y con el complemento de jugadores por su nombre', () => {
    const f = HISTORIA.find((q) => q[15] === 'Mounga')!, quien = () => desafioDe(`2028-${f[0]}`)!.heroe!.quien;
    assert.notEqual(quien(), 'Mounga');
    try { ponerApodos({ 'R/Manga': 'R/Mounga' }); assert.equal(quien(), 'Mounga'); } finally { ponerApodos(); }
    assert.notEqual(quien(), 'Mounga');
});
