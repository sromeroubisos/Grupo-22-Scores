import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, findClub, claveOf, ovr, rawTeam, STARTERS, teamAs, teamLevel, type Player } from '../data/model.ts';
import { awayFrom, HOME_ROWS, homeOf, isFranchise, proCards, prosIn, prosOf, withPros } from '../data/origen.ts';
import { shownLocal } from '../data/scale.ts';
import { squadOf } from '../data/squads.ts';
import { SRA_SQUADS } from '../data/sra2027.ts';
import { playerOf } from '../season/carta.ts';
import { dayTeam, join, keepCards, lent, levelOf, migrateCareer, newCareer, openPack, teamFor, type Career } from '../season/club.ts';
import type { Pack } from '../season/packs.ts';

const full = (p: Pick<Player, 'first' | 'last'>) => `${p.first} ${p.last}`, homes = Object.keys(HOME_ROWS);
const mine = (seed = 5, old?: true): Career => newCareer({ old, sport: 'rugby', gender: 'm', seed, club: { id: 'yo', name: 'Halcones', short: 'HAL', kit: { a: '#123456', b: '#ffffff', shorts: '#123456', pattern: 'liso' }, level: 50, gender: 'm', group: 'propio' } });
const real = (league: string, id: string) => newCareer({ sport: 'rugby', gender: 'm', seed: 5, league, from: id, club: { ...findClub('rugby', id)! } });

test('cada uno del Super Rugby Américas tiene un club que existe, y uno solo', () => {
    const rows = Object.values(HOME_ROWS).flatMap((r) => r.split(',').map((t) => t.split('=')[0].replace('/', ' '))), all = Object.values(SRA_SQUADS).flatMap((s) => Object.values(s).flat().map(full));
    assert.equal(new Set(rows).size, rows.length); for (const n of rows) assert.ok(all.includes(n), n);
    for (const id of homes) { assert.ok(CLUBS.rugby.some((c) => c.id === id && c.gender === 'm' && c.group === 'club'), id); assert.equal(prosOf(id).length, HOME_ROWS[id].split(',').length, id); }
    // El que figura con otro nombre en su club, figura.
    for (const id of homes) for (const q of prosOf(id)) if (q.was) assert.ok(Object.values(squadOf(id) ?? {}).flat().some((k) => full(k) === q.was), `${id}: ${q.was}`);
    // Los que quedan sin club son los que no jugaron en ninguno de los del juego.
    assert.deepEqual(all.filter((n) => !rows.includes(n)).sort(), ['E Fryar', 'J Thael', 'J2 Ridríguez', 'N Flasch']);
    assert.equal(homeOf('club-pampas', 'L Morguery'), 'ar-club-newman'); assert.equal(homeOf('club-dogos-xv', 'L Morguery'), undefined);
});

test('en Mi Club nadie sale de una franquicia: la carta dice su club y vale lo que vale el jugador', () => {
    const worth = new Map(Object.keys(SRA_SQUADS).flatMap((id) => prosIn(id).map((q) => [q.key, q] as const))); 
    for (const old of [true, undefined] as const) { let pros = 0; for (let seed = 1; seed <= 24; seed++) {
        let c = mine(seed, old); c.ut!.own = { basico: 0, bronce: 0, plata: 4, oro: 4 };
        for (const pack of ['plata', 'oro', 'plata', 'oro', 'plata', 'oro'] as Pack[]) {
            c = openPack(c, pack); const l = c.ut!.open!.cards;
            for (const p of l) { assert.ok(!p.club || !isFranchise(p.club), `${full(p)} ${p.club}`); const q = worth.get(full(p)); if (q && p.club === q.home) { pros++; const h = old ? undefined : teamFor({ ...c, gone: undefined }, q.home, levelOf({ ...c, adj: {} }, q.home), true).players.find((x) => full(x) === q.key && x.pos === p.pos); assert.ok(p.esp || Math.abs((old ? shownLocal(ovr(p)) : ovr(p)) - Math.max(q.q.ovr, h ? ovr(h) : 0)) <= 1, `${old ? 'de antes' : 'pareja'} ${q.key} ${p.club} ${p.pos} ${ovr(p)} ${shownLocal(ovr(p))} ${q.q.ovr} ${h && ovr(h)}`); } }
            // Con el primero se queda; los otros los deja pasar, que en el plantel no entran todos.
            if (!c.ut!.album.length) { c = keepCards(c); assert.ok(c.ut!.album.length && !c.ut!.album.some(isFranchise)); } else c.ut!.open = null;
        }
    }
    assert.ok(pros > 5, `${pros}`); }
});

test('en Mi Club juegan en su club, que sigue con la misma fuerza', () => {
    for (const old of [true, undefined] as const) { const c = mine(5, old); let seen = 0, want = 0;
    for (const id of homes) {
        const t = teamFor(c, id, levelOf(c, id), true), was = rawTeam('rugby', findClub('rugby', id)!), here = new Set(t.players.map(full)), n = STARTERS.rugby;
        assert.equal(new Set(t.players.map(full)).size, t.players.length, id); assert.equal(t.players.length, was.players.length); t.players.forEach((p, i) => assert.equal(p.pos, was.players[i].pos));
        assert.ok(Math.abs(teamLevel('rugby', t.players, t.tactics.formation) - (old ? teamLevel('rugby', was.players, was.tactics.formation) : levelOf(c, id))) < 2.5, `${id} ${teamLevel('rugby', t.players, t.tactics.formation)} ${levelOf(c, id)}`);
        want += prosOf(id).length; seen += prosOf(id).filter((q) => here.has(q.key)).length; assert.ok(n > 0);
    }
    assert.ok(seen / want > 0.85, `${seen} de ${want}`);
    assert.ok(teamFor(c, 'ar-sitas').players.slice(0, 15).some((p) => p.last === 'Isadczuk')); }
    // Un club sin nadie en las franquicias queda como estaba.
    const same = rawTeam('rugby', findClub('rugby', 'ar-los-tilos')!).players; assert.equal(withPros('ar-los-tilos', same, 15), same);
});

test('al que te llevás en Mi Club, su club lo sigue teniendo, también en una partida de antes', () => {
    const c = mine(), p = { ...proCards('club-pampas').find((q) => q.last === 'Morguery')!, id: 'yo-900' }; join(c, p);
    const esta = (o: Career) => teamFor(o, 'ar-club-newman').players.some((q) => claveOf(q) === 'L. Morguery');
    assert.ok(esta(c)); assert.equal(c.gone, undefined); assert.ok(esta({ ...c, gone: { 'ar-club-newman': ['L Morguery'] } }));
});

test('en la carrera de una franquicia, sus jugadores no están además en su club, y el club no pierde fuerza', () => {
    const f = real('sra', 'club-pampas');
    for (const id of homes) {
        const off = awayFrom(id)!, l = teamFor(f, id).players, was = teamAs('rugby', findClub('rugby', id)!, false), L = (p: Player[]) => teamLevel('rugby', p, was.tactics.formation); assert.ok(!l.some((p) => off.has(full(p))), id);
        assert.equal(new Set(l.map(full)).size, l.length, id); assert.ok(Math.abs(L(l) - L(was.players)) < 1.5, `${id} ${L(l)} ${L(was.players)}`);
    }
    assert.ok(f.squad.some((p) => p.last === 'Morguery')); assert.ok(teamFor(f, 'club-dogos-xv').players.some((p) => p.last === 'Ovaca'));
});

test('en la carrera de un club de la región son de su club, y faltan mientras se juega el Super Rugby Américas', () => {
    const c = real('ar-urba-top14', 'ar-hindu-club'); let seen = 0, want = 0;
    for (const id of homes) {
        const l = teamFor(c, id).players, names = new Set(l.map(full)), off = awayFrom(id)!; assert.equal(names.size, l.length, id); if (id === 'ar-hindu-club') continue;
        want += prosOf(id).length; seen += prosOf(id).filter((q) => names.has(q.key)).length;
        assert.deepEqual(lent(c, id).map(full).sort(), l.filter((p) => off.has(full(p))).map(full).sort(), id);
        assert.ok(!dayTeam(c, id).players.some((p) => off.has(full(p))), id);
    }
    assert.ok(seen / want > 0.85, `${seen} de ${want}`);
    // Los propios: están en el plantel, con la franquicia, y nadie más se va.
    const own = awayFrom('ar-hindu-club')!; assert.equal(c.squad.filter((p) => own.has(full(p))).length, prosOf('ar-hindu-club').length); assert.equal(new Set(c.squad.map(full)).size, c.squad.length);
    for (const p of c.squad) assert.equal(p.sel === 'SRA', own.has(full(p)), full(p));
});

test('una partida de antes no pierde a nadie: cambia de dónde vino cada uno', () => {
    const c = mine(), card = (fr: string, last: string, id: string): Player => ({ ...proCards(fr).find((q) => q.last === last)!, id, club: fr });
    const thiel: Player = { ...card('club-penarol-rugby', 'Ordao', 'yo-903'), first: 'J', last: 'Thael' };
    c.squad.push(card('club-pampas', 'Morguery', 'yo-901'), card('club-selknam', 'Padrero', 'yo-902'), thiel); for (const id of ['yo-901', 'yo-902', 'yo-903']) c.files[id] = { since: 1, yrs: 0, pj: 0, g: 0, end: 3 };
    c.ut!.album = ['club-pampas', 'ar-casi', 'club-selknam']; c.ut!.open = { pack: 'plata', cards: [card('club-dogos-xv', 'Bozán Vélez', 'yo-904')] }; c.gone = { 'club-pampas': ['L Morguery'], 'ar-casi': ['X Y'] };
    const o = migrateCareer(structuredClone(c))!, at = (id: string) => o.squad.find((p) => p.id === id)!;
    assert.equal(o.squad.length, c.squad.length); assert.equal(at('yo-901').club, 'ar-club-newman'); assert.equal(at('yo-902').club, 'cl-cobs'); assert.equal(at('yo-903').club, undefined); assert.equal(ovr(at('yo-901')), ovr(c.squad.find((p) => p.id === 'yo-901')!));
    assert.equal(o.ut!.album.length, 3); assert.equal(new Set(o.ut!.album).size, 3); assert.ok(o.ut!.album.includes('ar-club-newman') && o.ut!.album.includes('cl-cobs')); assert.equal(o.ut!.open!.cards[0].club, 'ar-cordoba-athletic-club');
    assert.deepEqual(o.gone, { 'ar-club-newman': ['L Morguery'], 'ar-casi': ['X Y'] }); assert.deepEqual(migrateCareer(structuredClone(o)), o);
    // En una carrera, la franquicia es la franquicia.
    const f = real('sra', 'club-pampas'); f.squad[0] = { ...f.squad[0], club: 'club-pampas' }; assert.equal(migrateCareer(structuredClone(f))!.squad[0].club, 'club-pampas');
    assert.equal(playerOf({ f: 'L', l: 'Morguery', pos: 'MS', age: 28, sk: [], pot: 80, club: 'club-pampas', look: ['#000000', '#000000', 0, 0] }, 'x').club, 'ar-club-newman');
});
