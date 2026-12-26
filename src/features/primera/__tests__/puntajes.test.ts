/* Los puntajes de la Comunidad: lo que se acepta y lo que se muestra. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esPuntaje, promedio } from '../data/comunidad.ts';

test('un puntaje va de 1 a 5 y es entero', () => {
    for (const n of [1, 2, 3, 4, 5]) assert.ok(esPuntaje(n));
    for (const n of [0, 6, -1, 2.5, NaN, Infinity, '5', null, undefined, [5]]) assert.equal(esPuntaje(n), false);
});
test('el promedio tiene un decimal, y sin votos es cero', () => {
    assert.equal(promedio(0, 0), 0); assert.equal(promedio(1, 5), 5); assert.equal(promedio(3, 13), 4.3); assert.equal(promedio(7, 33), 4.7);
    for (let n = 1; n < 40; n++) for (let s = n; s <= n * 5; s++) { const v = promedio(n, s); assert.ok(v >= 1 && v <= 5); }
});
