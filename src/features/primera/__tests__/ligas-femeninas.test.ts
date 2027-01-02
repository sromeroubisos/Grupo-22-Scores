/* Las ligas femeninas del mundo: clubes propios, de su rama y de su país, y una carrera que se juega entera. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES, leagueById, partOf, systemOf } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { clubsOf, regionsFor } from '../data/regions.ts';
import { advance, autoLineup, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';
import { plansFor } from '../season/caminos.ts';

const NEW = LEAGUES.rugby.filter((l) => l.gender === 'f' && !l.own && !l.id.startsWith('af-'));
/** Las que se juegan enteras en la prueba: una de cada cuatro, para que no tarde de más. */
const JUEGAN = NEW.filter((_, i) => i % 4 === 0);
const year = (c: Career) => { let n = 0; while (!c.closed && n++ < 90) { if (!nextMatch(c)) { c = advance(c, null); continue; } const q = autoLineup(c), r = simulateMine(q); c = advance({ ...q, rng: r.rng }, r.played); } assert.ok(c.closed); return c; };

test('hay ligas femeninas de más de veinte países, y ningún club está en dos', () => {
    assert.ok(NEW.length > 100); assert.ok(new Set(NEW.map((l) => countryOf(l.clubs[0], 'club'))).size > 20); const all = NEW.flatMap((l) => l.clubs); assert.equal(new Set(all).size, all.length); assert.ok(all.length > 600);
    for (const l of NEW) { assert.equal(l.gender, 'f', l.id); assert.ok(l.clubs.length >= 4 && l.clubs.length <= 18, l.id); for (const id of l.clubs) { const c = findClub('rugby', id)!; assert.equal(c.gender, 'f', id); } }
    for (const l of NEW) for (const q of systemOf('rugby', l.id)) assert.equal(q.gender, 'f');
});
test('cada una está en su región, y sus jugadoras son de su país', () => {
    for (const [id, part] of [['auf-super', 'Oceanía'], ['nzf-fpc-dos', 'Oceanía'], ['usf-d1-oeste', 'Norteamérica'], ['cef-celtic', 'Europa'], ['zaf-uno', 'África'], ['brf-liga', 'Sudamérica'], ['clf-liga', 'Sudamérica']] as const) assert.equal(partOf(leagueById('rugby', id)!.zone), part, id);
    for (const [id, land] of [['auf-brumbies', 'AUS'], ['auf-fijian-drua', 'FIJ'], ['nzf-otago', 'NZL'], ['usf-u-stanford', 'USA'], ['cef-clovers', 'IRL'], ['cef-brython-thunder', 'WAL'], ['cef-edinburgh', 'SCO'], ['zaf-valke', 'RSA'], ['itf-villorba', 'ITA'], ['brf-melina', 'BRA'], ['clf-old-green', 'CHI']] as const) { assert.ok(findClub('rugby', id), id); assert.equal(countryOf(id, 'club'), land, id); }
});
test('se puede jugar una carrera en cada una, sin copas inventadas', () => {
    // Inglaterra, Francia y España sí ofrecen una, y dice que es inventada.
    for (const l of JUEGAN) {
        const id = l.clubs[1]; if (!/^(fen|ffr|ef)-/.test(l.id)) assert.ok(plansFor('rugby', 'f', l.id).every((p) => !p.cups?.some((q) => /Europa/.test(q))), l.id);
        const c = year(newCareer({ sport: 'rugby', gender: 'f', club: { ...findClub('rugby', id)! }, from: id, league: l.id, seed: 8 })); assert.equal(nextSeason(c).season, c.season + 1, l.id);
    }
});
test('Mi Club femenino también se puede fundar en Oceanía', () => { assert.ok(regionsFor('rugby', 'f').some((r) => r.id === 'oc')); assert.equal(clubsOf('rugby', 'f', 'oc').length, 47); assert.ok(clubsOf('rugby', 'f', 'na').every((c) => !c.id.startsWith('usf-u-'))); });
