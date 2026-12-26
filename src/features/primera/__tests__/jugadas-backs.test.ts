/* Cruz, redoble y salteo: se piden con la pelota en la formación, las suelta el que maneja y se gastan si se repiten. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, defaultTactics, makeSquad, toSevenTeam, type MatchTeam } from '../data/model.ts';
import { emptyInput, feed, type Body, type Side } from '../match/core.ts';
import { anota, calcada, cree, JUGADAS, listo, lugar, olvida, opciones, reparto, sinMemoria, type Jugada, type Llamada, type Memoria } from '../match/jugadas-backs.ts';
import { RugbyMatch } from '../match/rugby.ts';

const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
/** Lo privado del motor que hace falta para armar la situación y mirar la jugada. */
interface Inside { enterPlay(): void; toBase(k: string, x: number, z: number, gap: number): void; setRuck(c: Body): void; jug: Llamada | null; menu: number; memoria: [Memoria, Memoria] }
/** La pelota lista en un ruck, con los backs de los dos parados. */
const lista = (seed: number, kind = 'ruck', human: Side = 0, z = -8, seven = false) => {
    const l = seven ? CLUBS.rugby.filter((c) => c.group === 'sel' && c.gender === 'm').slice(0, 2).map((c) => toSevenTeam(c)) : [team('A'), team('B')];
    const m = new RugbyMatch(l[0], l[1], { seed, seconds: 360, difficulty: 'normal', human }), g = m as unknown as Inside, at = m.att(0), half = m.bodies.length / 2;
    g.enterPlay(); m.bodies.forEach((b, k) => { b.x = b.team === 0 ? -at * 6 : at * 6; b.z = ((k % half) - half / 2) * (seven ? 7 : 3.6); });
    m.poss = 0; g.toBase(kind, 0, z, 1); return { m, g, at, i: emptyInput() };
};
type S = ReturnType<typeof lista>;
const KEY = { cruz: 'a', redoble: 'b', salteo: 'c' } as const;
const toca = ({ m, i }: S, k: 'a' | 'b' | 'c' | 'e') => { feed(i[k]!, true); m.step(i); feed(i[k]!, false); m.step(i); feed(i[k]!, false); };
const pide = (s: S, id: Jugada) => { toca(s, 'e'); toca(s, KEY[id]); };
const sigue = (s: S, ok: () => boolean, max = 400) => { let n = 0; for (; n < max && !ok(); n++) s.m.step(s.i); return n < max; };
/** Los pases que salen hasta que la jugada termina, soltando cada uno `wait` pasos después de recibir. */
const juega = (s: S, id: Jugada, wait = 24) => {
    const { m, g, i } = s, out: [number, number][] = []; let pass: unknown = null, had = 0; pide(s, id); const j = { ...g.jug! };
    for (let n = 0; n < 420 && (g.jug || m.pass); n++) {
        i.pass = false; i.side = 0; had = m.phase === 'play' && m.ball.holder === m.ctl ? had + 1 : 0; if (had > wait && g.jug) { i.pass = true; i.side = j.s; had = -999; }
        m.step(i); if (m.pass && m.pass !== pass) { pass = m.pass; out.push([m.pass.from, m.pass.to]); had = 0; }
    }
    return { j, out };
};
const foto = (m: RugbyMatch) => JSON.stringify([m.phase, m.score, m.rng.state, m.ball, m.bodies.map((b) => [b.x, b.z, b.lock])]);

test('jugadas: con la pelota propia hay un botón y abre tres opciones; elegir no pasa ni patea', () => {
    const s = lista(4), { m, g } = s; assert.equal(m.bump, 'Jugada'); toca(s, 'e');
    assert.deepEqual(m.choices!.map((c) => [c.label, c.key]), [['La cruz', 'a'], ['El redoble', 'b'], ['El salteo', 'c']]);
    toca(s, 'b'); assert.equal(g.jug!.id, 'redoble'); assert.equal(m.choices, null); assert.equal(m.phase, 'base'); assert.equal(m.pass, null); assert.equal(m.bump, '');
    // Con el dedo o el mouse es lo mismo.
    const t = lista(4); toca(t, 'e'); t.m.choose('salteo'); assert.equal(t.g.jug!.id, 'salteo');
});

test('jugadas: el menú se cierra solo, con el mismo botón o con un pase, y no cambia el partido', () => {
    const s = lista(5); toca(s, 'e'); for (let n = 0; n < 190 && s.m.phase === 'base'; n++) s.m.step(s.i); assert.equal(s.m.choices, null); assert.equal(s.g.jug, null);
    const a = lista(6), b = lista(6); toca(a, 'e'); for (let n = 0; n < 20; n++) a.m.step(a.i); toca(a, 'e'); assert.equal(a.m.choices, null);
    for (let n = 0; n < 24; n++) b.m.step(b.i); assert.equal(foto(a.m), foto(b.m)); for (const q of [a, b]) for (let n = 0; n < 400; n++) q.m.step(q.i); assert.equal(foto(a.m), foto(b.m));
    const c = lista(7); toca(c, 'e'); c.i.pass = true; c.i.side = 1; c.m.step(c.i); c.i.pass = false; assert.equal(c.m.choices, null); assert.ok(sigue(c, () => c.m.phase === 'play')); assert.equal(c.g.jug, null);
});

test('jugadas: no se ofrecen en defensa, desde el line ni en el seven', () => {
    assert.notEqual(lista(8, 'ruck', 1).m.bump, 'Jugada'); assert.notEqual(lista(8, 'lineout').m.bump, 'Jugada'); assert.notEqual(lista(8, 'ruck', 0, -8, true).m.bump, 'Jugada');
    assert.equal(lista(8, 'scrum').m.bump, 'Jugada'); const s = lista(8, 'ruck', 1); toca(s, 'e'); assert.equal(s.m.choices, null);
});

test('jugadas: cada una hace sus pases', () => {
    for (const id of JUGADAS) { let bien = 0; const N = 24;
        for (let seed = 0; seed < N; seed++) { const s = lista(40 + seed), { j, out } = juega(s, id, id === 'redoble' ? 8 : 24), seq = id === 'cruz' ? [j.uno, j.dos] : id === 'salteo' ? [j.uno, j.tres] : [j.uno, j.dos, j.uno];
            assert.equal(s.m.bodies[j.uno].num, 9, 'la primera la recibe el apertura'); if (seq.every((q, k) => out[k]?.[1] === q)) bien++; }
        assert.ok(bien >= N * 0.6, `${id}: completas ${bien} de ${N}`); }
});

test('jugadas: el stick elige el lado y, si ahí no hay cancha, va para el otro', () => {
    for (const side of [1, -1]) { const s = lista(9, 'ruck', 0, 0); s.m.bodies.forEach((b) => { b.z = Math.abs(b.z) * side; }); s.i.mz = side; pide(s, 'cruz'); assert.equal(s.g.jug!.s, side); }
    const s = lista(9, 'ruck', 0, 31); s.i.mz = 1; pide(s, 'salteo'); assert.equal(s.g.jug!.s, -1);
});

test('jugadas: misma semilla y mismas decisiones, mismo resultado', () => {
    for (const id of JUGADAS) { const [a, b] = [1, 2].map(() => { const s = lista(77); juega(s, id); for (let n = 0; n < 300; n++) s.m.step(s.i); return foto(s.m); }); assert.equal(a, b); }
});

test('jugadas: repetirla la gasta, y variar o jugar normal la recupera', () => {
    const m = sinMemoria(); anota(m, 'cruz'); anota(m, 'cruz'); assert.equal(opciones(m)[0].hint, 'Ya la esperan'); assert.equal(opciones(m)[2].hint, 'Señuelo y pase largo');
    const was = m.cruz; anota(m, 'salteo'); assert.ok(m.cruz < was); for (let n = 0; n < 30; n++) olvida(m); assert.deepEqual(m, sinMemoria());
    const j = (leida: number): Llamada => ({ id: 'cruz', team: 0, s: 1, uno: 9, dos: 11, tres: -1, paso: 1, t: 0, leida }), c = (l: number) => cree(j(l), 0.7, 0.7, 0.8, 2);
    assert.ok(c(0) > c(1) && c(1) > c(2) && c(2) > c(3)); assert.ok(c(0) <= 0.85); assert.equal(calcada(0), 0); assert.ok(calcada(3) > calcada(1));
    const s = lista(10); juega(s, 'cruz'); assert.equal(s.g.memoria[0].cruz, 1); assert.equal(s.g.memoria[1].cruz, 0);
});

test('jugadas: la pizarra no arma lo que no entra', () => {
    const q = (i: number, z: number) => ({ i, num: i, x: -6, z, vx: 0, vz: 0, lock: 0 }), backs = [q(9, 6), q(11, 12), q(12, 18), q(10, -20)], b = { x: 0, z: 0 };
    assert.deepEqual(reparto('salteo', backs, b, 1, 1, 30), [9, 11, 12]); assert.equal(reparto('salteo', backs, b, 1, 1, 9), null);
    assert.deepEqual(reparto('salteo', [...backs.slice(0, 2), q(14, 2)], b, 1, 1, 30), [9, 11, 14], 'si falta uno, sube el fullback'); assert.equal(reparto('cruz', [q(9, -6), q(11, -8)], b, 1, 1, 30), null); assert.deepEqual(reparto('cruz', [q(9, -6), q(11, -8)], b, 1, 1, 30, true), [9, 11, -1]); assert.equal(reparto('cruz', backs.slice(0, 1), b, 1, 1, 30), null);
    const j: Llamada = { id: 'redoble', team: 0, s: -1, uno: 9, dos: 11, tres: -1, paso: 2, t: 0, leida: 0 }; assert.equal(lugar(j, 3, 30), null); assert.ok(lugar(j, 9, 30)![0] < 0);
    assert.equal(listo(j, -2, 0), false); assert.equal(listo(j, 0, 0), true); assert.equal(listo({ ...j, paso: 1 }, 0, 0), false);
});
