import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceCup, beginCup, copasEnd, cupEntry, cupGame, cupTeam, newCup, order, playCup, type Cup } from '../season/cups.ts';
import { clubCup, clubCups } from '../season/clubcups.ts';
import { clubEnCopa, ME, newCareer, teamFor } from '../season/club.ts';
import { findClub, STARTERS, type Club } from '../data/model.ts';

const base = { mode: 'relampago', sport: 'rugby', gender: 'm', difficulty: 'normal', seconds: 240 } as const;
const fin = (c: Cup) => { for (let i = 0; i < 60 && !c.champion; i++) c = playCup(c); assert.ok(c.champion); return c; };
const todos = (c: Cup) => new Set([...c.groups.flat(), ...(c.rev ? [...c.rev.pairs.flat(), ...c.rev.fijos] : []), ...c.ko.flatMap((k) => k.pairs.flat())]);
const mio = (seed = 4): Club => { const c = newCareer({ sport: 'rugby', gender: 'm', seed, club: { id: ME, name: 'Los Pinos', short: 'PIN', kit: { a: '#123456', b: '#ffffff', shorts: '#123456', pattern: 'liso' }, level: 50, gender: 'm', group: 'propio' }, region: 'ar' } as Parameters<typeof newCareer>[0]); return clubEnCopa(c); };

test('se elige en lugar de quién se entra, y el resto queda igual', () => {
    const k = clubCup('c-tdi-a')!, me = mio();
    for (const out of ['ar-duendes-r-c', k.zonas![1][3]]) {
        const c = newCup({ ...base, comp: k.id, me, seed: 3, out });
        assert.deepEqual(c.groups, k.zonas!.map((z) => z.map((id) => (id === out ? me.id : id)))); assert.equal(c.sale, out);
        const e = fin(c); assert.equal(order(e).length, 16); assert.deepEqual(advanceCup(e).groups, c.groups);
    }
});
test('sin elegir, sale el que anuncia la pantalla; el clasificado no saca a nadie', () => {
    const me = mio();
    for (const k of clubCups('rugby', 'm')) {
        const o = { ...base, comp: k.id, me, seed: 5 }, e = cupEntry(o); assert.ok(e.sale && e.ids.includes(e.sale), k.id);
        const solo = todos(newCup(o)), elegido = todos(newCup({ ...o, out: e.sale! }));
        assert.deepEqual([...elegido].sort(), [...solo].sort(), k.id); assert.ok(!elegido.has(e.sale!));
        const de = findClub('rugby', e.ids[0])!; assert.equal(cupEntry({ ...o, me: de }).sale, null); assert.equal(newCup({ ...o, me: de, out: e.ids[1] }).sale, undefined);
    }
});
test('en la Libertadores se puede sacar a cualquiera, y la otra copa no repite clubes', () => {
    const me = mio(), o = { ...base, comp: 'c-libertadores', me, seed: 8 }, id = clubCups('rugby', 'm').find((k) => /libertadores/i.test(k.name))!.id, ids = cupEntry({ ...o, comp: id }).ids, out = ids[ids.length - 1];
    const c = newCup({ ...o, comp: id, out }); assert.equal(todos(c).size, 32); assert.ok(!todos(c).has(out));
    const e = fin(c), q = copasEnd(e)!; assert.ok(q.cupos); const n = advanceCup(e); assert.ok(todos(n).has(me.id)); fin(n);
});
test('en la reválida del B se ocupa el lugar del que sale', () => {
    const me = mio(), [a, b] = clubCup('c-tdi-b')!.rev![0], c = newCup({ ...base, comp: 'c-tdi-b', me, seed: 2, out: b });
    assert.deepEqual(c.rev!.pairs[0], [a, me.id]); assert.equal(cupGame(c)!.label, 'Reválida'); assert.equal(order(fin(c)).length, 20);
});
test('el club de Mi Club juega con su plantel y no toca la carrera', () => {
    const c = newCareer({ sport: 'rugby', gender: 'm', seed: 9, club: { id: ME, name: 'Los Pinos', short: 'PIN', kit: { a: '#123456', b: '#ffffff', shorts: '#123456', pattern: 'liso' }, level: 50, gender: 'm', group: 'propio' }, region: 'ar' } as Parameters<typeof newCareer>[0]);
    c.squad[0].energy = 20; c.squad[1].inj = 3;
    const antes = JSON.stringify(c), me = clubEnCopa(c), copa = beginCup(newCup({ ...base, comp: 'c-tdi-a', me, seed: 1 })), t = cupTeam(copa, me.id);
    assert.deepEqual(t.players.slice(0, STARTERS.rugby).map((p) => p.id), teamFor(c, ME).players.slice(0, STARTERS.rugby).map((p) => p.id));
    assert.ok(t.players.every((p) => p.energy === 100 && !p.inj)); assert.equal(JSON.stringify(c), antes); assert.deepEqual(JSON.parse(JSON.stringify(copa)), copa);
});
