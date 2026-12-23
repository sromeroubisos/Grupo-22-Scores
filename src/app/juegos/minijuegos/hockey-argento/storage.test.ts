import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { createSeason, openMatch, playRound } from './season.ts';
import { KEY, loadSaved, saveRuns, SLOTS } from './storage.ts';
import { CLUBS } from './teams.ts';

const box = globalThis as { localStorage?: unknown };
const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const use = (value: unknown) => Object.defineProperty(globalThis, 'localStorage', { value, configurable: true, writable: true });
const memory = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

afterEach(() => {
    if (real) Object.defineProperty(globalThis, 'localStorage', real);
    else delete box.localStorage;
});

test('la partida vuelve idéntica al recargar, también con un partido empezado', () => {
    use(memory());
    const run = openMatch(playRound(createSeason(CLUBS[0].id, 'facil', 4, 7), null));
    const runs = Array.from({ length: SLOTS }, (_, i) => (i === 1 ? run : null));
    assert.equal(saveRuns(runs), true);
    assert.deepEqual(loadSaved(), { runs: JSON.parse(JSON.stringify(runs)), outdated: false });
});

test('si el navegador no deja guardar, se sabe', () => {
    use({ getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } });
    assert.equal(saveRuns(Array(SLOTS).fill(null)), false);
});

test('un guardado cortado se avisa y no rompe el juego', () => {
    const store = memory();
    store.setItem(KEY, '{"runs":[{"sch');
    use(store);
    assert.equal(loadSaved().outdated, true);
});

test('el service worker del sitio conoce el juego', () => {
    assert.match(readFileSync('public/sw.js', 'utf8'), /'hockey-argento': \{[^}]*path: '\/juegos\/minijuegos\/hockey-argento'/);
});
