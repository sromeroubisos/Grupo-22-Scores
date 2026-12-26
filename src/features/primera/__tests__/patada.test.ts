/* La patada: hasta dónde llega sale del Pie que se lee en la ficha, y el Pie, del puesto. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { perfil } from '../data/creado.ts';
import { findClub, footIn, footOf, makePlayer, ovr, ovrIn, toMatchTeam, type Player, type Pos } from '../data/model.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { ME, migrateCareer, newCareer, nextMatch, onPitch, type Career } from '../season/club.ts';

/* eslint-disable @typescript-eslint/no-explicit-any -- la patada es interna del partido */
const pie = (pos: Pos, v: number) => { let s = 0; for (let i = 0; i < 120; i++) s += makePlayer(createRng(hashSeed(`${pos}${v}${i}`)), `x${i}`, pos, v, 'm', 26, 'ARG').sk.pie / 120; return s; };
const match = (id = 'ar-san-isidro-club', other = 'ar-casi') => new RugbyMatch(toMatchTeam('rugby', findClub('rugby', id)!), toMatchTeam('rugby', findClub('rugby', other)!), { seed: 5, seconds: 240, difficulty: 'normal', human: 0, knockout: false } as any) as any;
const far = (m: any, leg: number, high = false) => m.kickFar({ ...m.bodies[0], leg }, 1, high) as number;

test('el Pie es el del puesto: el apertura patea, el pilar no, y a un forward no le sube con la valoración', () => {
    for (const v of [40, 60, 80, 90]) {
        const [pi, sl, tl, ap, fb, wi] = (['PI', 'SL', 'TL', 'AP', 'FB', 'WI'] as Pos[]).map((q) => pie(q, v));
        assert.ok(ap > fb && fb > wi && wi > tl, `${v}: ${[ap, fb, wi, tl]}`); assert.ok(ap > pi * 2 && ap > sl * 2, `${v}: ${ap} ${pi} ${sl}`); assert.ok(pi < 42 && tl < 52, `${v}: ${pi} ${tl}`);
    }
    // El creado a mano arranca igual, y su valoración es la que se pidió.
    for (const v of [45, 80]) for (const q of ['PI', 'TL', 'AP'] as Pos[]) { const sk = perfil(q, v); assert.equal(ovr({ sk, pos: q } as Player), v); assert.equal(sk.pie < v / 1.6, q !== 'AP', `${q} ${sk.pie}`); }
});
test('una patada a fondo llega según quién la pega', () => {
    const m = match(), [pilar, malo, bueno, mejor] = [0.15, 0.4, 0.7, 0.95].map((q) => far(m, q));
    assert.ok(pilar < 25 && malo < 36 && bueno > 45 && bueno < 52 && mejor > 57 && mejor < 62, `${[pilar, malo, bueno, mejor]}`);
    assert.ok(far(m, 0.95, true) > far(m, 0.15, true) + 12);
    // En el partido de verdad, el apertura la manda más lejos que cualquiera de sus forwards.
    const mine = m.squad(0), ap = mine.find((b: any) => b.num === 9); for (const b of mine) if (b.num < 8) assert.ok(m.kickFar(ap, 1, false) > m.kickFar(b, 1, false) + 10, `${b.num}`);
});
test('en la salida, al touch y a los palos también manda el Pie', () => {
    const m = match(), D = (leg: number) => Math.hypot(...(m.dropSpot(0, 1, 1, 0, leg) as [number, number])); assert.ok(D(0.95) > D(0.3) + 12, `${D(0.95)} ${D(0.3)}`);
    const b = m.bodies[0], at = m.att(0); assert.equal(m.canDrop({ ...b, x: at * 14, z: 0, leg: 0.95 }), true); assert.equal(m.canDrop({ ...b, x: at * 14, z: 0, leg: 0.15 }), false);
});
test('en Mi Club se patea con el Pie que se ve en la ficha, no con el de la escala de adentro', () => {
    const c = newCareer({ sport: 'rugby', gender: 'm', seed: 5, club: { ...findClub('rugby', 'ar-casi')!, id: ME, name: 'Los Teros', group: 'propio' } }), n = nextMatch(c)!, { home, away } = onPitch(c, n.h, n.a), m = new RugbyMatch(home, away, { seed: 5, seconds: 240, difficulty: 'normal', human: 0, knockout: false } as any) as any;
    for (const b of m.bodies) assert.ok(b.leg <= b.pie + 0.01, `${b.leg} ${b.pie}`); const aps = m.bodies.filter((b: any) => b.num === 9); for (const b of aps) assert.ok(m.kickFar(b, 1, false) < 46, `${m.kickFar(b, 1, false)}`);
});
test('una partida de antes baja el Pie de sus forwards una sola vez, y nadie cambia de valoración', () => {
    const c = newCareer({ sport: 'rugby', gender: 'm', seed: 5, club: { ...findClub('rugby', 'ar-casi')!, id: ME, name: 'Los Teros', group: 'propio' } }), old = JSON.parse(JSON.stringify(c)) as Career; delete old.foot; for (const p of old.squad) p.sk.pie = ovr(p) - 4;
    const kicker = old.squad.find((p) => p.pos === 'SL')!; kicker.sk.pie = 80; // a este se lo entrenó para patear
    const now = migrateCareer(old)!; assert.equal(now.foot, 1); now.squad.forEach((p, i) => { const was = old.squad[i].sk.pie; assert.equal(p.sk.pie, p.id === kicker.id ? 80 : footOf(p.pos) < 1 ? Math.round(footIn(p.pos, was)) : was); assert.equal(Math.round(ovrIn(p.sk, p.pos)), Math.round(ovrIn(old.squad[i].sk, p.pos))); });
    assert.deepEqual(migrateCareer(JSON.parse(JSON.stringify(now)))!.squad, now.squad);
});
