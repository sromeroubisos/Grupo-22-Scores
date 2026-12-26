import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestTeam, defaultTactics, enOrden, makeSquad } from '../data/model.ts';
import { alinear, type Career } from '../season/club.ts';

const ids = (l: { id: string }[]) => l.map((p) => p.id);

test('los elegidos van primero, en su orden, y no se pierde ni se repite a nadie', () => {
    const l = makeSquad('rugby', 'A', 70, 'm', 'xv'), want = ids(l).slice(0, 23); [want[1], want[15]] = [want[15], want[1]];
    const n = enOrden(l, want);
    assert.deepEqual(ids(n).slice(0, 23), want); assert.deepEqual(ids(n).sort(), ids(l).sort());
    assert.deepEqual(ids(enOrden(l, [l[3].id, l[3].id, 'nadie'])), [l[3].id, ...ids(l).filter((q) => q !== l[3].id)]);
    assert.deepEqual(enOrden(l, []), l);
});

test('en la carrera, el equipo de la previa queda guardado y la reserva sigue atrás', () => {
    const squad = makeSquad('hockey', 'B', 60, 'f', defaultTactics('hockey').formation), c = { squad } as unknown as Career;
    const day = ids(squad).slice(0, 14); [day[2], day[12]] = [day[12], day[2]];
    const n = alinear(c, day);
    assert.deepEqual(ids(n.squad), [...day, ...ids(squad).slice(14)]); assert.equal(c.squad[2], squad[2]);
});

test('Armar el mejor devuelve a los mismos, y al lesionado no lo pone de titular', () => {
    const l = makeSquad('rugby', 'C', 70, 'm', 'xv').slice(0, 23).map((p, i) => (i === 9 ? { ...p, inj: 2 } : p)), n = bestTeam('rugby', l, 'xv');
    assert.deepEqual(ids(n).sort(), ids(l).sort()); assert.ok(n.slice(0, 15).every((p) => !p.inj));
});
