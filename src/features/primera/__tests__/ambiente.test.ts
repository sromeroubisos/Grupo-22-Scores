import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import type { RugbyMatch } from '../match/rugby.ts';
import { DURA, corta, entrada } from '../render/entrada.ts';
import type { Frame } from '../render/scene.ts';
import { ANCHO, COLS, FILAS, Huellas, LARGO } from '../render/huellas.ts';

const make = (human = 0, seed = 5) => { const l = CLUBS.rugby.filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam('rugby', c)); return createMatch('rugby', l[0], l[1], { seed, seconds: 240, difficulty: 'normal', human: human as 0, knockout: false }) as RugbyMatch; };
type Adentro = { setScrum(t: number, x: number, z: number): void; scrum: { surge: number; x: number } | null };
const cuadro = (m: RugbyMatch, anim?: string): Frame => ({ views: m.bodies.map((b) => ({ ...b, anim: anim ?? b.anim })), ball: { ...m.ball } }) as unknown as Frame;

test('el pasto se gasta donde se cae la gente, una vez por caída, y siempre igual', () => {
    const run = () => { const h = new Huellas(); const f = { views: [{ i: 1, x: 10, z: -5, dir: 0, anim: 'fall' }] } as unknown as Frame; h.feed(f, 0.1, 0); const una = h.mapa.slice(); for (let k = 0; k < 20; k++) h.feed(f, 0.1, 0); assert.deepEqual(h.mapa, una); return h; };
    const h = run(), at = (x: number, z: number) => h.mapa[Math.floor((z / ANCHO + 0.5) * FILAS) * COLS + Math.floor((x / LARGO + 0.5) * COLS)];
    assert.ok(at(10, -5) > 20); assert.equal(at(-20, 10), 0); assert.ok(h.sucio); assert.deepEqual(run().mapa, h.mapa);
    const q = new Huellas(); q.feed({ views: [{ i: 1, x: 10, z: -5, dir: 0, anim: 'fall' }] } as unknown as Frame, 0, 1); assert.ok(q.mapa.every((v) => !v), 'en la repetición no se marca');
    for (const [x, z] of [[-70, -45], [70, 45]]) q.pisa(x, z, 3, 1);
});
test('la entrada es solo imagen: no toca el partido, salen los dos planteles y la cámara no queda bajo el piso', () => {
    const m = make(), was = JSON.stringify(m.bodies.map((b) => [b.x, b.z, b.anim])), f = cuadro(m);
    let cortes = 0; for (let t = 0; t < DURA; t += 0.1) { const q = entrada(t, f, 36, 2); if (corta(t, t + 0.1)) cortes++; assert.ok(q.fly.eye[1] > 1 && q.fly.eye.every(Number.isFinite)); assert.ok(q.frame.views.every((v) => v.z < q.fly.eye[2]), 'nadie atraviesa la cámara'); }
    assert.equal(cortes, 1); assert.equal(JSON.stringify(m.bodies.map((b) => [b.x, b.z, b.anim])), was);
    const fin = entrada(DURA - 0.01, f, 36, 2).frame.views; assert.ok(fin.some((v) => v.team === 0) && fin.some((v) => v.team === 1));
});
test('en el scrum la cámara está atrás del nueve hasta que la mete, y el empuje a tiempo se ve', () => {
    const m = make(), s = m as unknown as Adentro, i = emptyInput(); s.setScrum(0, 0, 10); assert.ok(m.camAt?.nine);
    let top = 0; for (let k = 0; k < 60 * 4 && s.scrum; k++) { const v = m.meter?.v ?? 0; feed(i.a, v > 0.7 && v < 0.8); m.step(i); if (m.camAt && m.phase === 'scrum' && m.pt > 0.5) assert.equal(m.camAt.nine, undefined); top = Math.max(top, s.scrum?.surge ?? 0); }
    assert.ok(top > 0.8, `${top}`);
});
test('defendiendo, el botón te da al que está marcado en el piso', () => {
    let vistos = 0, bien = 0;
    for (let seed = 1; seed < 9; seed++) {
        const m = make(0, seed), i = emptyInput();
        for (let k = 0; k < 60 * 200 && !m.over; k++) {
            if (m.phase === 'half') m.resume(); if (m.choices) m.choose(m.choices[0].id);
            const toca = m.phase === 'play' && m.poss === 1 && m.ball.holder >= 0 && m.pt > 0.6 && m.relevo >= 0 && k % 40 === 0, va = m.relevo; feed(i.a, toca); m.step(i);
            if (toca && m.phase === 'play' && m.poss === 1 && m.ball.holder >= 0) { vistos++; if (m.ctl === va) bien++; }
        }
    }
    assert.ok(vistos > 40, `${vistos}`); assert.ok(bien / vistos > 0.9, `${bien} de ${vistos}`);
});
