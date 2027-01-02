import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { advance, newCareer, nextMatch, simulateMine, type Career } from '../season/club.ts';
import { rankingSelecciones } from '../season/ranking-selecciones.ts';

const nueva = (): Career => { const club = leagueById('rugby', 'top14')!.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', club)!, from: club, league: 'top14', seed: 7, short: false, draft: false } as Parameters<typeof newCareer>[0]); };
const paso = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
test('hay un ranking de selecciones por rama, en orden y sin mezclar', () => {
    const c = nueva(); for (const g of ['m', 'f'] as const) { const l = rankingSelecciones(c, g); assert.ok(l.length > 90); assert.ok(l.every((q, i) => q.pos === i + 1 && (!i || l[i - 1].pts >= q.pts) && findClub('rugby', q.id)?.gender === g)); assert.equal(new Set(l.map((q) => q.id)).size, l.length); }
    assert.ok(rankingSelecciones(c, 'm').slice(0, 4).some((q) => q.id === 'nat-rsa')); assert.ok(rankingSelecciones(c, 'f').slice(0, 3).some((q) => q.id === 'natf-eng'));
});
test('se mueve con los partidos del año, en las dos ramas, y siempre da lo mismo', () => {
    let c = nueva(); const antes = { m: rankingSelecciones(c, 'm'), f: rankingSelecciones(c, 'f') }; for (let n = 0; n < 20; n++) c = paso(c);
    for (const g of ['m', 'f'] as const) { const l = rankingSelecciones(c, g); assert.notDeepEqual(l.map((q) => q.pts), antes[g].map((q) => q.pts)); assert.ok(l.some((q) => q.sube)); assert.deepEqual(rankingSelecciones(structuredClone(c), g), l); }
});
test('con los años se reacomoda sin perder la cabeza: nadie se va más de quince puntos de lo que vale', () => {
    const c = { ...nueva(), season: 9 }, t = performance.now(); for (const g of ['m', 'f'] as const) { const l = rankingSelecciones(c, g); assert.ok(l.some((q) => q.titulos)); assert.ok(l.every((q) => Math.abs(q.pts - findClub('rugby', q.id)!.level) < 15)); assert.ok(l.slice(0, 12).every((q) => findClub('rugby', q.id)!.level > 65)); }
    assert.ok(performance.now() - t < 1500);
});
