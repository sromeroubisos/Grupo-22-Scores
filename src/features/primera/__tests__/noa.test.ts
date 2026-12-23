import test from 'node:test';
import assert from 'node:assert/strict';
import { leagueById, systemOf, zoneOf } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { advance, autoLineup, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';

const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };

test('la pirámide del NOA está completa y se juega desde abajo', () => {
    const sys = systemOf('rugby', 'ar-noa-desarrollo');
    assert.deepEqual(sys.map((l) => l.id), ['ar-noa-a', 'ar-noa-b', 'ar-noa-c', 'ar-noa-desarrollo']);
    for (const l of sys) { assert.ok(l.clubs.length >= 6, l.name); for (const c of l.clubs) assert.ok(findClub('rugby', c), c); }
    assert.ok(/Tucumán/.test(zoneOf('ar-huirapuca'))); assert.equal(zoneOf('nat-arg'), '');
    assert.ok(leagueById('rugby', 'ar-noa-a')!.clubs.includes('ar-los-tarcos'));
});
test('en cada división del NOA se juegan dos temporadas enteras', () => {
    for (const id of ['ar-noa-a', 'ar-noa-b', 'ar-noa-c', 'ar-noa-desarrollo']) {
        const l = leagueById('rugby', id)!, club = findClub('rugby', l.clubs[1])!;
        let c = newCareer({ sport: 'rugby', gender: 'm', club, from: club.id, league: id, seed: 7 });
        for (let y = 0; y < 2; y++) { for (let i = 0; !c.closed && i < 200; i++) c = day(c); assert.ok(c.closed, id); c = nextSeason(c); }
    }
});
