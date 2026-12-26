import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flagOf } from '../data/flags.ts';
import { applyDivisions, LEAGUES } from '../data/leagues.ts';
import { CLUBS, type Club } from '../data/model.ts';
import { internacional, paisesDe, SELECCIONES, torneos, UNIONES } from '../data/paises.ts';
import { landOf } from '../data/regions.ts';
import { uniones } from '../data/uniones.ts';

const CASES = [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'm'], ['hockey', 'f']] as const;
test('a todos los clubes se llega por algún país, y a cada liga también', () => {
    for (const [sport, gender] of CASES) {
        const l = paisesDe(sport, gender, CLUBS[sport]), seen = new Set(l.flatMap((p) => [...p.sueltos.map((c) => c.id), ...p.cartas.flatMap((c) => c.clubs?.map((q) => q.id) ?? c.ligas.flatMap((q) => q.clubs))]));
        assert.deepEqual(CLUBS[sport].filter((c) => c.gender === gender && (c.group === 'club' || c.group === 'pro') && !seen.has(c.id)).map((c) => c.id), []);
        const ligas = new Set(l.flatMap((p) => p.cartas.flatMap((c) => c.ligas.map((q) => q.id)))); assert.deepEqual(LEAGUES[sport].filter((q) => q.gender === gender && !ligas.has(q.id)).map((q) => q.id), []);
        for (const p of l) { assert.ok(p.cartas.length + p.sueltos.length, p.code); assert.ok(p.cartas.every((c) => c.clubs?.length ?? c.ligas.length), p.code); }
    }
});
test('cada país tiene su nombre y su bandera, y la Argentina va primero', () => {
    for (const [sport, gender] of CASES) { const l = paisesDe(sport, gender, CLUBS[sport]); assert.equal(l[0].code, 'ARG'); assert.deepEqual(l.filter((p) => p.name === p.code || !flagOf(p.code)).map((p) => p.code), []); assert.equal(new Set(l.map((p) => p.name)).size, l.length); }
});
test('las ligas de Francia van del Top 14 para abajo y las argentinas, por zona', () => {
    const l = paisesDe('rugby', 'm', CLUBS.rugby), of = (code: string) => l.find((p) => p.code === code)!;
    assert.deepEqual(of('FRA').cartas.slice(0, 3).map((c) => c.id), ['top14', 'prod2', 'fr-nacional']);
    const ar = of('ARG').cartas; assert.equal(ar[0].id, 'sra'); assert.equal(ar[1].id, 'ar-urba-top14');
    assert.deepEqual(ar[1].ligas.map((q) => q.name), ['Top 14', 'Primera A', 'Primera B', 'Primera C', 'Segunda', 'Tercera', 'Desarrollo', 'Formativo', 'Formativo Primera División']);
    assert.deepEqual(l.slice(0, 6).map((p) => p.name), ['Argentina', 'Sudáfrica', 'Nueva Zelanda', 'Francia', 'Inglaterra', 'Irlanda']);
    // La de varios países está en cada uno, con los suyos; San José es paraguayo aunque juegue en el Nordeste.
    for (const code of ['ARG', 'URU', 'CHI', 'PAR']) { const c = of(code).cartas.find((x) => x.id === 'sra'); assert.ok(c?.clubs?.length && c.clubs.every((x) => landOf(x.id) === code), code); }
    assert.deepEqual(of('PAR').cartas.find((c) => c.porZona)?.ligas.map((q) => q.id), ['ar-nea-a']);
});
test('una división armada a mano queda en el país de sus clubes', () => {
    const mine: Club[] = [1, 2, 3, 4].map((n) => ({ ...CLUBS.rugby.find((c) => c.group === 'club' && c.gender === 'm')!, id: `propio-${n}`, name: `Propio ${n}`, group: 'propio' })), fr = LEAGUES.rugby.find((q) => q.id === 'top14')!.clubs.slice(0, 4);
    const own = (id: string, zone: string, clubs: string[]) => ({ id, name: id, zone, gender: 'm' as const, up: null, swap: 0, down: null, clubs });
    applyDivisions('rugby', [own('mia-a', 'Francia', mine.map((c) => c.id)), own('mia-b', 'Francia', [...fr, 'propio-1'])]);
    try {
        const l = paisesDe('rugby', 'm', [...mine, ...CLUBS.rugby]), where = (id: string) => l.filter((p) => p.cartas.some((c) => c.ligas.some((q) => q.id === id))).map((p) => p.code);
        assert.deepEqual(where('mia-a'), ['FRA']); assert.deepEqual(where('mia-b'), ['FRA']);
    } finally { applyDivisions('rugby', []); }
});
test('Internacional es solo de las selecciones', () => {
    for (const [sport, gender] of CASES) { const { cartas, sueltos } = internacional(gender, CLUBS[sport]); assert.deepEqual([cartas.map((c) => c.id), sueltos], [[SELECCIONES], []]); assert.ok(cartas[0].clubs!.length > 100 && cartas[0].clubs!.every((c) => c.group === 'sel' && c.gender === gender)); }
});
test('cada torneo de varios países es una carta más, con todos sus equipos', () => {
    const l = torneos('rugby', 'm', CLUBS.rugby); assert.deepEqual(l.map((p) => p.code), ['sra', 'super-rugby', 'urc', 'supercopa', 'ae-west-asia']); assert.deepEqual(torneos('rugby', 'f', CLUBS.rugby).map((p) => p.code), ['cef-celtic', 'auf-super']);
    // Con una sola carta adentro se entra derecho a los clubes, y no se confunde con ningún país.
    for (const p of l) { assert.equal(p.cartas.length, 1, p.code); assert.equal(p.cartas[0].clubs, undefined, p.code); assert.ok(new Set(p.cartas[0].ligas[0].clubs.map(landOf)).size > 1, p.code); }
    const lands = new Set(paisesDe('rugby', 'm', CLUBS.rugby).map((p) => p.code)); assert.ok(!l.some((p) => lands.has(p.code)));
    for (const g of ['f', 'm'] as const) assert.deepEqual(torneos('hockey', g, CLUBS.hockey), []);
});
test('los seleccionados de las uniones están en la Argentina, en su propio torneo', () => {
    const ar = paisesDe('rugby', 'm', [...CLUBS.rugby, ...uniones('rugby')])[0].cartas; assert.deepEqual(ar.slice(0, 3).map((c) => c.id), ['sra', UNIONES, 'ar-urba-top14']); assert.equal(ar[1].clubs!.length, 25);
    assert.equal(paisesDe('rugby', 'f', [...CLUBS.rugby, ...uniones('rugby')])[0].cartas.some((c) => c.id === UNIONES), false); assert.deepEqual(uniones('hockey'), []);
});
