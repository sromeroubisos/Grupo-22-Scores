import test from 'node:test';
import assert from 'node:assert/strict';
import { applyManualPatch, defaultManualState, manualElapsed, manualToOverlayMatch, type ManualScoreState } from './manualOverlay.ts';
import { teamCards } from './matchOverlayModel.ts';

const T = Date.parse('2026-12-30T12:00:00.000Z');
const fresh = (): ManualScoreState => ({ ...(defaultManualState('marcador') as ManualScoreState), sport: 'rugby', status: 'vivo' });
const patch = (state: ManualScoreState, body: object, at: number) => applyManualPatch('marcador', state, body, at) as ManualScoreState;

test('sumar o restar segundos no cambia el pulso del reloj', () => {
  const running = patch(fresh(), { clock: 'start' }, T);
  const fixed = patch(running, { clock: { adjust: 10 } }, T + 20_700);
  // Iba por 20,7: pasa a 30,7, y el 31 cae cuando iba a caer el 21.
  assert.equal(manualElapsed(fixed.clock, T + 20_700), 30);
  assert.equal(manualElapsed(fixed.clock, T + 20_999), 30);
  assert.equal(manualElapsed(fixed.clock, T + 21_000), 31);
  const back = patch(fixed, { clock: { adjust: -10 } }, T + 22_300);
  assert.equal(manualElapsed(back.clock, T + 22_300), 22);
});

test('restar más de lo jugado deja el reloj en cero', () => {
  const running = patch(fresh(), { clock: 'start' }, T);
  assert.equal(manualElapsed(patch(running, { clock: { adjust: -60 } }, T + 5_000).clock, T + 5_000), 0);
});

test('varias correcciones juntas dan lo mismo que de a una', () => {
  const running = patch(fresh(), { clock: 'start' }, T);
  let steps = running;
  for (const adjust of [60, -10, -1, -1]) steps = patch(steps, { clock: { adjust } }, T + 30_400);
  const once = patch(running, { clock: { adjust: 48 } }, T + 30_400);
  assert.equal(manualElapsed(steps.clock, T + 33_000), manualElapsed(once.clock, T + 33_000));
});

test('el mismo tanto mandado dos veces suma una', () => {
  const body = { score: { event: { team: 'home', type: 'try', player: null, id: 'mabc123xyz' } } };
  const twice = patch(patch(fresh(), body, T), body, T + 900);
  assert.equal(twice.home.score, 5);
  assert.equal(twice.events.length, 1);
  assert.equal(patch(twice, { score: { undo: 'mabc123xyz' } }, T).home.score, 0);
});

test('corregir el reloj no mueve la cuenta del amonestado', () => {
  let state = patch({ ...fresh(), sinBin: 600 }, { clock: 'start' }, T);
  state = patch(state, { score: { event: { team: 'home', type: 'yellow_card' } } }, T + 60_000);
  const left = (now: ManualScoreState, ms: number) => teamCards(manualToOverlayMatch('x', now, 0), ms).home.sinBins;
  assert.deepEqual(left(state, T + 120_000), [540]);
  const fixed = patch(state, { clock: { set: 2_400 } }, T + 120_000);
  assert.deepEqual(left(fixed, T + 120_000), [540]);
  assert.deepEqual(left(fixed, T + 130_000), [530]);
  // Una ya cumplida no revive al volver el reloj para atrás.
  const served = patch(state, { clock: { set: 0 } }, T + 700_000);
  assert.deepEqual(left(served, T + 700_000), []);
});
