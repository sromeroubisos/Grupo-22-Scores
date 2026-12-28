import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cuenta, tantos } from '../../../app/juegos/minijuegos/primera/tantos.ts';
import { createRng } from '../../career/engine/random.ts';
import { quick } from '../season/league.ts';

const suma = (l: { side: number; pts: number }[], s: number) => l.filter((q) => q.side === s).reduce((v, q) => v + q.pts, 0);

test('el reparto de un partido simulado da siempre el marcador', () => {
    for (const valor of [5, 4, 3]) for (let i = 0; i < 1500; i++) {
        const r = quick('rugby', `a${i}`, 'b', 60 + (i % 25), 70, createRng(i), false, valor), l = tantos('rugby', r, i % 3 ? 80 : 14, valor)!;
        assert.ok(l, `${r.hs}-${r.as}`); assert.deepEqual([suma(l, 0), suma(l, 1)], [r.hs, r.as]);
        assert.deepEqual([0, 1].map((s) => l.filter((q) => q.side === s && q.kind === 'Try').length), [r.ht, r.at], 'los tries son los del partido');
        assert.ok(l.every((q, k) => q.min > 0 && q.min <= 80 && (!k || q.min >= l[k - 1].min) && (q.kind !== 'Conversión' || (l[k - 1].kind === 'Try' && l[k - 1].side === q.side))));
        assert.deepEqual(l, tantos('rugby', r, i % 3 ? 80 : 14, valor), 'el mismo partido se cuenta igual');
    }
    for (let i = 0; i < 500; i++) { const r = quick('hockey', `a${i}`, 'b', 60, 70, createRng(i)), l = tantos('hockey', r, 60)!; assert.deepEqual([suma(l, 0), suma(l, 1)], [r.hs, r.as]); }
});
test('los marcadores raros: sin desglose si no se pueden armar', () => {
    const con = (hs: number, as: number) => tantos('rugby', { h: 'a', a: 'b', hs, as }, 80);
    for (const n of [1, 2, 4]) { assert.equal(cuenta(n, undefined), null); assert.equal(con(n, 10), null); assert.equal(con(10, n), null); }
    assert.deepEqual(con(0, 0), []);
    for (let n = 5; n < 130; n++) { const q = cuenta(n, undefined)!; assert.equal(q[0] * 5 + q[1] * 2 + q[2] * 3, n); assert.ok(q[1] <= q[0]); }
});
test('los autores son los que figuran en el partido, y si la cuenta no cierra, nadie', () => {
    const sc: [[string, string, number, number][], null] = [[['1', 'P. Gómez', 2, 10], ['2', 'J. Paz', 0, 7]], null], r = { h: 'a', a: 'b', hs: 17, as: 5, ht: 2, at: 1, sc };
    const l = tantos('rugby', r, 80)!; assert.deepEqual(l.filter((q) => q.kind === 'Try' && !q.side).map((q) => q.who), ['P. Gómez', 'P. Gómez']);
    assert.ok(l.filter((q) => q.kind !== 'Try' && !q.side).every((q) => q.who === 'J. Paz')); assert.ok(l.filter((q) => q.side).every((q) => !q.who));
    assert.ok(tantos('rugby', { ...r, ht: 1, hs: 10 }, 80)!.filter((q) => q.kind === 'Try').every((q) => !q.who));
});
