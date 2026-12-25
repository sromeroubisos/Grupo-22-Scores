/* Las universidades de Estados Unidos: el ranking se mueve en cada fecha y el nacional se juega el mismo año. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { advance, autoLineup, ME, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';
import { circuitOf, cupFor, jointOf } from '../season/clubcups.ts';
import { nextGame, playGame } from '../season/custom.ts';
import { nationalNow, nationalOf, nationalOn, openNational, qualified, sealNational, setNational, YOU } from '../season/nacional.ts';

const start = (league: string, k = 0, seed = 3) => { const id = leagueById('rugby', league)!.clubs[k]; return newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed }); };
const play = (c: Career, days = 80) => { let n = 0; while (!c.closed && n++ < days) { if (!nextMatch(c)) { c = advance(c, null); continue; } const q = autoLineup(c), r = simulateMine(q); c = advance({ ...q, rng: r.rng }, r.played); } return c; };
const PREFS = { difficulty: 'normal', seconds: 240 } as const;

test('cada circuito tiene su ranking, y entran los campeones y los mejores ubicados', () => {
    for (const [league, name, size, leagues] of [['us-d1a-california', 'Nacional D1A', 16, 6], ['us-ncr-arc', 'Nacional NCR', 8, 3], ['us-d1aa-sur', 'Nacional D1AA', 16, 7]] as const) {
        assert.equal(circuitOf(league)?.name, name); assert.equal(jointOf(league), undefined); assert.equal(cupFor('rugby', league, 1, true), null);
        for (const c of [start(league), play(start(league), 5), play(start(league))]) {
            const q = nationalOf(c)!; assert.equal(q.circuit.size, size); assert.equal(q.champs.length, leagues); assert.equal(q.inn.length, size); assert.equal(new Set(q.rank.map((r) => r.id)).size, q.rank.length);
            for (const id of q.champs) assert.ok(q.inn.includes(id), id);
            // Fuera de los campeones, no entra nadie con otro mejor ubicado afuera.
            const out = q.rank.findIndex((r) => !q.inn.includes(r.id)), last = q.rank.findLastIndex((r) => q.inn.includes(r.id) && !q.champs.includes(r.id)); assert.ok(out > last);
            assert.equal(q.done, !!c.closed); assert.equal(nationalOn(c), !!c.closed); assert.equal(q.rank.reduce((v, r) => v + r.up, 0), 0);
        }
    }
    for (const id of ['us-mlr', 'us-arp', 'ar-urba-top14', 'nz-npc']) { assert.equal(circuitOf(id), undefined, id); assert.equal(nationalOf(start(id)), null, id); }
});
test('ganar hace subir, y más si es contra uno de arriba', () => {
    let c = start('us-d1a-california', 1), up = 0, down = 0;
    for (let n = 0; n < 12; n++) { const was = nationalOf(c)!.rank.findIndex((r) => r.id === ME), g = nextMatch(c); c = play(c, 1); const now = nationalOf(c)!.rank.findIndex((r) => r.id === ME), r = c.results.findLast((q) => q.h === ME || q.a === ME); if (!g || !r) continue; const won = r.h === ME ? r.hs > r.as : r.as > r.hs; if (won && now < was) up++; if (!won && now > was) down++; }
    assert.ok(up + down > 2, `${up} ${down}`);
});
test('el nacional se juega con el año cerrado, se cobra una vez y no toca la liga del año que viene', () => {
    let c = play(start('us-d1a-california', 1)); assert.ok(qualified(c)); const was = c.credits;
    c = openNational(c, PREFS); let l = nationalNow(c)!.l; const q = nationalOf(c)!, id = (x: string) => (x === ME ? YOU : x);
    assert.equal(l.teams.length, 16); assert.deepEqual(l.ko[0].pairs[0], [id(q.inn[0]), id(q.inn[15])]); assert.deepEqual(l.humans, [YOU]); assert.equal(openNational(c, PREFS), c);
    while (nextGame(l)) { const g = nextGame(l)!, mine = g.h === YOU || g.a === YOU; l = playGame(l, [], mine ? { h: g.h, a: g.a, hs: g.h === YOU ? 30 : 10, as: g.a === YOU ? 30 : 10, ht: 0, at: 0, w: g.h === YOU ? 0 : 1 } as never : undefined); c = setNational(c, l); }
    assert.equal(l.champion, YOU); assert.ok(c.credits > was); assert.deepEqual(c.closed!.cups, ['Nacional D1A']); assert.equal(c.closed!.rec!.copas.at(-1)!.w[0], ME);
    const paid = c.credits; assert.equal(setNational(c, l).credits, paid); assert.equal(sealNational(c).credits, paid);
    const n = nextSeason(sealNational(c)); assert.equal(n.nat, undefined); assert.equal(n.champs, null); assert.equal(JSON.stringify(JSON.parse(JSON.stringify(n))), JSON.stringify(n));
});
test('si no se juega o no se entró, se simula y queda el campeón', () => {
    const c = play(start('us-d1a-california', 1)), a = sealNational(c), b = sealNational(c); assert.deepEqual(a, b); assert.ok(nationalNow(a)!.l.champion); assert.equal(a.closed!.rec!.copas.at(-1)!.t, 'Nacional D1A');
    let low = play(start('us-d1aa-corazon', 5)); for (let y = 0; y < 5 && qualified(low); y++) low = play(nextSeason(sealNational(low)));
    if (!qualified(low)) { const e = sealNational(low); assert.equal(e.credits, low.credits); assert.equal(e.closed!.rec!.otros[0][0], 'Nacional D1AA'); assert.deepEqual(nationalNow(e)!.l.humans, []); }
    const ar = play(start('uy-primera')); assert.equal(sealNational(ar), ar);
});
