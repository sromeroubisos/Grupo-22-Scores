/* Los sueldos que crecen: lo que se ofrece a gusto, lo que eso le hace al mercado, los patrocinadores y el tope de cada liga. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, ovr } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { advance, buy, extraName, newCareer, nextMatch, nextSeason, planillaDe, simulateMine, sueldoMes, topeDe, yearOf, type Career } from '../season/club.ts';
import { abajo, campeonesAbajo } from '../season/inferiores-mundo.ts';
import { copasDe, lugares } from '../season/copas.ts';
import { acepta, calorDe, exige, pasaTope, sueldos } from '../season/firma.ts';
import { crecenSueldos, HOLGURA, subeTope, type Sal } from '../season/salarios.ts';
import { ranking } from '../season/ligas.ts';

const arranca = (league: string, k = 1): Career => { const id = LEAGUES.rugby.find((q) => q.id === league)!.clubs[k]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed: 4 } as Parameters<typeof newCareer>[0]); };
const anio = (c: Career) => { while (!c.closed) { if (!nextMatch(c)) { c = advance(c, null); continue; } const q = simulateMine(c); c = advance({ ...c, rng: q.rng }, q.played); } return nextSeason(c); };
const L = [{ id: 'a', pts: 80, d: 0 }, { id: 'b', pts: 75, d: 0 }, { id: 'z', pts: 50, d: 0 }];
const largo = (calor: number, n = 30) => { let p: { sal: Sal } | undefined; const todos: { sal: Sal; sube: Record<string, number> }[] = []; for (let y = 1; y <= n; y++) { const r = crecenSueldos(p, L, `s${y}`, y, { id: 'a', calor }); todos.push(r); p = { sal: r.sal }; } return todos; };

test('el sueldo se elige de a poco, y está siempre el que le toca', () => {
    for (const lg of ['top14', 'sra', 'prod2']) { const c = arranca(lg), p = c.market[0], l = sueldos(c, p), toca = sueldoMes(c, p, true, {}); assert.ok(l.length > 30, `${lg}: ${l.length}`); assert.ok(l.some((q) => q.usd === toca)); assert.deepEqual(l.map((q) => q.usd), l.map((q) => q.usd).sort((a, b) => a - b)); assert.ok(l[0].usd <= toca && l.at(-1)!.usd > toca); for (const q of l) assert.equal(sueldoMes(c, p, true, q.t), q.usd); }
});
test('pagar de más calienta el mercado: los otros piden más ese mismo año', () => {
    const c = arranca('prod2', 8); assert.equal(calorDe(c), 0); const caro = { ...c, files: { ...c.files } }; for (const p of c.squad.slice(0, 4)) caro.files[p.id] = { ...c.files[p.id], x: 2 }; assert.equal(calorDe(caro), 1);
    let antes = 0, ahora = 0; for (const p of c.market) for (const q of sueldos(c, p)) { const t = { rol: exige(c, p), ...q.t }; antes += Number(acepta(c, p, 'x', t).ok); ahora += Number(acepta(caro, p, 'x', t).ok); } assert.ok(ahora < antes, `${ahora} de ${antes}`);
});
test('los sueldos suben más donde se paga de más, y los patrocinadores les ponen el límite', () => {
    const frio = largo(0), hot = largo(1); assert.ok(hot[2].sal.a[0] > frio[2].sal.a[0]); assert.ok(hot[2].sal.b[0] > frio[2].sal.b[0], 'también las vecinas'); assert.equal(hot[2].sal.z[0], frio[2].sal.z[0], 'las lejanas, no');
    for (const l of [frio, hot]) { let w = 1, e = 1; for (const { sal } of l) { assert.ok(sal.a[0] >= w && sal.a[1] >= e); assert.ok(sal.a[0] <= sal.a[1] * HOLGURA + 1e-3); assert.ok(sal.a[1] / e - 1 <= 0.0251); [w, e] = sal.a; } }
    assert.deepEqual(largo(0.5), largo(0.5));
});
test('el tope se revisa cada tres temporadas y sube entre un 5% y un 10%', () => {
    largo(1).forEach(({ sube }, i) => { if ((i + 1) % 3) assert.deepEqual(sube, {}); else for (const v of Object.values(sube)) assert.ok(v >= 5 && v <= 10); });
    assert.equal(subeTope(0), 5); assert.equal(subeTope(0.2), 10); assert.ok(subeTope(0.08) > 5 && subeTope(0.08) < 10);
    for (const q of ranking('rugby', 'm', undefined, 23)) assert.equal(!!q.tope, q.pro, q.name);
});
test('nadie pasa el tope con un sueldo alto, y por menos del promedio se ficha igual', () => {
    for (const lg of ['top14', 'prod2', 'prem', 'sra', 'us-mlr']) for (const k of [0, 1, 4]) { const c = arranca(lg, k); assert.ok(planillaDe(c) < topeDe(c)! * 1.12, `${lg} ${k}: ${planillaDe(c)} de ${topeDe(c)}`); }
    const c = arranca('top14', 0), p = c.market[0], l = sueldos(c, p), caro = { rol: 2 as const, ...l.at(-1)!.t }, lleno = { ...c, credits: 1e6, squad: c.squad.map((q) => ({ ...q })), files: Object.fromEntries(Object.entries(c.files).map(([id, b]) => [id, { ...b, x: 2 }])) };
    assert.ok(pasaTope(lleno, p, caro)); assert.equal(buy(lleno, p.id, 1, caro), lleno); assert.ok(!pasaTope(lleno, c.market.slice().sort((a, b) => ovr(a) - ovr(b))[0], { rol: 0, x: 0.6 })); assert.equal(topeDe(arranca('ar-urba-top14')), null);
});
test('en una carrera de varios años los sueldos crecen y la partida se guarda bien', () => {
    let c = arranca('prod2', 5); const was = topeDe(c)!; for (let i = 0; i < 3; i++) c = anio(c); assert.ok(c.rk!.sal!.top14[0] > 1); assert.ok(Object.values(c.rk!.sal!).every((q) => q[2] >= 1.05)); assert.ok(topeDe(c) === null || topeDe(c)! > 0); assert.ok(was > 0);
    assert.ok(sound(c)); assert.ok(sound(JSON.parse(JSON.stringify(c)))); const { sal: _s, ...viejo } = c.rk!; void _s; assert.ok(sound({ ...c, rk: viejo })); assert.ok(!sound({ ...c, rk: { ...c.rk!, sal: { a: [1, 2] } } } as unknown as Career));
});
test('de los otros países se ven también las divisiones de abajo', () => {
    const c = arranca('ar-urba-top14'), l = abajo(c), q = lugares('rugby', 'm', 1, [...l, ...copasDe(yearOf(c), (n) => n === extraName(c))]); assert.ok(l.length > 120); assert.equal(new Set(l.map((t) => t.id)).size, l.length);
    for (const [pais, n] of [['Francia', 16], ['Inglaterra', 15]] as const) assert.ok((q.find((x) => x.name === pais)?.parts[0].l.length ?? 0) >= n, pais);
    const suyas = new Set(c.real!.tiers.map((t) => t.id)); assert.ok(l.every((t) => !suyas.has(t.id))); const d2 = l.find((t) => t.id === 'prod2')!; assert.ok(d2.rows.length > 10); assert.ok(d2.up > 0 && d2.down > 0); assert.equal(d2.to, 'Top 14'); const saca = d2.ids[0]; assert.ok(!abajo({ ...c, real: { ...c.real!, ajenos: { prod2: { out: [saca], add: [] } } } } as Career).find((t) => t.id === 'prod2')!.ids.includes(saca)); assert.deepEqual(campeonesAbajo({ ...c, season: 3 }, d2)!.map((x) => x.year).slice(-2), [1, 0]); assert.equal(campeonesAbajo(c, { ...d2, id: 'top14' }), null);
});
