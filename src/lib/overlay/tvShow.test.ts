import test from 'node:test';
import assert from 'node:assert/strict';

import type { OverlayEvent } from './matchOverlayModel.ts';
import { applyManualPatch, defaultManualState, readManualState, type ManualScoreState } from './manualOverlay.ts';
import { sequenceScene, TV_CARDS, TV_SEQUENCES, readSteps, stepsSeconds } from './tvSequence.ts';
import { burstsFor, isOvalBall, readBackdrop, readTransition, stingerFor } from './tvMotion.ts';
import {
  autoScene,
  countdownView,
  defaultTvState,
  distinctAway,
  litOn,
  liveScene,
  mergeLinkedEvents,
  mergeTvState,
  playerTally,
  readFamily,
  sameClub,
  scoreChanges,
  scorerLines,
  splitPlayer,
  TV_FAMILIES,
  TV_FAMILY_LABELS,
  TV_FAMILY_LAYOUT,
} from './tvShow.ts';

const NOW = Date.parse('2026-12-29T20:00:00.000Z');
const TORNEO = '11111111-2222-4333-8444-555555555555';

const event = (id: string, type: string, team: 'home' | 'away', player: string | null, minute: number, order = minute): OverlayEvent =>
  ({ id, type, team, player, minute, detail: '', order });

const patch = (state: unknown, body: Parameters<typeof applyManualPatch>[2], at = NOW) =>
  applyManualPatch('marcador', state, body, at) as ManualScoreState;

test('mandar una escena la fecha con la hora del servidor y se va sola al cumplir su tiempo', () => {
  const state = patch(defaultManualState('marcador'), { tv: { air: { id: 'tabla', at: '1999-01-01T00:00:00Z' } } });
  assert.equal(state.tv.scene?.at, new Date(NOW).toISOString());
  assert.equal(state.tv.scene?.seconds, 15);
  assert.equal(liveScene(state.tv.scene, NOW + 14_900)?.id, 'tabla');
  assert.equal(liveScene(state.tv.scene, NOW + 15_000), null);
});

test('una escena fija queda hasta que la sacan, y sobrevive a guardar otra cosa', () => {
  let state = patch(defaultManualState('marcador'), { tv: { air: { id: 'tmo', team: 'home' } } });
  state = patch(state, { state: { title: 'Final' }, score: { event: { team: 'home', type: 'try' } } });
  assert.equal(liveScene(state.tv.scene, NOW + 3_600_000)?.id, 'tmo');
  assert.equal(patch(state, { tv: 'stop' }).tv.scene, null);
});

test('la escena no entra por el estado: solo con su acción', () => {
  const state = patch(defaultManualState('marcador'), { state: { tv: { scene: { id: 'tabla', at: new Date(NOW).toISOString() }, auto: { otros: false } } } });
  assert.equal(state.tv.scene, null);
  assert.equal(state.tv.auto.otros, false);
  assert.equal(state.tv.auto.anuncios, true);
});

test('un overlay guardado antes de la transmisión completa se lee con los valores por defecto', () => {
  const old = { ...defaultManualState('marcador') } as Record<string, unknown>;
  delete old.tv;
  assert.deepEqual(readManualState('marcador', old).tv, defaultTvState());
});

test('el torneo se guarda, se saca con null y no acepta cualquier cosa', () => {
  const saved = mergeTvState({}, { tournament: { id: TORNEO, name: 'Top 14' } });
  assert.deepEqual(saved.tournament, { id: TORNEO, name: 'Top 14' });
  assert.deepEqual(mergeTvState(saved, { auto: { previa: false } }).tournament, saved.tournament);
  assert.equal(mergeTvState(saved, { tournament: null }).tournament, null);
  assert.equal(mergeTvState({}, { tournament: { id: '../../x' } }).tournament, null);
});

test('pasar a otro partido de la fila saca lo que estaba al aire', () => {
  let state = patch(defaultManualState('marcador'), { game: { add: { home: { name: 'Otro' } } } });
  state = patch(state, { tv: { air: { id: 'entretiempo' } } });
  assert.equal(patch(state, { game: { switch: state.queue[0].id } }).tv.scene, null);
});

test('el entretiempo abre con el resultado, rota y saltea lo que no tiene datos', () => {
  const { auto } = defaultTvState();
  const has = { entretiempo: true, tabla: true };
  assert.equal(autoScene('entretiempo', auto, has, NOW, NOW), 'entretiempo');
  assert.equal(autoScene('entretiempo', auto, has, NOW, NOW + 16_000), 'tabla');
  assert.equal(autoScene('entretiempo', auto, has, NOW, NOW + 31_000), null);
  assert.equal(autoScene('entretiempo', auto, has, NOW, NOW + 40_000), 'entretiempo');
  assert.equal(autoScene('entretiempo', { ...auto, entretiempo: false }, has, NOW, NOW), null);
  assert.equal(autoScene('juego', auto, has, NOW, NOW), null);
  assert.equal(autoScene('final', auto, {}, NOW, NOW), null);
});

test('la cuenta regresiva baja y se queda un momento en cero', () => {
  const { tv } = patch(defaultManualState('marcador'), { tv: { air: { id: 'cuenta', seconds: 120 } } });
  assert.deepEqual(countdownView(tv.scene!, NOW + 60_000), { text: '01:00', progress: 0.5 });
  assert.equal(countdownView(tv.scene!, NOW + 121_000).text, '00:00');
  assert.ok(liveScene(tv.scene, NOW + 121_000));
  assert.equal(liveScene(tv.scene, NOW + 124_000), null);
});

test('el try cargado en el panel y después en G22 es uno solo, con el id del panel', () => {
  const merged = mergeLinkedEvents(
    [event('m1', 'try', 'home', null, 10), event('m2', 'try', 'home', null, 30)],
    [event('g1', 'try', 'home', 'Juan Pérez', 11)],
  );
  assert.deepEqual(merged.map((item) => [item.id, item.player]), [['m1', 'Juan Pérez'], ['m2', null]]);
});

test('el segundo try de un jugador se cuenta; el primero no dice nada', () => {
  const events = [event('a', 'try', 'home', 'Juan Pérez', 8), event('b', 'try', 'home', 'JUAN PÉREZ', 58), event('c', 'try', 'away', 'Juan Pérez', 60)];
  assert.equal(playerTally(events, events[0]), null);
  assert.equal(playerTally(events, events[1]), '2.º try en el partido');
  assert.equal(playerTally(events, events[2]), null);
});

test('los anotadores se juntan por jugador y sin el dorsal del plantel', () => {
  const events = [event('a', 'try', 'home', '10 Juan Pérez', 8), event('b', 'try', 'home', '10 Juan Pérez', 58), event('c', 'try', 'home', null, 39), event('d', 'penalty_goal', 'home', '10 Juan Pérez', 20)];
  assert.deepEqual(scorerLines(events, 'home'), [
    { label: 'Tries', text: "Juan Pérez 8', 58' · 39'" },
    { label: 'Penales', text: "Juan Pérez 20'" },
  ]);
  assert.deepEqual(scorerLines(events, 'away'), []);
  assert.deepEqual(splitPlayer('7 Nico Acosta (C)'), { number: '7', name: 'Nico Acosta' });
});

test('otros partidos: la primera lectura no avisa, después solo lo que sumó', () => {
  const first = [{ id: 'x', home: 7, away: 0 }, { id: 'y', home: null, away: null }];
  assert.deepEqual(scoreChanges(null, first), []);
  const seen = new Map(first.map((item) => [item.id, item]));
  assert.deepEqual(scoreChanges(seen, [{ id: 'x', home: 7, away: 5 }, { id: 'y', home: 0, away: 0 }, { id: 'z', home: 3, away: 0 }]), [{ id: 'x', side: 'away', points: 5 }]);
});

test('dos clubes del mismo color se separan; los distintos no se tocan', () => {
  assert.equal(distinctAway('#0a2a6b', '#0b2d70'), '#eef1f0');
  assert.equal(distinctAway('#ffffff', '#f2f2f2'), '#1c2733');
  assert.equal(distinctAway('#0a2a6b', '#d11f2a'), '#d11f2a');
});

test('el club se reconoce aunque cambien tildes y mayúsculas', () => {
  assert.ok(sameClub('Tucumán Rugby', 'TUCUMAN RUGBY'));
  assert.ok(!sameClub('', ''));
  assert.ok(!sameClub('Tala', 'Tala B'));
});

test('cada diseño tiene nombre, explicación y estructura, sin repetir nombres', () => {
  for (const family of TV_FAMILIES) {
    assert.ok(TV_FAMILY_LABELS[family].label && TV_FAMILY_LABELS[family].hint, family);
    assert.ok(TV_FAMILY_LAYOUT[family], family);
    assert.equal(readFamily(family), family);
  }
  assert.equal(new Set(TV_FAMILIES.map((family) => TV_FAMILY_LABELS[family].label)).size, TV_FAMILIES.length);
  assert.equal(readFamily('inventada'), 'poster');
});

test('el color encendido aclara los oscuros y deja en paz a los claros', () => {
  assert.equal(litOn('#ffffff'), '#ffffff');
  assert.notEqual(litOn('#101820'), '#101820');
  assert.match(litOn('#101820'), /^#[0-9a-f]{6}$/);
  assert.equal(litOn('cualquiera'), '#ffffff');
});

test('con fondo vivo las gráficas también rotan durante el juego, y la previa no muestra el 0 a 0', () => {
  const { auto } = defaultTvState();
  const has = { presentacion: true, estadisticas: true };
  const at = (moment: 'juego' | 'previa', seconds: number) => autoScene(moment, auto, has, NOW, NOW + seconds * 1000, true);
  assert.equal(at('juego', 0), null);
  assert.equal(at('juego', 45), 'estadisticas');
  assert.equal(at('juego', 60), null);
  assert.equal(at('previa', 13), 'presentacion');
  assert.equal(at('previa', 20), 'presentacion');
  assert.equal(autoScene('juego', auto, has, NOW, NOW + 45_000), null);
});

test('cada diseño tiene su transición, se puede elegir otra o ninguna', () => {
  for (const family of TV_FAMILIES) assert.ok(stingerFor('auto', family));
  assert.equal(stingerFor(readTransition('persiana'), 'poster'), 'persiana');
  assert.equal(stingerFor(readTransition('ninguna'), 'poster'), null);
  assert.equal(readTransition('cualquiera'), 'auto');
  assert.equal(readBackdrop('luces'), 'luces');
  assert.equal(readBackdrop('verde'), null);
});

test('una secuencia pasa sola de pantalla, saltea lo que no tiene datos y termina', () => {
  const { steps } = TV_SEQUENCES.find((item) => item.id === 'equipos')!;
  const { tv } = patch(defaultManualState('marcador'), { tv: { air: { id: 'secuencia', steps } } });
  assert.equal(tv.scene?.seconds, stepsSeconds(steps));
  const all = { datosLocal: true, datosVisita: true, duelo: true };
  const at = (seconds: number, has: Record<string, boolean> = all) => sequenceScene(tv.scene!, has, NOW + seconds * 1000)?.id ?? null;
  assert.deepEqual([at(0), at(9), at(17), at(27)], ['datosLocal', 'datosVisita', 'duelo', null]);
  assert.deepEqual([at(0, { duelo: true }), at(11, { duelo: true })], ['duelo', null]);
  assert.equal(at(0, {}), null);
});

test('la secuencia guardada se sanea: ni pasos desconocidos, ni una adentro de otra, ni vacía', () => {
  assert.deepEqual(readSteps([{ id: 'tabla', seconds: 9999 }, { id: 'secuencia' }, { id: 'placa' }, { id: 'placa', title: ' Hola ', seconds: 1 }, null]),
    [{ id: 'tabla', seconds: 60, title: '' }, { id: 'placa', seconds: 3, title: 'Hola' }]);
  assert.equal(patch(defaultManualState('marcador'), { tv: { air: { id: 'secuencia', steps: [] } } }).tv.scene, null);
  for (const item of TV_SEQUENCES) assert.deepEqual(readSteps(item.steps), item.steps);
  const titles = new Set(TV_CARDS.map((card) => card.title));
  for (const step of TV_SEQUENCES.flatMap((item) => item.steps)) if (step.id === 'placa') assert.ok(titles.has(step.title));
});

test('los tantos a pantalla completa y la pelota dependen del deporte', () => {
  assert.ok(burstsFor('grandes', 'try') && burstsFor('grandes', 'goal') && burstsFor('grandes', 'point_3'));
  assert.ok(!burstsFor('grandes', 'conversion') && burstsFor('todos', 'conversion') && !burstsFor('no', 'try'));
  assert.ok(isOvalBall('rugby') && !isOvalBall('futbol') && !isOvalBall('hockey'));
});
