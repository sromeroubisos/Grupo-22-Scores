/* Las ventanas de pases y el joker médico del Modo carrera. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { findClub, nameOf } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, buy, ME, newCareer, nextMatch, nextSeason, sellBlock, simulateMine, squadMax, MAX_SQUAD, teamFor, type Career } from '../season/club.ts';
import { costoJoker, deAbajo, jokers, opciones, sinJoker, traerJoker } from '../season/joker.ts';
import { ofrecidos, pedir } from '../season/prestamos.ts';
import { avisoPases, pasesTexto, ventana, ventanasDe } from '../season/ventanas.ts';

const real = (league: string, seed = 5, at = 3): Career => { const id = leagueById('rugby', league)!.clubs[at]; return { ...newCareer({ sport: 'rugby', gender: 'm', seed, league, from: id, club: { ...findClub('rugby', id)! } }), credits: 1e6 }; };
const pasa = (c: Career): Career => { const r = nextMatch(c) ? simulateMine(c) : null; return advance(r ? { ...c, rng: r.rng } : c, r?.played ?? null); };
/** Uno del plantel con una lesión de tantas fechas. */
const roto = (c: Career, n: number, i = 20): Career => { const id = c.squad[i].id; return { ...c, squad: c.squad.map((p) => (p.id === id ? { ...p, inj: n } : p)), files: { ...c.files, [id]: { ...c.files[id], les: n } } }; };

test('dos ventanas por año, en cualquier calendario, y se avisa cada cambio', () => {
    for (let n = 8; n <= 40; n++) { const [[a, b], [x, y]] = ventanasDe(n); assert.ok(a === 0 && b >= 4 && x > b && y - x >= 3, `${n}`); }
    for (const l of ['top14', 'urc', 'sra']) {
        let c = real(l); const dicho: string[] = []; assert.ok(ventana(c).abierta);
        for (let i = 0; i < 90 && !c.closed; i++) { const d = pasa(c), a = avisoPases(c, d); if (a) { dicho.push(a); assert.ok(d.news.includes(a)); } assert.ok(ventana(d).abierta || !d.bid || d.bid === c.bid, 'sin ofertas con el mercado cerrado'); c = d; }
        assert.deepEqual(dicho.map((q) => q.split(' ')[0]), ['Última', 'Cerró', 'Abrió', 'Última', 'Cerró'], l); assert.ok(ventana(c).abierta, 'con el año cerrado se ficha');
    }
});
test('con el mercado cerrado no se compra ni se pide a préstamo', () => {
    let c = real('top14'); const q = c.market[0]; assert.notEqual(buy(c, q.id), c); while (ventana(c).abierta) c = pasa(c);
    c = { ...c, credits: 1e6 }; assert.match(pasesTexto(c), /cerrado/); for (const p of c.market) assert.equal(buy(c, p.id), c); const o = ofrecidos(c)[0]; if (o) assert.equal(pedir(c, o.club, o.p, 1), c);
});
test('el joker viene de una o dos divisiones más abajo, del mismo país, y solo por una lesión larga', () => {
    for (const [l, uno, dos] of [['top14', 'pro-d2', 'nationale'], ['prem', null, null], ['urc', null, null], ['sra', null, null]] as const) {
        const c = real(l), [a, b] = deAbajo(c); console.log(l, c.from, a.length, b.length, a.slice(0, 2), b.slice(0, 2)); assert.ok(a.length && !a.includes(ME), l);
        void uno; void dos; const d = roto(c, 8), id = d.squad[20].id, o = opciones(d, id); assert.ok(o.length >= 3, `${l}: ${o.length}`); assert.deepEqual(opciones(d, id), o);
        for (const q of o) { assert.ok((q.baja === 1 ? a : b).includes(q.club)); assert.equal(q.p.pos, d.squad[20].pos); assert.ok(q.p.age >= 18); }
        assert.equal(sinJoker(roto(c, 5)).length, 0);
    }
});
test('entra con el plantel lleno y el mercado cerrado, y se va cuando el lesionado vuelve', () => {
    let c = real('top14'); while (ventana(c).abierta) c = pasa(c); while (c.squad.length < MAX_SQUAD) c = { ...c, squad: [...c.squad, { ...c.squad[22], id: `yo-z${c.squad.length}`, last: `Z${c.squad.length}` }], files: { ...c.files, [`yo-z${c.squad.length}`]: { ...c.files[c.squad[22].id] } } };
    c = roto({ ...c, credits: 1e6, squad: c.squad.map((p) => ({ ...p, inj: 0 })) }, 7); const id = c.squad[20].id, o = opciones(c, id)[0], d = traerJoker(c, id, o.club), j = jokers(d)[0];
    assert.equal(nameOf(j), nameOf(o.p)); assert.equal(c.credits - d.credits, costoJoker(o.p)); assert.equal(squadMax(d), MAX_SQUAD + 1); assert.equal(sinJoker(d).some((p) => p.id === id), false); assert.equal(traerJoker(d, id, o.club), d); assert.match(sellBlock(d, j.id)!, /./);
    assert.ok(!teamFor(d, o.club).players.some((p) => nameOf(p) === nameOf(o.p)), 'falta en su club'); assert.ok(sound(d)); const u = unpackCareer(packCareer(d), 'rugby'); assert.ok(u.ok && jokers(u.career).length === 1);
    let e = d, n = 0; while (jokers(e).length && n < 20) { e = pasa(e); n++; assert.ok(e.closed || jokers(e).length === 0 || e.squad.find((p) => p.id === id)!.inj > 0); }
    assert.equal(n, 7); assert.equal(squadMax(e), MAX_SQUAD); assert.ok(e.news.some((x) => x.includes('el joker médico, volvió a')), e.news.join('|')); assert.ok(teamFor(e, o.club).players.some((p) => nameOf(p) === nameOf(o.p)), 'volvió a su club');
});
test('si el año termina antes, el joker no pasa a la temporada siguiente', () => {
    let c = real('top14'); while (c.cal.length - c.day > 3) c = pasa(c); c = roto({ ...c, credits: 1e6 }, 12); const o = opciones(c, c.squad[20].id)[0]; c = traerJoker(c, c.squad[20].id, o.club); assert.equal(jokers(c).length, 1);
    for (let i = 0; i < 20 && !c.closed; i++) c = pasa(c); const d = nextSeason(c); assert.equal(jokers(d).length, 0); assert.ok(sound(d));
});
