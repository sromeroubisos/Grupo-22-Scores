import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faceOf, lookOf } from '../data/faces.ts';
import { LEAGUES } from '../data/leagues.ts';
import { linesOf } from '../data/lines.ts';
import { findClub, FORMATIONS, SEVEN, slotsOf, STARTERS, type Gender, type Sport } from '../data/model.ts';
import { advance, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';

const start = (sport: Sport, gender: Gender, league: string): Career => newCareer({ sport, gender, club: findClub(sport, LEAGUES[sport].find((l) => l.id === league)!.clubs[3])!, seed: 11 });
const step = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const faces = (c: Career) => new Map(c.squad.map((p) => [p.id, JSON.stringify(faceOf(lookOf(p), c.gender === 'f'))]));

for (const [sport, gender, league] of [['rugby', 'm', 'ar-centro-top10'], ['hockey', 'f', 'met-d']] as const) test(`La cara de cada jugador se arma con el club y no cambia: ${sport}`, () => {
    let c = start(sport, gender, league); const was = faces(c);
    assert.ok(c.squad.every((p) => typeof p.look.f === 'number'), 'todos nacen con su cara');
    assert.ok(new Set(was.values()).size > c.squad.length * 0.95, 'casi no hay dos iguales');
    const same = (q: Career) => { let n = 0; for (const [id, f] of faces(q)) if (was.has(id)) { n++; assert.equal(f, was.get(id)); } return n; };
    const back = unpackCareer(packCareer(c), sport); assert.ok(back.ok); assert.equal(same(back.career), c.squad.length);
    for (let i = 0; i < 90 && !c.closed; i++) c = step(c);
    assert.ok(same(c) > 10); assert.ok(same(nextSeason(c)) > 5);
});
test('Una partida guardada antes de las caras también las tiene, y siempre las mismas', () => {
    const p = start('rugby', 'm', 'ar-centro-top10').squad[4], old = { id: p.id, look: { ...p.look, f: undefined } };
    assert.deepEqual(faceOf(lookOf(old), false), faceOf(lookOf(structuredClone(old)), false)); assert.equal(typeof lookOf(old).f, 'number');
});
test('Las mujeres no llevan barba ni salen rapadas', () => {
    for (const p of start('hockey', 'f', 'met-d').squad) { const f = faceOf(lookOf(p), true); assert.equal(f.beard, 0); assert.ok(f.hair < 3); }
});
test('La presentación nombra a cada titular una sola vez, en todas las formaciones', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const id of [...FORMATIONS[sport].map((f) => f.id), ...(sport === 'rugby' ? [SEVEN] : [])]) {
        const l = linesOf(sport, id), all = l.flatMap((q) => q.slots), n = id === SEVEN ? slotsOf(sport, id).length : STARTERS[sport];
        assert.equal(new Set(all).size, all.length); assert.deepEqual([...all].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i), `${sport} ${id}`);
        assert.ok(l.every((q) => q.slots.length <= 5), `${sport} ${id}: entran en una fila`);
    }
});
