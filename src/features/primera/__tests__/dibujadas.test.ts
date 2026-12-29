/* Las jugadas que dibuja la persona y cómo se para la defensa: salen como se dibujaron, no rinden de más y, sin tocarlas, nada cambia. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad, SEVEN, type Dibujada, type MatchTeam, type Tactics } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { DEFENSAS, defensaDe } from '../match/defensas.ts';
import { clave, nueva, propiasDe, sana, suma } from '../match/dibujadas.ts';
import type { Llamada } from '../match/jugadas-backs.ts';
import { dice, lasDe, sumar, todasDe } from '../match/pizarra.ts';
import { RugbyMatch } from '../match/rugby.ts';

const team = (id: string, x: Partial<Tactics> = {}): MatchTeam => { const tactics = { ...defaultTactics('rugby'), ...x }; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', 'xv'), tactics, stadium: 1 }; };
interface Inside { enterPlay(): void; toBase(k: string, x: number, z: number, gap: number): void; jug: Llamada | null; memoria: Record<string, number>[]; open(x: number, z: number, t: number): number }
const lista = (seed: number, x: Partial<Tactics>, y: Partial<Tactics> = {}, z = -8, human: 0 | -1 = 0) => {
    const m = new RugbyMatch(team('A', x), team('B', y), { seed, seconds: 360, difficulty: 'normal', human }), g = m as unknown as Inside, at = m.att(0), half = m.bodies.length / 2;
    g.enterPlay(); m.bodies.forEach((b, k) => { b.x = b.team === 0 ? -at * 6 : at * 6; b.z = Math.max(-33, Math.min(33, z + ((k % half) - half / 2) * 3.6 * (z > 20 ? -1 : 1))); }); m.poss = 0; g.toBase('ruck', 0, z, 1); return { m, g, at, i: emptyInput() };
};
const D: Record<string, Dibujada> = {
    senuelo: nueva('d1', 'Señuelo'), cruce: { ...nueva('d1', 'Cruce'), de: [[6.5, 5], [11.5, 5], [16, 8]], a: [[13, 5], [4, 7], [18, 9]], pases: [0, 1] },
    vuelta: { ...nueva('d1', 'Vuelta'), a: [[14, 5], [10, 7], [20, 9]], pases: [0, 1, 0] }, abierta: { ...nueva('d1', 'Abierta'), pases: [0, 1, 2] },
};
const con = (q: Dibujada): Partial<Tactics> => ({ propias: [q], jugadas: { ruck: [q.id] } });
/** La pide y suelta cada pase cuando se le viene la marca. */
const juega = (seed: number, q: Dibujada, z = -8) => {
    const s = lista(seed, con(q), {}, z), { m, g, i } = s, out: number[] = []; feed(i.e!, true); m.step(i); feed(i.e!, false); m.step(i); feed(i.e!, false); m.choose(q.id); const j = g.jug; let last: unknown = null, had = 0;
    for (let n = 0; n < 420 && (g.jug || m.pass); n++) { i.pass = false; had = m.phase === 'play' && m.ball.holder === m.ctl ? had + 1 : 0; const c = m.bodies[m.ball.holder]; if (had > 8 && g.jug && c && (g.open(c.x, c.z, 0) < 4.2 || had > 40)) { i.pass = true; had = -999; } m.step(i); if (m.pass && m.pass !== last) { last = m.pass; out.push(m.pass.to); had = 0; } }
    return { ...s, j, out };
};
const foto = (m: RugbyMatch) => JSON.stringify([m.phase, m.score, m.rng.state, m.ball, m.bodies.map((b) => [b.x, b.z, b.lock])]);

test('dibujadas: la pelota va a los que se tocaron, en ese orden', () => {
    for (const [k, q] of Object.entries(D)) { let bien = 0; for (let n = 0; n < 16; n++) { const { j, out } = juega(20 + n, q); assert.ok(j?.plan, k); if (q.pases.every((p, x) => out[x] === j.plan!.trio[p])) bien++; } assert.ok(bien >= (k === 'vuelta' ? 6 : 11), `${k}: ${bien} de 16`); }
});

test('dibujadas: salen para los dos lados, contra la raya se dan vuelta y es la misma con la misma semilla', () => {
    assert.equal(juega(5, D.senuelo, 31).j!.s, -1); assert.equal(juega(5, D.senuelo, -31).j!.s, 1); assert.equal(foto(juega(9, D.vuelta).m), foto(juega(9, D.vuelta).m));
});

test('dibujadas: la defensa aprende el orden de los pases, aunque el dibujo sea otro', () => {
    const otra: Dibujada = { ...D.senuelo, id: 'd2', n: 'Copia', a: [[8, 4], [11, 7], [20, 9]] }; assert.equal(clave(otra), clave(D.senuelo)); assert.notEqual(clave(D.cruce), clave(D.senuelo));
    const s = juega(12, D.senuelo); assert.equal(s.g.memoria[0][clave(otra)], 1); assert.equal(s.g.memoria[1][clave(otra)], undefined);
});

test('dibujadas: lo roto no se ofrece y lo que se pasa vuelve adentro', () => {
    for (const v of [null, 3, {}, { ...D.cruce, pases: [0] }, { ...D.cruce, pases: [1, 1] }, { ...D.cruce, pases: [0, 7] }, { ...D.cruce, de: [[1, 2]] }, { ...D.cruce, a: [[1, NaN], [1, 1], [1, 1]] }, { ...D.cruce, id: 'x' }]) assert.equal(sana(v), null, JSON.stringify(v));
    const q = sana({ ...D.cruce, n: '  ', de: [[900, -5], [11, 5], [16, 8]] })!; assert.deepEqual(q.de[0], [24, 2.5]); assert.ok(q.n);
    assert.deepEqual(propiasDe({ propias: 'x' } as never), []); assert.equal(suma(D.cruce, 1), D.cruce, 'no se la da a sí mismo'); assert.equal(suma({ ...D.cruce, pases: [0, 1, 0, 1] }, 2).pases.length, 4);
});

test('dibujadas: van al ruck y al scrum, con su nombre, y al borrarlas vuelven las de siempre', () => {
    const t = sumar({ ...defaultTactics('rugby'), propias: [D.cruce] }, 'ruck', 'd1'); assert.ok(lasDe(t, 'ruck').includes('d1')); assert.equal(dice(t, 'd1')[0], 'Cruce');
    assert.ok(todasDe(t, 'scrum').includes('d1')); assert.ok(!todasDe(t, 'line').includes('d1')); assert.deepEqual(new Set(lasDe({ ...t, propias: [] }, 'ruck')).size, 3); assert.ok(!lasDe({ ...t, propias: [] }, 'ruck').includes('d1'));
    const { m } = lista(3, { propias: [D.cruce], jugadas: { ruck: ['d1'] } }); assert.ok(m.pideDibujada); assert.ok(!lista(3, {}).m.pideDibujada, 'sin dibujar no hay botón'); assert.ok(!lista(3, { propias: [D.cruce] }).m.pideDibujada, 'si no la eligió, tampoco');
});

/** Dónde está la línea cuando sale la pelota: los pegados al ruck, los que esperan atrás y los que quedan abiertos. */
const parada = (defensa?: Tactics['defensa']) => {
    const r = { cerca: 0, atras: 0, afuera: 0 }; for (let k = 0; k < 6; k++) { const { m, at, i } = lista(60 + k, {}, defensa ? { defensa } : {}, -8); for (let n = 0; n < 150 && m.phase === 'base'; n++) m.step(i); const l = m.bodies.filter((b) => b.team === 1); r.cerca += l.filter((b) => Math.hypot(b.x - m.ball.x, b.z - m.ball.z) < 7).length; r.atras += l.filter((b) => (b.x - m.ball.x) * at > 9).length; r.afuera += l.filter((b) => (b.x - m.ball.x) * at < 9 && b.z - m.ball.z > 14).length; } return r;
};
test('defensa: cada una cuida lo que dice y deja lo que dice', () => {
    const p = parada(), des = parada('deslizada'), cer = parada('cerrada'), fon = parada('fondo'), t = JSON.stringify({ p, des, cer, fon });
    assert.ok(cer.cerca > p.cerca && cer.afuera < p.afuera, t); assert.ok(des.afuera > p.afuera && des.atras <= p.atras, t); assert.ok(fon.atras > p.atras && fon.cerca + fon.afuera <= p.cerca + p.afuera, t);
});

test('defensa: pareja es la de siempre, y en el seven no cambia nada', () => {
    const corre = (x: Partial<Tactics>, y: Partial<Tactics> = {}) => { const m = new RugbyMatch(team('A', { ...x, ...y }), team('B', y), { seed: 8, seconds: 360, difficulty: 'normal', human: -1 }), i = emptyInput(); for (let n = 0; n < 5000; n++) m.step(i); return foto(m); };
    assert.equal(corre({}), corre({ defensa: 'pareja' })); assert.equal(corre({}), corre({ defensa: 'nada' as never })); assert.notEqual(corre({}), corre({ defensa: 'cerrada' })); assert.equal(corre({}, { formation: SEVEN }), corre({ defensa: 'fondo' }, { formation: SEVEN }));
    assert.equal(defensaDe(undefined), 'pareja'); assert.equal(new Set(DEFENSAS.map((q) => q.id)).size, 4);
});
