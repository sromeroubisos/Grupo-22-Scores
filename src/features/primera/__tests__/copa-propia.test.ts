import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS } from '../data/model.ts';
import { zoneOf } from '../data/leagues.ts';
import { completar, cruces, deCruces, edicion, otraEdicion, sortear, sortearZonas } from '../season/copa.ts';
import { fate, leagueBracket, newLeague, nextGame, playGame, problem, sideBrackets, type League } from '../season/custom.ts';
import { shapeFrom, type Form } from '../season/forma.ts';

const pool = CLUBS.rugby.filter((c) => c.gender === 'm' && c.group === 'sel').sort((a, b) => b.level - a.level || a.id.localeCompare(b.id)), level = (id: string) => pool.find((c) => c.id === id)!.level;
const KO: Form = { legs: 0, zones: 1, cross: 0, playoff: 4, third: false, cups: 0, rule: 'hoy', tryPts: 5, seven: false };
const make = (n: number, f: Form, draw: 'nivel' | 'azar' | 'mano' = 'nivel', seed = 7): League => {
    const raw = pool.slice(0, n).map((c) => c.id), ids = sortear(raw, draw, level, seed), o = shapeFrom('rugby', f, ids, level, undefined, f.zones > 1 ? sortearZonas(raw, f.zones, draw, level, seed) : undefined);
    assert.equal(problem({ name: 'x', teams: ids, legs: o.legs, playoff: o.playoff, shape: o.shape }), null, `${n} equipos`);
    return newLeague({ id: 'copa-x', name: 'x', sport: 'rugby', gender: 'm', teams: ids, humans: [ids[0]], ...o, difficulty: 'normal', seconds: 360, copa: { metal: 'plata', draw } }, seed);
};
const whole = (l: League) => { let q = l; for (let i = 0; i < 900 && nextGame(q); i++) q = playGame(q, []); assert.ok(q.champion); return q; };

test('una copa directa se juega con cualquier cantidad de 4 a 32, y juegan todos', () => {
    for (let n = 4; n <= 32; n++) for (const cups of [0, 1]) {
        const l = whole(make(n, { ...KO, third: true, cups })), main = l.ko.flatMap((k) => k.results);
        assert.equal(main.length, n - 1, `${n}: en un mata-mata queda uno afuera por partido`);
        assert.equal(new Set(main.flatMap((r) => [r.h, r.a])).size, n); assert.equal(leagueBracket(l).at(-1)!.games.length, 1);
        for (const id of l.teams) assert.ok(fate(l, id), `${n}: ${id} sin final`);
        assert.ok(l.third?.results.length);
    }
});
test('sin ser 4, 8, 16 o 32, los mejores pasan directo', () => {
    const l = make(12, KO), first = new Set(l.ko[0].pairs.flat());
    assert.equal(l.ko[0].pairs.length, 4); for (const c of pool.slice(0, 4)) assert.ok(!first.has(c.id), c.name);
});
test('la Copa de Plata de una copa directa es de los que pierden en la primera ronda', () => {
    const l = whole(make(8, { ...KO, cups: 1 })), lost = l.ko[0].results.map((r) => (l.ko[1].pairs.flat().includes(r.h) ? r.a : r.h));
    assert.deepEqual(new Set(l.side![0][0].pairs.flat()), new Set(lost)); assert.equal(sideBrackets(l).at(-1)!.name, 'Copa de Plata');
    assert.equal(make(5, { ...KO, cups: 1 }).shape?.cups, undefined);
});
test('mover los cruces a mano deja justo esos cruces', () => {
    for (const n of [4, 6, 7, 8, 12, 16, 23, 32]) {
        const ids = pool.slice(0, n).map((c) => c.id), z = cruces(ids); assert.deepEqual(deCruces(z), ids);
        const a = z[0].ids[0], b = z.at(-1)!.ids[0], moved = z.map((g) => ({ ...g, ids: g.ids.map((x) => (x === a ? b : x === b ? a : x)) }));
        assert.deepEqual(cruces(deCruces(moved)), moved);
    }
});
test('el sorteo sale igual con la misma semilla y no pierde a nadie', () => {
    const ids = pool.slice(0, 16).map((c) => c.id);
    for (const how of ['nivel', 'azar'] as const) { const z = sortearZonas(ids, 4, how, level, 3); assert.deepEqual(z, sortearZonas(ids, 4, how, level, 3)); assert.deepEqual(z.flatMap((g) => g.ids).sort(), ids.slice().sort()); assert.ok(z.every((g) => g.ids.length === 4)); }
    assert.notDeepEqual(sortear(ids, 'azar', level, 3), sortear(ids, 'azar', level, 4));
});
test('completar suma equipos del mismo tipo sin sacar los elegidos', () => {
    const all = CLUBS.rugby.filter((c) => c.gender === 'm'), one = all.find((c) => c.group === 'club' && zoneOf(c.id))!;
    for (const how of ['nivel', 'mejores', 'zona', 'azar'] as const) { const l = completar(all, [one], 16, how, zoneOf, 5); assert.equal(l.length, 16); assert.equal(l[0].id, one.id); assert.equal(new Set(l.map((c) => c.id)).size, 16); assert.ok(l.every((c) => c.group === 'club')); }
});
test('otra edición guarda al campeón, repite el formato y se puede jugar entera', () => {
    for (const draw of ['nivel', 'azar', 'mano'] as const) for (const f of [KO, { ...KO, legs: 1 as const, zones: 4 }]) {
        const a = whole(make(16, f, draw)), b = otraEdicion(a, [], 99); assert.deepEqual(b.past, [edicion(a, [])]);
        assert.equal(b.champion, null); assert.deepEqual(b.teams.slice().sort(), a.teams.slice().sort()); assert.deepEqual(b.copa, a.copa);
        if (draw === 'mano') assert.deepEqual(b.shape?.zones?.map((z) => z.ids.slice().sort()), a.shape?.zones?.map((z) => z.ids.slice().sort()));
        assert.equal(otraEdicion(whole(b), [], 100).past!.length, 2);
    }
});
