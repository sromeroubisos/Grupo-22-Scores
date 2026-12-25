/* Lo que se encontró jugando muchas temporadas de cada modo con scripts/primera/temporadas.ts. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyDivisions, leagueById, type OwnDivision } from '../data/leagues.ts';
import { CLUBS, findClub } from '../data/model.ts';
import { advanceCup, callPool, callSquad, cupGame, cupTables, cupWin, finish, inPlaces, newCup, playCup, replaceCall, roadIn, roadPlan, nations, type Cup } from '../season/cups.ts';
import { advance, ME, moves, newCareer, nextMatch, nextSeason, others, simulateMine, type Career } from '../season/club.ts';
import { LEAGUE_MAX, newLeague, problem, skipToMine } from '../season/custom.ts';

const step = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const year = (c: Career): Career => { for (let n = 0; n < 200 && !c.closed; n++) c = step(c); assert.ok(c.closed); return c; };
/** Clubes que no juegan en esa pirámide. */
const spare = (n: number, from = 0) => CLUBS.rugby.filter((q) => q.group === 'club' && q.gender === 'm' && q.id.startsWith('uy-')).slice(from, from + n).map((q) => q.id);
const own = (id: string, up: string, clubs: string[], swap = 1): OwnDivision => ({ id: `mia-${id}`, name: `Propia ${id}`, zone: leagueById('rugby', up)!.zone, gender: 'm', up, swap, down: null, clubs });

test('con dos divisiones colgadas de la misma, bajan los que dice la tabla y ninguno más', () => {
    try {
        // Top 14 con Primera A (suben 2) y una propia (suben 3): de cada una sube solo el campeón.
        applyDivisions('rugby', [own('1', 'ar-urba-top14', spare(8), 3)]);
        let told = 0;
        for (let seed = 1; seed < 7; seed++) {
            const l = leagueById('rugby', 'ar-urba-top14')!, id = l.clubs.at(-1)!, c = year(newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league: l.id, short: true, seed })), n = nextSeason(c);
            assert.equal(moves(c).down, 2); if (c.closed!.move === 1) told++; assert.equal(!n.divs[0].includes(ME), c.closed!.move === 1, `semilla ${seed}: puesto ${c.closed!.pos}`); assert.equal(n.divs[0].length, 14);
        }
        assert.ok(told > 0);
        // Y desde abajo, en la tabla de la otra división.
        const c = year(newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', 'ar-urba-primera-a') ?? findClub('rugby', leagueById('rugby', 'ar-urba-primera-a')!.clubs[3])!, from: leagueById('rugby', 'ar-urba-primera-a')!.clubs[3], league: 'ar-urba-primera-a', short: true, seed: 3 })), top = others(c).find((t) => t.id === 'ar-urba-top14')!, n = nextSeason(c);
        for (const r of top.rows.slice(-top.down)) assert.ok(!n.divs[0].includes(r.id), r.id);
    } finally { applyDivisions('rugby', []); }
});
test('dos divisiones de cuatro clubes: el campeón propio sube, y si nadie sube tampoco baja nadie', () => {
    try {
        applyDivisions('rugby', [own('1', 'uy-primera', CLUBS.rugby.filter((q) => q.id.startsWith('pe-')).slice(0, 4).map((q) => q.id)), own('2', 'uy-primera', CLUBS.rugby.filter((q) => q.id.startsWith('ec-')).slice(0, 4).map((q) => q.id))]);
        const l = leagueById('rugby', 'uy-primera')!, open = (id: string, league: string, seed: number) => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed });
        const up = year(open(l.clubs[0], l.id, 2)); assert.equal(moves(up).down, 0); assert.equal(nextSeason(up).divs[0].length, l.clubs.length);
        let won = 0; for (let seed = 1; seed < 30 && !won; seed++) { const c = year(open(leagueById('rugby', 'mia-1')!.clubs[0], 'mia-1', seed)); if (c.closed!.move !== -1) continue; won++; assert.ok(nextSeason(c).divs[0].includes(ME)); }
        assert.ok(won);
    } finally { applyDivisions('rugby', []); }
});
test('ganar el grupo en una clasificación de varios grupos no es salir campeón', () => {
    const run = (id: string) => { const me = nations('rugby', 'm').find((q) => q.id === id)!; let c = newCup({ mode: 'camino', sport: 'rugby', gender: 'm', me, difficulty: 'normal', seconds: 240, seed: 5 }); while (cupGame(c)) { const g = cupGame(c)!, home = g.h === c.me; c = playCup(c, { h: g.h, a: g.a, hs: home ? 50 : 3, as: home ? 3 : 50, ht: home ? 7 : 0, at: home ? 0 : 7, ...(g.knockout ? { w: home ? 0 : 1 } : {}) }); } return c; };
    // La de Europa reparte cuatro lugares en dos grupos y no tiene final.
    const c = run('nat-esp'); assert.equal(c.title, 'Rugby Europe Championship'); assert.equal(c.groups.length, 2); assert.equal(c.advance, 0); assert.equal(cupTables(c).find((t) => t.some((r) => r.id === c.me))![0].id, c.me);
    assert.ok(roadIn(c)); assert.equal(c.champion, c.me); assert.equal(cupWin(c), null); assert.equal(finish(c), '1.º en el grupo'); assert.equal(advanceCup(c).history[0].finish, '1.º en el grupo');
    // Con final, o con una sola tabla, sí.
    const a = run('nat-zim'); assert.equal(finish(a), 'Campeón'); assert.ok(cupWin(a)); const u = run('nat-uru'); assert.equal(u.groups.length, 1); assert.equal(finish(u), 'Campeón'); assert.ok(cupWin(u));
});
test('el clasificatorio final marca en la tabla todos los lugares que quedan, y no solo el primero', () => {
    let seen = 0;
    for (let seed = 1; seed < 9; seed++) for (const id of ['nat-hkg', 'nat-tga', 'nat-usa']) {
        if (seen > 2) break;
        let c = newCup({ mode: 'camino', sport: 'rugby', gender: 'm', me: nations('rugby', 'm').find((q) => q.id === id)!, difficulty: 'normal', seconds: 240, seed });
        for (let n = 0; n < 24; n++) {
            while (cupGame(c)) c = playCup(c);
            const left = c.road?.stage === 'final' ? 24 - c.road.slots.length : 0;
            if (left > 1) { seen++; const rows = cupTables(c)[0].map((r) => r.id); assert.deepEqual([...inPlaces(c).keys()], rows.slice(0, left)); assert.match(roadPlan(c)!.steps.at(-1)!.text, new RegExp(`las ${left} mejores`)); assert.equal(roadIn(c), rows.indexOf(c.me) < left); }
            c = advanceCup(c);
        }
    }
    assert.ok(seen >= 3);
});
test('selección: el titular lesionado recupera su lugar cuando vuelve, y el que entró por él no se lo queda', () => {
    const me = nations('rugby', 'm').find((q) => q.id === 'nat-arg')!, open = () => newCup({ mode: 'torneo', sport: 'rugby', gender: 'm', me, comp: 'r-championship', difficulty: 'normal', seconds: 240, seed: 3 });
    const play = (c: Cup, injured: string[] = []) => { const g = cupGame(c)!; return playCup(c, { h: g.h, a: g.a, hs: 20, as: 10, ht: 2, at: 1 }, { injured, bans: {} }); }, at = (c: Cup, id: string) => callSquad(c).findIndex((p) => p.id === id);
    let c = open(); const star = callSquad(c)[9].id; c = play(c, [star]); const sub = callSquad(c)[9].id; assert.notEqual(sub, star);
    for (let n = c.call!.out[star].n; n > 0; n--) { assert.equal(at(c, sub), 9); assert.ok(at(c, star) > 22); c = play(c); }
    assert.equal(at(c, star), 9); assert.ok(at(c, sub) > 14);
    // Con dos lesionados, reemplazar a uno no le saca el lugar al otro.
    c = open(); const wing = callSquad(c)[13].id; c = play(c, [star, wing]); const into = callPool(c).find((p) => !callSquad(c).some((q) => q.id === p.id))!.id; c = replaceCall(c, wing, into);
    assert.equal(callSquad(c).length, 30); assert.ok(at(c, into) > 14); assert.equal(at(c, wing), -1); for (let n = c.call!.out[star].n; n > 0 && cupGame(c); n--) c = play(c); if (!callSquad(c).find((p) => p.id === star)!.inj) assert.equal(at(c, star), 9);
});
test('liga propia: simular todo llega hasta el campeón, también en las más largas', () => {
    const teams = CLUBS.rugby.filter((q) => q.group === 'club' && q.gender === 'm').slice(0, LEAGUE_MAX).map((q) => q.id), o = { name: 'Larga', teams, legs: 2 as const, playoff: 4 as const };
    assert.equal(problem(o), null);
    const l = skipToMine(newLeague({ ...o, id: 'larga', sport: 'rugby', gender: 'm', humans: [], difficulty: 'normal', seconds: 240 }, 3), []);
    assert.equal(l.results.length, 992); assert.ok(l.champion);
});
