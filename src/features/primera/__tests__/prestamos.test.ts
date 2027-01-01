/* Préstamos en el Modo carrera: pedir, entrenar, comprar al precio nuevo o devolver. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ovr, STARTERS } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { price } from '../season/carta.ts';
import { advance, clubOf, ME, newCareer, nextMatch, nextSeason, sell, simulateMine, teamFor, train, type Career } from '../season/club.ts';
import { cargo, compra, comprar, cupoBlock, devolver, MAX_PREST, ofrecidos, pedir, prestados, prestBlock, vaPrestamo, vencen } from '../season/prestamos.ts';
import { leagueById } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';

const real = (league: string, seed = 5): Career => { const id = leagueById('rugby', league)!.clubs[3]; return { ...newCareer({ sport: 'rugby', gender: 'm', seed, league, from: id, club: { ...findClub('rugby', id)! } }), credits: 1e6 }; };
const fin = (c: Career): Career => { for (let i = 0; i < 90 && !c.closed; i++) { const r = nextMatch(c) ? simulateMine(c) : null; c = advance(r ? { ...c, rng: r.rng } : c, r?.played ?? null); } assert.ok(c.closed); return c; };
const nombre = (p: { first: string; last: string }) => `${p.first} ${p.last}`;

test('la lista es de jóvenes mayores de edad que no son titulares, uno por club, y siempre la misma', () => {
    for (const l of ['top14', 'urc', 'super-rugby', 'prem']) {
        const c = real(l), q = ofrecidos(c); assert.ok(q.length >= 3, `${l}: ${q.length}`); assert.deepEqual(ofrecidos(c), q); assert.equal(new Set(q.map((x) => x.club)).size, q.length);
        for (const { p, club } of q) { assert.ok(p.age >= 18 && p.age <= 24, `${p.age}`); assert.equal(prestBlock(c, club, p), null); assert.ok(teamFor(c, club).players.findIndex((x) => nombre(x) === nombre(p)) >= STARTERS.rugby); assert.ok(p.pot > ovr(p)); }
        const t = teamFor(c, q[0].club).players; assert.match(prestBlock(c, q[0].club, t[0])!, /titular|años/); assert.equal(prestBlock(c, q[0].club, { ...t[20], first: 'Nadie' }), 'Ya no está en ese club');
    }
});
test('se paga el cargo, falta en su club, hay tope y no se vende', () => {
    let c = real('top14'); const { p, club } = ofrecidos(c)[0], d = pedir(c, club, p, 1); assert.equal(c.credits - d.credits, cargo(p, 1)); assert.equal(d.squad.length, c.squad.length + 1);
    assert.ok(!teamFor(d, club).players.some((x) => nombre(x) === nombre(p))); const mio = prestados(d)[0]; assert.equal(nombre(mio), nombre(p)); assert.equal(sell(d, mio.id), d); assert.equal(d.signed, c.signed);
    assert.equal(pedir({ ...c, credits: 0 }, club, p, 1).squad.length, c.squad.length); assert.equal(pedir(c, club, p, 3), c);
    assert.ok(sound(d)); const u = unpackCareer(packCareer(d), 'rugby'); assert.ok(u.ok); assert.deepEqual(prestados(u.career), JSON.parse(JSON.stringify(prestados(d))));
    c = d; for (let i = 0; i < 5; i++) { const q = ofrecidos(c)[0]; if (q) c = pedir(c, q.club, q.p, 1); } assert.equal(prestados(c).length, MAX_PREST); assert.equal(cupoBlock(c), `Ya tenés ${MAX_PREST} a préstamo`);
});
test('al cerrar el año se compra a lo que vale ahora, o vuelve a su club como quedó', () => {
    const a = real('top14'), { p, club } = ofrecidos(a)[0]; let c = pedir(a, club, p, 1); const id = prestados(c)[0].id; assert.equal(vencen(c).length, 0); assert.equal(comprar(c, id, 1), c);
    c = fin(c); assert.equal(vencen(c).length, 1);
    // Mejoró: cuesta más que cuando llegó.
    const sube = { ...c, squad: c.squad.map((q) => (q.id === id ? { ...q, sk: Object.fromEntries(Object.entries(q.sk).map(([k, v]) => [k, Math.min(98, v + 6)])) as typeof q.sk } : q)) }, mejor = sube.squad.find((q) => q.id === id)!; assert.ok(price(mejor) > price(c.squad.find((q) => q.id === id)!));
    const mia = comprar(sube, id, 2); assert.equal(sube.credits - mia.credits, compra(mejor, 2)); assert.equal(prestados(mia).length, 0); assert.equal(mia.files[id].end, c.season + 2); assert.ok(nextSeason(mia).squad.some((q) => q.id === id));
    assert.equal(comprar({ ...sube, credits: 0 }, id, 1).credits, 0); assert.equal(prestados(comprar({ ...sube, credits: 0 }, id, 1)).length, 1);
    for (const q of [devolver(sube, id), sube]) {
        const n = nextSeason(q); assert.ok(!n.squad.some((x) => x.id === id)); assert.ok(n.news.some((x) => x.startsWith('Terminó el préstamo de ') && x.endsWith(`${clubOf(n, club).name}.`)), n.news.join(' | ')); assert.ok(sound(n));
        const alla = teamFor(n, club).players.find((x) => nombre(x) === nombre(p)); assert.ok(alla, 'no está en su club'); assert.ok(ovr(alla) >= ovr(p), `${ovr(alla)} y ${ovr(p)}`);
    }
});
test('un préstamo de dos temporadas sigue al año siguiente', () => {
    const a = real('urc'), { p, club } = ofrecidos(a)[0]; let c = fin(pedir(a, club, p, 2)); const id = prestados(c)[0].id; assert.equal(vencen(c).length, 0); c = nextSeason(c); assert.equal(prestados(c)[0]?.id, id);
    c = fin(c); assert.equal(vencen(c)[0]?.id, id); assert.ok(!nextSeason(c).squad.some((q) => q.id === id));
});
test('en Mi Club y en los clubes amateurs no hay préstamos', () => {
    const mi = newCareer({ sport: 'rugby', gender: 'm', seed: 3, club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }, level: 60, gender: 'm', group: 'propio' } });
    for (const c of [mi, real('ar-urba-top14')]) { assert.equal(vaPrestamo(c), false); assert.deepEqual(ofrecidos(c), []); assert.equal(cupoBlock(c), 'En tu división no hay préstamos'); }
});
test('entrenarlo es lo que le sube el precio, y lo que mejoró se lo lleva su club', () => {
    const a = real('prod2'), { p, club } = ofrecidos(a)[0]; let c = { ...pedir(a, club, p, 1), points: 400 }; const id = prestados(c)[0].id, yo = (q: Career) => q.squad.find((x) => x.id === id)!, antes = price(yo(c));
    for (let v = 0; v < 12; v++) for (const k of Object.keys(yo(c).sk).sort()) c = train(c, id, k as never) as typeof c;
    assert.ok(ovr(yo(c)) > ovr(p), `${ovr(yo(c))} y ${ovr(p)}`); assert.ok(price(yo(c)) > antes); const q = ovr(yo(c)), n = nextSeason(devolver(fin(c), id)); assert.ok(ovr(teamFor(n, club).players.find((x) => nombre(x) === nombre(p))!) >= q - 1);
});
