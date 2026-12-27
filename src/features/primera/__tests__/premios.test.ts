/* Los premios de fin de temporada, los récords del club y los que rinden en dos puestos. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestTeam, CLUBS, juegaDe, makeSquad, nameOf, otroPuesto, ovr, ovrAt, slotsOf, toMatchTeam, type Player } from '../data/model.ts';
import { advance, autoLineup, ME, newCareer, nextMatch, nextSeason, simulateMine, standings, suyos, teamFor, type Career } from '../season/club.ts';
import { JOVEN, premiosDe, propios } from '../season/premios.ts';
import { anotar, pasaron, topes, type Records } from '../season/records.ts';
import { scorers, topBy, works } from '../season/scorers.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const start = (seed = 7): Career => newCareer({ sport: 'rugby', gender: 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
test('los premios salen de las mismas cuentas que las tablas, y siempre son los mismos', () => {
    let c = start(); for (let i = 0; i < 6; i++) c = day(c);
    const orden = standings(c).map((r) => r.id), of = (id: string) => teamFor(c, id), a = premiosDe('rugby', c.results, of, 3, orden)!, b = premiosDe('rugby', c.results, of, 3, orden)!;
    assert.deepEqual(a, b); assert.equal(a.xv!.length, 15); assert.equal(new Set(a.xv!.map((q) => `${q[2]}|${q[0]}`)).size, 15);
    slotsOf('rugby', 'xv').forEach((s, i) => { const [id, , team] = a.xv![i]; assert.equal(of(team).players.find((p) => p.id === id)!.pos, s.pos); });
    const top = topBy(scorers('rugby', c.results, of, 3), 'n', 1)[0]; assert.equal(a.gol![3], top.n);
    assert.equal(a.tac![3], Math.max(...works('rugby', c.results, of, 3).map((q) => q.tackles)));
    if (a.rev) assert.ok(of(a.rev[2]).players.find((p) => p.id === a.rev![0])!.age <= JOVEN);
    assert.equal(orden.reduce((n, id) => n + propios(a, id).xv, 0), 15); assert.equal(premiosDe('rugby', [], of, 3, orden), null);
});

test('al cerrar el año quedan los premios, y el equipo ideal no se guarda para siempre', () => {
    let c = start(11); for (let i = 0; i < 80 && !c.closed; i++) c = day(c);
    assert.ok(c.closed?.aw?.mvp[1]); assert.ok(c.closed!.aw!.xv!.length === 15); assert.ok(JSON.stringify(c.closed!.aw).length < 2500);
    assert.deepEqual(JSON.parse(JSON.stringify(c)), c); assert.ok(c.rec?.golpe || c.rec?.anio); assert.ok(suyos(c).length >= c.squad.length);
    const n = nextSeason(c), h = n.history.at(-1)!; assert.equal(h.aw!.mvp[1], c.closed!.aw!.mvp[1]); assert.equal(h.aw!.xv, undefined); assert.ok(c.closed!.aw!.xv, 'no toca la partida de antes');
});

const uno = (id: string, pj: number, g: number) => ({ id, name: id, pj, g });
test('el récord se anuncia el día que se rompe, una sola vez', () => {
    assert.deepEqual(pasaron('rugby', [uno('a', 40, 20), uno('b', 30, 20)], [uno('a', 40, 20), uno('b', 31, 21)]), ['Récord del club: b llegó a 21 tries y pasó a a.']);
    assert.deepEqual(pasaron('rugby', [uno('a', 40, 20), uno('b', 31, 21)], [uno('a', 40, 20), uno('b', 32, 22)]), []);
    assert.deepEqual(pasaron('rugby', [uno('a', 4, 2), uno('b', 3, 2)], [uno('a', 4, 2), uno('b', 4, 3)]), [], 'con números chicos no es noticia');
    assert.equal(topes([]).g, undefined);
});
test('la racha y la goleada quedan guardadas', () => {
    const r: Records = {}, q = (racha: number, my = 20, his = 15) => anotar(r, 'rugby', { season: 2, racha, my, his, rival: 'X', squad: [] });
    const dichas = [1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => q(n).length); assert.deepEqual(dichas, [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0]);
    assert.equal(r.racha!.n, 9); assert.equal(q(0, 60, 3)[0], 'Récord del club: la mayor diferencia de la historia, 60 a 3 contra X.'); assert.deepEqual(q(0, 50, 3), []); assert.equal(r.golpe!.r, '60-3');
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
});

test('uno de cada tres rinde en otro puesto, siempre el mismo y sin pasar al propio', () => {
    const l = CLUBS.rugby.slice(0, 60).flatMap((c) => toMatchTeam('rugby', c).players), dos = l.filter(otroPuesto);
    assert.ok(dos.length > l.length * 0.22 && dos.length < l.length * 0.45, `${dos.length} de ${l.length}`);
    for (const p of dos) { const q = otroPuesto(p)!; assert.ok(juegaDe(p, q)); assert.ok(ovrAt(p, q) <= ovr(p) && ovrAt(p, q) >= ovr(p) - 3, nameOf(p)); assert.equal(otroPuesto({ ...p, id: 'yo-9' } as Player), q); }
    const p = dos[0]; assert.equal(otroPuesto({ ...p, pos2: null }), null); assert.equal(otroPuesto({ ...p, pos: 'AP', pos2: 'CE' }), 'CE'); assert.equal(otroPuesto({ ...p, pos: 'AP', pos2: 'AP' }), null); assert.equal(otroPuesto({ ...p, pos: 'AP', pos2: 'XX' as never }), null);
    assert.ok(CLUBS.hockey.slice(0, 20).flatMap((c) => toMatchTeam('hockey', c).players).every((q) => q.pos !== 'AR' || !otroPuesto(q)));
});
test('si en un puesto no queda nadie, entra el que también juega de eso', () => {
    const l = makeSquad('rugby', 'dos', 70, 'm', 'xv').map((p) => ({ ...p, pos2: null as Player['pos2'] })), ces = l.filter((p) => p.pos === 'CE'); for (const p of ces) p.pos2 = 'AP';
    for (const p of l) if (p.pos === 'AP') p.inj = 3;
    const t = bestTeam('rugby', l, 'xv'), i = slotsOf('rugby', 'xv').findIndex((s) => s.pos === 'AP'); assert.ok(ces.length > 2); assert.equal(t[i].pos, 'CE'); assert.equal(new Set(t.map((p) => p.id)).size, l.length);
});
