/* Las ligas de clubes y universidades del resto del mundo: están, se juegan y no llenan la pantalla de los demás. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emblemOf } from '../data/emblems.ts';
import { LEAGUES, leagueById, partOf, systemOf, tops } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { isInner, landZone, WITHIN } from '../data/within.ts';
import { advance, autoLineup, newCareer, nextMatch, nextSeason, others, simulateMine, type Career } from '../season/club.ts';
import { cupFor, cupRivals, jointOf } from '../season/clubcups.ts';

const start = (league: string, seed = 3) => { const id = leagueById('rugby', league)!.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed }); };
const year = (c: Career) => { let n = 0; while (!c.closed && n++ < 80) { if (!nextMatch(c)) { c = advance(c, null); continue; } const q = autoLineup(c), r = simulateMine(q); c = advance({ ...q, rng: r.rng }, r.played); } assert.ok(c.closed); return c; };
const men = LEAGUES.rugby.filter((l) => l.gender === 'm');

test('cada país tiene sus ligas, y cada una es de clubes de ese país', () => {
    const count = (land: string) => men.filter((l) => landZone(l.zone) === land).length;
    for (const [land, n] of [['Estados Unidos', 20], ['Nueva Zelanda', 16], ['Australia', 9], ['Sudáfrica', 11], ['Canadá', 5], ['Gales', 8], ['Escocia', 8], ['Irlanda', 5], ['España', 8], ['Alemania', 4], ['Países Bajos', 4], ['Chile', 7], ['Uruguay', 2], ['Brasil', 5], ['Japón', 6]] as const) assert.ok(count(land) >= n, `${land}: ${count(land)}`);
    for (const [land, zones] of Object.entries(WITHIN)) for (const z of zones) { const l = LEAGUES.rugby.filter((q) => q.zone === z); assert.ok(l.length, z); assert.equal(partOf(z), partOf(land), z); assert.equal(new Set(l.flatMap((q) => q.clubs).map((id) => countryOf(id, findClub('rugby', id)!.group))).size, 1, z); }
    for (const l of men) if (!l.id.startsWith('ar-') && !['urc', 'sra', 'supercopa', 'super-rugby'].includes(l.id)) assert.ok(l.clubs.length >= 4 && l.clubs.length <= 20 && l.clubs.every((id) => findClub('rugby', id)), l.id);
});
test('las ligas a la par de un mismo país no se confunden', () => {
    for (const land of Object.keys(WITHIN)) { const l = tops('rugby', 'm').filter((q) => landZone(q.zone) === land), k = l.map((q) => emblemOf({ sport: 'rugby', name: q.name, zone: q.zone }).key); assert.equal(new Set(k).size, l.length, land); assert.equal(new Set(l.map((q) => `${q.name} ${q.zone}`)).size, l.length, land); }
});
test('los circuitos de adentro de un país se siguen solo desde ese país', () => {
    const from = (id: string) => others(start(id)).filter((t) => t.group === 'pais' || t.group === 'mundo').map((t) => t.zone);
    assert.ok(!from('ar-urba-top14').some(isInner)); assert.ok(!from('uy-primera').some(isInner));
    const us = from('us-d1a-california'); assert.ok(us.includes('Clubes de Estados Unidos') && us.includes('Universitario NCR')); assert.ok(!us.includes('Otago') && !us.includes('Dunedin'));
    const nz = from('nz-otago-premier'); assert.ok(nz.includes('Auckland') && !nz.includes('Universitario NCR'));
});
test('los primeros de cada conferencia juegan el nacional contra las otras', () => {
    for (const [id, name] of [['us-arp', 'Nacional D1 de Clubes'], ['jp-uni-kansai', 'Nacional Universitario'], ['ca-oua', 'Nacional Universitario'], ['za-border-clubes', 'Gold Cup']] as const) {
        const own = leagueById('rugby', id)!.clubs; assert.equal(jointOf(id)?.name, name); assert.equal(cupFor('rugby', id, 2, false), name); assert.equal(cupFor('rugby', id, 3, false), null);
        const q = cupRivals('rugby', 'm', id, name); assert.equal(q.n, 3); assert.ok(q.ids.length >= 3 && q.ids.every((x) => !own.includes(x) && countryOf(x, 'club') === countryOf(own[0], 'club')), id);
    }
    for (const id of ['au-act-premier', 'nz-npc', 'us-mlr', 'ke-kenya-cup']) assert.equal(jointOf(id), undefined, id);
    assert.equal(cupFor('rugby', 'au-act-premier', 1, true), null); assert.equal(cupFor('rugby', 'au-liga-escudo', 1, true), 'Final de Australia');
});
test('una carrera universitaria de Japón llega a jugar el nacional, y siempre da lo mismo', () => {
    const run = () => { let c = start('jp-uni-kansai', 7), cups = 0; for (let y = 0; y < 4; y++) { c = year(c); c = nextSeason(c); if (c.champs) cups++; } return { c, cups }; };
    const a = run(); assert.ok(a.cups > 0); assert.deepEqual(a.c, run().c); assert.ok(a.c.squad.every((p) => typeof p.from === 'string'));
});
test('los que ya no tienen liga siguen en el juego', () => {
    for (const id of ['wa-llanelli-rfc', 'cl-vina', 'fr-cognac', 'en-jersey-reds', 'ie-tullamore', 'za-falcons', 'sc-cambuslang']) { assert.ok(findClub('rugby', id), id); assert.ok(!men.some((l) => l.clubs.includes(id)), id); }
    for (const id of ['wa-premier', 'wa-campeonato', 'wa-division1-este', 'sc-nacional-2', 'fr-nacional-2', 'es-pn-sur', 'de-regionalliga', 'jpn-d2', 'cl-cuarta']) assert.ok(leagueById('rugby', id), id);
    assert.equal(systemOf('rugby', 'cl-cuarta').length, 4);
});
