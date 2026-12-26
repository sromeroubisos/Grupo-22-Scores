import test from 'node:test';
import assert from 'node:assert/strict';
import { HOME_LEAGUE, leagueById, systemOf } from '../data/leagues.ts';
import { CLUBS, findClub } from '../data/model.ts';
import { paisesDe } from '../data/paises.ts';
import { clubCup } from '../season/clubcups.ts';
import { FIRST } from '../season/noa.ts';
import { advance, autoLineup, divisionName, ME, newCareer, nextMatch, nextSeason, simulateMine, standings, type Career } from '../season/club.ts';
import { cupRounds, newCup } from '../season/cups.ts';

const CORD = 'ar-patagonia-cordillerano', TOP = 'ar-patagonia-regional';
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const year = (c: Career) => { for (let i = 0; !c.closed && i < 200; i++) c = day(c); assert.ok(c.closed); return c; };

test('el Cordillerano está entre el Alto Valle y el Regional, y Pehuenes lo juega', () => {
    const l = leagueById('rugby', CORD)!; assert.equal(l.up, TOP); assert.equal(leagueById('rugby', 'ar-patagonia-alto-valle')!.up, CORD);
    assert.ok(l.clubs.includes('ar-pehuenes')); assert.equal(l.clubs.length, 7);
    for (const id of l.clubs) assert.ok(findClub('rugby', id), id);
    for (const id of ['ar-marabunta-r-c', 'ar-neuquen-r-c', 'ar-roca-r-c']) assert.equal(HOME_LEAGUE[id], CORD);
    const sys = systemOf('rugby', TOP).flatMap((q) => q.clubs); assert.equal(new Set(sys).size, sys.length);
});
test('Pehuenes no juega la Liga Norte Grande, que son los ocho de Salta y Santiago', () => {
    const lng = clubCup('c-norte-grande')!; assert.deepEqual(lng.teams.slice().sort(), FIRST[1].slice().sort()); assert.ok(!lng.teams.includes('ar-pehuenes'));
});
test('en el selector, la Patagonia muestra el Cordillerano', () => {
    const z = paisesDe('rugby', 'm', CLUBS.rugby).find((q) => q.code === 'ARG')!.cartas.find((q) => q.id === TOP)!;
    assert.ok(z.ligas.find((q) => q.id === CORD)!.clubs.includes('ar-pehuenes'));
});
test('las dos copas se arman con su formato', () => {
    const start = (comp: string, id: string) => newCup({ mode: 'relampago', comp, sport: 'rugby', gender: 'm', me: findClub('rugby', id)!, difficulty: 'normal', seconds: 240, seed: 9 });
    const a = start('c-cordillerano', 'ar-pehuenes'); assert.equal(a.groups.length, 1); assert.equal(a.groups[0].length, 7); assert.equal(a.advance, 4); assert.equal(cupRounds(a).flat().length, 21);
    const b = start('c-norte-grande', 'ar-jockey-club-salta'); assert.equal(b.groups[0].length, 8); assert.equal(b.advance, 0); assert.equal(cupRounds(b).length, 7);
});
test('el campeón del Cordillerano sube al Regional, y el que baja del Regional vuelve al Cordillerano', () => {
    const club = findClub('rugby', 'ar-san-martin-de-los-andes')!; let up = false, down = false;
    for (let seed = 1; seed <= 12 && !(up && down); seed++) {
        let c = newCareer({ sport: 'rugby', gender: 'm', club, from: club.id, league: CORD, seed });
        for (let y = 0; y < 4; y++) {
            c = year(c); const at = divisionName(c.div, c), first = standings(c)[0].id === ME; c = nextSeason(c);
            if (at === 'Torneo Cordillerano' && first) { assert.equal(divisionName(c.div, c), 'Regional Patagónico'); up = true; }
            const i = c.real!.tiers.findIndex((t) => t.id === CORD); if (['ar-marabunta-r-c', 'ar-neuquen-r-c', 'ar-roca-r-c'].some((id) => c.divs[i].includes(id))) down = true;
            assert.equal(new Set(c.divs.flat()).size, c.divs.flat().length);
        }
    }
    assert.ok(up, 'nunca subió'); assert.ok(down, 'nunca bajó ninguno del Alto Valle');
});
