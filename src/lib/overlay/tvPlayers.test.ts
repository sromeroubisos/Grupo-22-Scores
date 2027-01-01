import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareShare, measure, pitchLines, pitchSpots, project, readCompareRows, readPlayers, rowsAround } from './tvPlayers.ts';
import { applyTvAction, defaultTvState, parseTvAction, sceneDef, type TvAction } from './tvShow.ts';

const NOW = Date.parse('2027-01-01T20:00:00.000Z');
const air = (body: Record<string, unknown>) => applyTvAction(defaultTvState(), parseTvAction({ air: body }) as TvAction, NOW).scene;
const team = (...numbers: Array<number | null>) => numbers.map((number) => ({ number }));
const fifteen = Array.from({ length: 15 }, (_, i) => i + 1);

test('en rugby cada uno va donde dice su dorsal, aunque la lista venga desordenada', () => {
  const ordered = pitchSpots('rugby', team(...fifteen));
  const mixed = pitchSpots('rugby', team(...[...fifteen].reverse()));
  assert.equal(ordered.length, 15);
  assert.deepEqual(mixed[0], ordered[14]);
  assert.equal(new Set(ordered.map(String)).size, 15);
});

test('con un dorsal repetido o sin dorsales manda el orden y nadie queda encima de otro', () => {
  for (const numbers of [[1, 1, 2, 3, 4, 5, 6, 7, 8], Array(15).fill(null)]) {
    const spots = pitchSpots('rugby', team(...numbers));
    assert.equal(new Set(spots.map(String)).size, numbers.length);
  }
});

test('seven, fútbol, hockey y básquet tienen su cancha; otro deporte no inventa una', () => {
  assert.equal(pitchSpots('rugby', team(1, 2, 3, 4, 5, 6, 7)).length, 7);
  assert.equal(pitchSpots('futbol', team(...Array(11).fill(null))).length, 11);
  assert.equal(pitchSpots('hockey', team(...Array(11).fill(null))).length, 11);
  assert.equal(pitchSpots('basquet', team(...Array(5).fill(null))).length, 5);
  assert.equal(pitchSpots('otro', team(1, 2)).length, 0);
  assert.equal(pitchSpots('rugby', []).length, 0);
});

test('la perspectiva achica lo de lejos y deja derechas las líneas de costado', () => {
  const far = project([0, 0], 1000, 800);
  const mid = project([0, 50], 1000, 800);
  const near = project([0, 100], 1000, 800);
  assert.deepEqual(near, [0, 800]);
  assert.ok(far[0] > mid[0] && mid[0] > 0);
  const slope = (a: number[], b: number[]) => (a[0] - b[0]) / (a[1] - b[1]);
  assert.ok(Math.abs(slope(far, mid) - slope(mid, near)) < 0.001);
  for (const sport of ['rugby', 'futbol', 'hockey', 'basquet']) assert.ok(pitchLines(sport).length > 3);
});

test('los valores se miden contra el más alto, y lo que no es número no dibuja barra', () => {
  assert.equal(measure('1,85 m'), 1.85);
  assert.equal(measure('Wing'), null);
  assert.deepEqual(compareShare({ label: 'Tries', home: '4', away: '8' }), { home: 0.5, away: 1 });
  assert.deepEqual(compareShare({ label: 'Tries', home: '0', away: '0' }), { home: 0, away: 0 });
  assert.equal(compareShare({ label: 'Puesto', home: 'Wing', away: 'Centro' }), null);
});

test('lo que llega del panel se recorta y una foto rara no pasa', () => {
  const players = readPlayers([{ name: '10 Herrera', team: 'home', photo: 'javascript:alert(1)' }, { name: '  ' }, null, { name: 'B', team: 'x' }], 5);
  assert.deepEqual(players.map((player) => [player.name, player.team, player.photo]), [['10 Herrera', 'home', null], ['B', null, null]]);
  assert.equal(readPlayers(Array(9).fill({ name: 'A' }), 5).length, 5);
  assert.equal(readCompareRows([{ label: 'Tries', home: '4' }, { label: '', home: '1' }, { label: 'Nada' }]).length, 1);
});

test('una gráfica sin lo mínimo no sale al aire', () => {
  assert.equal(air({ id: 'comparar', players: [{ name: 'Uno' }], rows: [{ label: 'Tries', home: '1', away: '2' }] }), null);
  assert.equal(air({ id: 'comparar', players: [{ name: 'Uno' }, { name: 'Dos' }] }), null);
  assert.equal(air({ id: 'titulares', players: [] }), null);
  assert.equal(air({ id: 'ficha' }), null);
  assert.equal(air({ id: 'etiqueta', title: ' ' }), null);
});

test('comparación, titulares y ficha guardan lo suyo', () => {
  const compare = air({ id: 'comparar', players: [{ name: 'Uno', team: 'home' }, { name: 'Dos', team: 'away' }], rows: [{ label: 'Tries', home: '1', away: '2' }] });
  assert.equal(compare?.players?.length, 2);
  assert.equal(compare?.rows?.length, 1);
  assert.equal(compare?.seconds, sceneDef('comparar').seconds);
  const card = air({ id: 'ficha', title: '10 Herrera', photo: '/a.png', facts: Array(6).fill({ title: 'Edad', value: '24' }) });
  assert.equal(card?.facts?.length, 4);
  assert.equal(card?.photo, '/a.png');
  assert.equal(air({ id: 'titulares', players: Array(7).fill({ name: 'A' }) })?.players?.length, 5);
});

test('la ventana de la torre baja hasta el que juega', () => {
  const rows = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(rowsAround(rows, () => false, 3), [1, 2, 3]);
  assert.deepEqual(rowsAround(rows, (row) => row === 5, 3), [3, 4, 5]);
  assert.deepEqual(rowsAround([1, 2], () => false, 3), [1, 2]);
});
