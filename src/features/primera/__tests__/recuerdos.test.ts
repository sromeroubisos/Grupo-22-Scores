/* El clima del plantel, el álbum, los récords en la pared y el equipo ideal en vivo. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMATIONS, juegaDe, slotsOf, STARTERS, type Sport } from '../data/model.ts';
import type { Planilla } from '../match/core.ts';
import { congelar, enAlbum, MAX_ALBUM, pegar, soundAlbum, TITULOS, type Recuerdo } from '../season/album.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { ANTES, anotarPuntaje, CIELOS, climaDe, GUARDA, puntaje, ULTIMOS } from '../season/clima.ts';
import { advance, autoLineup, guardarCarta, letGo, ME, newCareer, nextMatch, nextSeason, renewAll, sacarCarta, simulateMine, standings, teamFor, tituloDe, titularCarta, type Career } from '../season/club.ts';
import { idealDe, JOVEN, premiosDe } from '../season/premios.ts';
import { anotar, type Records } from '../season/records.ts';
import { swapIds } from '../season/relocate.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const }, SPORTS: Sport[] = ['rugby', 'hockey'];
const club = (sport: Sport, seed = 5): Career => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const hoja = (n = 1): Planilla => ({ tackles: 4 * n, errados: 1, metros: 20 * n, quiebres: 0, pases: 5, robos: 0, perdidas: 1, penales: 0 });
const day = (c: Career, cancha = false): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, cancha ? { ...r.played, planilla: Object.fromEntries(r.played.ids.map((id, i) => [id, hoja(1 + (i + c.results.length) % 3)])) } : r.played); };
const json = <T,>(q: T): T => JSON.parse(JSON.stringify(q));

test('el puntaje: va de 2 a 10, sube con lo que hace y casi no jugar no puntúa', () => {
    for (const sport of SPORTS) for (const { pos } of slotsOf(sport, FORMATIONS[sport][0].id)) {
        const p = { pos }, l = [0, 1, 2, 4, 8].map((n) => puntaje(sport, p, hoja(n))!);
        l.forEach((v, i) => { assert.ok(v >= 2 && v <= 10, `${pos} ${v}`); if (i) assert.ok(v >= l[i - 1]); }); assert.ok(l[4] > l[0]);
        assert.equal(puntaje(sport, p, hoja(), 0.1), null); assert.ok(puntaje(sport, p, hoja(), 1, 2, 10)! > puntaje(sport, p, hoja())!);
    }
    assert.ok(puntaje('rugby', { pos: 'WI' }, hoja(1))! > puntaje('rugby', { pos: 'SL' }, hoja(1))!, 'se mide contra los de su puesto');
});
test('el clima compara los últimos tres con los de antes', () => {
    assert.equal(climaDe(undefined), null); assert.equal(climaDe(Array(ULTIMOS + ANTES - 1).fill(6)), null);
    assert.equal(climaDe([5, 5, 5, 8, 8, 8])!.cielo, 'sol'); assert.equal(climaDe([6, 6, 6.7, 6.7, 6.7])!.cielo, 'claro'); assert.equal(climaDe([6, 6, 6, 6, 6])!.cielo, 'nubes');
    assert.equal(climaDe([7, 7, 6.2, 6.2, 6.2])!.cielo, 'lluvia'); assert.equal(climaDe([8, 8, 5, 5, 5])!.cielo, 'tormenta'); assert.equal(Object.keys(CIELOS).length, 5);
    let l: number[] | undefined; for (let i = 0; i < 25; i++) l = anotarPuntaje(l, i); assert.equal(l!.length, GUARDA); assert.equal(l!.at(-1), 24);
});
for (const sport of SPORTS) test(`${sport}: solo lo jugado deja puntaje, y la copia de seguridad lo revisa`, () => {
    let sim = club(sport), can = club(sport); for (let i = 0; i < 8; i++) { sim = day(sim); can = day(can, true); }
    assert.ok(Object.values(sim.files).every((b) => !b.ul)); assert.equal(sim.rec?.mejor, undefined);
    const con = Object.values(can.files).filter((b) => b.ul); assert.ok(con.length >= STARTERS[sport]); assert.ok(can.rec!.mejor!.n >= Math.max(...con.flatMap((b) => b.ul!)) - 1e-9);
    assert.ok(can.squad.some((p) => climaDe(can.files[p.id].ul))); assert.ok(sound(can)); assert.deepEqual(json(can), can);
    const bad = json(can); Object.values(bad.files)[0].ul = [NaN]; assert.ok(!sound(bad));
});
test('los récords nuevos: sin perder, la peor derrota y el mejor partido', () => {
    const r: Records = {}, base = { season: 1, racha: 0, rival: 'Otro', squad: [] }, juega = (my: number, his: number, mejor?: { n: number; name: string; g: number }) => anotar(r, 'rugby', { ...base, my, his, mejor });
    juega(20, 10); juega(15, 15); juega(30, 3, { n: 8.4, name: 'Gómez', g: 2 }); assert.equal(r.inv!.n, 3); assert.equal(r.van, 3); assert.equal(r.caida, undefined);
    juega(5, 40, { n: 7, name: 'Paz', g: 0 }); assert.equal(r.van, 0); assert.equal(r.inv!.n, 3); assert.deepEqual([r.caida!.n, r.caida!.r, r.caida!.q], [35, '5-40', 'Otro']); assert.equal(r.mejor!.q, 'Gómez');
    juega(10, 20); assert.equal(r.caida!.n, 35); juega(9, 3); assert.equal(r.van, 1); assert.equal(r.inv!.n, 3);
});
test('el álbum guarda al jugador como estaba, aunque después cambie o se vaya', () => {
    let c = club('rugby'); for (let i = 0; i < 5; i++) c = day(c, true);
    const p = c.squad[3], was = json(p.sk); c = guardarCarta(c, p.id); assert.ok(TITULOS.some((t) => t.id === tituloDe(c, p))); c = titularCarta(c, p.id, 'capitan');
    const q = enAlbum(c.album, p.id)!; assert.equal(q.t, 'capitan'); assert.equal(q.p.inj, 0); assert.ok(sound(c)); assert.deepEqual(json(c), c);
    c.squad[3].sk.vel = 1; assert.equal(enAlbum(c.album, p.id)!.p.sk.vel, was.vel, 'la carta no cambia con el jugador');
    c.squad[3].sk.vel = was.vel; const pj = q.pj; c = day(c, true); c = guardarCarta(c, p.id); assert.equal(c.album!.length, 1); assert.equal(enAlbum(c.album, p.id)!.t, 'capitan'); assert.ok(enAlbum(c.album, p.id)!.pj >= pj);
    const gone = letGo(c, c.squad.at(-1)!.id); assert.equal(gone.album!.length, 1); assert.equal(sacarCarta(c, p.id).album!.length, 0);
    const back = unpackCareer(packCareer(c), 'rugby'); assert.ok(back.ok && back.career.album!.length === 1);
    assert.equal(swapIds({ album: c.album }, new Map([[p.id, 'otro']])).album![0].p.id, p.id, 'mudar la partida no toca el álbum');
});
test('un ídolo que se va queda en el álbum solo', () => {
    let c = club('rugby', 9); const p = c.squad[20]; c = json(c); Object.assign(c.files[p.id], { yrs: 9, pj: 160, g: 30 });
    const out = letGo(c, p.id); if (out.squad.some((q) => q.id === p.id)) return assert.fail('no se fue');
    assert.equal(enAlbum(out.album, p.id)!.t, 'idolo'); assert.ok(sound(out));
});
test('el álbum tiene tope, no acepta basura y casi no pesa', () => {
    const c = club('rugby'), card = (i: number): Recuerdo => ({ p: congelar({ ...c.squad[0], id: `x${i}` }), k: kit, t: 'nada', n: 1, yrs: 1, pj: 1, g: 0 });
    let l: Recuerdo[] | undefined; for (let i = 0; i < MAX_ALBUM + 5; i++) l = pegar(l, card(i)); assert.equal(l!.length, MAX_ALBUM); assert.ok(soundAlbum(l)); assert.ok(JSON.stringify(l).length < 25_000, `${JSON.stringify(l).length}`);
    for (const bad of [null, {}, [null], [{ ...card(1), t: 'x' }], [{ ...card(1), n: 'a' }], [{ ...card(1), k: { a: 'red' } }], [{ ...card(1), p: { id: 'a' } }], Array.from({ length: MAX_ALBUM + 1 }, (_, i) => card(i))]) assert.ok(!soundAlbum(bad)); assert.ok(soundAlbum(undefined));
});
for (const sport of SPORTS) test(`${sport}: el equipo ideal en vivo, de la liga, del club y de los sub ${JOVEN}`, () => {
    let c = club(sport, 7); const of = (id: string) => teamFor(c, id), orden = () => standings(c).map((r) => r.id), slots = slotsOf(sport, FORMATIONS[sport][0].id);
    assert.equal(idealDe(sport, [], of, 3, orden(), 'liga'), null);
    for (let i = 0; i < 6; i++) c = day(c, true);
    const see = (de: 'liga' | 'club' | 'sub21') => idealDe(sport, c.results, of, 3, orden(), de, ME)!, liga = see('liga');
    assert.deepEqual(liga, see('liga')); assert.deepEqual(liga, premiosDe(sport, c.results, of, 3, orden())!.xv, 'es el mismo que premia el año');
    for (const de of ['liga', 'club', 'sub21'] as const) { const l = see(de); assert.equal(l.length, slots.length); const in_ = l.flatMap((q) => (q ? [`${q[2]}|${q[0]}`] : [])); assert.equal(new Set(in_).size, in_.length);
        l.forEach((q, i) => { if (!q) return; const p = of(q[2]).players.find((x) => x.id === q[0])!; assert.ok(juegaDe(p, slots[i].pos)); if (de === 'club') assert.equal(q[2], ME); if (de === 'sub21') assert.ok(p.age <= JOVEN); }); }
    assert.ok(see('club').filter(Boolean).length >= slots.length - 2);
});
test('una partida de antes abre igual y pasa de año', () => {
    let c = club('rugby', 3); assert.ok(!('album' in c)); for (let i = 0; i < 80 && !c.closed; i++) c = day(c); assert.ok(sound(c)); assert.ok(sound(nextSeason(renewAll({ ...c, credits: 99999 }, 2))));
});
