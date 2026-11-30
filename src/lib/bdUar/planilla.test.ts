import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarFicha, minutosPorTiempo, nombreDePlanilla, sanearTablas, type BdUarTab } from './planilla';

const inc = (t: string, m: string, tipo: string, jugador: string, det = ''): string[] => [t, m, '', tipo, '', jugador, det, ''];

const planilla = (): BdUarTab[] => [
  { lab: 'Incidencias LOCAL', rows: [inc('1T', '10', 'Try', '11 - Pérez, Juan'), inc('1T', '11', 'Conversión', '10 - Gómez, Ana'), inc('2T', '5', 'Se retiró', '1 - Ruiz, Leo'), inc('2T', '5', 'Ingresó', '16 - Sosa, Teo')] },
  { lab: 'Incidencias VISITANTE', rows: [inc('2T', '20', 'Penal', '10 - Díaz, Luis'), inc('2T', '30', 'Amarilla', '4 - Paz, Iván')] },
  { lab: 'Miembros del equipo LOCAL', rows: [['1', 'Ruiz, Leo'], ['10', 'Gómez, Ana'], ['11', 'Pérez, Juan'], ['16', 'Sosa, Teo']] },
  { lab: 'Miembros del equipo VISITANTE', rows: [['4', 'Paz, Iván'], ['10', 'Díaz, Luis']] },
];

test('nombre de planilla: "Apellido, Nombre" pasa a "Nombre Apellido"', () => {
  assert.equal(nombreDePlanilla('Pérez, Juan Martín'), 'Juan Martín Pérez');
  assert.equal(nombreDePlanilla('Sin coma'), 'Sin coma');
});

test('duración del tiempo: 35 en M15-M17 y M1/M2, 40 en el resto', () => {
  assert.equal(minutosPorTiempo('M16'), 35);
  assert.equal(minutosPorTiempo('URBA: Menores de 17 - G1 A'), 35);
  assert.equal(minutosPorTiempo('M2'), 35);
  assert.equal(minutosPorTiempo('M19'), 40);
  assert.equal(minutosPorTiempo('Mayores (Adults)'), 40);
});

test('eventos que suman el marcador: se cargan, con el 2T absoluto y el cambio emparejado', () => {
  const f = armarFicha(planilla(), { home: 7, away: 3 }, 35);
  assert.equal(f.eventosSumanMarcador, true);
  assert.deepEqual(f.tries, { home: 1, away: 0 });
  const penal = f.events.find((e) => e.type === 'penalty_goal');
  assert.equal(penal?.minute, 55);
  assert.equal(penal?.period, '2T');
  const cambio = f.events.find((e) => e.type === 'substitution');
  assert.equal(cambio?.playerName, 'Leo Ruiz');
  assert.equal(cambio?.detail, 'Entra: Teo Sosa');
  assert.equal(f.lineups.home.find((j) => j.number === 16)?.role, 'substitute');
  assert.equal(f.lineups.home.find((j) => j.number === 10)?.position, 'Apertura');
});

test('eventos que NO suman el marcador guardado: solo formación', () => {
  const f = armarFicha(planilla(), { home: 12, away: 3 }, 40);
  assert.equal(f.eventosSumanMarcador, false);
  assert.equal(f.events.length, 0);
  assert.equal(f.lineups.home.length, 4);
});

test('tabla prestada: un lado sin incidencias que trae el plantel se descarta', () => {
  const tabs: BdUarTab[] = [
    { lab: 'Incidencias LOCAL', rows: [['1', 'Ruiz, Leo']] },
    { lab: 'Miembros del equipo LOCAL', rows: [['1', 'Ruiz, Leo']] },
  ];
  assert.deepEqual(sanearTablas(tabs).map((t) => t.lab), ['Miembros del equipo LOCAL']);
});

test('tabla prestada: las dos incidencias iguales es que el local no tenía ninguna', () => {
  const v = { lab: 'Incidencias VISITANTE', rows: [inc('1T', '3', 'Try', '9 - Paz, Iván')] };
  const tabs: BdUarTab[] = [{ lab: 'Incidencias LOCAL', rows: v.rows }, v];
  assert.deepEqual(sanearTablas(tabs).map((t) => t.lab), ['Incidencias VISITANTE']);
});
