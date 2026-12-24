import test from 'node:test';
import assert from 'node:assert/strict';
import { isInternationalFriendly } from './internationalFriendly.ts';

test('dos países distintos hacen un amistoso internacional', () => {
    assert.equal(isInternationalFriendly('México', 'República Checa'), true);
    assert.equal(isInternationalFriendly('Paraguay', 'ARG'), true);
    assert.equal(isInternationalFriendly('ARG', 'CHL'), true);
});

test('el mismo país escrito de dos maneras no es internacional', () => {
    assert.equal(isInternationalFriendly('ARG', 'Argentina'), false);
    assert.equal(isInternationalFriendly('CHL', 'Chile'), false);
    assert.equal(isInternationalFriendly('URY', 'URU'), false);
});

test('sin país, o con uno que no se reconoce, el partido queda suelto', () => {
    assert.equal(isInternationalFriendly(null, 'Argentina'), false);
    assert.equal(isInternationalFriendly('Italia', undefined), false);
    assert.equal(isInternationalFriendly('Atlántida', 'Argentina'), false);
});
