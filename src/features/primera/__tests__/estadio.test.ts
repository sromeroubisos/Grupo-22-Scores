import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capacity, gate, hourOf, MAX_SIZE, people, sizeFor, turnout, usualFill } from '../data/ground.ts';
import { groundOf, ME, newCareer, type Career } from '../season/club.ts';

const club = (): Career => newCareer({ sport: 'rugby', gender: 'm', seed: 4, club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }, level: 50, gender: 'm', group: 'propio' } });
test('un estadio más grande y con más obra mete más gente, y nunca más de la que entra', () => {
    for (let s = 1; s < MAX_SIZE; s++) assert.ok(capacity(s + 1) > capacity(s));
    assert.ok(capacity(2, { n: 2, e: 1 }) > capacity(2)); assert.equal(capacity(99), capacity(MAX_SIZE));
    for (let s = 1; s <= MAX_SIZE; s++) for (const f of [0, 50, 100]) assert.ok(gate(s, {}, turnout(f)) <= capacity(s));
    assert.ok(turnout(90) > turnout(20)); assert.ok(usualFill(5) > usualFill(1));
});
test('el tamaño sale del nivel y los grandes juegan de noche', () => {
    assert.equal(sizeFor(20), 1); assert.equal(sizeFor(99), MAX_SIZE); assert.equal(sizeFor(50, true), MAX_SIZE);
    assert.equal(hourOf(undefined, 1), 'dia'); assert.equal(hourOf(undefined, 5), 'noche'); assert.equal(hourOf({ hour: 'tarde' }, 5), 'tarde'); assert.equal(hourOf({ hour: 'auto' }, 3), 'tarde');
    assert.equal(people(1234567), '1.234.567'); assert.equal(people(950), '950');
});
test('el estadio de Mi Club crece con las mejoras del club', () => {
    const c = club(), was = groundOf(c), up = groundOf({ ...c, fac: { ...c.fac, estadio: c.fac.estadio + 2 } }); assert.ok(up.size! > was.size!); assert.ok(groundOf({ ...c, fans: 95 }).fill! > groundOf({ ...c, fans: 10 }).fill!);
});
