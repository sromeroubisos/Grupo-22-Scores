import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASICOS, clasicoDe, esClasico, rivalDe } from '../data/clasicos.ts';
import { CLUBS, findClub } from '../data/model.ts';

const at = (id: string) => findClub('rugby', id)!;

test('los clásicos son entre equipos que existen, de la misma rama y del mismo tipo', () => {
    for (const [a, b] of CLASICOS) {
        const p = at(a), q = at(b); assert.ok(p, a); assert.ok(q, b); assert.notEqual(a, b);
        assert.equal(p.gender, q.gender, `${a}/${b}`); assert.equal(p.group === 'sel', q.group === 'sel', `${a}/${b}`);
    }
    assert.equal(new Set(CLASICOS.map((q) => [...q].sort().join('/'))).size, CLASICOS.length, 'hay un cruce repetido');
});

test('cada club arranca contra su clásico', () => {
    for (const [a, b] of [['ar-casi', 'ar-san-isidro-club'], ['ar-san-isidro-club', 'ar-casi'], ['ar-tala-rugby-club', 'ar-club-la-tablada'], ['ar-duendes-r-c', 'ar-jockey-club-de-rosario'], ['ar-tucuman-lawn-tennis', 'ar-tucuman-rugby-club'], ['ar-marista-rugby-club', 'ar-los-tordos-rugby-club'], ['ar-belgrano-athletic', 'ar-asoc-alumni'], ['ar-club-champagnat', 'ar-club-newman'], ['club-munster', 'club-leinster'], ['club-northampton-saints', 'club-leicester-tigers'], ['nat-aus', 'nat-nzl'], ['nat-sco', 'nat-eng']]) assert.equal(rivalDe('rugby', at(a)).id, b, a);
    assert.ok(esClasico('rugby', 'ar-la-plata', 'ar-san-luis')); assert.ok(!esClasico('rugby', 'ar-casi', 'ar-la-plata')); assert.equal(clasicoDe('hockey', 'nat-arg'), undefined);
});

test('todos tienen un rival, de su rama y que no son ellos mismos', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const c of CLUBS[sport]) { const r = rivalDe(sport, c); assert.ok(r, c.id); assert.notEqual(r.id, c.id); assert.equal(r.gender, c.gender, c.id); }
    // Sin un clásico conocido, uno de su liga.
    assert.equal(clasicoDe('rugby', 'ar-san-cirano'), undefined); assert.ok(['ar-geba', 'ar-san-fernando', 'ar-pueyrredon', 'ar-san-andres', 'ar-olivos-r-c', 'ar-deportiva-francesa', 'ar-san-luis', 'ar-curupayti', 'ar-hurling', 'ar-club-pucara', 'ar-lomas-athletic', 'ar-san-albano', 'ar-universitario-de-la-plata'].includes(rivalDe('rugby', at('ar-san-cirano')).id));
});
