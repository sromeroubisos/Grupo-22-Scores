import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { esLlave, nombreDeLlave, planHil, puntosDe, RONDAS_LLAVES, traducirRotulo, type ExistenteHil, type PartidoHil } from './hil.ts';

const leer = (t: string): PartidoHil[] => JSON.parse(fs.readFileSync(new URL(`./__fixtures__/${t}.json`, import.meta.url), 'utf8'));
const T26 = leer('2025-26');
const T27 = leer('2026-27');
const de = (f: PartidoHil[], id: number) => f.filter((p) => p.tournament_id === id);
const rondas = new Map(RONDAS_LLAVES.map((r) => [r as string, `r:${r}`]));
const plan = (fixtures: PartidoHil[], existentes: ExistenteHil[] = [], ahora = '2026-12-22T12:00:00Z') => planHil({
  fixtures, existentes, ahora: new Date(ahora), clubDe: (id) => `c${id}`, faseLiga: 'liga', faseLlaves: 'llaves', rondas,
});
const guardados = (fixtures: PartidoHil[], ahora?: string) => plan(fixtures, [], ahora).crear.map((f, i) => ({ ...f, id: `m${i}` }));

test('la tabla masculina 2025-26 da los mismos puntos y goles que la oficial', () => {
  const tabla = new Map<string, number[]>();
  for (const m of plan(de(T26, 1198)).crear.filter((x) => x.phase_id === 'liga')) {
    const sumar = (c: string, gf: number, gc: number, pts: number) => {
      const t = tabla.get(c) ?? [0, 0, 0, 0];
      tabla.set(c, [t[0] + 1, t[1] + gf, t[2] + gc, t[3] + pts]);
    };
    sumar(m.home_club_id!, m.score!.home, m.score!.away, m.home_base_points + m.home_bonus_points);
    sumar(m.away_club_id!, m.score!.away, m.score!.home, m.away_base_points + m.away_bonus_points);
  }
  // hockeyindialeague.com/api/standings/1198: jugados, a favor, en contra, puntos
  assert.deepEqual(Object.fromEntries(tabla), {
    c1048: [7, 16, 8, 16], c1091: [7, 25, 18, 12], c1049: [7, 17, 11, 11], c1092: [7, 21, 18, 11],
    c1051: [7, 16, 14, 11], c1046: [7, 19, 22, 10], c1047: [7, 16, 24, 9], c1050: [7, 14, 29, 4],
  });
});

test('una final por penales guarda el ganador y no suma puntos', () => {
  const final = plan(de(T26, 1199)).crear.find((m) => m.round_label === 'Final')!;
  assert.deepEqual(final.score, { home: 1, away: 1, winner: 'home', penalties: { home: 3, away: 2 } });
  assert.equal(final.home_base_points + final.home_bonus_points, 0);
  assert.deepEqual(puntosDe({ home: 1, away: 1, winner: 'away' }), [1, 1, 0, 1]);
});

test('las llaves de las dos temporadas quedan con su nombre', () => {
  const nombres = (f: PartidoHil[]) => f.filter(esLlave).map(nombreDeLlave).sort();
  const cinco = ['3er puesto', 'Clasificatorio 1', 'Clasificatorio 2', 'Eliminatorio', 'Final'];
  assert.deepEqual(nombres(de(T26, 1198)), cinco);
  assert.deepEqual(nombres(de(T27, 1309)), cinco);
  assert.deepEqual(nombres(de(T27, 1310)), ['Final']);
  assert.equal(traducirRotulo('Loser Q1'), 'Perdedor Clasificatorio 1');
});

test('la hora es de la India y el cruce sin definir queda sin club', () => {
  const { crear } = plan(de(T27, 1309));
  assert.equal(crear.length, 25);
  const m1 = crear.find((m) => m.external_id === 'hil:match:9119')!;
  assert.equal(Date.parse(m1.date_time), Date.parse('2027-01-03T13:00:00Z'));
  assert.deepEqual([m1.round_label, m1.status, m1.score], ['Fecha 1', 'scheduled', null]);
  // Todo cruce tiene su columna en el cuadro; la fase regular, ninguna.
  const columnas = (fase: string) => crear.filter((m) => m.phase_id === fase).map((m) => m.round_uuid).sort();
  assert.deepEqual(columnas('llaves'), ['r:3er puesto', 'r:Clasificatorios', 'r:Clasificatorios', 'r:Eliminatorio', 'r:Final']);
  assert.ok(columnas('liga').every((r) => r === null));
  const final = crear.find((m) => m.external_id === 'hil:match:9143')!;
  assert.deepEqual([final.home_club_id, final.home_source_label, final.phase_id], [null, 'Ganador Clasificatorio 1', 'llaves']);
});

test('una segunda pasada igual no cambia nada', () => {
  for (const [f, id] of [[T26, 1198], [T27, 1310]] as const) {
    const p = plan(de(f, id), guardados(de(f, id)));
    assert.deepEqual([p.crear.length, p.actualizar.length, p.huerfanos.length], [0, 0, 0]);
  }
});

test('en vivo, final y cruce resuelto', () => {
  const fixtures = de(T27, 1309);
  const existentes = guardados(fixtures);
  const con = (id: number, cambio: Partial<PartidoHil>) => fixtures.map((p) => (p.id === id ? { ...p, ...cambio } : p));

  const vivo = plan(con(9119, { statusTag: 'Q2', team1_score: 1, team2_score: 0 }), existentes, '2027-01-03T13:40:00Z');
  assert.deepEqual([vivo.actualizar[0].patch.status, vivo.actualizar[0].patch.home_base_points, vivo.estadosNuevos], ['live', undefined, ['Q2']]);

  const final = plan(con(9119, { statusTag: 'FT', team1_score: 2, team2_score: 0, team1_penalty_score: 0, team2_penalty_score: 0 }), existentes);
  assert.deepEqual([final.actualizar.length, final.actualizar[0].patch.status, final.actualizar[0].patch.home_base_points], [1, 'final', 3]);

  const cruce = plan(con(9139, { team1_id: 1050, t1_name: 'APL Pipers' }), existentes);
  assert.deepEqual(cruce.actualizar[0].patch, { home_club_id: 'c1050' });
});

test('si la fuente se vacía no se borra un final, ni se escribe un equipo desconocido', () => {
  const fixtures = de(T26, 1198);
  const vacio = fixtures.map((p) => ({ ...p, statusTag: 'VS', team1_score: null, team2_score: null }));
  assert.equal(plan(vacio, guardados(fixtures)).actualizar.length, 0);

  const p = planHil({ fixtures: de(T27, 1310), existentes: [], ahora: new Date(), clubDe: (id) => (id === 1092 ? null : `c${id}`), faseLiga: 'liga', faseLlaves: 'llaves', rondas });
  assert.deepEqual(p.equiposSinAlias, ['1092 Ranchi (HIL)']);
  assert.equal(p.crear.length, 7);
});
