import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ahead, ASKED, GRADE, PERMIT, capacity, gate, hourOf, LIGHTS, MAX_SIZE, people, sizeFor, TURF, TURFS, turnout, usualClub, usualFill, type Precinct } from '../data/ground.ts';
import { precinct, spotOf, type Edges, type Pen } from '../render/predio.ts';
import { edgesOf, stadium } from '../render/scene.ts';
import { STRIDE } from '../render/figure.ts';
import { groundOf, lentOut, ME, migrateCareer, newCareer, nextMatch, nextSeason, advance, purse, seatsAsked, seatsOf, seatsShort, simulateMine, startWork, teamFor, upgrade, upgradeBlock, upkeep, workBlock, type Career } from '../season/club.ts';
import { MAX_STAGE, PLACE, workCost, workDays, WORKS, type Work } from '../season/works.ts';

const club = (): Career => newCareer({ sport: 'rugby', gender: 'm', seed: 4, club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }, level: 50, gender: 'm', group: 'propio' } });
test('un estadio más grande y con más obra mete más gente, y nunca más de la que entra', () => {
    for (let s = 1; s < MAX_SIZE; s++) assert.ok(capacity(s + 1) > capacity(s));
    assert.ok(capacity(2, { n: 2, e: 1 }) > capacity(2)); assert.equal(capacity(99), capacity(MAX_SIZE));
    for (let s = 1; s <= MAX_SIZE; s++) for (const f of [0, 50, 100]) assert.ok(gate(s, {}, turnout(f)) <= capacity(s));
    assert.ok(turnout(90) > turnout(20)); assert.ok(usualFill(5) > usualFill(1));
});
test('el tamaño sale del nivel y los grandes juegan de noche', () => {
    assert.equal(sizeFor(20), 1); assert.equal(sizeFor(99), MAX_SIZE); assert.equal(sizeFor(50, true), MAX_SIZE);
    assert.equal(hourOf(undefined, 1), 'dia'); assert.equal(hourOf(undefined, 5), 'noche'); assert.equal(hourOf({ hour: 'tarde' }, 5), 'tarde'); assert.equal(hourOf({ hour: 'auto' }, 3), 'tarde');
    assert.equal(people(1234567), '1.234.567'); assert.equal(people(950), '950');
});
test('el estadio de Mi Club crece con las mejoras del club', () => {
    const c = club(), was = groundOf(c), up = groundOf({ ...c, fac: { ...c.fac, estadio: c.fac.estadio + 2 } }); assert.ok(up.size! > was.size!); assert.ok(groundOf({ ...c, fans: 95 }).fill! > groundOf({ ...c, fans: 10 }).fill!);
});
test('cada nivel mejora el pasto y las luces', () => {
    assert.equal(TURF.length, MAX_SIZE); assert.equal(TURFS.length, MAX_SIZE); assert.equal(LIGHTS.length, MAX_SIZE); assert.equal(new Set([...TURFS, ...LIGHTS]).size, MAX_SIZE * 2);
    for (let i = 1; i < MAX_SIZE; i++) assert.ok(TURF[i] > TURF[i - 1]); assert.equal(TURF[MAX_SIZE - 1], 1);
});
test('la obra en marcha llega al dibujo con lo que va, y al terminar se va', () => {
    const c = { ...club(), credits: 99999 }; c.fac = { ...c.fac, estadio: 5, inferiores: 5, entrenamiento: 5 };
    assert.equal(groundOf(c).site, undefined);
    for (const w of WORKS) { const d = startWork(c, w.id), g = groundOf(d); assert.equal(g.site?.at, PLACE[w.id]); assert.equal(g.site?.done, 0); const mid = groundOf({ ...d, site: { id: w.id, left: workDays(w.id, 0) / 2 } }); assert.equal(mid.site?.done, 0.5); }
    assert.deepEqual(groundOf({ ...c, works: { ...c.works, sede: 2, cancha: 1 } }).club, { sede: 2, cancha: 1, entrenamiento: 5, inferiores: 5, medico: c.fac.medico });
});
test('el césped y las luces se mejoran por separado y se nota en el dibujo', () => {
    const c = club(), g = (works: Partial<Record<Work, number>>, estadio = 1) => groundOf({ ...c, fac: { ...c.fac, estadio }, works: { ...c.works, ...works } });
    assert.deepEqual([g({}).turf, g({}).lights], [1, 1]); assert.equal(g({}, 5).turf, 1, 'agrandar el estadio no arregla el pasto');
    for (let n = 1; n <= MAX_STAGE; n++) { assert.equal(g({ cesped: n }).turf, GRADE[n]); assert.equal(g({ cesped: n }).lights, 1); assert.equal(g({ luces: n }).lights, GRADE[n]); assert.ok(g({ luces: n }).fill! > g({ luces: n - 1 }).fill!); }
    assert.equal(ahead(g({ cesped: 1 }), 'pasto').turf, GRADE[2]); assert.equal(ahead(g({ luces: 3 }), 'luces').lights, MAX_SIZE);
    assert.equal(hourOf(g({ luces: 2 }), 1), 'noche'); assert.equal(hourOf(g({}, 5), 5), 'dia', 'sin luces no se juega de noche');
    // Un club nuevo ya las puede empezar, y cuestan menos que las obras grandes.
    for (const id of ['cesped', 'luces'] as const) { assert.equal(workBlock({ ...c, credits: 900 }, id), null); for (let n = 0; n < MAX_STAGE; n++) assert.ok(workCost(id, n, purse(c)) < workCost('sede', n, purse(c)) && workDays(id, n) < workDays('sede', n)); }
    assert.equal(upkeep({ ...c, works: { ...c.works, cesped: 3, luces: 3 } }), upkeep(c));
});
test('una partida de antes arranca con el pasto y las luces que ya mostraba', () => {
    const old = (estadio: number) => { const c = club(), { cesped: _, luces: __, ...works } = c.works; void _; void __; return { ...c, fac: { ...c.fac, estadio }, works: works as Career['works'] }; };
    for (const [lv, had] of [[1, 0], [2, 0], [3, 1], [4, 2], [5, 3]]) { const q = migrateCareer(old(lv))!; assert.deepEqual([q.works.cesped, q.works.luces], [had, had]); assert.deepEqual(groundOf(old(lv)).turf, 1); }
    const now = club(); assert.deepEqual(migrateCareer(now)!.works, now.works);
});
test('"Ver cómo queda" adelanta solo esa etapa, sin tocar el estadio de verdad', () => {
    const g = groundOf({ ...club(), site: { id: 'popular', left: 5 } }), was = JSON.stringify(g);
    assert.equal(ahead(g, 'w').more!.w, 1); assert.equal(ahead(g, 'w').more!.n, 0); assert.equal(ahead(g, 'w').site, undefined); assert.equal(ahead(g, 'sede').club!.sede, 1); assert.equal(ahead(g, 'cancha').club!.cancha, 1); assert.equal(ahead(g, 'estadio').size, g.size! + 1); assert.equal(ahead(g, 'pasto').turf, GRADE[1]); assert.equal(ahead(g, 'pasto').lights, g.lights);
    assert.equal(ahead({ size: MAX_SIZE }, 'estadio').size, MAX_SIZE); assert.equal(ahead({ more: { n: MAX_STAGE } }, 'n').more!.n, MAX_STAGE); assert.equal(JSON.stringify(g), was);
});
/** Lo que dibuja el predio, sin pantalla: dónde cae cada pieza y qué alto tiene. */
function draw(size: number, c: Precinct, more = {}, sport: 'rugby' | 'hockey' = 'rugby', at: Edges = edgesOf(sport, size, more)) {
    const out: { g: string; x: number; y: number; z: number; top: number }[] = []; let g = 'x', seed = 5;
    const put = (x: number, y: number, z: number, h: number) => { assert.ok([x, y, z, h].every(Number.isFinite)); out.push({ g, x, y, z, top: y + h / 2 }); };
    const pen: Pen = { of: () => {}, on: (q) => { g = q; }, box: (x, y, z, sx, sy) => put(x, y, z, sy), beam: (x0, y0, z0, x1, y1, z1) => { put(x0, y0, z0, 0); put(x1, y1, z1, 0); }, ball: (x, y, z, sx, sy) => put(x, y, z, sy * 2), slab: (p) => put(p[0], p[1], p[2], 0), person: (x, y, z) => put(x, y, z, 3), tree: (x, z, h) => put(x, h / 2, z, h), rnd: () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } };
    const signs = precinct(pen, at, { sport, size, fill: 0.6, club: c, museum: false, kit: [[0, 0, 1], [1, 1, 0]], lit: false }); return { out, signs, at };
}
test('el club de afuera no pisa la cancha ni las tribunas, y crece con cada mejora', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (let size = 1; size <= MAX_SIZE; size++) for (const more of [{}, { n: 3, s: 3, w: 3, e: 3 }]) {
        const { out, signs, at } = draw(size, usualClub(size), more, sport); assert.ok(signs.length >= 2);
        for (const q of out) if (q.top > 0.3) assert.ok(q.x < -at.w || q.x > at.e || q.z < -at.n || q.z > at.s, `${sport} ${size}: ${JSON.stringify(q)}`);
    }
    const base: Precinct = { sede: 0, cancha: 0, entrenamiento: 1, inferiores: 1, medico: 1 }, n = (c: Partial<Precinct>) => draw(3, { ...base, ...c }).out.filter((q) => q.top > 0.3).map((q) => `${q.x.toFixed(1)},${q.top.toFixed(1)},${q.z.toFixed(1)}`).join(' ');
    for (const [k, top] of [['sede', 3], ['cancha', 3], ['entrenamiento', 5], ['inferiores', 5]] as const) for (let i = base[k]; i < top; i++) assert.notEqual(n({ [k]: i }), n({ [k]: i + 1 }), `${k} ${i}`);
    assert.ok(draw(3, { ...base, sede: 3 }).signs.length > draw(3, base).signs.length);
});
test('la cámara de cada parte mira esa parte, desde afuera del piso', () => {
    const at = edgesOf('rugby', 5, { n: 3, s: 3, w: 3, e: 3 }), small = edgesOf('rugby', 1); assert.ok(at.w > small.w && at.n > small.n);
    for (const p of ['n', 's', 'w', 'e', 'sede', 'cancha', 'todo', 'estadio', 'pasto', 'luces', 'entrenamiento', 'medico', 'inferiores'] as const) for (const alone of [false, true]) { const q = spotOf(at, p, alone); assert.ok(q.pitch > 0 && q.far > 40); assert.ok(q.at[1] + Math.sin(q.pitch) * q.far > 8); }
    assert.ok(spotOf(at, 'n').at[2] < 0 && spotOf(at, 's').at[2] > 0 && spotOf(at, 'w').at[0] < 0 && spotOf(at, 'e').at[0] > 0);
});
test('ver una parte sola dibuja lo de esa parte, en su mismo lugar, y nada más', () => {
    const c = club(), ground = groundOf({ ...c, fac: { estadio: 4, entrenamiento: 4, inferiores: 4, medico: 4 }, works: Object.fromEntries(WORKS.map((w) => [w.id, 2])) as Career['works'] });
    // Cada pieza de lo que rodea al estadio, por su matriz. Las tribunas van siempre armadas: se esconden al pintar.
    const pieces = (solo: Parameters<typeof stadium>[7]) => { const all = stadium('rugby', 4, ['#14203a', '#ffd23f'], ['#ffffff', '#d02020'], 1, ground, [], solo), n = new Map<string, number>(); for (const g of [all.p, all.x]) for (const [k, b] of Object.entries(g)) for (let i = 0; i < b.n; i++) { const key = k + b.data.slice(i * STRIDE, i * STRIDE + 16).join(); n.set(key, (n.get(key) ?? 0) + 1); } return n; };
    const full = pieces(null), size = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);
    for (const p of ['sede', 'cancha', 'entrenamiento', 'medico', 'inferiores'] as const) {
        const one = pieces(p); assert.ok(size(one) > 0 && size(one) < size(full) / 2, p);
        for (const [k, v] of one) assert.ok((full.get(k) ?? 0) >= v, `${p}: hay una pieza que en el estadio entero no está`);
    }
});
/* ---------- la capacidad que pide cada división ---------- */
const at = (c: Career, div: number, estadio: number): Career => ({ ...c, div, fac: { ...c.fac, estadio }, credits: 99999 });
const year = (c: Career): Career => { while (!c.closed) { if (!nextMatch(c)) { c = advance(c, null); continue; } const q = simulateMine(c); c = advance({ ...c, rng: q.rng }, q.played); } return c; };
test('cada división pide más gente que la de abajo y siempre deja agrandar lo que hace falta', () => {
    for (let i = 0; i < ASKED.length; i++) {
        if (i) assert.ok(ASKED[i] > ASKED[i - 1] && PERMIT[i] >= PERMIT[i - 1]);
        assert.ok(capacity(PERMIT[i]) >= ASKED[Math.min(i + 1, ASKED.length - 1)], `el escalón ${i} no deja prepararse para subir`);
    }
    const c = club(), last = c.divs.length - 1; assert.equal(seatsAsked(c, last), 0); assert.equal(seatsAsked(c, 0), ASKED.at(-1));
    for (let d = last; d > 0; d--) assert.ok(seatsAsked(c, d - 1) >= seatsAsked(c, d));
});
test('el estadio no pasa del tamaño que habilita la división, y dice cuál lo habilita', () => {
    const c = club(), last = c.divs.length - 1, low = at(c, last, PERMIT[0]);
    assert.match(upgradeBlock(low, 'estadio')!, /^Se habilita en /); assert.equal(upgrade(low, 'estadio'), low); assert.equal(upgradeBlock(low, 'medico'), null);
    for (let lv = 1; lv < MAX_SIZE; lv++) assert.equal(upgradeBlock(at(c, 0, lv), 'estadio'), null); assert.equal(upgradeBlock(at(c, 0, MAX_SIZE), 'estadio'), 'Al máximo');
});
test('el primer año es de gracia, después se juega en una cancha prestada y al cumplir se vuelve en el momento', () => {
    // El club entra a Primera de golpe: cambia de lugar con uno de arriba.
    const c0 = club(), last = c0.divs.length - 1, up = c0.divs[0][0], done = year({ ...c0, credits: 99999, fac: { ...c0.fac, estadio: 1 } });
    const moved: Career = { ...done, div: 0, results: done.divs[0].slice(1).map((a) => ({ h: ME, a, hs: 40, as: 0, ht: 6, at: 0 })), closed: { ...done.closed!, div: 0, pos: 1, move: -1 }, divs: done.divs.map((l, i) => (i === 0 ? l.map((id) => (id === up ? ME : id)) : i === last ? l.map((id) => (id === ME ? up : id)) : l)) }, first = nextSeason(moved);
    if (!seatsShort(first)) return assert.fail(`tenía que quedar corto en la división ${first.div}`);
    assert.equal(first.due, first.season); assert.ok(!lentOut(first)); assert.ok(first.news.some((q) => q.endsWith('Tenés esta temporada para llegar.')));
    const late = { ...first, season: first.season + 1 }; assert.ok(lentOut(late)); assert.equal(teamFor(late, ME).ground!.name, 'Cancha prestada'); assert.ok(capacity(teamFor(late, ME).stadium!) >= seatsAsked(late));
    assert.equal(groundOf(late).size, 1, 'en Estadio y obras se sigue viendo el propio');
    const ok = { ...late, fac: { ...late.fac, estadio: 4 } }; assert.ok(seatsOf(ok) >= seatsAsked(ok)); assert.ok(!lentOut(ok)); assert.equal(teamFor(ok, ME).ground!.name, groundOf(ok).name);
});
test('una partida de antes no queda en falta a mitad de año', () => { const c = at(club(), 0, 1); assert.equal(c.due, undefined); assert.ok(seatsShort(c) > 0 && !lentOut(c)); });
