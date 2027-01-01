/* La Libertadores y la Sudamericana: los lugares de cada país, cómo cambian y cómo se entra. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { advance, canPath, setPath, copaFor, cuposOf, extraName, levelOf, ME, newCareer, nextMatch, nextSeason, simulateMine, trophies, type Career } from '../season/club.ts';
import { cupFor } from '../season/clubcups.ts';
import { field, landOf, LANDS, openCupos, placeFor, rollYear, topOf } from '../season/cupos.ts';
import { advanceCup, copasEnd, cupGame, cupLevel, landIn, newCup, nextCup, playCup, type Cup } from '../season/cups.ts';
import { leagueZone } from '../season/zones.ts';
import { noaZones } from '../season/noa.ts';

const BA = leagueById('rugby', 'ar-urba-top14')!.clubs[2];
const sum = (q: Record<string, number>) => LANDS.reduce((v, l) => v + q[l], 0);
const cup = (comp: string, id: string, seed = 4, own = false) => newCup({ mode: 'relampago', comp, sport: 'rugby', gender: 'm', me: own ? { ...findClub('rugby', id)!, id: 'propio-1', group: 'propio' } : findClub('rugby', id)!, difficulty: 'normal', seconds: 240, seed });
/** Juega el año; con `win`, ganando o perdiendo todo lo propio. */
const end = (c: Cup, win?: boolean) => { for (let n = 0; cupGame(c) && n < 40; n++) { const g = cupGame(c)!, h = (g.h === c.me) === win; c = playCup(c, win === undefined ? undefined : { h: g.h, a: g.a, hs: h ? 30 : 3, as: h ? 3 : 30, ht: h ? 4 : 0, at: h ? 0 : 4, ...(g.knockout ? { w: h ? 0 as const : 1 as const } : {}) }); } assert.ok(c.champion); return c; };
const start = (league: string, seed = 5) => { const l = leagueById('rugby', league)!, id = l.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed }); };
function season(c: Career, win: (kind: string, name: string) => boolean): Career {
    for (let n = 0; !c.closed && n < 200; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const { played, rng } = simulateMine(c), h = (m.h === ME) === win(m.kind, extraName(c));
        played.result = { h: m.h, a: m.a, hs: h ? 40 : 3, as: h ? 3 : 40, ht: h ? 5 : 0, at: h ? 0 : 5, ...(m.knockout ? { w: h ? 0 as const : 1 as const } : {}) }; c = advance({ ...c, rng }, played);
    }
    assert.ok(c.closed); return c;
}

test('el primer año es el de la placa: 32 y 32, con seis lugares para cada región argentina', () => {
    const q = openCupos(), lib = field(q, 'lib'), sud = field(q, 'sud');
    assert.equal(sum(q.now.lib), 32); assert.equal(sum(q.now.sud), 32); assert.equal(new Set([...lib, ...sud]).size, 64);
    for (const [ids, now] of [[lib, q.now.lib], [sud, q.now.sud]] as const) for (const l of LANDS) assert.equal(ids.filter((id) => landOf(id) === l).length, now[l], l);
    const ba = new Set(leagueById('rugby', 'ar-urba-top14')!.clubs); assert.equal(lib.filter((id) => ba.has(id)).length, 6); assert.equal(sud.filter((id) => ba.has(id)).length, 6);
    const mean = (l: string[]) => l.reduce((v, id) => v + findClub('rugby', id)!.level, 0) / l.length;
    assert.ok(mean(lib.filter((id) => landOf(id) === 'ARG')) - mean(lib.filter((id) => landOf(id) !== 'ARG')) > 12);
});
test('en veinticinco años los lugares cambian, siempre suman 32 y nadie pasa el tope', () => {
    for (let s = 0; s < 6; s++) {
        let q = openCupos();
        for (let y = 1; y <= 25; y++) {
            q = rollYear(q, y, `t${s}`, '', { won: 0, lost: 0 }); assert.equal(sum(q.now.lib), 32); assert.equal(sum(q.now.sud), 32); assert.ok(q.news.length > 0);
            for (const l of LANDS) for (const k of ['lib', 'sud'] as const) { assert.ok(q.now[k][l] >= 0 && q.now[k][l] <= topOf(l), `${l} ${q.now[k][l]}`); assert.ok(Math.abs(q.now[k][l] - q.was![k][l]) <= 1); }
            assert.equal(new Set([...field(q, 'lib', 'z'), ...field(q, 'sud', 'z')]).size, 64);
        }
        assert.notDeepEqual(q.now, openCupos().now); assert.deepEqual(JSON.parse(JSON.stringify(q)), q); assert.deepEqual(rollYear(q, 26, 'a', 'PER', { won: 3, lost: 0 }), rollYear(q, 26, 'a', 'PER', { won: 3, lost: 0 }));
    }
});
test('ganar partidos en la carrera le da lugares a tu país', () => {
    const total = (won: number) => { let v = 0; for (let s = 0; s < 24; s++) { let q = openCupos(); for (let y = 1; y <= 6; y++) q = rollYear(q, y, `m${s}`, 'PAR', { won, lost: 0 }); v += q.now.lib.PAR + q.now.sud.PAR; } return v; };
    assert.ok(total(3) > total(0) + 24, `${total(3)} ${total(0)}`);
});
test('en cada grupo hay dos argentinos como mucho, y el club propio entra en lugar de uno de su país', () => {
    for (let s = 1; s < 8; s++) {
        const c = cup('c-libertadores', BA, s); assert.equal(c.groups.length, 8); assert.ok(c.groups.every((g) => g.length === 4 && g.filter((id) => landIn(c, id) === 'ARG').length <= 2 && g.filter((id) => landIn(c, id) === 'CHI').length <= 1));
    }
    for (const [id, own, land] of [[BA, true, 'ARG'], [leagueById('rugby', 'uy-primera')!.clubs[11], false, 'URU'], ['pe-lima', false, null]] as const) {
        const c = cup('c-libertadores', id, 3, own), ids = c.groups.flat(); assert.equal(ids.length, 32); assert.ok(ids.includes(c.me)); if (land) assert.equal(ids.filter((q) => landIn(c, q) === land).length, openCupos().now.lib[land]);
        end(c);
    }
});
test('año tras año: el que pasa el grupo sigue, el que no baja, y los finalistas suben', () => {
    const id = 'uy-primera', me = leagueById('rugby', id)!.clubs[0], lost = end(cup('c-libertadores', me), false); assert.equal(copasEnd(lost)!.side, 'sud');
    const down = advanceCup(lost); assert.equal(down.title, 'Sudamericana'); assert.equal(down.year, 2028); assert.equal(down.id, lost.id); assert.ok(down.groups.flat().includes(me)); assert.deepEqual(down.cupos, copasEnd(lost)!.cupos);
    const won = end(down, true); assert.equal(copasEnd(won)!.side, 'lib'); assert.match(nextCup(won)!.label, /Libertadores 2029/);
    let c = advanceCup(won); assert.equal(c.title, 'Libertadores'); assert.ok(cupLevel(c, me) > findClub('rugby', me)!.level - 1); assert.equal(c.history.length, 2);
    for (let y = 0; y < 8; y++) { c = end(c); assert.deepEqual(JSON.parse(JSON.stringify(c)), c); c = advanceCup(c); assert.equal(new Set(c.groups.flat()).size, 32); assert.ok(c.groups.flat().includes(me)); }
    assert.equal(c.cupos!.champs.length, 10);
    // Un peruano que gana la Sudamericana le abre a su país la puerta de la Libertadores.
    const lima = end(cup('c-sudamericana', 'pe-lima'), true); assert.equal(copasEnd(lima)!.cupos.now.lib.PER, 1); assert.equal(copasEnd(lima)!.side, 'lib');
});
test('en la carrera, el puesto da un lugar según los cupos', () => {
    const q = openCupos(), at = (l: string, p: number, won = false) => placeFor(q, l, p, won);
    assert.equal(at('ar-urba-top14', 6), 'Libertadores'); assert.equal(at('ar-urba-top14', 7), 'Sudamericana'); assert.equal(at('ar-urba-top14', 12), 'Sudamericana'); assert.equal(at('ar-urba-top14', 13), null);
    assert.equal(at('cl-top10', 7), 'Libertadores'); assert.equal(at('cl-top10', 8), 'Sudamericana'); assert.equal(at('pe-liga', 1), 'Sudamericana'); assert.equal(at('pe-liga', 2), null); assert.equal(at('pe-liga', 4, true), 'Sudamericana'); assert.equal(at('top14', 1), null);
    assert.equal(cupFor('rugby', 'uy-primera', 2, false), null); assert.equal(leagueZone({ sport: 'rugby', league: 'uy-primera', n: 12, cut: 4, up: 0, down: 0, cupos: q }, 7)!.label, 'Sudamericana');
});
test('el campeón de Córdoba juega el Interior y también la Libertadores, aunque pierda el primero', () => {
    const c = nextSeason(season(start('ar-centro-top10'), () => true)); assert.equal(c.champs!.name, 'Torneo del Interior A'); assert.equal(c.champs!.then, 'Libertadores');
    const a = season(c, (k, name) => k !== 'campeones' || name === 'Libertadores');
    assert.equal(a.closed!.extra, 'Libertadores'); assert.equal(a.closed!.champs, 'Campeón'); assert.ok(trophies(a).some((t) => t.label === 'Libertadores')); assert.deepEqual(a.real!.copas, { won: 7, lost: 0 });
    const n = nextSeason(a); assert.equal(n.real!.copas, undefined); assert.equal(sum(cuposOf(n)!.now.lib), 32); assert.notDeepEqual(cuposOf(n)!.perf, cuposOf(c)!.perf);
    const back = unpackCareer(packCareer(n)); assert.ok(back && typeof back === 'object');
    for (const l of ['top14', 'es-dh']) assert.equal(cuposOf(start(l)), undefined);
    // Una partida de antes no tiene los cupos guardados: arranca con los del primer año.
    const old = JSON.parse(JSON.stringify(c)) as Career; delete old.real!.cupos; assert.deepEqual(cuposOf(old)!.now, openCupos().now); season(old, () => true);
});
test('los rivales de afuera se sienten más flojos en las primeras rondas', () => {
    const c = nextSeason(season(start('uy-primera'), () => true)); assert.equal(c.champs!.name, 'Libertadores'); assert.equal(new Set(c.champs!.rivals).size, 7); assert.ok(c.champs!.rivals.every((id) => landOf(id) !== 'URU'));
    assert.ok(c.champs!.rivals.every((id) => Number.isFinite(levelOf(c, id))));
});
test('se elige qué copas jugar: las del país, las de América o las dos', () => {
    const win = () => true, run = (path?: 'pais' | 'america') => nextSeason(season(setPath(start('ar-centro-top10'), path), win));
    const both = run(), home = run('pais'), away = run('america');
    assert.equal(both.champs!.name, 'Torneo del Interior A'); assert.equal(both.champs!.then, 'Libertadores');
    assert.equal(home.champs!.name, 'Torneo del Interior A'); assert.equal(home.champs!.then, undefined);
    assert.equal(away.champs!.name, 'Libertadores'); assert.equal(away.champs!.then, undefined);
    // Con las del país, el año termina en el Nacional; con las de América, en la Libertadores.
    const h = season(home, win); assert.equal(h.closed!.extra, 'Nacional de Clubes'); assert.deepEqual(h.closed!.cups, ['Torneo del Interior A']); assert.equal(h.real!.copas, undefined);
    const a = season(away, win); assert.equal(a.closed!.extra, 'Libertadores'); assert.equal(a.closed!.champs, 'Campeón');
    // Las plazas del mundo se mueven igual, aunque no las juegues.
    assert.notDeepEqual(cuposOf(nextSeason(h))!.perf, cuposOf(home)!.perf);
});
test('cambiar de copas vale desde el año que viene, y no toca lo que se está jugando', () => {
    const win = () => true, c = nextSeason(season(start('ar-centro-top10'), win)), q = setPath(c, 'pais'); assert.deepEqual(q.champs, c.champs); assert.deepEqual(q.cal, c.cal); assert.equal(copaFor(q, 1, true), null);
    const end = season(q, win); assert.deepEqual([...end.closed!.cups!, end.closed!.extra], ['Torneo del Interior A', 'Nacional de Clubes', 'Libertadores']);
    const n = nextSeason(end); assert.equal(n.champs!.name, 'Torneo del Interior A'); assert.equal(n.champs!.then, undefined); assert.equal(n.real!.on, 'pais');
    const back = nextSeason(season(setPath(n), win)); assert.equal(back.real!.on, undefined); assert.equal(back.champs!.then, 'Libertadores'); assert.deepEqual(JSON.parse(JSON.stringify(n)), n);
    assert.equal(canPath(start('uy-primera')), true); assert.equal(setPath(start('uy-primera'), 'pais').real!.path, undefined); assert.equal(canPath(start('super-rugby')), false);
});
test('la tabla muestra solo las copas que se eligieron', () => {
    const q = openCupos(), z = (path?: 'pais' | 'america') => leagueZone({ sport: 'rugby', league: 'ar-centro-top10', n: 10, cut: 4, up: 0, down: 1, cupos: q, path }, 0)!.label;
    assert.equal(z(), 'Playoffs: semifinal · Torneo del Interior A · Campeón: Libertadores · Finalista y 3.º: Sudamericana'); assert.equal(z('pais'), 'Playoffs: semifinal · Torneo del Interior A'); assert.equal(z('america'), 'Playoffs: semifinal · Campeón: Libertadores · Finalista y 3.º: Sudamericana');
    const n = (path?: 'pais' | 'america') => noaZones({ q: 6, b: 2 }, 0, 10, q, path).map((y) => y?.label ?? '');
    assert.ok(n('pais').every((y) => !/Libertadores|Sudamericana/.test(y))); assert.ok(n('america').every((y) => !/Interior/.test(y))); assert.equal(n('america')[0], 'Semifinal · Campeón: Libertadores · Finalista: Sudamericana'); assert.equal(n('america')[9], 'Reclasificación');
});
