import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById, LEAGUES } from '../data/leagues.ts';
import { CLUBS, findClub, STARTERS } from '../data/model.ts';
import { advance, clubOf, ME, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';

/** Las ligas que salieron de los torneos argentinos cargados en la base (`scripts/primera/fuente/ligas-argentina.txt`). */
const NEW = ['ar-nea-desarrollo', 'ar-litoral-entre-rios', 'ar-litoral-santa-fe', 'ar-litoral-rosario', 'ar-noa-santiago', 'ar-noa-salta-jujuy', 'ar-noa-andina-desarrollo', 'ar-oeste-bronce', 'ar-pampeana-uroba', 'ar-pampeana-uroba-segunda', 'ar-pampeana-sur', 'ar-pampeana-mar-del-plata', 'ar-patagonia-cordillerano', 'ar-urba-formativo', 'ar-urba-formativo-primera', 'ar-urba-universitario',
    'af-urba-desarrollo', 'af-litoral', 'af-nea', 'af-noa', 'af-noa-santiago', 'af-cuyo', 'af-pampeana', 'af-patagonia'];
const day = (c: Career) => { const m = nextMatch(c), s = m && (m.h === ME || m.a === ME) ? simulateMine(c) : null; return advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); };

test('el segundo club de Posadas está en el Regional del Nordeste, y no es el equipo histórico', () => {
    const c = findClub('rugby', 'ar-tacuru-de-posadas')!; assert.ok(c); assert.match(c.name, /^Posadas /); assert.equal(c.gender, 'm'); assert.ok(leagueById('rugby', 'ar-nea-bc')!.clubs.includes(c.id)); assert.ok(findClub('rugby', 'vint-tacuru'));
});
test('cada liga nueva tiene con quién jugar y ningún club está en dos', () => {
    const at = new Map<string, string>();
    for (const l of LEAGUES.rugby) if (/^a[rf]-/.test(l.id)) for (const id of l.clubs) { assert.ok(!at.has(id), `${id}: ${at.get(id)} y ${l.id}`); at.set(id, l.id); }
    for (const id of NEW) { const l = leagueById('rugby', id)!; assert.ok(l, id); assert.ok(l.clubs.length >= 4 && l.clubs.length <= 20, `${id} ${l.clubs.length}`); assert.ok(l.clubs.every((q) => findClub('rugby', q)?.gender === (id.startsWith('af-') ? 'f' : 'm')), id); }
    const names = CLUBS.rugby.filter((c) => /^a[rf]-/.test(c.id)).map((c) => `${c.name} ${c.gender}`); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
for (const part of [0, 1, 2]) test(`una temporada entera en cada liga nueva, y arranca la siguiente (${part + 1})`, () => {
    for (const id of NEW.filter((_, i) => i % 3 === part)) {
        const l = leagueById('rugby', id)!, me = l.clubs[l.clubs.length - 1], you = findClub('rugby', me)!;
        let c = newCareer({ sport: 'rugby', gender: you.gender, club: { ...you }, from: me, league: id, seed: 11 }); assert.equal(clubOf(c, ME).name, you.name);
        for (let n = 0; !c.closed && n < 80; n++) { assert.ok(c.squad.length >= STARTERS.rugby); c = day(c); }
        assert.ok(c.closed, id); const n = nextSeason(c); assert.equal(n.season, c.season + 1, id); assert.ok(n.divs[n.div].includes(ME), id);
    }
});
