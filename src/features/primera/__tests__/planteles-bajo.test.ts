/* La Intermedia y la Preintermedia de los clubes que traen su gente: quién va en cada una, que sigan siendo los mismos y que nada viaje con el nombre de verdad. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bajoDe } from '../data/bajo.ts';
import { genteAlDia } from '../data/gente.ts';
import { findClub, nameOf } from '../data/model.ts';
import { squadOf } from '../data/squads.ts';
import { INFERIORES } from '../data/squads.inferiores.generated.ts';
import { advance, ME, newCareer, nextMatch, nextSeason, planteles, simulateMine, subir, type Career } from '../season/club.ts';

const ids = Object.keys(INFERIORES), start = (from: string, league: string, seed = 7) => newCareer({ sport: 'rugby', gender: 'm', seed, from, league, club: { ...findClub('rugby', from)! } });
const JOCKEY: [string, string] = ['ar-jockey-club-cordoba', 'ar-centro-top10'], todos = (id: string, d: 'int' | 'pre') => Object.values(bajoDe(id)![d]).flat().map((q) => q.join('/'));
const at = (c: Career, d: string) => planteles(c).find((q) => q.id === d)!.l, clave = (p: { first: string; last: string }) => `${p.first}/${p.last}`;
const day = (c: Career) => { const m = nextMatch(c); if (!m || (m.h !== ME && m.a !== ME)) return advance(c, null); const r = simulateMine(c); return advance({ ...c, rng: r.rng }, r.played); };

test('cada uno va con la inicial, en una sola división y en un club que existe', () => {
    assert.ok(ids.length >= 90);
    for (const id of ids) {
        assert.ok(findClub('rugby', id), id); const l = [...todos(id, 'int'), ...todos(id, 'pre')], arriba = new Set(Object.values(squadOf(id) ?? {}).flat().map(clave));
        assert.ok(l.length >= 12 && l.length <= 60, `${id} ${l.length}`); assert.equal(new Set(l).size, l.length, id);
        for (const q of l) { assert.match(q, /^\p{Lu}\d*\/[\p{L}’ -]{3,40}$/u, `${id} ${q}`); assert.ok(!arriba.has(q), `${id} ${q} está en Primera`); }
    }
    assert.equal(bajoDe('ar-no-existe'), undefined); assert.equal(bajoDe(undefined), undefined);
});
test('al arrancar, la gente del club está en su Intermedia y en su Preintermedia', () => {
    const c = start(...JOCKEY); for (const d of ['int', 'pre'] as const) { const l = at(c, d).map((f) => clave(f.p)), suyos = new Set(todos(JOCKEY[0], d)); assert.equal(l.length, 30); assert.ok(l.filter((q) => suyos.has(q)).length >= 24, `${d}: ${l.filter((q) => suyos.has(q)).length}`); }
    assert.deepEqual(planteles(start(...JOCKEY)), planteles(c));
});
test('el que sube se va con su nombre y al año siguiente los demás son los mismos', () => {
    let c = start(...JOCKEY); const suyos = new Set([...todos(JOCKEY[0], 'int'), ...todos(JOCKEY[0], 'pre')]), f = at(c, 'int').find((q) => suyos.has(clave(q.p)))!, b = subir(c, f); assert.notEqual(b, c);
    const p = b.squad.find((q) => q.id === `inf-${f.p.id}`)!; assert.equal(clave(p), clave(f.p)); assert.equal(nameOf(p), f.p.last); assert.equal(genteAlDia(b), b); assert.ok(!planteles(b).some((d) => d.l.some((q) => clave(q.p) === clave(p))));
    c = b; const antes = new Map(planteles(c).flatMap((d) => d.l).map((q) => [q.p.id, clave(q.p)])); while (!c.closed) c = day(c); c = nextSeason(c); let n = 0;
    for (const q of [...at(c, 'int'), ...at(c, 'pre')]) if (q.de === 'plantel' && antes.has(q.p.id)) { assert.equal(clave(q.p), antes.get(q.p.id)); if (suyos.has(clave(q.p))) n++; } assert.ok(n > 25, `${n}`);
});
