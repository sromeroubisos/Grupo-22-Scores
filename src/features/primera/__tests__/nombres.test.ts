import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, squadIn, type Sport } from '../data/model.ts';
import { continentOf, countryOf, known, lastNames, PEOPLE } from '../data/names.ts';

test('en una selección no hay dos con el mismo nombre y apellido, en treinta años', () => {
    const bad: string[] = []; let all = 0;
    for (const sport of ['rugby', 'hockey'] as Sport[]) for (const c of CLUBS[sport]) if (c.group === 'sel') for (let y = 2026; y < 2056; y += 3) {
        const l = squadIn(sport, c, 60, sport === 'rugby' ? 'xv' : '433', y).map((p) => `${p.first} ${p.last}`); all++;
        if (new Set(l).size !== l.length) bad.push(`${c.id} ${y}`);
    }
    assert.ok(all > 3000); assert.equal(bad.length, 0, `${bad.length} de ${all}: ${bad.slice(0, 5)}`);
});
test('cada banco alcanza para un plantel y no repite', () => {
    for (const [k, v] of Object.entries(PEOPLE)) for (const g of ['f', 'm'] as const) {
        assert.ok(v[g].length >= 14 && lastNames(k, g).length >= 26, `${k} ${g} ${v[g].length} ${lastNames(k, g).length}`);
        assert.equal(new Set(v[g]).size, v[g].length, `nombres repetidos en ${k} ${g}`); assert.equal(new Set(v.last).size, v.last.length, `apellidos repetidos en ${k}`);
    }
    for (const c of ['THA', 'IDN', 'VIE', 'BAN', 'NEP', 'GIB', 'EST', 'ISL', 'TAN', 'ETH']) { assert.ok(PEOPLE[c]); assert.ok(known(c)); assert.ok(continentOf(c)); assert.equal(countryOf(`sel-f-${c.toLowerCase()}`, 'sel'), c); }
    assert.ok(lastNames('ISL', 'f').every((q) => q.endsWith('dóttir'))); assert.ok(lastNames('LTU', 'f').includes('Kazlauskaitė')); assert.ok(lastNames('LAT', 'f').includes('Kalniņa'));
});
