import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grave, queMolesta } from '../data/filtro.ts';
import { CLUBS, rawTeam } from '../data/model.ts';

test('frena insultos, odio y links, aunque estén disfrazados', () => {
    for (const t of ['Los Putos', 'PUUUTO FC', 'p u t o', 'Put4 madre', 'Hijos de puta RC', 'La concha de tu madre', 'Club Hitler', 'fuck you', 'www.algo.com', 'Entrá a t.me/algo', 'Llamame al 351 555 1234']) assert.ok(grave(t), t);
});
test('deja pasar lo común', () => {
    for (const t of ['Tiro Federal de Salta', 'Zenta de Orán', 'Aguará Guazú', 'Defensores de Glew', 'Draig Goch Rugby Club', 'La Concha Rugby', 'Computadores', 'Disputado', 'Bajo Hondo', 'Dickson', 'Hancock', 'San Martín 1899', 'C.U.B.A.', 'Liga 2026-2027', 'Los 4 Vientos', 'Moron']) assert.ok(!grave(t), t);
});
test('ningún club ni jugador del juego queda frenado', () => {
    const mal: string[] = []; for (const s of ['rugby', 'hockey'] as const) for (const [i, c] of CLUBS[s].entries()) { if (grave(c.name)) mal.push(c.name); if (i % 4 === 0) for (const p of rawTeam(s, c).players) if (grave(`${p.first} ${p.last}`)) mal.push(`${p.first} ${p.last}`); }
    assert.deepEqual([...new Set(mal)], []);
});
test('en una base se leen los nombres y no los códigos', () => {
    assert.equal(queMolesta({ teams: [{ id: 'propio-puta', name: 'Halcones', squad: [{ first: 'Juan', last: 'Pérez' }] }] }), null);
    assert.equal(queMolesta({ teams: [{ id: 'x', name: 'Halcones', ground: { name: 'Estadio mierda' } }] }), 'Estadio mierda');
});
