import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caraCon, faceOf } from '../data/faces.ts';
import type { Look } from '../data/model.ts';
import { findClub } from '../data/model.ts';
import { newCareer, nextMatch, plantelesDe } from '../season/club.ts';

test('cambiar el peinado o la barba deja lo otro como estaba y siempre da la misma cara', () => {
    for (const female of [false, true]) for (const f of [1, 77, 4242]) {
        const look: Look = { skin: '#c98d62', hair: '#1b1512', style: 0, f }, antes = faceOf(look, female), hair = female ? 0 : 3;
        const n = caraCon(look, female, { hair });
        assert.ok(n !== null); assert.equal(n, caraCon(look, female, { hair }));
        const despues = faceOf({ ...look, f: n }, female);
        assert.equal(despues.hair, hair); assert.equal(despues.beard, antes.beard);
    }
});
test('un peinado que ese pelo no admite no cambia nada', () => {
    assert.equal(caraCon({ skin: '#f3cfae', hair: '#e8c872', style: 0, f: 5 }, false, { hair: 2 }), null);
});
test('las inferiores de otro club salen siempre iguales, y mirarlas no toca la carrera', () => {
    const c = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-casi')! }, from: 'ar-casi', league: 'ar-urba-top14', seed: 4 }), antes = JSON.stringify(c), id = nextMatch(c)!.rival, l = plantelesDe(c, id);
    assert.equal(l.length, 6); assert.ok(l.every((d) => d.l.length >= 15));
    assert.deepEqual(plantelesDe(c, id), l); assert.equal(JSON.stringify(c), antes);
});
