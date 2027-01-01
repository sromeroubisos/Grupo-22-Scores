import test from 'node:test';
import assert from 'node:assert/strict';

import { applyManualPatch, defaultManualState, readManualState, type ManualScoreState } from './manualOverlay.ts';
import type { OverlayEvent } from './matchOverlayModel.ts';
import type { OverlayFeed } from './overlayFeedTypes.ts';
import { eventFacts, MAX_FACTS, noticeSeconds, readFacts, readNotices } from './tvNotice.ts';
import { liveScene } from './tvShow.ts';

const NOW = Date.parse('2027-01-01T20:00:00.000Z');
const event = (id: string, type: string, team: 'home' | 'away', player: string | null, minute: number): OverlayEvent => ({ id, type, team, player, minute, detail: '', order: minute });
const teams = { home: { name: 'Aurora Rugby', short: 'AUR', score: 29 }, away: { name: 'Deportivo Cumbre', short: 'CUM', score: 17 } };
const leaders = { kind: 'goleadores', title: '', subtitle: null, logo: null, leaders: { stat: 'puntos', label: 'Goleadores', unit: 'pts', official: false,
  rows: [{ rank: 1, name: 'Simón Herrera', club: 'Aurora Rugby', clubLogo: null, value: 78, matches: 6 }] } } as unknown as OverlayFeed;
const t = (text: string) => text;
const air = (fields: Record<string, unknown>) => applyManualPatch('marcador', defaultManualState('marcador'), { tv: { air: { id: 'aviso', ...fields } } }, NOW) as ManualScoreState;

test('un aviso dura lo que tardan en pasar sus datos, y sobrevive a guardarse y leerse', () => {
  const facts = [{ title: 'Acuerdo cerrado', icon: 'acuerdo' }, { title: 'Partidos', value: '5' }];
  const saved = readManualState('marcador', JSON.parse(JSON.stringify(air({ kicker: 'Se va', title: 'Juan', facts, photo: 'https://x.com/a.webp' })))) as ManualScoreState;
  const scene = saved.tv.scene!;
  assert.equal(scene.seconds, noticeSeconds(2));
  assert.equal(scene.facts?.length, 2);
  assert.equal(scene.photo, 'https://x.com/a.webp');
  assert.ok(liveScene(scene, NOW + scene.seconds * 1000 - 1));
  assert.equal(liveScene(scene, NOW + scene.seconds * 1000), null);
  assert.equal(air({ seconds: 0 }).tv.scene?.seconds, 0);
});

test('lo que llega roto no sale al aire', () => {
  assert.deepEqual(readFacts('x'), []);
  assert.deepEqual(readFacts([null, { value: '3' }]), []);
  assert.equal(readFacts(Array.from({ length: 9 }, () => ({ title: 'a' }))).length, MAX_FACTS);
  const [fact] = readFacts([{ title: 'a', icon: 'nada', logo: 'javascript:alert(1)', value: '1234567' }]);
  assert.deepEqual([fact.icon, fact.logo, fact.value], ['estrella', null, '12345']);
  assert.equal(air({ photo: 'http://x.com/a.png' }).tv.scene?.photo, null);
});

test('un tanto cuenta cómo va el partido, los que lleva hoy y los del torneo', () => {
  const first = event('1', 'penalty_goal', 'home', '10 Simón Herrera', 28);
  const second = event('2', 'penalty_goal', 'home', '10 Simon Herrera', 64);
  const facts = eventFacts({ event: second, events: [first, second], teams, leaders, t });
  assert.deepEqual(facts.map((fact) => [fact.value, fact.title]), [['', 'AUR 29 - 17 CUM'], ['2', 'Penales'], ['78', 'Puntos']]);
  assert.equal(eventFacts({ event: first, events: [first, second], teams, leaders: null, t }).length, 1);
});

test('sin jugador no inventa datos, y la tarjeta cuenta las del equipo', () => {
  const anonymous = [event('1', 'try', 'home', null, 5), event('2', 'try', 'home', null, 9)];
  assert.equal(eventFacts({ event: anonymous[1], events: anonymous, teams, leaders, t }).length, 1);
  const cards = [event('1', 'yellow_card', 'away', '6 Arias', 20), event('2', 'yellow_card', 'away', '8 Leiva', 60)];
  assert.deepEqual(eventFacts({ event: cards[1], events: cards, teams, leaders, t }).map((fact) => [fact.icon, fact.value]), [['amarilla', ''], ['amarilla', '2']]);
});

test('sin el parámetro, los avisos salen como siempre', () => {
  assert.equal(readNotices(undefined), 'zocalo');
  assert.equal(readNotices('marcador'), 'marcador');
});
