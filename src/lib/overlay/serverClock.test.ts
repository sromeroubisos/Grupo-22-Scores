import test from 'node:test';
import assert from 'node:assert/strict';
import { airElapsed, smoothPause, syncServerClock, tapTime, type AirClock, type ServerSync } from './serverClock.ts';

const iso = (ms: number) => new Date(ms).toISOString();
const T = Date.parse('2026-12-30T12:00:00.000Z');

test('con demoras distintas en cada lectura, la hora no se mueve ni el reloj vuelve atrás', () => {
  const REAL = 5_000; // el servidor va 5 s adelante
  const legs = [[80, 60], [40, 400], [900, 30], [35, 35], [20, 700], [300, 50], [60, 1500]];
  let sync: ServerSync | null = null;
  const offsets: number[] = [];
  legs.forEach(([go, back], i) => {
    const asked = T + i * 1_000;
    sync = syncServerClock(sync, asked, asked + go + back, iso(asked + go + REAL));
    offsets.push(sync!.offset);
  });
  // Después de las primeras lecturas queda quieta, y a menos de 100 ms de la verdadera.
  assert.equal(new Set(offsets.slice(3)).size, 1);
  assert.ok(Math.abs(offsets.at(-1)! - REAL) < 100);
});

test('si la máquina cambia de hora, se vuelve a ajustar', () => {
  const first = syncServerClock(null, T, T + 100, iso(T + 50));
  const moved = syncServerClock(first, T + 60_000, T + 60_100, iso(T + 50));
  assert.ok(Math.abs(moved!.offset + 60_000) < 100);
});

test('una respuesta sin hora no cambia nada', () => {
  const first = syncServerClock(null, T, T + 100, iso(T + 50));
  assert.equal(syncServerClock(first, T, T + 100, 'x'), first);
  assert.equal(syncServerClock(first, T + 100, T, iso(T)), first);
});

test('el toque vale con su hora, salvo que sea imposible', () => {
  assert.equal(tapTime(T - 800, T), T - 800);
  assert.equal(tapTime(T + 300, T), T + 300);
  assert.equal(tapTime(T - 120_000, T), T);
  assert.equal(tapTime(T + 60_000, T), T);
  assert.equal(tapTime('x', T), T);
  assert.equal(tapTime(undefined, T), T);
});

test('la pausa no hace volver el reloj; una corrección sí se ve', () => {
  const run: AirClock = { running: true, base: 0, startedAt: iso(T) };
  // Se tocó a los 41 s y llegó al aire a los 43.
  const paused = smoothPause(run, { running: false, base: 41, startedAt: null }, T + 43_200);
  assert.equal(airElapsed(paused, T + 60_000), 43);
  const again = smoothPause(paused, { running: false, base: 41, startedAt: null }, T + 60_000);
  assert.equal(airElapsed(again, T + 60_000), 43);
  const on = smoothPause(again, { running: true, base: 41, startedAt: iso(T + 70_000) }, T + 71_000);
  assert.deepEqual([71, 72, 73, 74].map((s) => airElapsed(on, T + s * 1_000)), [43, 43, 44, 45]);
  assert.equal(airElapsed(smoothPause(again, { running: false, base: 40, startedAt: null }, T + 61_000), T + 61_000), 40);
  assert.equal(airElapsed(smoothPause(run, { running: false, base: 0, startedAt: null }, T + 2_000), T + 2_000), 0);
  assert.equal(airElapsed(smoothPause(run, { running: true, base: 10, startedAt: iso(T + 20_000) }, T + 20_500), T + 20_500), 10);
});
