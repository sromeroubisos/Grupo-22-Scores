import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseTorneo } from './parser.ts';
import { planAamhMatches, type ExistenteAamh } from './planMatches.ts';

/** Una fila como la pinta el tema desde diciembre de 2026. */
function fila(o: { mid: number; dia: string; estado: string; goles: [number, number]; penales?: [number, number]; instancia?: string }): string {
  const [p1, p2] = o.penales ?? [0, 0];
  return `<a href="/resultados/partido/${o.mid}"><div class="match ">
    <div class="date">${o.dia ? `<div> ${o.dia} </div><span class="mpru-hide"> ${o.estado} </span><span class="mpru-show"> parcial </span>` : ''}
      ${o.instancia ? `<div>${o.instancia}</div>` : ''}</div>
    <div class="team"><div class="logo"></div><div class="name">TRINITY</div></div>
    <div class="goals-wrapper ${o.penales ? 'has-penalties' : ''}"><div>
      <span class="goals local"> ${o.goles[0]} </span><span class="penalties local"> (${p1}) </span> -
      <span class="goals visitor"> ${o.goles[1]} </span><span class="penalties visitor"> (${p2}) </span></div></div>
    <div class="team"><div class="logo"></div><div class="name">IDRA</div></div>
  </div></a>`;
}
const pagina = (solapa: string, filas: string) =>
  `<div class="tabs-contents"><div class="tab tab-${solapa}">${filas}</div><div class="tab tab-statistics"></div></div>`;

const planDe = (html: string, existentes: ExistenteAamh[] = []) => planAamhMatches({
  anio: 2026, ruedas: parseTorneo(html).ruedas, resolverClub: (c) => c, existentes,
});

test('lee el día aunque el estado venga pegado, y los goles sin mezclarlos con los penales', () => {
  const [alta] = planDe(pagina('fixture-round-1', fila({ mid: 1, dia: '19/06', estado: 'final', goles: [3, 1] }))).crear;
  assert.equal(alta.date_time.slice(0, 10), '2026-06-19');
  assert.equal(alta.status, 'final');
  assert.deepEqual(alta.score, { home: 3, away: 1 });
});

test('un partido fechado pero sin cerrar no es un 0-0', () => {
  const [alta] = planDe(pagina('fixture-round-1', fila({ mid: 1, dia: '19/06', estado: '17:00', goles: [0, 0] }))).crear;
  assert.equal(alta.status, 'scheduled');
  assert.equal(alta.score, null);
});

test('ganar los penales suma un punto en la liga y ninguno en la llave', () => {
  const f = { mid: 1, dia: '19/06', estado: 'final', goles: [1, 1] as [number, number], penales: [3, 4] as [number, number] };
  const [liga] = planDe(pagina('fixture-round-1', fila(f))).crear;
  assert.deepEqual(liga.score, { home: 1, away: 1, penalties: { home: 3, away: 4 } });
  assert.deepEqual([liga.home_bonus_points, liga.away_bonus_points], [0, 1]);

  const [llave] = planDe(pagina('playoffs', fila({ ...f, instancia: 'Semifinal' }))).crear;
  assert.equal(llave.round_label, 'Semifinal');
  assert.deepEqual([llave.home_bonus_points, llave.away_bonus_points], [0, 0]);
});

test('corrige el 0-0 de relleno y respeta un final cargado a mano', () => {
  const html = pagina('fixture-round-1', fila({ mid: 1, dia: '19/06', estado: 'final', goles: [2, 0] }));
  const base = {
    id: 'x', external_id: 'aamh:m1', home_club_id: 'trinity', away_club_id: 'idra',
    date_time: '2026-06-19T13:00:00+00:00', status: 'final', phase_id: 'f', round_label: 'Fecha 1',
  };
  assert.deepEqual(planDe(html, [{ ...base, score: { home: 0, away: 0 } }]).actualizar[0].patch.score, { home: 2, away: 0 });

  const manual = { home: 0, away: 0, manualOverride: { home: 0, away: 0 } };
  const plan = planDe(html, [{ ...base, score: manual }]);
  assert.equal(plan.actualizar.length, 0);
  assert.equal(plan.omitidos[0].motivo, 'resultado_contradice_final');
});

test('los 0-0 cerrados en bloque el mismo día no entran como empates', () => {
  const cero = (mid: number, dia: string) => fila({ mid, dia, estado: 'final', goles: [0, 0] });
  const plan = planDe(pagina('fixture-round-1', [cero(1, '08/02'), cero(2, '08/02'), cero(3, '08/02'), cero(4, '15/02')].join('')));
  assert.deepEqual(plan.crear.map((c) => c.external_id), ['aamh:m4']);
  assert.deepEqual(plan.omitidos.map((o) => o.motivo), ['nunca_jugado', 'nunca_jugado', 'nunca_jugado']);
});
