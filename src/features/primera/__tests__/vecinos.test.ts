/* Las ligas de los países vecinos: se juegan, y el plantel es de cada país. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emblemOf } from '../data/emblems.ts';
import { leagueById, systemOf, tops } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { newCareer, others } from '../season/club.ts';

const PLACES = [['uy-primera', 'URU', 13, 2], ['cl-top10', 'CHI', 10, 4], ['br-super12', 'BRA', 12, 4], ['py-primera', 'PAR', 6, 1], ['co-liga', 'COL', 10, 1], ['pe-liga', 'PER', 17, 1], ['bo-liga', 'BOL', 8, 1], ['mx-liga', 'MEX', 15, 1], ['ec-liga', 'ECU', 6, 1], ['ve-liga', 'VEN', 7, 1], ['cr-liga', 'CRC', 4, 1]] as const;
const start = (league: string, seed = 3) => { const l = leagueById('rugby', league)!, id = l.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed }); };

test('cada país tiene su liga, su pirámide y su emblema', () => {
    const top = tops('rugby', 'm').map((l) => l.id), seen = new Set<string>();
    for (const [id, land, n, steps] of PLACES) {
        assert.ok(top.includes(id)); assert.equal(systemOf('rugby', id).length, steps); assert.equal(leagueById('rugby', id)!.clubs.length, n);
        for (const l of systemOf('rugby', id)) for (const c of l.clubs) { assert.equal(countryOf(c, 'club'), land); assert.ok(findClub('rugby', c)); }
        const l = leagueById('rugby', id)!; seen.add(emblemOf({ sport: 'rugby', name: l.name, zone: l.zone }).key);
    }
    assert.equal(seen.size, PLACES.length);
});
test('la carrera arranca con gente del país y con el calendario completo', () => {
    for (const [id, land, n] of PLACES) {
        const c = start(id); assert.equal(c.real!.land, land); assert.ok(c.squad.every((p) => p.from === land));
        // Uruguay: una rueda y después siguen los siete primeros. Las demás, según las vueltas de su formato.
        const dias = c.cal.filter((d) => d.k === 'liga').length; if (id === 'uy-primera') assert.equal(dias, 13 + 7); else if (!leagueById('rugby', id)!.fmt) assert.equal(dias, (n - 1 + n % 2) * (n <= 4 ? 4 : 2), id); else assert.ok(dias >= 6, `${id}: ${dias}`);
        assert.ok(others(c).some((t) => t.group === 'pais')); assert.ok(!others(c).some((t) => t.id === id));
    }
    const c = start('cl-tercera'); assert.equal(c.real!.tiers[c.div].name, 'Tercera División');
});
