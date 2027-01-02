import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById, LEAGUES } from '../data/leagues.ts';
import { findClub, type Sport } from '../data/model.ts';
import { scorers } from '../season/scorers.ts';
import { campeonesRama, deLaRama, otroGenero, plantelRama, type Rama } from '../season/rama.ts';

const r = (o: Partial<Rama> = {}): Rama => ({ sport: 'rugby', gender: 'f', season: 1, done: 0.5, key: 'x', casa: ['ar-urba-top14'], ...o });
test('desde un club masculino se siguen las ligas femeninas, con su segunda división, y ninguna masculina', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) for (const gender of ['f', 'm'] as const) {
        const l = deLaRama(r({ sport, gender })); assert.ok(l.length > 15); assert.equal(new Set(l.map((q) => q.id)).size, l.length);
        for (const t of l) for (const id of t.ids) assert.equal(findClub(sport, id)?.gender, gender, `${t.id}: ${id}`);
    }
    const ids = new Set(deLaRama(r()).map((q) => q.id)); for (const l of LEAGUES.rugby) if (l.gender === 'f' && !l.own && /^(af|fen|ffr|nzf|ief)-/.test(l.id)) assert.ok(ids.has(l.id), l.id);
    assert.equal(otroGenero('m'), 'f'); assert.equal(leagueById('rugby', 'af-urba-top9')?.gender, 'f');
});
test('va a la altura del año: al empezar no hay nada, a mitad nadie salió campeón y al final todos', () => {
    const ligas = (done: number) => deLaRama(r({ done })).filter((q) => leagueById('rugby', q.id));
    assert.ok(ligas(0).every((q) => !q.results.length && !q.champion)); assert.ok(ligas(0.5).every((q) => q.results.length && !q.champion)); assert.ok(ligas(1).every((q) => q.champion && q.ids.includes(q.champion)));
    // Lo que ya se jugó no cambia.
    const a = ligas(0.5), b = ligas(1); a.forEach((q, i) => assert.deepEqual(b[i].results.slice(0, q.results.length), q.results));
});
test('los campeones de antes salen siempre igual y coinciden con lo que se vio ese año', () => {
    const ano = (season: number) => deLaRama(r({ season, done: 1 })).find((q) => q.id === 'fen-premier-union')!, l = campeonesRama(r({ season: 4, done: 1 }), ano(4));
    assert.deepEqual(l.map((q) => q.year), [3, 2, 1, 0]); for (const q of l) assert.equal(q.id, ano(q.year + 1).champion);
    const copa = deLaRama(r({ season: 2, done: 1 })).find((q) => !leagueById('rugby', q.id) && q.champion)!; assert.ok(campeonesRama(r({ season: 2, done: 1 }), copa).length);
});
test('hay planteles y goleadoras para mirar', () => {
    const q = r(), t = deLaRama(q).find((x) => x.id === 'af-urba-top9')!, sq = (id: string) => plantelRama(q, t, id); assert.ok(sq(t.ids[0]).players.length >= 15); assert.ok(scorers('rugby', t.results, sq, 1).some((x) => x.n > 0));
});
