import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { winnerOf } from '../season/league.ts';
import { findClub, STARTERS, type Gender, type Sport } from '../data/model.ts';
import { advance, clubOf, localName, ME, migrateCareer, nextMatch, nextSeason, newCareer, others, simulateMine, teamFor, trophies, type Career } from '../season/club.ts';

const start = (sport: Sport, gender: Gender, league: string, at = 3, seed = 11): Career => { const id = LEAGUES[sport].find((l) => l.id === league)!.clubs[at]; return newCareer({ sport, gender, club: findClub(sport, id)!, from: id, league, seed }); };
const step = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const finish = (c: Career): Career => { for (let i = 0; i < 90 && !c.closed; i++) c = step(c); return c; };

for (const [sport, gender, league] of [['rugby', 'm', 'ar-centro-top10'], ['hockey', 'f', 'met-d'], ['rugby', 'm', 'sra']] as const) test(`Los otros torneos avanzan con la fecha propia y lo jugado no cambia: ${sport}, ${league}`, () => {
    let c = start(sport, gender, league), was = others(c);
    assert.ok(was.length >= 10 && was.every((t) => t.now === 0 && !t.champion && t.rows.length === t.ids.length));
    assert.ok(!was.some((t) => t.id === league || t.ids.includes(ME)));
    for (let i = 0; i < 90 && !c.closed; i++) {
        c = step(c); const now = others(c);
        now.forEach((t, k) => { assert.ok(t.now >= was[k].now, t.name); assert.deepEqual(t.results.slice(0, was[k].results.length), was[k].results, t.name); });
        was = now;
    }
    assert.deepEqual(others(JSON.parse(JSON.stringify(c))), was, 'recargar no cambia nada');
    for (const t of was) { assert.equal(t.now, t.rounds.length); assert.ok(t.champion && t.ids.includes(t.champion)); if (t.cut) assert.equal(t.ko.at(-1)!.length, 1); }
});
test('Suben y bajan los que decían las tablas', () => {
    const c = finish(start('rugby', 'm', 'ar-urba-top14')), t = others(c).find((q) => q.group === 'tuya' && q.to && q.up > 0 && q.tier !== c.div && c.real!.tiers[q.tier].up !== c.div)!, up = c.real!.tiers[t.tier].up, n = nextSeason(c);
    // En la URBA sube el primero, y el otro lugar es del que gana los playoffs.
    const suben = t.sube === 'espera' ? [t.rows[0].id, winnerOf(t.ko.at(-1)![0])] : t.rows.slice(0, t.up).map((r) => r.id);
    assert.ok(suben.every((id) => n.divs[up].includes(id)), `${t.name}: ${suben}`);
    assert.notEqual(n.open!.seed, c.open!.seed);
});
test('Vender a alguien no reescribe lo que ya pasó en otra liga', () => {
    let c = start('rugby', 'm', 'ar-centro-top10'); for (let i = 0; i < 6; i++) c = step(c);
    const was = others(c), id = was[0].ids[0];
    assert.deepEqual(others({ ...c, adj: { ...c.adj, [id]: 9 } }), was);
});
test('Una partida de antes, sin semilla, también los ve', () => {
    const c = step(step(step(start('hockey', 'f', 'met-d')))); delete c.open;
    assert.deepEqual(others(c), others(JSON.parse(JSON.stringify(c)))); assert.ok(others(c).some((t) => t.now > 0));
    assert.ok(nextSeason(finish(c)).open);
});
test('Mi Club ve sus otras divisiones, y todos los equipos se pueden mirar', () => {
    const c = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', LEAGUES.rugby[0].clubs[0])!, id: ME, name: 'Los Teros' }, seed: 3 }), l = others(c);
    assert.ok(l.some((t) => t.id === 'continental' && t.ids.length === 10) && l.filter((t) => t.group === 'tuya').length === 1 + 5 + 10 + 9 && l.filter((t) => t.group === 'copa').length === 5 && l.some((t) => t.name === 'Liga de Europa') && !l.some((t) => t.name === 'URC'));
    for (const t of l) for (const id of t.ids) { assert.ok(clubOf(c, id).name); assert.ok(teamFor(c, id).players.length >= STARTERS.rugby); }
});
for (const sport of ['rugby', 'hockey'] as const) test(`Mi Club juega la copa de la división y la nacional, intercaladas con la liga: ${sport}`, () => {
    let c = newCareer({ sport, gender: 'f', club: { ...findClub(sport, LEAGUES[sport].find((l) => l.gender === 'f')!.clubs[0])!, id: ME, name: 'Las Teros' }, seed: 5 }), firsts = 0;
    const kinds = c.cal.map((d) => d.k); assert.equal(kinds.filter((k) => k === 'local').length, 4); assert.ok(kinds.indexOf('local') < 6 && kinds.at(-1) !== 'local');
    while (!c.closed) {
        const n = nextMatch(c); if (n?.kind === 'local') { firsts++; assert.ok(n.knockout && /^Copa de/.test(n.label), n.label); }
        c = step(c);
    }
    assert.ok(firsts > 0, 'jugó al menos una'); assert.deepEqual(c.local!.ko.map((d) => d.length), [2, 4, 2, 1]); assert.equal(c.local!.pairs.length, 0); assert.ok(c.closed.local);
    assert.deepEqual(c.cup.ko!.map((d) => d.length).slice(-3), [4, 2, 1]);
    for (const t of others(c).filter((q) => q.group === 'copa')) { assert.ok(t.champion && t.ids.includes(t.champion)); assert.equal(t.ko.flat().length, t.ids.length - 1); }
});
test('Ganar la copa de la división queda en la vitrina con su nombre', () => {
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', LEAGUES.rugby[0].clubs[0])!, id: ME, name: 'Los Teros' }, seed: 5 });
    while (!c.closed) { const n = nextMatch(c); c = n?.kind === 'local' ? advance(c, { result: { h: n.h, a: n.a, hs: n.h === ME ? 30 : 0, as: n.h === ME ? 0 : 30, ht: 0, at: 0, w: n.h === ME ? 0 : 1 }, ids: [], goals: {} }) : step(c); }
    assert.equal(c.closed.local, 'Campeón'); assert.equal(trophies(c).filter((t) => t.label === localName(c, c.div)).length, 1); assert.equal(c.party.filter((q) => q.title === localName(c, c.div)).length, 1);
});
test('Una temporada empezada antes de la copa de la división la suma en lo que queda, una sola vez', () => {
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', LEAGUES.rugby[0].clubs[0])!, id: ME, name: 'Los Teros' }, seed: 9 });
    delete c.local; c.cal = c.cal.filter((d) => d.k !== 'local'); for (let i = 0; i < 5; i++) c = step(c);
    const next = nextMatch(c), m = migrateCareer(c)!; assert.deepEqual(nextMatch(m), next); assert.deepEqual(m.cal.slice(0, m.day + 1), c.cal.slice(0, c.day + 1));
    assert.equal(m.cal.filter((d) => d.k === 'local').length, 4); assert.deepEqual(migrateCareer(m), m);
    c = m; while (!c.closed) c = step(c); assert.ok(c.closed.local);
});
