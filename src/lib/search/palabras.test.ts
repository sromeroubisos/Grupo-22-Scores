import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizar, palabrasDe, patron, puntaje, coincide, esDivision } from './palabras.ts';

const SUPER9 = { titulo: 'Súper 9 "B"', otros: ['super-9-b'], contexto: ['Unión Cordobesa de Rugby', 'Centro', 'Argentina'] };
const p = (c: Parameters<typeof puntaje>[0], q: string) => puntaje(c, q, palabrasDe(q));

test('el Súper 9 de Córdoba aparece escriba como escriba', () => {
    for (const q of ['super', 'super 9', 'Super 9', 'súper 9', 'SUPER 9 B', 'super9', 'super 9 cordoba', 'Super 9 de Córdoba', 'cordoba super 9', 'super 9 "b"']) {
        assert.notEqual(p(SUPER9, q), null, q);
    }
});

test('y no aparece donde no corresponde', () => {
    assert.equal(p(SUPER9, 'super 10'), null);
    assert.equal(p(SUPER9, 'super 9 tucuman'), null);
    assert.equal(p({ titulo: 'Super Liga 1992' }, 'super 9'), null);
});

test('el nombre pesa más que el lugar', () => {
    const club = { titulo: 'Jockey Club Córdoba', contexto: ['Córdoba'] };
    const deAhi = { titulo: 'Tala', contexto: ['Córdoba'] };
    assert.ok((p(club, 'cordoba') ?? 9) < (p(deAhi, 'cordoba') ?? 9));
    assert.equal(p({ titulo: 'CURDA' }, 'curda'), 0);
    assert.equal(p({ titulo: 'Tala', contexto: ['Unión Cordobesa'] }, 'rugby cordoba'), null);
});

test('el patrón para la base acepta tildes sin abrirse a cualquier cosa', () => {
    assert.equal(patron('super'), '%s_p_r%');
    assert.equal(patron('9'), '%9%');
    assert.equal(patron('uai'), '%uai%');
    assert.deepEqual(palabrasDe('Super 9 de Córdoba, (x)*%'), ['super', '9', 'cordoba', 'x']);
    assert.deepEqual(palabrasDe('la'), ['la']);
    assert.equal(normalizar('Ñandú M19'), 'nandu m 19');
});

test('coincide: el filtro de las listas no mira tildes, orden ni palabras de relleno', () => {
    assert.ok(coincide('super 9', 'Súper 9 "B"'));
    assert.ok(coincide('Super 9 de Córdoba', 'Súper 9 "B"', null, 'Unión Cordobesa de Rugby'));
    assert.ok(coincide('', 'Lo que sea'));
    assert.ok(!coincide('super 9', 'Super Rugby 2019'));
    assert.ok(!coincide('super 9 rosario', 'Súper 9 "B"', 'Unión Cordobesa de Rugby'));
});

test('primero el club, después sus divisiones, salvo que se las nombre', () => {
    assert.ok(esDivision('Tala Rugby Club 7s', 'tala'));
    assert.ok(esDivision('Tala Rugby Club M15 "A"', 'tala'));
    assert.ok(!esDivision('Tala Rugby Club', 'tala'));
    assert.ok(!esDivision('Tala Rugby Club M15 "A"', 'tala m15'));
});
