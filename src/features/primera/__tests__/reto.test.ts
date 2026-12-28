import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, originalClub } from '../data/model.ts';
import { clave, codificar, compara, equipos, hizo, leerReto, viaja, type Reto } from '../daily/reto.ts';

const dos = (sport: 'rugby' | 'hockey') => CLUBS[sport].filter((c) => c.group === 'sel' && c.gender === 'f').slice(0, 2).map((c) => c.id);
const base = (sport: 'rugby' | 'hockey' = 'rugby'): Reto => { const [home, away] = dos(sport); return { sport, seven: false, home, away, side: 1, seed: 1234567890, difficulty: 'normal', seconds: 300, lluvia: true, score: [12, 19], de: 'Ñandú 22' }; };
const con = (i: number, v: string) => { const l = codificar(base()).split('~'); l[i] = v; return l.join('~'); };

test('lo que se manda es lo que llega, en los dos juegos', () => {
    for (const sport of ['rugby', 'hockey'] as const) assert.deepEqual(leerReto(codificar(base(sport))), base(sport));
    const code = codificar(base()); assert.ok(code.length < 120, code); assert.equal(encodeURI(code), code.replace(/%/g, '%25'));
});
test('cada club tiene su clave, y el enlace no dice cuál es', () => {
    for (const sport of ['rugby', 'hockey'] as const) { const l = CLUBS[sport].filter((c) => originalClub(sport, c.id)); assert.equal(new Set(l.map((c) => clave(c.id))).size, l.length); for (const c of l) assert.ok(viaja(sport, c), c.id); }
    const r = base(); assert.ok(!codificar(r).includes(r.home) && !codificar(r).includes(r.away));
});
test('un enlace cortado o tocado no abre nada', () => {
    assert.equal(leerReto(''), null); assert.equal(leerReto(codificar(base()).split('~').slice(0, 9).join('~')), null);
    for (const [i, v] of [[0, '9'], [1, 'x'], [2, '2'], [3, 'no-existe'], [4, clave(dos('rugby')[0])], [5, '7'], [6, 'zzzzzzz'], [6, '-1'], [7, 'imposible'], [8, '5'], [8, '99999'], [10, '-3'], [10, '1e3'], [11, '999']] as [number, string][]) assert.equal(leerReto(con(i, v)), null, `${i}: ${v}`);
});
test('el nombre que viene de afuera pasa por la regla de siempre', () => {
    for (const v of ['%3Cimg%20src%3Dx%3E', '%E0%A4%A', 'a'.repeat(80), 'https%3A%2F%2Fx.com']) assert.equal(leerReto(con(12, v))!.de, '', v);
});
test('los dos juegan el mismo partido', () => {
    const r = base(), a = equipos(r), b = equipos(leerReto(codificar(r))!);
    assert.deepEqual(a, b); assert.equal(a.home.players.length, 23);
    assert.equal(equipos({ ...r, seven: true }).home.players.length, 12);
});
test('gana la diferencia, y si es la misma, lo que se anotó', () => {
    const r = base(); // Perdía el local: el de afuera ganó 19-12.
    assert.equal(compara(r, [0, 8]), 1); assert.equal(compara(r, [10, 16]), -1); assert.equal(compara(r, [20, 27]), 1); assert.equal(compara(r, [0, 7]), -1); assert.equal(compara(r, [12, 19]), 0);
    assert.equal(hizo(r, 'Ana', 'Fiyi'), 'Ana ganó por 7 con Fiyi.');
});
test('un club retocado a mano no viaja', () => { const c = originalClub('rugby', dos('rugby')[0])!; assert.ok(!viaja('rugby', { ...c, level: c.level + 5 })); assert.ok(!viaja('rugby', { ...c, squad: [] })); assert.ok(viaja('rugby', { ...c, name: 'Otro nombre' })); });
