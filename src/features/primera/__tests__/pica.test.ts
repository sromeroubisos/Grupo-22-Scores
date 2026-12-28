/* Los rivales con memoria: qué recuerdan, quién quiere revancha y cómo se preparan. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, findClub, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, cuenta, dayTeam, decide, estudio, levelOf, ME, newCareer, nextMatch, setTactics, simulateMine, teamFor, type Career, type Played } from '../season/club.ts';
import { pasarDeAnio } from '../season/palmares.ts';
import { crucesDe, cuentaDe, cuentaTexto, estudiada, estudioDe, KEEP_PICA, recordar, soundMemoria, type Memoria } from '../season/pica.ts';

const start = (seed = 7, sport: Sport = 'rugby', id = 'ar-casi', league = 'ar-urba-top14') => newCareer({ sport, gender: findClub(sport, id)!.gender, club: { ...findClub(sport, id)! }, from: id, league, seed });
const T = defaultTactics('rugby'), mem = (l: [number, number, number, number][], t = T) => l.reduce<Memoria | undefined>((m, [n, dif, gano, ko]) => recordar(m, 'x', { n, dif, gano, ko }, t), undefined);
/** Juega la fecha con el resultado que se le pida. */
const con = (c: Career, mio: number, suyo: number): Career => { const s = simulateMine(c), r = s.played.result, home = r.h === ME, result = { ...r, hs: home ? mio : suyo, as: home ? suyo : mio, sc: undefined, nu: undefined }; return advance({ ...c, rng: s.rng }, { ...s.played, result, goals: {} } as Played); };

test('la cuenta es del que viene perdiendo, y se salda apenas gana', () => {
    assert.equal(cuentaDe(undefined, 'x', 1, 'rugby'), null); assert.equal(cuentaDe(mem([[1, 5, 1, 0]]), 'x', 1, 'rugby'), null);
    assert.deepEqual(cuentaDe(mem([[1, 30, 1, 0]]), 'x', 1, 'rugby'), { tuya: false, por: 'paliza', n: 1, v: 30 });
    assert.deepEqual(cuentaDe(mem([[1, -3, -1, 2], [1, -40, -1, 0]]), 'x', 2, 'rugby'), { tuya: true, por: 'final', n: 1, v: 3 });
    assert.equal(cuentaDe(mem([[1, 30, 1, 2], [1, -2, -1, 0]]), 'x', 1, 'rugby'), null);
    assert.equal(cuentaDe(mem([[1, 4, 1, 0], [1, 4, 1, 0], [2, 4, 1, 0]]), 'x', 2, 'rugby')!.por, 'racha');
    assert.equal(cuentaDe(mem([[1, 30, 1, 0], [1, 0, 0, 0]]), 'x', 1, 'rugby')!.por, 'paliza'); assert.equal(cuentaDe(mem([[1, 30, 1, 0]]), 'x', 4, 'rugby'), null);
    assert.equal(cuentaDe(mem([[1, 5, 1, 0]]), 'x', 1, 'hockey')!.por, 'paliza');
    for (const tuya of [true, false]) for (const por of ['final', 'afuera', 'paliza', 'racha'] as const) assert.match(cuentaTexto({ tuya, por, n: 2, v: 31 }, 'Pilar'), /Pilar/);
    assert.equal(crucesDe(mem([[1, 1, 1, 0], [2, 1, 1, 0], [3, 1, 1, 0], [4, 1, 1, 0], [5, 1, 1, 0]]), 'x').length, KEEP_PICA);
});
test('te estudian si les ganaste dos seguidas jugando igual, y eso les cambia la táctica y no el nivel', () => {
    const pie = { ...T, pie: 0.8 }, ancho = { ...T, ancho: 0.75 };
    assert.equal(estudioDe(mem([[1, 5, 1, 0]], pie), 'x'), null); assert.equal(estudioDe(mem([[1, 5, 1, 0], [1, 9, 1, 0]], pie), 'x'), 'pie'); assert.equal(estudioDe(mem([[1, 5, 1, 0], [1, 9, 1, 0]], ancho), 'x'), 'ancho');
    assert.equal(estudioDe(mem([[1, 5, 1, 0], [1, -9, -1, 0]], pie), 'x'), null); assert.equal(estudioDe(mem([[1, 5, 1, 0], [1, 9, 1, 0]]), 'x'), null);
    assert.ok(estudiada(T, 'ancho').presion > T.presion && estudiada(T, 'pie').presion < T.presion && estudiada(T, 'ritmo').ritmo < T.ritmo); assert.equal(estudiada(T, null), T);
    const c = start(), id = nextMatch(c)!.rival, base = teamFor(c, id).tactics, q: Career = { ...c, memo: recordar(recordar(undefined, id, { n: 1, dif: 5, gano: 1, ko: 0 }, pie), id, { n: 1, dif: 5, gano: 1, ko: 0 }, pie) };
    assert.equal(estudio(q, id), 'pie'); const a = dayTeam(q, id), b = dayTeam(q, id); assert.deepEqual(a, b); assert.deepEqual(teamFor(q, id).tactics, base); assert.deepEqual(a.tactics, estudiada(base, 'pie')); assert.deepEqual(a.players, dayTeam(c, id).players); assert.equal(levelOf(q, id), levelOf(c, id));
});
test('en la carrera: una goleada queda anotada, y sacarse la espina se festeja', () => {
    let c = start(); const id = nextMatch(c)!.rival; c = con(c, 3, 50); assert.deepEqual(cuenta(c, id), { tuya: true, por: 'paliza', n: 1, v: 47 }); assert.ok(sound(c));
    let n = 0; while (nextMatch(c)?.rival !== id && n++ < 40) c = { ...con({ ...c, ask: null }, 20, 15), ask: null }; assert.equal(nextMatch(c)?.rival, id);
    const si = con(c, 30, 10), no = con(c, 10, 30); assert.ok(si.news.some((t) => t.startsWith('Te sacaste la espina'))); assert.equal(cuenta(si, id), null); assert.ok(!no.news.some((t) => t.startsWith('Te sacaste la espina'))); assert.ok(cuenta(no, id));
});
test('un año entero con preguntas sobre las cuentas: siempre igual, en JSON puro, y la copia lo conserva', () => {
    const vistas = new Set<string>(), run = (seed: number) => { let c = start(seed); for (let y = 0; y < 2; y++) { let n = 0; while (!c.closed && n++ < 80) { if (c.ask) { vistas.add(c.ask.id); if (c.ask.id === 'pre-revancha' || c.ask.id === 'pre-espina') assert.ok(c.ask.club && cuenta(c, c.ask.club)); c = { ...decide(c, 0), ask: null }; } const m = nextMatch(c), s = m ? simulateMine(c) : null; c = advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); } c = pasarDeAnio(c); } return c; };
    const a = run(1); assert.deepEqual(run(1), a); for (const s of [2, 3, 4]) run(s); assert.ok(vistas.has('pre-revancha') || vistas.has('pre-espina'), [...vistas].join());
    assert.ok(Object.keys(a.memo!).length > 8); assert.deepEqual(JSON.parse(JSON.stringify(a.memo)), a.memo); const u = unpackCareer(packCareer(a), 'rugby'); assert.ok(u.ok); assert.deepEqual(u.career.memo, a.memo);
    for (const mal of [[], { a: [1] }, { a: ['x', 1, 1, 1, 1, 1, 1] }]) assert.equal(soundMemoria(mal), false);
    void setTactics;
});
