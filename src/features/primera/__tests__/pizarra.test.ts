/* Tus jugadas: tres por lugar, elegidas en Táctica, que salen con el botón y hacen lo que dicen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam, type Tactics } from '../data/model.ts';
import { emptyInput, feed, type Side } from '../match/core.ts';
import { DICE, lasDe, POOL, SITIOS, sumar, type Id } from '../match/pizarra.ts';
import { RugbyMatch } from '../match/rugby.ts';

const team = (id: string, jugadas?: Tactics['jugadas']): MatchTeam => { const tactics = { ...defaultTactics('rugby'), ...(jugadas ? { jugadas } : {}) }; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
interface Inside { enterPlay(): void; toBase(k: string, x: number, z: number, gap: number): void; setLine(t: Side, x: number, z: number): void; line: { t: number; call: number; guess: number } | null; prep: { cual: string; va: boolean } | null; maul: unknown }
const arma = (seed: number, jugadas?: Tactics['jugadas'], z = -8) => {
    const m = new RugbyMatch(team('A', jugadas), team('B'), { seed, seconds: 360, difficulty: 'normal', human: 0 }), g = m as unknown as Inside, at = m.att(0), half = m.bodies.length / 2;
    g.enterPlay(); m.bodies.forEach((b, k) => { b.x = b.team === 0 ? -at * 6 : at * 6; b.z = ((k % half) - half / 2) * 3.6; });
    m.poss = 0; return { m, g, at, i: emptyInput(), z };
};
type S = ReturnType<typeof arma>;
const toca = ({ m, i }: S, k: 'a' | 'b' | 'c' | 'e') => { feed(i[k]!, true); m.step(i); feed(i[k]!, false); m.step(i); feed(i[k]!, false); };
/** Pide la primera del menú en un ruck o un scrum. */
const pide = (seed: number, sitio: 'ruck' | 'scrum', id: Id) => { const s = arma(seed, { [sitio]: [id] }); s.g.toBase(sitio, 0, s.z, 1); toca(s, 'e'); s.m.choose(id); return s; };

test('sin elegir nada son las de siempre, y una lista rota se completa', () => {
    assert.deepEqual(SITIOS.map((q) => lasDe(undefined, q)), [['cruz', 'redoble', 'salteo'], ['cruz', 'redoble', 'salteo'], ['0', '1', '2']]);
    assert.deepEqual(lasDe({ jugadas: { ruck: ['globo', 'nada', 'globo'] } }, 'ruck'), ['globo', 'cruz', 'redoble']);
    assert.equal(lasDe({ jugadas: { line: 7 } } as never, 'line').length, 3);
    for (const q of SITIOS) for (const id of POOL[q]) assert.ok(DICE[id][0] && DICE[id][1].length < 27, id);
});

test('sumar una saca a la más vieja: siempre quedan tres y la última elegida está', () => {
    let t = defaultTactics('rugby'); for (const id of ['globo', 'cruzada', 'grupo'] as const) { t = sumar(t, 'ruck', id); assert.equal(lasDe(t, 'ruck').length, 3); assert.ok(lasDe(t, 'ruck').includes(id)); }
    assert.deepEqual(new Set(lasDe(t, 'ruck')), new Set(['globo', 'cruzada', 'grupo'])); assert.equal(sumar(t, 'ruck', 'globo'), t);
    assert.deepEqual(lasDe(t, 'scrum'), ['cruz', 'redoble', 'salteo']);
});

test('el menú muestra las tuyas y con los mismos botones', () => {
    const s = arma(4, { ruck: ['grupo', 'globo', 'cruzada'] }); s.g.toBase('ruck', 0, -8, 1); toca(s, 'e');
    assert.deepEqual(s.m.choices!.map((c) => [c.id, c.key]), [['grupo', 'a'], ['globo', 'b'], ['cruzada', 'c']]);
    toca(s, 'e'); assert.equal(s.m.choices, null);
});

const veces = (N: number, f: (seed: number) => boolean) => { let n = 0; for (let k = 0; k < N; k++) if (f(200 + k)) n++; return n; };
const hasta = (s: S, ok: () => boolean, max = 300) => { for (let n = 0; n < max; n++) { if (ok()) return true; s.m.step(s.i); } return ok(); };

test('cada una sale: el globo y la cruzada con el pie, el grupo y el ocho en la mano', () => {
    const N = 20, pie = (sitio: 'ruck' | 'scrum', id: Id) => veces(N, (k) => { const s = pide(k, sitio, id); return hasta(s, () => s.m.kick?.kind === 'punt' && s.m.kick.team === 0); });
    for (const q of ['ruck', 'scrum'] as const) { const a = pie(q, 'globo'), b = pie(q, 'cruzada'); assert.ok(a >= 17, `${q} globo ${a}`); assert.ok(b >= 13, `${q} cruzada ${b}`); }
    const g = veces(N, (k) => { const s = pide(k, 'ruck', 'grupo'); return hasta(s, () => !!s.g.prep?.va && s.g.prep.cual === 'grupo'); }); assert.ok(g >= 15, `grupo ${g}`);
    const o = veces(N, (k) => { const s = pide(k, 'scrum', 'ocho'); return hasta(s, () => !!s.g.prep?.va && s.g.prep.cual === 'ocho'); }); assert.ok(o >= 17, `ocho ${o}`);
});

test('la cruzada va para el lado del wing y lo manejás a él', () => {
    let bien = 0, van = 0; for (let k = 0; k < 20; k++) { const s = pide(300 + k, 'ruck', 'cruzada'); if (!hasta(s, () => s.m.kick?.kind === 'punt')) continue; van++; const w = s.m.bodies[s.m.ctl]; if ((w.num === 10 || w.num === 13) && s.m.ball.vz * (w.z - s.z) > 0) bien++; }
    assert.ok(van > 12 && bien >= van * 0.8, `${bien} de ${van}`);
});

test('el line con la jugada entera: el maul se arma solo y la rápida llega a los backs', () => {
    const line = (seed: number, id: 'torre' | 'afuera') => { const s = arma(seed, { line: [id] }); s.g.setLine(0, 0, 1); s.m.step(s.i); assert.equal(s.m.choices!.some((c) => c.id === id), true); assert.equal(s.m.choices!.length, 4); s.m.choose(id); return s; };
    const a = veces(20, (k) => { const s = line(k, 'torre'); return hasta(s, () => s.m.phase === 'maul' && s.m.poss === 0, 420); }), b = veces(20, (k) => { const s = line(k, 'afuera'); return hasta(s, () => s.m.phase === 'play' && s.m.ball.holder >= 0 && s.m.bodies[s.m.ball.holder].team === 0 && s.m.bodies[s.m.ball.holder].num > 8, 480); });
    assert.ok(a >= 13, `maul ${a}`); assert.ok(b >= 12, `afuera ${b}`);
});
