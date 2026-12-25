import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, findClub } from '../data/model.ts';
import { fate, koSize, leagueBracket, leagueRounds, leagueTables, leagueTeam, newLeague, nextGame, playGame, problem, sideBrackets, type League } from '../season/custom.ts';
import { consolation, keysOf, sizeOf, splitZones, zoneRounds, type Shape } from '../season/formato.ts';
import { table, winnerOf } from '../season/league.ts';

const ids = (n: number) => CLUBS.rugby.filter((c) => c.group === 'sel' && c.gender === 'm').slice(0, n).map((c) => c.id), lv = (id: string) => findClub('rugby', id)!.level;
const open = (n: number, legs: League['legs'], playoff: League['playoff'], shape: Shape, seed = 5) => newLeague({ id: 'x', name: 'x', sport: 'rugby', gender: 'm', teams: ids(n), humans: [], legs, playoff, difficulty: 'normal', seconds: 240, shape }, seed);
const whole = (l: League) => { let q = l; for (let i = 0; i < 900 && nextGame(q); i++) q = playGame(q, []); return q; };

test('formatos: las conferencias juegan lo que dice el formato, sin que nadie juegue dos veces el mismo día', () => {
    const Z = [0, 1, 2].map((k) => Array.from({ length: 5 }, (_, i) => `${'ABC'[k]}${i}`));
    // El Super Rugby de 2011: ida y vuelta en la conferencia y cuatro de los cinco de cada una de las otras.
    const R = zoneRounds(Z, 2, 4), n = new Map<string, number>(), home = new Map<string, number>();
    for (const d of R) { const on = d.flat(); assert.equal(new Set(on).size, on.length); for (const [h, a] of d) { home.set(h, (home.get(h) ?? 0) + 1); for (const id of [h, a]) n.set(id, (n.get(id) ?? 0) + 1); } }
    for (const id of Z.flat()) { assert.equal(n.get(id), 16, id); assert.ok(home.get(id)! >= 5 && home.get(id)! <= 11, `${id}: ${home.get(id)} de local`); }
    assert.ok(R.length <= 21, `${R.length} fechas`);
    assert.equal(zoneRounds([Z[0]], 3).length, 15); assert.equal(zoneRounds([['a', 'b', 'c']], 2).flat().length, 6);
});

test('formatos: cuatro zonas, cuartos cruzados, tercer puesto y copas de consuelo', () => {
    const t = ids(16), shape: Shape = { zones: splitZones(t, 4, lv), third: true, cups: consolation(8, 8, 1) }, a = open(16, 1, 8, shape);
    assert.equal(problem({ name: 'x', teams: t, legs: 1, playoff: 8, shape }), null);
    assert.deepEqual(keysOf(shape, 8), [['A1-B2', 'C1-D2', 'B1-A2', 'D1-C2']]); assert.equal(koSize(a), 8);
    const q = whole(a), T = leagueTables(q);
    assert.deepEqual(q.ko.map((k) => k.pairs.length), [4, 2, 1]); assert.deepEqual(q.side!.map((c) => c.map((k) => k.pairs.length)), [[4, 2, 1]]);
    assert.deepEqual(q.ko[0].pairs[0], [T[0][0].id, T[1][1].id]); assert.equal(q.third!.results.length, 1); assert.ok(q.champion);
    // Los de la copa de consuelo no jugaron la grande, y entre las dos están todos.
    const big = q.ko[0].pairs.flat(), low = q.side![0][0].pairs.flat(); assert.equal(new Set([...big, ...low]).size, 16);
    assert.deepEqual(whole(a), q); assert.deepEqual(JSON.parse(JSON.stringify(q)), q);
    assert.equal(leagueBracket(q).length, 3); assert.deepEqual(sideBrackets(q).map((s) => s.name), ['Tercer puesto', 'Copa de Plata']);
    assert.equal(fate(q, q.champion!), 'Campeón'); assert.equal(fate(q, winnerOf(q.side![0][2].results[0])), 'Ganaste la Copa de Plata'); assert.equal(fate(q, winnerOf(q.third!.results[0])), 'Tercer puesto');
    for (const id of t) assert.ok(fate(q, id), id);
});

test('formatos: el Mundial de 1999, con repechaje para los segundos y el mejor tercero', () => {
    const t = ids(20), keys = [['B2-C2', 'A2-D2', 'E2-M1'], ['A1-W2', 'B1-E1', 'C1-W3', 'D1-W1']], shape: Shape = { zones: splitZones(t, 5, lv), pass: 2, keys, third: true, pts: [3, 2, 1], plain: true };
    assert.equal(sizeOf(keys), 11);
    const q = whole(open(20, 1, 8, shape)), T = leagueTables(q);
    assert.deepEqual(q.ko.map((k) => k.pairs.length), [3, 4, 2, 1]); assert.equal(q.ko[0].pairs[2][0], T[4][1].id);
    assert.ok(T.some((z) => z[2].id === q.ko[0].pairs[2][1])); assert.equal(q.ko[1].pairs[2][1], winnerOf(q.ko[0].results[2]));
    assert.ok(T.flat().every((r) => r.bonus === 0 && r.pts === r.g * 3 + r.e * 2 + r.p)); assert.equal(leagueBracket(q)[0].name, 'Repechaje');
});

test('formatos: los que pierden los cuartos juegan la copa de plata', () => {
    const t = ids(16), shape: Shape = { zones: splitZones(t, 4, lv), seven: true, cups: [{ name: 'Copa de Plata', keys: [['L1-L2', 'L3-L4']] }] }, q = whole(open(16, 1, 8, shape));
    const out = q.ko[0].results.map((r) => (winnerOf(r) === r.h ? r.a : r.h)); assert.deepEqual(q.side![0][0].pairs.flat(), out);
    assert.equal(leagueTeam(q, t[0], []).tactics.formation, 'seven'); assert.equal(leagueTeam(q, t[0], []).players.length, 12);
});

test('formatos: con seis clasificados los dos primeros esperan, y dos de la misma conferencia no se cruzan de entrada', () => {
    const t = ids(15), shape: Shape = { zones: splitZones(t, 3, lv), pass: 1, cross: 4 };
    for (let s = 1; s < 8; s++) {
        const q = whole(open(15, 2, 6, shape, s)), T = leagueTables(q), first = T.map((z) => z[0].id), days = leagueRounds(q);
        assert.equal(days.flat().length, 15 * 16 / 2); assert.deepEqual(q.ko.map((k) => k.pairs.length), [2, 2, 1]);
        for (const [h] of q.ko[1].pairs) assert.ok(first.includes(h));
        const zone = (id: string) => T.findIndex((z) => z.some((r) => r.id === id)), same = q.ko[0].pairs.filter(([h, a]) => zone(h) === zone(a)); assert.ok(same.length < 2);
    }
});

test('formatos: avisa lo que no se puede jugar', () => {
    const t = ids(8), z = splitZones(t, 2, lv), why = (o: { legs?: number; playoff?: number; shape?: Shape }) => problem({ name: 'x', teams: t, legs: 1, playoff: 4, ...o });
    assert.equal(why({ shape: { zones: z } }), null); assert.ok(why({ shape: { zones: z }, playoff: 0 })); assert.ok(why({ shape: { zones: [z[0]] } })); assert.ok(why({ shape: { zones: z }, legs: 0 })); assert.ok(why({ playoff: 16 }));
});

test('formatos: se puede jugar con las reglas de otra época', () => {
    const r = [{ h: 'a', a: 'b', hs: 20, as: 16, ht: 4, at: 2 }, { h: 'b', a: 'c', hs: 9, as: 9, ht: 0, at: 0 }], t = table('rugby', ['a', 'b', 'c'], r, false, false, { pts: [2, 1, 0], plain: true });
    assert.deepEqual(t.map((q) => [q.id, q.pts, q.bonus]), [['a', 2, 0], ['c', 1, 0], ['b', 1, 0]]);
    const old = whole(open(4, 1, 0, { tryPts: 3 })), now = whole(open(4, 1, 0, {})), sum = (l: League) => l.results.reduce((n, q) => n + q.hs + q.as, 0);
    assert.ok(sum(old) < sum(now));
});
