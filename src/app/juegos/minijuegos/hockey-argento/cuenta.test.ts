import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { Cuenta, merge, META_KEY, pack, type Meta, type Row } from './cuenta.ts';
import { createSeason, playRound, type RunState } from './season.ts';
import { CLUBS } from './teams.ts';

const run = (seed: number) => createSeason(CLUBS[0].id, 'facil', 4, seed);
const A = run(1), A2 = playRound(A, null), B = run(2), C = run(3), D = run(4), E = run(5);
const meta = (stamps: number[], synced: number[], owner: string | null = 'yo'): Meta => ({ owner, stamps, synced });
const seeds = (runs: (RunState | null)[]) => runs.map((r) => r?.seed ?? 0);
const row = (slot: number, savedAt: number, r: RunState | null): Row => ({ slot, savedAt, run: r });
const go = (local: (RunState | null)[], m: Meta, rows: Row[], busy: number | null = null, user = 'yo') => merge(local, m, rows, user, busy, 999);
const N = null;

test('la primera vez, lo de acá sube y lo de la cuenta baja', () => {
    const up = go([A, N, N, N], meta([0, 0, 0, 0], [0, 0, 0, 0], N), []);
    assert.deepEqual([seeds(up.runs), up.push], [[1, 0, 0, 0], [0]]);
    const down = go([N, N, N, N], meta([0, 0, 0, 0], [0, 0, 0, 0], N), [row(2, 50, B)]);
    assert.deepEqual([seeds(down.runs), down.push, down.meta.synced[2]], [[0, 0, 2, 0], [], 50]);
});

test('la misma carrera en los dos lados: sigue la más avanzada en el tiempo', () => {
    assert.equal(go([A, N, N, N], meta([60, 0, 0, 0], [50, 0, 0, 0]), [row(0, 70, A2)]).runs[0], A2);
    const mine = go([A2, N, N, N], meta([80, 0, 0, 0], [50, 0, 0, 0]), [row(0, 70, A)]);
    assert.deepEqual([mine.runs[0], mine.push], [A2, [0]]);
});

test('dos carreras distintas en la misma ranura no se pisan', () => {
    const m = go([A, N, N, N], meta([90, 0, 0, 0], [0, 0, 0, 0], N), [row(0, 50, B), row(1, 50, C)]);
    assert.deepEqual([seeds(m.runs), m.push, m.blocked], [[2, 3, 1, 0], [2], []]);
});

test('sin ranura libre, ninguna de las dos se pierde: queda sin copiar', () => {
    const m = go([A, N, N, N], meta([90, 0, 0, 0], [0, 0, 0, 0], N), [row(0, 5, B), row(1, 5, C), row(2, 5, D), row(3, 5, E)]);
    assert.deepEqual([seeds(m.runs), m.push, m.blocked], [[1, 3, 4, 5], [], [0]]);
});

test('lo borrado no vuelve, en ninguno de los dos sentidos', () => {
    assert.deepEqual(seeds(go([A, N, N, N], meta([50, 0, 0, 0], [50, 0, 0, 0]), []).runs), [0, 0, 0, 0]);
    const here = go([N, N, N, N], meta([80, 0, 0, 0], [50, 0, 0, 0]), [row(0, 50, A)]);
    assert.deepEqual([seeds(here.runs), here.push], [[0, 0, 0, 0], [0]]);
    // Borrada acá, pero jugada después en otro lado: se conserva.
    assert.equal(go([N, N, N, N], meta([80, 0, 0, 0], [50, 0, 0, 0]), [row(0, 90, A2)]).runs[0], A2);
});

test('la ranura que se está jugando no se toca, y una de otra versión tampoco', () => {
    assert.equal(go([A, N, N, N], meta([50, 0, 0, 0], [50, 0, 0, 0]), [row(0, 90, A2)], 0).runs[0], A);
    const other = go([A, N, N, N], meta([80, 0, 0, 0], [0, 0, 0, 0]), [row(0, 90, B)], 0);
    assert.deepEqual([other.runs[0], other.push, other.blocked], [A, [], [0]]);
    const odd = go([A, N, N, N], meta([80, 0, 0, 0], [50, 0, 0, 0]), [row(0, 90, N)]);
    assert.deepEqual([odd.runs[0], odd.push, odd.blocked], [A, [], [0]]);
});

test('con otra cuenta no se mezcla lo que ya estaba a salvo en la anterior', () => {
    const m = go([A, B, N, N], meta([50, 80, 0, 0], [50, 60, 0, 0], 'otra'), [row(3, 7, C)]);
    assert.deepEqual([seeds(m.runs), m.push], [[0, 2, 0, 3], [1]]);
});

/* Con una cuenta de mentira que guarda en memoria. */
let server: Map<number, { data: string; savedAt: number }>;
let up = true;
const realFetch = globalThis.fetch;
const realStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const device = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};
const use = (d: ReturnType<typeof device>) => Object.defineProperty(globalThis, 'localStorage', { value: d, configurable: true, writable: true });
beforeEach(() => {
    server = new Map();
    up = true;
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
        if (!up) throw new TypeError('sin red');
        if (init?.method === 'PUT') {
            const b = JSON.parse(String(init.body));
            server.set(b.slot, { data: b.data, savedAt: b.savedAt });
            return Response.json({ ok: true, savedAt: b.savedAt });
        }
        if (init?.method === 'DELETE') {
            server.delete(Number(new URL(url, 'http://x').searchParams.get('slot')));
            return Response.json({ ok: true });
        }
        return Response.json({ slots: [...server].map(([slot, v]) => ({ slot, ...v })) });
    }) as typeof fetch;
});
afterEach(() => {
    globalThis.fetch = realFetch;
    if (realStorage) Object.defineProperty(globalThis, 'localStorage', realStorage);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
});
const open = async (runs: (RunState | null)[]) => {
    const seen = { runs, status: '' };
    const c = new Cuenta((s) => { seen.status = s; }, (r) => { seen.runs = r; });
    c.seen(runs);
    await c.open('yo');
    return { c, seen };
};

test('se sigue en otro dispositivo, y lo jugado allá vuelve', async () => {
    const pc = device(), phone = device();
    use(pc);
    const one = await open([A, N, N, N]);
    assert.equal(one.seen.status, 'saved');
    use(phone);
    const two = await open([N, N, N, N]);
    assert.deepEqual(two.seen.runs[0], JSON.parse(JSON.stringify(A)));
    two.c.changed(0, [A2, N, N, N]);
    await two.c.flush();
    use(pc);
    await one.c.sync();
    assert.deepEqual(one.seen.runs[0], JSON.parse(JSON.stringify(A2)));
    one.c.changed(0, [N, N, N, N]);
    await one.c.flush();
    assert.equal(server.size, 0);
    use(phone);
    await two.c.sync();
    assert.equal(two.seen.runs[0], null);
    two.c.close();
    one.c.close();
});

test('sin red se avisa, y al volver sube lo que faltaba', async () => {
    use(device());
    const { c, seen } = await open([A, N, N, N]);
    up = false;
    c.changed(0, [A2, N, N, N]);
    await c.flush();
    assert.equal(seen.status, 'error');
    up = true;
    await c.sync();
    assert.equal(seen.status, 'saved');
    assert.equal(server.get(0)?.data, await pack(JSON.stringify(A2)));
    const m = JSON.parse((globalThis as unknown as { localStorage: Storage }).localStorage.getItem(META_KEY) ?? '{}') as Meta;
    assert.equal(m.stamps[0], m.synced[0]);
    c.close();
});
