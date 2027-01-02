import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById, LEAGUES } from '../data/leagues.ts';
import { abajo, inferioresDelMundo } from '../season/inferiores-mundo.ts';
import type { Career } from '../season/club.ts';

/** Lo mínimo de una carrera que usa la lista: su pirámide y sus clubes. */
const carrera = (ids: string[]) => ({ sport: 'rugby', gender: 'm', season: 1, real: { tiers: ids.map((id) => ({ id })) }, divs: ids.map((id) => leagueById('rugby', id)!.clubs) }) as unknown as Career;
const francia = LEAGUES.rugby.filter((l) => l.zone === 'Francia' && l.gender === 'm');

test('desde otro país se ven todas las divisiones de Francia que están abajo del Top 14', () => {
    const l = inferioresDelMundo(carrera(['pe-nacional'].filter((id) => leagueById('rugby', id)).concat('au-liga-escudo')));
    assert.equal(l.filter((q) => q.zone === 'Francia').length, francia.length - 1); assert.ok(l.some((q) => q.name === 'Pro D2')); assert.ok(l.some((q) => q.id === 'fr-federal-3-16')); assert.ok(l.some((q) => q.id === 'wa-cuarta-oeste-b'));
});
test('una carrera empezada antes también ve las divisiones que se sumaron después, sin repetir las suyas', () => {
    const suyas = francia.filter((l) => !l.id.startsWith('fr-federal-3-')).map((l) => l.id), l = inferioresDelMundo(carrera(suyas)).filter((q) => q.zone === 'Francia');
    assert.equal(l.length, 16); assert.ok(l.every((q) => q.id.startsWith('fr-federal-3-')));
});
test('ningún club juega en dos divisiones del mismo país', () => { for (const z of ['Francia', 'Gales']) { const ids = LEAGUES.rugby.filter((l) => l.zone === z && l.gender === 'm').flatMap((l) => l.clubs); assert.equal(new Set(ids).size, ids.length); } assert.ok(abajo); });
