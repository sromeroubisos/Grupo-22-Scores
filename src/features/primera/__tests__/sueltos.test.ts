import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, claseDe, contar, leerBase, type Armado, type Base } from '../data/base.ts';
import { applyDivisions, LEAGUES } from '../data/leagues.ts';
import { applyEdits, clubTactics, defaultTactics, findClub, genericSquad, originalClub, toMatchTeam, type Club } from '../data/model.ts';
import { torneoDe } from '../data/molde.ts';
import { ponerJugador } from '../data/creado.ts';
import { sueltos, traerTodo, tuyo } from '../data/partes.ts';
import { newLeague, nextGame, type League } from '../season/custom.ts';
import { shapeFrom, type Form } from '../season/forma.ts';

const real = (id: string) => originalClub('rugby', id)!, NADA: Armado = { edits: [], teams: [], divisions: [] };
const nuevo = (id: string): Club => ({ id, name: `Club ${id.slice(7)}`, short: 'NUE', kit: { a: '#112233', b: '#ffffff', shorts: '#000000', pattern: 'liso' }, level: 60, gender: 'm', group: 'propio', land: 'URU', tactics: defaultTactics('rugby'), squad: genericSquad('rugby', id, 60, 'm', 'xv') });
const teams = ['propio-a', 'propio-b', 'propio-c', 'propio-d'].map(nuevo), casi: Club = { ...real('ar-casi'), name: 'CASI retocado', tactics: clubTactics('rugby', real('ar-casi')), squad: toMatchTeam('rugby', real('ar-casi')).players };
const mia = { id: 'mia-x', name: 'Liga del Barrio', zone: 'Zona', gender: 'm' as const, up: 'mia-otra', swap: 1, down: null, clubs: [...teams.map((c) => c.id), 'ar-casi'] };
const F: Form = { legs: 1, zones: 1, cross: 0, playoff: 4, third: true, cups: 0, rule: 'hoy', tryPts: 5, seven: false };
const liga = (form: Form, ids: string[]): League => newLeague({ id: 'liga-1', name: 'Copa de Amigos', sport: 'rugby', gender: 'm', teams: ids, humans: [ids[0]], difficulty: 'normal', seconds: 360, ...shapeFrom('rugby', form, ids, () => 50) }, 7);
const OCHO = [...teams.map((c) => c.id), 'ar-casi', 'ar-hindu-club', 'ar-club-newman', 'ar-tala-rugby-club'];
/** Ida y vuelta por el archivo, con la misma revisión del servidor. */
const viaja = (q: Parameters<typeof armarBase>[2]): Base => { const r = leerBase(armarBase('rugby', 'Prueba', q)); assert.ok(r.ok, r.ok ? '' : r.why); return r.base; };
afterEach(() => { applyEdits('rugby', [], []); applyDivisions('rugby', []); });

test('cada cosa sale sola, y del otro lado se sabe qué es', () => {
    const p = { ...teams[0].squad![9], id: 'creado-z', first: 'Beto', last: 'Nuevo' }, con = ponerJugador('rugby', { edits: [casi], teams }, real('ar-hindu-club'), p)!, q: Armado = { ...con, divisions: [mia] }; applyEdits('rugby', q.edits, q.teams);
    const all = sueltos('rugby', q, [liga(F, OCHO)]); assert.deepEqual([...new Set(all.map((x) => x.clase))], ['club', 'jugador', 'division', 'torneo', 'nombres']); assert.equal(all.filter((x) => x.clase === 'club').length, 6);
    for (const x of all) { const b = viaja(x.pieza), n = contar(b); assert.equal(claseDe(b), x.clase, x.nombre); assert.equal(n.clase, x.clase); if (x.clase !== 'nombres') assert.equal(n.muestra[0], x.nombre); assert.ok(JSON.stringify(n).length < 6000); }
    assert.equal(contar(viaja(all.find((x) => x.clase === 'jugador')!.pieza)).jugador!.pos, p.pos);
    assert.equal(claseDe(viaja({ ...q, divisions: [{ ...mia, up: null }] })), undefined, 'todo junto sigue siendo una base entera');
});
test('un club retocado reemplaza al que había, tocado o no', () => {
    const b = viaja({ ...NADA, edits: [casi] }), q = traerTodo(NADA, b); applyEdits('rugby', q.edits, q.teams); assert.equal(findClub('rugby', 'ar-casi')!.name, 'CASI retocado');
    const mio = traerTodo({ ...NADA, edits: [{ ...real('ar-casi'), name: 'El mío' }, real('ar-tala-rugby-club')] }, b); assert.deepEqual(mio.edits.map((c) => c.name), ['CASI retocado', real('ar-tala-rugby-club').name]);
});
test('la división llega con sus clubes y se puede jugar aunque colgara de otra', () => {
    const x = sueltos('rugby', { edits: [casi], teams, divisions: [mia] }, []).find((v) => v.clase === 'division')!, q = traerTodo(NADA, viaja(x.pieza)); assert.equal(q.divisions[0].up, null); assert.equal(q.teams.length, 4); assert.ok(tuyo(q, 'ar-casi'));
    applyEdits('rugby', q.edits, q.teams); applyDivisions('rugby', q.divisions); assert.ok(LEAGUES.rugby.some((l) => l.id === 'mia-x' && l.clubs.length === 5)); assert.equal(traerTodo(q, viaja(x.pieza)).divisions.length, 1);
});
test('el torneo llega con el mismo formato y sin jugar', () => {
    for (const form of [F, { ...F, zones: 2, legs: 2 as const }, { ...F, legs: 0 as const }, { ...F, zones: 2, cross: 4, next: 1, playoff: 2 as const, third: false }]) {
        const l = liga(form, OCHO), x = sueltos('rugby', { ...NADA, teams }, [l]).at(-1)!, b = viaja(x.pieza), q = traerTodo(NADA, b); applyEdits('rugby', q.edits, q.teams);
        const got = torneoDe('rugby', b.torneo!, (id) => findClub('rugby', id), { difficulty: 'normal', seconds: 360 }, 99); assert.deepEqual([got.legs, got.playoff, got.results.length, got.humans.length], [l.legs, l.playoff, 0, 0]);
        const forma = (v: League) => ({ ...v.shape, zones: v.shape?.zones?.map((z) => [z.name, z.ids.slice().sort()]) }); assert.deepEqual(forma(got), forma(l)); assert.ok(nextGame(got));
    }
});
test('lo que no es del juego no entra', () => {
    const x = sueltos('rugby', { ...NADA, teams }, [liga({ ...F, zones: 2 }, OCHO)]).at(-1)!, malo = (f: (t: any) => void) => { const t = JSON.parse(armarBase('rugby', '', x.pieza)); f(t); assert.equal(leerBase(JSON.stringify(t)).ok, false); };
    malo((t) => { t.torneo.name = '<b>'; }); malo((t) => { t.torneo.form.legs = 90; }); malo((t) => { t.torneo.form.rule = '__proto__'; }); malo((t) => { t.torneo.teams[0].id = 'no-hay'; }); malo((t) => { t.torneo.teams.length = 2; }); malo((t) => { t.torneo.zones[0].ids[0] = t.torneo.zones[1].ids[0]; }); malo((t) => { t.torneo.zones = [null, 3]; }); malo((t) => { t.torneo = null; }); malo((t) => { t.torneo.form = null; }); malo((t) => { t.foco = 'nadie'; });
});
