/* Los textos de cada modo y el perfil del que juega. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { MODOS, PORTADA } from '../../../app/juegos/minijuegos/primera/modos.ts';
import { limpio, valido } from '../daily/nombre.ts';

test('cada modo de la portada se explica en los dos juegos', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const ids = MODOS[sport].map((q) => q.id);
        for (const id of PORTADA) assert.equal(ids.includes(id), sport === 'rugby' || (id !== 'yo' && id !== 'seven' && id !== 'daily'), `${sport} ${id}`);
        for (const q of MODOS[sport]) { assert.ok(q.steps.length >= 2 && q.steps.length <= 3); assert.doesNotMatch(JSON.stringify(q), /[!¡]/); }
    }
});
test('el nombre va de 3 a 16 letras, sin espacios de más', () => {
    assert.equal(limpio('  Los   Pumas '), 'Los Pumas');
    assert.ok(valido('Ana') && !valido(' a ') && !valido('x'.repeat(17)) && !valido('a%b'));
});
