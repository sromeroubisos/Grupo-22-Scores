import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, teamLevel, toMatchTeam } from '../data/model.ts';
import { clubOfKnown, levelFrom, squadOf } from '../data/squads.ts';
import { SRA_SQUADS } from '../data/sra2027.ts';
import { WORLD_SQUADS } from '../data/squads.generated.ts';
import { bestCall, callBlock, callSize, fit, MATCH_DAY, poolOf } from '../season/callup.ts';
import { advanceCup, callClosed, callPool, callSquad, canCall, cupGame, cupTeam, migrateCup, nations, newCup, playCup, replaceCall, setCall, type Cup } from '../season/cups.ts';
import { advance, ME, newCareer, nextMatch, simulateMine, type Career } from '../season/club.ts';
import { sound } from '../season/backup.ts';
import { MAX_AWAY, PLANTEL, windowsOf } from '../season/windows.ts';

const nat = (id: string) => findClub('rugby', id)!, base = { sport: 'rugby' as const, gender: 'm' as const, difficulty: 'normal' as const, seconds: 240 };
const cup = (id: string, comp: string, seed = 7) => newCup({ ...base, mode: 'torneo', me: nat(id), comp, seed });

test('Top 14, Premiership, URC y las selecciones salen con gente de verdad, al nivel del equipo', () => {
    assert.equal(Object.keys(WORLD_SQUADS).filter((k) => k.startsWith('club-')).length, 40); assert.ok(Object.keys(WORLD_SQUADS).length >= 72);
    for (const id of Object.keys(WORLD_SQUADS)) {
        const c = nat(id), t = toMatchTeam('rugby', c), all = t.players.map((p) => `${p.first} ${p.last}`); assert.equal(c.level, levelFrom(id));
        assert.ok(Math.abs(teamLevel('rugby', t.players, 'xv') - c.level) <= 2, id); assert.equal(new Set(all).size, all.length, id);
        for (const l of Object.values(squadOf(id)!)) for (const p of l) { assert.ok(p.first && p.last && !/[[\]{}|]/.test(p.first + p.last), `${id} ${p.first} ${p.last}`); assert.ok(p.age >= 17 && p.age <= 41 && p.ovr >= 30 && p.ovr <= 97, `${id} ${p.last} ${p.age} ${p.ovr}`); }
    }
});
test('el mismo jugador vale lo mismo y tiene la misma cara en su club y en su selección', () => {
    const a = toMatchTeam('rugby', nat('nat-fra')).players.find((p) => p.last === 'Dipont')!, b = toMatchTeam('rugby', nat('club-stade-toulousain')).players.find((p) => p.last === 'Dipont')!;
    assert.ok(Math.abs(ovr(a) - ovr(b)) <= 1); assert.deepEqual(a.look, b.look); assert.equal(a.age, b.age); assert.equal(clubOfKnown('A', 'Dipont'), 'club-stade-toulousain');
});
test('ninguna selección queda por debajo de su franquicia, y el que juega en las dos vale lo mismo', () => {
    // Si se mueve el nivel del Super Rugby Américas hay que correr scripts/primera/ranking-selecciones.mjs.
    for (const [sel, club] of [['nat-uru', 'club-penarol-rugby'], ['nat-chi', 'club-selknam'], ['nat-par', 'club-yacare-xv'], ['nat-arg', 'club-pampas'],
        ['nat-usa', 'club-chicago-hounds'], ['nat-rou', 'club-lobos-de-rumania'], ['nat-bel', 'club-diablos-de-bruselas'], ['nat-ned', 'club-delta-xv'], ['nat-cze', 'club-guerreros-de-bohemia'], ['nat-por', 'club-lusitanos'], ['nat-geo', 'club-black-lion'],
        ['nat-esp', 'club-iberos'], ['nat-nzl', 'club-crusaders'], ['nat-aus', 'club-brumbies'], ['nat-wal', 'club-ospreys'], ['nat-wal', 'club-cardiff-rugby']]) assert.ok(nat(sel).level > nat(club).level, `${sel} ${nat(sel).level} ${club} ${nat(club).level}`);
    const at = new Map(Object.values(SRA_SQUADS).flatMap((s) => Object.values(s).flat()).map((p) => [`${p.first} ${p.last}`, p.ovr])); let n = 0;
    for (const id of ['nat-uru', 'nat-chi', 'nat-par', 'nat-arg']) for (const p of Object.values(squadOf(id)!).flat()) { const v = at.get(`${p.first} ${p.last}`); if (v === undefined) continue; n++; assert.equal(p.ovr, v, `${id} ${p.first} ${p.last}`); }
    assert.ok(n > 50, `${n}`);
});
test('Isadczuk y los Ovaca, como se pidieron', () => {
    const who = (club: string, last: string) => toMatchTeam('rugby', nat(club)).players.filter((p) => p.last === last), sra = ['club-dogos-xv', 'club-pampas', 'club-tarucas', 'club-capibaras-xv'];
    const known = sra.flatMap((id) => Object.values(squadOf(id)!).flat()), v = (f: string, l: string) => known.find((p) => p.first === f && p.last === l)!;
    assert.equal(v('M', 'Isadczuk').ovr, 82); assert.ok(v('E', 'Ovaca').ovr >= 75 && v('G', 'Ovaca').ovr >= 75); assert.ok(v('L', 'Ovaca').ovr < 75);
    const l = who('club-dogos-xv', 'Ovaca'); assert.ok(l.length); assert.ok(l.every((p) => p.pot - ovr(p) >= 18));
});

test('todas las selecciones pueden armar una lista completa, todos los años', () => {
    for (const c of nations('rugby', 'm').concat(nations('rugby', 'f').slice(0, 12))) for (const y of [2027, 2031, 2039]) for (const n of [30, 33]) {
        const pool = poolOf(c, c.level, y), l = fit(pool, [], n); assert.equal(callBlock(l, n), null, `${c.id} ${y} ${callBlock(l, n)}`); assert.equal(callBlock(pool.filter((p) => bestCall(pool, n).includes(p.id)), n), null);
        assert.equal(new Set(pool.map((p) => `${p.first} ${p.last}`)).size, pool.length, `${c.id} ${y}`);
    }
});
test('se convoca a 33 al Mundial y a 30 al resto, y sin tocar nada el equipo es el de siempre', () => {
    assert.equal(callSize('r-mundial'), 33); assert.equal(callSize('mundial'), 33); assert.equal(callSize('r-championship'), 30);
    const c = cup('nat-arg', 'r-championship'); assert.ok(canCall(c)); assert.equal(callSquad(c).length, 30); assert.equal(callSquad(cup('nat-arg', 'r-mundial')).length, 33);
    assert.deepEqual(callSquad(c).slice(0, MATCH_DAY).map((p) => p.id), cupTeam(c, c.me).players.map((p) => p.id));
    assert.ok(!canCall(newCup({ ...base, sport: 'hockey', mode: 'torneo', me: nations('hockey', 'm')[0], comp: 'h-mundial', seed: 1 })));
});
test('la lista elegida juega, se cierra al empezar y un lesionado se puede reemplazar', () => {
    let c = cup('nat-arg', 'r-championship'); const out = callPool(c).find((p) => !callSquad(c).some((q) => q.id === p.id))!, l = callSquad(c).map((p) => p.id), mate = callSquad(c).find((p) => p.pos === out.pos)!;
    c = setCall(c, l.map((id) => (id === mate.id ? out.id : id))); assert.ok(cupTeam(c, c.me).players.some((p) => p.id === out.id)); assert.ok(!callClosed(c));
    const g = cupGame(c)!, hurt = cupTeam(c, c.me).players[3].id, red = cupTeam(c, c.me).players[6].id;
    c = playCup(c, { h: g.h, a: g.a, hs: 20, as: 10, ht: 2, at: 1 }, { injured: [hurt], bans: { [red]: 2 } }); assert.ok(callClosed(c)); assert.equal(c.call!.news.length, 2);
    const day = cupTeam(c, c.me).players; assert.equal(day.length, 23); assert.ok(day.every((p) => !p.inj)); assert.ok(!day.some((p) => p.id === hurt || p.id === red));
    const into = callPool(c).find((p) => !callSquad(c).some((q) => q.id === p.id))!.id;
    assert.equal(replaceCall(c, red, into), c, 'al suspendido no se lo reemplaza'); const r = replaceCall(c, hurt, into); assert.equal(callSquad(r).length, 30); assert.ok(callSquad(r).some((p) => p.id === into)); assert.ok(!callSquad(r).some((p) => p.id === hurt));
    assert.equal(replaceCall(r, into, hurt), r);
});
test('una copa vieja, sin convocatoria, sigue y una carrera larga nunca se queda sin equipo', () => {
    const old = cup('nat-uru', 'r-mundial'); assert.ok(!('call' in old)); assert.equal(migrateCup(JSON.parse(JSON.stringify(old))) !== null, true);
    let c: Cup = newCup({ ...base, mode: 'carrera', me: nat('nat-arg'), seed: 3 });
    const again = () => { let q: Cup = newCup({ ...base, mode: 'carrera', me: nat('nat-arg'), seed: 3 }); for (let i = 0; i < 12; i++) q = cupGame(q) ? playCup(q) : advanceCup(q); return JSON.stringify(q); }; assert.equal(again(), again());
    for (let n = 0; c.year < 2042 && n < 900; n++) { if (cupGame(c)) { const t = cupTeam(c, c.me).players; assert.equal(t.length, 23); assert.ok(t.every((p) => !p.inj)); c = playCup(c); } else c = advanceCup(c); }
    assert.equal(c.year, 2042); assert.ok(JSON.stringify(c).length < 62000);
});

test('en el Top 14 los clubes ceden gente en las ventanas y juegan con el resto', () => {
    assert.equal(windowsOf('sra', 12).length, 0); assert.equal(windowsOf('ar-urba-top14', 26).length, 0);
    for (const [id, league] of [['club-stade-toulousain', 'top14'], ['club-saracens', 'prem'], ['club-stormers', 'urc']] as const) {
        let c: Career = newCareer({ sport: 'rugby', gender: 'm', club: { ...nat(id) }, from: id, league, seed: 5 }), gone = 0, back = 0; assert.ok(sound(c));
        for (let n = 0; !c.closed && n < 60; n++) {
            const m = nextMatch(c), s = m && (m.h === ME || m.a === ME) ? simulateMine(c) : null; c = advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null);
            const away = c.squad.filter((p) => p.sel); if (away.length) { gone = Math.max(gone, away.length); assert.ok(away.length <= MAX_AWAY && c.squad.length >= PLANTEL && away.every((p) => p.inj > 0)); assert.ok(c.squad.slice(0, 15).every((p) => !p.inj), 'titulares disponibles'); }
            if (c.news.some((t) => t.includes('volvió de su selección'))) back++;
        }
        assert.ok(gone >= 2, `${id} cedió ${gone}`); assert.ok(back >= 1); assert.ok(sound(c)); assert.ok(c.squad.every((p) => !p.sel || p.inj > 0));
    }
});
