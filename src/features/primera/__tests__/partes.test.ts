import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, contar, leerBase } from '../data/base.ts';
import { creados, esCreado, ponerJugador, sacarJugador, TOPE } from '../data/creado.ts';
import { applyEdits, clubTactics, defaultTactics, findClub, genericSquad, originalClub, STARTERS, teamLevel, toMatchTeam, type Club, type Player } from '../data/model.ts';
import { conFormacion, traerClub, traerFormacion, traerJugador, tuyo } from '../data/partes.ts';

const NADA = { edits: [] as Club[], teams: [] as Club[] }, real = (id: string) => originalClub('rugby', id)!;
const tocado = (id: string, name: string): Club => { const c = real(id); return { ...c, name, tactics: clubTactics('rugby', c), squad: toMatchTeam('rugby', c).players.map((p, i) => (i === 9 ? { ...p, first: 'Beto', last: 'Distinto' } : p)) }; };
const nuevo = (): Club => ({ id: 'propio-zz', name: 'Los Nuevos', short: 'NUE', kit: { a: '#112233', b: '#ffffff', shorts: '#000000', pattern: 'liso' }, level: 60, gender: 'm', group: 'propio', land: 'URU', tactics: defaultTactics('rugby'), squad: genericSquad('rugby', 'propio-zz', 60, 'm', 'xv') });
/** Como llega de la Comunidad: escrita en un archivo y leída con la misma revisión de siempre. */
const base = () => { const r = leerBase(armarBase('rugby', 'Ajena', { edits: [tocado('ar-casi', 'CASI de otro'), { ...real('ar-club-newman'), name: 'Newman de otro' }], teams: [nuevo()], divisions: [] })); assert.ok(r.ok); return r.base; };
afterEach(() => applyEdits('rugby', [], []));

test('un club solo: entra ese y ningún otro, y juega como venía', () => {
    const b = base(), q = traerClub(NADA, b.edits[0]); assert.deepEqual(q, { edits: [b.edits[0]], teams: [] }); applyEdits('rugby', q.edits, q.teams);
    assert.equal(findClub('rugby', 'ar-casi')!.name, 'CASI de otro'); assert.ok(toMatchTeam('rugby', findClub('rugby', 'ar-casi')!).players.some((p) => p.last === 'Distinto')); assert.equal(findClub('rugby', 'ar-club-newman')!.name, real('ar-club-newman').name);
    const two = traerClub(q, b.teams[0]); assert.deepEqual([two.edits.length, two.teams.length], [1, 1]);
    // De nuevo, reemplaza: no se repite. Lo demás que había sigue.
    assert.deepEqual(traerClub(two, b.edits[0]), two); assert.ok(tuyo(two, 'propio-zz')); assert.equal(tuyo(two, 'ar-club-newman'), undefined);
});
test('la formación: cambian los jugadores y el dibujo, no el nombre ni la camiseta', () => {
    const b = base(), de = b.edits[0], same = traerFormacion('rugby', NADA, real('ar-casi'), de)!.edits[0];
    assert.equal(same.name, real('ar-casi').name); assert.deepEqual(same.squad!.map((p) => p.last), de.squad!.map((p) => p.last)); assert.equal(same.level, de.level);
    const to = traerFormacion('rugby', NADA, real('ar-hindu-club'), de)!.edits[0]; assert.equal(to.id, 'ar-hindu-club'); assert.deepEqual(to.kit, real('ar-hindu-club').kit); assert.deepEqual(to.tactics, de.tactics); assert.equal(new Set(to.squad!.map((p) => p.id)).size, to.squad!.length);
    assert.ok(Math.abs(teamLevel('rugby', to.squad!, 'xv') - teamLevel('rugby', de.squad!, 'xv')) < 0.01);
    // A un club propio de otro país, cada uno lleva anotado de dónde es. Y vuelve a pasar la revisión.
    const mine = traerFormacion('rugby', { edits: [], teams: [nuevo()] }, nuevo(), de)!; assert.ok(mine.teams[0].squad!.every((p) => p.from === 'ARG')); assert.ok(leerBase(armarBase('rugby', '', { ...mine, divisions: [] })).ok);
    assert.ok(!conFormacion('rugby', b.edits[1])); assert.equal(traerFormacion('rugby', NADA, real('ar-casi'), b.edits[1]), null); assert.equal(traerFormacion('rugby', NADA, { ...real('ar-casi'), gender: 'f' }, de), null);
});
test('un jugador solo: entra de titular, se puede mudar y se puede sacar', () => {
    const b = base(), de = b.edits[0], p = de.squad!.find((x) => x.last === 'Distinto')!, q = traerJugador('rugby', NADA, real('ar-hindu-club'), p, de)!, at = creados(q);
    assert.equal(at.length, 1); assert.equal(at[0].club.id, 'ar-hindu-club'); assert.deepEqual([at[0].p.first, at[0].p.last, at[0].p.sk, at[0].p.age], [p.first, p.last, p.sk, p.age]); assert.ok(q.edits[0].squad!.slice(0, STARTERS.rugby).some((x) => x.id === at[0].p.id));
    const moved = traerJugador('rugby', q, real('ar-sic') ?? real('ar-san-isidro-club'), p, de)!; assert.equal(creados(moved).length, 1); assert.notEqual(creados(moved)[0].club.id, 'ar-hindu-club'); assert.equal(tuyo(moved, 'ar-hindu-club'), undefined, 'el que dejó queda como venía');
    assert.deepEqual(sacarJugador('rugby', q, at[0].p.id), NADA);
    const away = traerJugador('rugby', { edits: [], teams: [nuevo()] }, nuevo(), p, de)!; assert.equal(creados(away)[0].p.from, 'ARG');
});
test('con el plantel completo no entra nadie más, y no se toca nada', () => {
    let q: typeof NADA = { edits: [], teams: [nuevo()] }; const p = base().edits[0].squad![9];
    for (let n = 0; tuyo(q, 'propio-zz')!.squad!.length < TOPE; n++) q = ponerJugador('rugby', q, tuyo(q, 'propio-zz')!, { ...p, id: `creado-t${n}` } as Player)!;
    const was = JSON.stringify(q); assert.equal(traerJugador('rugby', q, nuevo(), p, base().edits[0]), null); assert.equal(JSON.stringify(q), was); assert.ok(esCreado({ id: 'creado-1' }));
});
test('la publicación lleva todos los nombres, para encontrar un club buscándolo', () => {
    const many = Array.from({ length: 90 }, (_, i) => ({ ...nuevo(), id: `propio-n${i}`, name: `Club ${i}` })); assert.equal(contar({ edits: [], teams: many, divisions: [] }).muestra.length, 90);
});
