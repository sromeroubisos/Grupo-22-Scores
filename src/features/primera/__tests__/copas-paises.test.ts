/* Las copas de cada país y el Ranfurly Shield: están en el modo Copas y también adentro de la carrera. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById, LEAGUES } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { advance, autoLineup, commonWith, localName, ME, newCareer, nextMatch, nextSeason, shieldOf, simulateMine, type Career } from '../season/club.ts';
import { CLUB_CUPS, clubCups, cupFor } from '../season/clubcups.ts';
import { cupGame, newCup, playCup } from '../season/cups.ts';
import { SHIELD, SHIELD_FIRST, shieldRun } from '../season/escudo.ts';

const start = (league: string, k = 0, seed = 3) => { const id = leagueById('rugby', league)!.clubs[k]; return newCareer({ sport: 'rugby', gender: leagueById('rugby', league)!.gender, club: { ...findClub('rugby', id)! }, from: id, league, seed }); };
const step = (c: Career) => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const year = (c: Career) => { let n = 0; while (!c.closed && n++ < 90) c = step(c); assert.ok(c.closed); return c; };

test('las copas de un país se juegan enteras, y cada una es de clubes de ahí', () => {
    const ids = ['c-rey', 'c-prem-cup', 'c-italia', 'c-gales', 'c-escocia', 'c-portugal'];
    for (const id of ids) {
        const k = CLUB_CUPS.find((q) => q.id === id)!; assert.equal(k.zone, 'De un país'); assert.equal(new Set(k.teams).size, k.teams.length); assert.ok(k.teams.every((q) => findClub('rugby', q)), id); assert.equal(new Set(k.teams.map((q) => leagueById('rugby', LEAGUES.rugby.find((l) => l.clubs.includes(q))!.id)!.zone)).size, 1, id);
        let c = newCup({ mode: 'relampago', comp: id, sport: 'rugby', gender: 'm', me: findClub('rugby', k.teams[3])!, difficulty: 'normal', seconds: 180, seed: 5 }), n = 0;
        while (!c.champion && n++ < 40 && cupGame(c)) c = playCup(c, null as never);
        assert.ok(c.groups.length === k.groups); if (id === 'c-prem-cup') assert.equal(c.legs, 2);
    }
    assert.equal(CLUB_CUPS.find((q) => q.id === 'c-rey')!.teams.length, 20);
    assert.ok(clubCups('rugby', 'm').filter((q) => !q.zone).length < 3);
});
test('la carrera juega la copa de su país entre las fechas de la liga', () => {
    for (const [league, name, n] of [['es-dh', 'Copa del Rey', 2], ['es-elite', 'Copa del Rey', 2], ['prem', 'Copa de la Premiership', 1], ['it-serie-a-elite', 'Copa Italia', 1], ['wa-campeonato', 'Copa de Gales', 2], ['sc-premier', 'Copa de Escocia', 2], ['pt-primeira', 'Copa de Portugal', 2]] as const) {
        const c = start(league); assert.equal(localName(c, c.div), name); assert.equal(commonWith(c).length, n, league); assert.ok(c.cal.some((d) => d.k === 'local'));
        const e = year(c); assert.ok(e.closed!.rec!.copas.some((q) => q.t === name), league);
    }
    for (const league of ['es-dhb-norte', 'ie-1a', 'top14']) assert.equal(start(league).local, null, league);
    // Una partida empezada antes la suma cuando cambia de año.
    const old = start('es-dh'); delete old.real!.cups; old.local = null; old.cal = old.cal.filter((d) => d.k !== 'local'); assert.equal(localName(nextSeason(year(old)), 0), 'Copa del Rey');
});
test('el escudo cambia de manos solo si el dueño pierde de local', () => {
    const r = (h: string, a: string, hs: number, as: number) => ({ h, a, hs, as, ht: 0, at: 0 }), q = shieldRun('a', [r('b', 'a', 30, 0), r('a', 'c', 20, 20), r('a', 'b', 10, 12), r('a', 'c', 0, 9), r('b', 'c', 9, 3)]);
    assert.equal(q.now, 'b'); assert.deepEqual(q.games.map((g) => g.took), [false, true, false]);
});
test('en la carrera neocelandesa el escudo se hereda de un año al otro', () => {
    let c = start('nz-npc', 0); assert.equal(shieldOf(c)!.now, SHIELD_FIRST); assert.equal(shieldOf(start('nz-npc', leagueById('rugby', 'nz-npc')!.clubs.indexOf(SHIELD_FIRST)))!.now, ME); assert.equal(shieldOf(start('uy-primera')), null);
    let mine = 0; const seen = new Set<string>();
    for (let y = 0; y < 4; y++) { while (!c.closed) { const n = nextMatch(c), was = shieldOf(c)!.now; if (n?.kind === 'liga') assert.equal(n.label.includes(SHIELD), n.h === was); c = step(c); const now = shieldOf(c)!.now; seen.add(now); if (now === ME && was !== ME) { mine++; assert.ok(c.news.some((t) => t.startsWith('Te llevaste el Ranfurly'))); } } const end = shieldOf(c)!.now; assert.equal(!!c.closed!.cups?.includes(SHIELD), end === ME); c = nextSeason(c); assert.equal(c.shield, end); assert.equal(shieldOf(c)!.now, end); }
    assert.ok(seen.size > 2, `${[...seen]} ${mine}`);
});
test('la copa inventada de Europa femenina es solo para las ligas que la juegan', () => {
    assert.equal(cupFor('rugby', 'fen-premier-union', 1, true), 'Copa de Europa de Clubes');
    for (const l of LEAGUES.rugby) if (l.gender === 'f' && !l.up && !/^(fen|ffr|ef|af)-/.test(l.id)) assert.equal(cupFor('rugby', l.id, 1, true), null, l.id);
});
