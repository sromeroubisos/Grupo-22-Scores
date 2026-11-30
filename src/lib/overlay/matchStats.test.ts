import test from 'node:test';
import assert from 'node:assert/strict';

import { countedStats, lineupFromRoster, overlayStats, readStatRows, statShare } from './matchStats.ts';
import type { OverlayEvent } from './matchOverlayModel.ts';

let n = 0;
const ev = (type: string, team: 'home' | 'away', detail = ''): OverlayEvent => ({ id: `e${(n += 1)}`, type, team, player: null, minute: 1, detail, order: n });

test('rugby: cuenta tries, conversiones, penales y tarjetas de los eventos', () => {
  const rows = countedStats([ev('try', 'home'), ev('try', 'home'), ev('conversion', 'home'), ev('penalty_try', 'away'), ev('yellow_card', 'away')], 'rugby');
  const by = Object.fromEntries(rows.map((row) => [row.id, `${row.home}-${row.away}`]));
  assert.equal(by['auto-tries'], '2-1');
  assert.equal(by['auto-conversiones'], '1-0');
  assert.equal(by['auto-amarillas'], '0-1');
  assert.equal(by['auto-rojas'], '0-0');
  // Un deporte sin goles no muestra la fila de goles vacía.
  assert.equal(by['auto-goles'], undefined);
});

test('las filas propias van abajo de las contadas, y se pueden apagar las contadas', () => {
  const own = readStatRows([{ label: 'Posesión', home: '55%', away: '45%' }, { label: '', home: '1' }]);
  assert.equal(own.length, 1);
  assert.equal(overlayStats([], 'futbol', own, true).at(-1)?.label, 'Posesión');
  assert.deepEqual(overlayStats([ev('goal', 'home')], 'futbol', own, false).map((row) => row.label), ['Posesión']);
});

test('la barra reparte por los números, y sin números va mitad y mitad', () => {
  assert.deepEqual(statShare({ id: 'a', label: 'P', home: '60%', away: '40%' }), { home: 0.6, away: 0.4 });
  assert.deepEqual(statShare({ id: 'a', label: 'P', home: '-', away: '' }), { home: 0.5, away: 0.5 });
});

test('el plantel escrito a mano se vuelve formación', () => {
  const lineup = lineupFromRoster(['1 Juan Gómez', '9 Pedro Ruiz (C)', 'Tomás Díaz', '16 Luis Sosa'], 'rugby');
  assert.equal(lineup[1].name, 'Pedro Ruiz');
  assert.equal(lineup[1].captain, true);
  assert.equal(lineup[0].starter, true);
  assert.equal(lineup[3].starter, false);
  // En fútbol sin dorsales, los primeros 11.
  const futbol = lineupFromRoster(Array.from({ length: 14 }, (_, i) => `Jugador ${i + 1}`), 'futbol');
  assert.equal(futbol.filter((player) => player.starter).length, 11);
});
