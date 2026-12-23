import test from 'node:test';
import assert from 'node:assert/strict';
import { findClub } from '../data/model.ts';
import { leagueById } from '../data/leagues.ts';
import { cuts, maxCut, PAST } from '../data/past.ts';
import { advance, cupRound, ME, newCareer, nextSeason, standings, titleCut, type Career } from '../season/club.ts';

const KIT = { a: '#0f4c5c', b: '#f2a541', shorts: '#0b2f3a', pattern: 'banda' as const };
const born = (league: string, land: string, past: string[], cut: number, seed = 5): Career => newCareer({ sport: 'rugby', gender: 'm', seed, league, land, past, cut, club: { id: ME, name: 'Halcones', short: 'HAL', kit: KIT, level: 50, gender: 'm', group: 'propio' } });
/** Juega la temporada entera sin jugar a mano y anota las rondas del título. */
function season(c: Career) {
    const seen: { round: string; pairs: [string, string][]; byes: string[] }[] = []; let table: string[] = [];
    while (c.day < c.cal.length) { if (c.cal[c.day].k === 'copa') { if (!seen.length) table = standings(c).map((r) => r.id); seen.push({ round: cupRound(c), pairs: c.cup.pairs, byes: c.cup.byes ?? [] }); } c = advance(c, null); }
    return { c, seen, table };
}

test('El tope de clasificados depende de cuántos juegan', () => {
    assert.deepEqual([4, 5, 6, 7, 8, 9, 10, 12, 17].map(maxCut), [4, 4, 4, 6, 6, 6, 8, 8, 8]);
    assert.deepEqual(cuts(4), [2]); assert.deepEqual(cuts(8), [2, 4, 6]); assert.deepEqual(cuts(10), [2, 4, 6, 8]);
});
test('Con seis clasificados, los dos primeros esperan en la semifinal', () => {
    const { seen, table, c } = season(born('sra', 'ARG', [], 6));
    assert.deepEqual(seen.map((q) => q.round), ['Cuartos de final', 'Semifinal', 'Final']);
    assert.deepEqual(seen[0].byes, table.slice(0, 2));
    assert.deepEqual(seen[0].pairs, [[table[3], table[4]], [table[2], table[5]]]);
    assert.equal(seen[1].pairs[0][0], table[0]); assert.equal(seen[1].pairs[1][0], table[1]);
    assert.ok(c.closed);
});
test('Con dos, cuatro y ocho el cuadro tiene las rondas justas', () => {
    const all = Object.keys(PAST.sra);
    for (const [cut, past, rounds] of [[2, [], 1], [4, [], 2], [8, all, 3]] as [number, string[], number][]) {
        const c = born('sra', 'CHI', past, cut); assert.equal(titleCut(c), cut);
        const r = season(c); assert.equal(r.seen.length, rounds); assert.equal(r.seen.at(-1)!.round, 'Final'); assert.equal(r.seen[0].pairs.length, cut / 2);
    }
});
test('La franquicia entra a los dos torneos y el formato sigue al año siguiente', () => {
    for (const [league, land] of [['sra', 'COL'], ['us-mlr', 'USA'], ['us-mlr', 'CAN']]) {
        const past = Object.keys(PAST[league]), c = born(league, land, past, 8);
        assert.equal(c.divs[0].length, leagueById('rugby', league)!.clubs.length + past.length + 1);
        const next = nextSeason(season(c).c);
        assert.equal(next.season, 2); assert.equal(titleCut(next), 8); assert.deepEqual([...next.divs[0]].sort(), [...c.divs[0]].sort());
        assert.deepEqual(season(born(league, land, past, 8)).c, season(c).c);
    }
});
test('Los de antes existen, con su país, y se puede arrancar en uno', () => {
    for (const l of Object.values(PAST)) for (const id of Object.keys(l)) assert.ok(findClub('rugby', id), id);
    const c = newCareer({ sport: 'rugby', gender: 'm', seed: 3, club: { ...findClub('rugby', 'club-cobras-brasil')! }, from: 'club-cobras-brasil', league: 'sra', past: ['club-cobras-brasil'], cut: 6 });
    assert.equal(c.divs[0].length, 8); assert.equal(c.real!.land, 'BRA'); season(c);
});
test('Al Super Rugby Américas se pueden sumar todos los que lo jugaron', () => {
    const now = leagueById('rugby', 'sra')!.clubs, all = Object.keys(PAST.sra);
    for (const id of ['ceibos', 'corinthians', 'olimpia-lions', 'jaguares-xv', 'cafeteros-pro', 'cobras-brasil', 'american-raptors']) assert.ok(all.includes(`club-${id}`), id);
    assert.ok(all.every((id) => !now.includes(id)));
    const c = born('sra', 'ARG', all, 8), names = c.divs[0].map((id) => findClub('rugby', id)?.short ?? 'HAL');
    assert.equal(names.length, 15); assert.equal(new Set(names).size, 15); season(c);
});
