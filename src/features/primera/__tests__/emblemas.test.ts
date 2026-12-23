/* Todas las competencias tienen emblema, y las de una misma pirámide no se confunden. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emblemOf, inkOn, split } from '../data/emblems.ts';
import { LEAGUES, systemOf, tops } from '../data/leagues.ts';
import type { Sport } from '../data/model.ts';

test('cada liga real tiene un emblema distinto dentro de su pirámide', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) {
        assert.ok(LEAGUES[sport].length > 30);
        for (const g of ['m', 'f'] as const) for (const t of tops(sport, g)) {
            const keys = systemOf(sport, t.id).map((l, i) => emblemOf({ sport, name: l.name, zone: l.zone, tier: i }).key);
            assert.equal(new Set(keys).size, keys.length, t.id);
        }
    }
});
test('el mismo torneo da siempre el mismo emblema, y uno inventado también tiene el suyo', () => {
    const a = emblemOf({ sport: 'rugby', name: 'Liga del barrio' }); assert.deepEqual(a, emblemOf({ sport: 'rugby', name: 'Liga del barrio' }));
    assert.equal(emblemOf({ sport: 'hockey', name: '  ' }).name, 'Liga'); assert.equal(emblemOf({ sport: 'rugby', name: 'Mundial' }).mark, 'globo');
});
test('el nombre entra en dos renglones y se lee sobre su fondo', () => {
    assert.deepEqual(split('Top 14'), ['Top 14']); assert.deepEqual(split('Regional Pampeano A'), ['Regional', 'Pampeano A']);
    assert.equal(inkOn('#f6f3ec'), '#15181c'); assert.equal(inkOn('#74192a'), '#ffffff');
});
