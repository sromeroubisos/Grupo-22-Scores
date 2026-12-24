import test from 'node:test';
import assert from 'node:assert/strict';
import {
    buildPhaseTables,
    groupTournaments,
    pickDefaultTournament,
    pickPhase,
    withLiveRows,
    type LiveStanding,
    type PublicTableTournament,
    type StandingInput,
} from './publicTables.ts';

const phase = (id: string, order: number, active = false) => ({ id, name: `Fase ${id}`, order_index: order, is_active: active });
const zone = (id: string, order: number) => ({ id, name: `Zona ${id}`, order_index: order });
const row = (club: string, position: number, extra: Partial<StandingInput> = {}): StandingInput => ({
    club_id: club, position, played: 2, won: 1, drawn: 0, lost: 1, scored: 30, conceded: 20, bonus_points: 1, points: 5,
    stats: null, club: { name: `Club ${club}`, logo_url: null }, phase: phase('1', 0, true), group: null, ...extra,
});

test('ordena fases, zonas y posiciones aunque lleguen mezcladas', () => {
    const phases = buildPhaseTables([
        row('d', 2, { phase: phase('2', 1), group: zone('B', 1) }),
        row('c', 1, { phase: phase('2', 1), group: zone('B', 1) }),
        row('e', 1, { phase: phase('2', 1), group: zone('A', 0) }),
        row('b', 2),
        row('a', 1),
    ]);
    assert.deepEqual(phases.map((p) => p.id), ['1', '2']);
    assert.deepEqual(phases[0].tables.map((t) => t.name), [null]);
    assert.deepEqual(phases[0].tables[0].rows.map((r) => r.clubId), ['a', 'b']);
    assert.deepEqual(phases[1].tables.map((t) => t.name), ['Zona A', 'Zona B']);
    assert.deepEqual(phases[1].tables[1].rows.map((r) => r.clubId), ['c', 'd']);
});

test('una tabla sin partidos jugados no se muestra, y su fase tampoco', () => {
    const phases = buildPhaseTables([
        row('a', 1),
        row('b', 1, { played: 0, phase: phase('2', 1) }),
    ]);
    assert.deepEqual(phases.map((p) => p.id), ['1']);
});

test('un club que no jugó sigue en la tabla de los que sí', () => {
    const [only] = buildPhaseTables([row('a', 1), row('b', 2, { played: 0 })]);
    assert.equal(only.tables[0].rows.length, 2);
});

test('la diferencia guardada manda; si falta, sale de los tantos', () => {
    const [only] = buildPhaseTables([row('a', 1, { stats: { difference: 99 } }), row('b', 2)]);
    assert.deepEqual(only.tables[0].rows.map((r) => r.difference), [99, 10]);
});

test('abre la fase en juego y, sin marca, la última', () => {
    const active = buildPhaseTables([row('a', 1), row('b', 1, { phase: phase('2', 1) })]);
    assert.equal(pickPhase(active)?.id, '1');
    const none = buildPhaseTables([row('a', 1, { phase: phase('1', 0) }), row('b', 1, { phase: phase('2', 1) })]);
    assert.equal(pickPhase(none)?.id, '2');
    assert.equal(pickPhase([]), null);
});

const item = (id: string, extra: Partial<PublicTableTournament> = {}): PublicTableTournament => ({
    id, name: id, sport: 'rugby', group: 'URBA', argentina: true, priority: 0, updatedAt: null, ...extra,
});

test('por defecto abre uno argentino, y entre ellos el de más prioridad', () => {
    const list = [
        item('mundo', { argentina: false, priority: 99, group: 'World Rugby' }),
        item('chico'),
        item('grande', { priority: 88 }),
        item('hockey', { sport: 'field-hockey', priority: 100 }),
    ];
    assert.equal(pickDefaultTournament(list, 'rugby')?.id, 'grande');
    assert.equal(pickDefaultTournament(list, 'tennis'), null);
});

test('agrupa por unión con las argentinas primero', () => {
    const groups = groupTournaments([
        item('x', { argentina: false, group: 'ARUSA' }),
        item('b'),
        item('a'),
        item('c', { priority: 5 }),
    ], 'rugby');
    assert.deepEqual(groups.map((g) => g.name), ['URBA', 'ARUSA']);
    assert.deepEqual(groups[0].tournaments.map((t) => t.id), ['c', 'a', 'b']);
});

const live = (club: string, played: number, points: number): LiveStanding => ({
    team_id: club, team_name: `Club ${club}`, team_logo: '', position: 1, matches_total: played, wins_total: played, draws_total: 0,
    losses_total: 0, goals_for: 10, goals_against: 5, goal_difference: 5, bonus_points: 1, points_total: points,
});

test('lo calculado con los partidos le gana a la tabla guardada, que puede estar atrasada', () => {
    const saved = buildPhaseTables([row('a', 1)])[0].tables[0];
    const table = withLiveRows(saved, { source: 'calculated', standings: [live('b', 4, 15)] });
    assert.deepEqual(table.rows.map((r) => [r.clubId, r.played, r.points, r.logo]), [['b', 4, 15, null]]);
    assert.equal(table.id, saved.id);
});

test('queda la guardada si la tabla es manual, si no hay partidos o si falló el cálculo', () => {
    const saved = buildPhaseTables([row('a', 1)])[0].tables[0];
    assert.equal(withLiveRows(saved, { source: 'persisted', standings: [live('b', 4, 15)] }), saved);
    assert.equal(withLiveRows(saved, { source: 'calculated', standings: [live('b', 0, 0)] }), saved);
    assert.equal(withLiveRows(saved, null), saved);
});
