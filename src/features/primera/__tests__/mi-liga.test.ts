import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { applyDivisions, LEAGUES, LEAST, partOf, systemOf, tops } from '../data/leagues.ts';
import { conDibujo, CLUBS, dibujo, findClub, toMatchTeam } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { advance, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';
import { armar, conMolde, convienen, juntar, moldeDe, poner, POR_DIVISION, repartir, tuyas } from '../season/mi-liga.ts';

afterEach(() => applyDivisions('rugby', []));
const ARGENTINAS = tops('rugby', 'm').filter((q) => partOf(q.zone) === 'Argentina').map((q) => q.id);
const paso = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };

test('todas las ligas de la Argentina entran en una sola, de la más fuerte a la más floja', () => {
    const all = juntar('rugby', ARGENTINAS), divs = repartir(all, convienen(all.length)); assert.ok(all.length > 400); assert.equal(new Set(all).size, all.length);
    assert.equal(divs.flat().length, all.length, 'quedó alguno afuera'); assert.ok(divs.every((d) => d.length >= LEAST && d.length <= POR_DIVISION));
    const media = divs.map((d) => d.reduce((v, id) => v + findClub('rugby', id)!.level, 0) / d.length); assert.ok(media.every((v, i) => !i || v <= media[i - 1]));
    assert.deepEqual(repartir(all, 3, 12).map((d) => d.length), [12, 12, 12]);
});
test('se guarda con su formato, se juega, sube y baja, y el formato sirve para otra', () => {
    const divs = repartir(juntar('rugby', ARGENTINAS), 3, 12), molde = { laps: 1 as const, cut: 4, conf: 2, mode: 'grupos' as const }, l = armar({ sport: 'rugby', gender: 'm', name: 'Liga', ligas: ARGENTINAS, divs, swap: 2, molde, code: 'x' });
    applyDivisions('rugby', l); assert.deepEqual(systemOf('rugby', l[0].id).map((q) => q.name), ['Liga, Primera', 'Liga, Segunda', 'Liga, Tercera']); assert.deepEqual(tuyas(LEAGUES.rugby, 'm').map((q) => q.id), [l[0].id]);
    assert.equal(l[0].fmt!.conf!.of.length, 2); assert.equal(l[0].fmt!.conf!.of.flat().length, 12);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', divs[1][0])!, from: divs[1][0], league: l[1].id, seed: 4, short: false, draft: false } as Parameters<typeof newCareer>[0]);
    for (let y = 0; y < 2; y++) { for (let i = 0; i < 90 && !c.closed; i++) c = paso(c); assert.ok(c.closed); c = nextSeason(c); assert.deepEqual(c.divs.map((d) => d.length), [12, 12, 12]); assert.equal(new Set(c.divs.flat()).size, 36); }
    const otra = conMolde('rugby', moldeDe(l[0].fmt), juntar('rugby', ARGENTINAS).slice(40, 50))!; assert.equal(otra.laps, 1); assert.equal(otra.cut, 4); assert.equal(otra.conf!.of.flat().length, 10);
    assert.equal(conMolde('rugby', molde, divs[0].slice(0, 4))!.conf, undefined, 'con cuatro clubes no hay conferencias');
});
test('un club se pasa de división sin quedar dos veces ni dejar una vacía', () => {
    const d = [['a', 'b', 'c', 'd', 'e'], ['f', 'g', 'h', 'i']]; assert.deepEqual(poner(d, 1, 'a'), [['b', 'c', 'd', 'e'], ['f', 'g', 'h', 'i', 'a']]); assert.equal(poner(d, 0, 'f'), d); assert.deepEqual(poner(d, 1, 'z')[1].at(-1), 'z'); assert.deepEqual(poner(d, 0, 'e')[0], ['a', 'b', 'c', 'd']);
});
test('unos aros elegidos a mano son de dos colores, y los tricolores, de tres', () => {
    const tri = CLUBS.rugby.find((c) => c.kit.pattern === 'aros' && c.kit.c)!.kit; assert.equal(dibujo(tri), 'tres');
    const dos = conDibujo(tri, 'aros'); assert.equal(dibujo(dos), 'aros'); assert.equal(dos.c, undefined); const tres = conDibujo(dos, 'tres'); assert.equal(dibujo(tres), 'tres'); assert.ok(tres.c); assert.equal(dibujo(conDibujo(tres, 'bastones')), 'bastones');
});
test('en la cancha dos se cambian el puesto sin gastar un cambio y cada uno sigue con su número', () => {
    const T = (id: string) => toMatchTeam('rugby', findClub('rugby', id)!), m = new RugbyMatch(T('nat-arg'), T('nat-aus'), { seed: 3, seconds: 240, difficulty: 'normal', human: 0 }), pl = m.teams[0].players, [a, b] = [pl[9].id, pl[14].id];
    assert.ok(m.swap(0, 9, 14)); assert.equal(m.teams[0].players[14].id, a); assert.equal(m.teams[0].players[9].id, b); assert.equal(m.subs[0], 0);
    const x = m.bodies.find((q) => q.team === 0 && q.slot === 14)!; assert.equal(x.p.id, a); assert.equal(m.dorsal(x), 10); assert.equal(m.swap(0, 3, 3), false);
    for (let i = 0; i < 1200; i++) m.step(emptyInput()); assert.equal(new Set(m.teams[0].players.map((p) => p.id)).size, pl.length);
});
test('al que corre para su propio ingoal lo van a buscar y lo alcanzan', () => {
    const T = (id: string) => toMatchTeam('rugby', findClub('rugby', id)!), seg: number[] = [];
    for (let seed = 1; seed <= 6; seed++) {
        const m = new RugbyMatch(T('ar-tala-rugby-club'), T('ar-club-newman'), { seed, seconds: 360, difficulty: 'normal', human: 0 }); let t = 0, n = 0;
        for (let i = 0; i < 9000 && n < 4; i++) { const q = emptyInput(), la = m.phase === 'play' && m.poss === 0 && m.ctl >= 0 && m.ball.holder === m.ctl; if (la) { t++; q.mx = -m.att(0); q.mz = 0.15; q.sprint = true; } else { if (t > 20) { seg.push(t / 60); n++; } t = 0; } m.step(q); }
    }
    seg.sort((a, b) => a - b); assert.ok(seg.length > 10); assert.ok(seg[seg.length >> 1] < 5.5, `la mitad de las veces corre más de ${seg[seg.length >> 1].toFixed(1)} s`);
});
