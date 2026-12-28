/* Quién ganó cada torneo: se anota todo, las copas del mundo también, y lo que se vio en pantalla es lo que queda. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, type Sport } from '../data/model.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { advance, clubOf, closedYear, ME, newCareer, nextMatch, nextSeason, others, simulateMine, yearOf, type Career } from '../season/club.ts';
import { copasDe } from '../season/copas.ts';
import { claveDe, delAnio, grandes, historial, KEEP_PALMARES, masGanadores, palmaresDe, pasarDeAnio, soloGrupo, soundPalmares, temporadas } from '../season/palmares.ts';

const real = (league: string, sport: Sport = 'rugby', seed = 4) => { const l = LEAGUES[sport].find((q) => q.id === league)!, id = l.clubs[1]; return newCareer({ sport, gender: l.gender, club: findClub(sport, id)!, from: id, league, seed }); };
const mine = () => newCareer({ sport: 'rugby', gender: 'm', seed: 5, club: { ...findClub('rugby', LEAGUES.rugby.find((l) => l.gender === 'm')!.clubs[0])!, id: ME, name: 'Los Teros', group: 'propio' } });
const step = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const finish = (c: Career): Career => { for (let i = 0; i < 300 && !c.closed; i++) c = step(c); assert.ok(c.closed); return c; };
const json = <T,>(q: T): T => JSON.parse(JSON.stringify(q));

for (const [name, open] of [['Buenos Aires', () => real('ar-urba-top14')], ['Francia', () => real('top14')], ['Mi Club', mine], ['hockey', () => real(LEAGUES.hockey[0].id, 'hockey')]] as const) test(`al terminar el año queda anotado el campeón de cada torneo: ${name}`, () => {
    const c = finish(open()), seen = [...others(c), ...copasDe(yearOf(c))].filter((t) => t.champion && !soloGrupo(t)), p = palmaresDe(c), rec = closedYear(c)!, played = new Set(rec.copas.map((q) => q.t));
    for (const t of seen) { const q = p[claveDe(t)]; assert.ok(q, t.name); if (!played.has(t.name)) assert.equal(historial(q)[0].w, t.champion, t.name); }
    for (const q of [rec.liga, ...rec.copas]) assert.ok(Object.values(p).some((t) => historial(t)[0].n === 1 && historial(t)[0].w === q.w[0]), q.t);
    // Lo que se ve en el resumen: todo, en un solo lugar, y las copas internacionales adelante.
    const y = delAnio(c, p, 1), all = Object.values(y).flat().flatMap((g) => g.l); assert.equal(all.length, Object.keys(p).length); assert.ok(y.mundo.length && y.tuya.length && y.paises.length); assert.ok(y.mundo.some((g) => g.id === 'Selecciones')); assert.equal(grandes(y).length, Math.min(4, y.mundo.flatMap((g) => g.l).length));
    for (const g of y.paises) assert.ok(g.name.length > 2, g.id); for (const q of all) assert.ok(clubOf(c, q.w).name, q.t.n);
    // Pasar de año no cambia lo que pasa: solo lo anota.
    const n = pasarDeAnio(c), plain = json(nextSeason(c)), kept = json(n); delete kept.palm; delete kept.vidas; assert.deepEqual(kept, plain); assert.deepEqual(n.palm, p); assert.ok(soundPalmares(json(n.palm)));
    // La Libertadores que se vio es la misma que reparte los lugares.
    for (const [t, w] of n.history[0].rec!.otros) if (/^(Libertadores|Sudamericana|Liga de Campeones|Liga Europa|Liga Conferencia)$/.test(t)) assert.equal(clubOf(n, historial(Object.values(p).find((q) => q.n === t)!)[0].w).name, w, t);
    if (c.from) for (const t of seen) assert.notEqual(t.champion, c.from, `${t.name}: tu club no puede jugar también sin vos`);
});
test('se juntan los años, y una partida de antes recupera lo que tenía anotado', () => {
    let c = pasarDeAnio(finish(real('ar-centro-top10'))); c = pasarDeAnio(finish(c)); assert.deepEqual(temporadas(c.palm!), [2, 1]);
    const lib = Object.values(c.palm!).find((q) => q.n === 'Libertadores')!; assert.deepEqual(historial(lib).map((q) => q.n), [2, 1]); assert.equal(masGanadores(lib).reduce((v, q) => v + q.n, 0), 2);
    const old = json(c); delete old.palm; const p = palmaresDe(old); assert.deepEqual(temporadas(p), [2, 1]); assert.deepEqual(historial(Object.values(p).find((q) => q.n === 'Libertadores')!), historial(lib));
    assert.ok(JSON.stringify(c.palm).length < 24_000, `pesa ${JSON.stringify(c.palm).length}`); assert.deepEqual(palmaresDe(json(c)), c.palm);
});
test('se guardan las últimas temporadas y la copia de seguridad las lleva', () => {
    const c = finish(mine()), key = Object.keys(palmaresDe(c))[0], t = palmaresDe(c)[key], far = { ...c, season: KEEP_PALMARES + 1, palm: { [key]: { ...t, c: ['a', 'b'], y: [1, 0, 2, 1] }, vieja: { ...t, c: ['a'], y: [1, 0] } } }, p = palmaresDe(far);
    assert.equal(p.vieja, undefined); assert.deepEqual(historial(p[key]).map((q) => q.n), [KEEP_PALMARES + 1, 2]); assert.ok(soundPalmares(p));
    assert.ok(!soundPalmares({ x: { n: 'a', l: 'b', p: '', c: [], y: [1, 0] } })); assert.ok(!soundPalmares([]));
    const n = pasarDeAnio(c), back = unpackCareer(packCareer(n), 'rugby'); assert.ok(back.ok); assert.deepEqual(back.career.palm, n.palm);
});
