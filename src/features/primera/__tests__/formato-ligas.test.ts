import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { applyDivisions, crosses, editOf, leagueById, LEAGUES, stepOf, type Fmt, type OwnDivision } from '../data/leagues.ts';
import { FORMATOS } from '../data/formatos.ts';
import type { Gender, Sport } from '../data/model.ts';
import { bracketOf } from '../season/bracket.ts';
import { winnerOf } from '../season/league.ts';
import { advance as go, conferences, editTour, finalOrder, leagueOf, ME, mixName, mixOf, moves, newCareer, nextMatch, nextSeason, others, rounds, shapeOfTour, simulateMine, standings, titleBracket, titleCut, whoEnters, type Career } from '../season/club.ts';
import { drawConf } from '../season/real.ts';
import { armarBase, leerBase } from '../data/base.ts';
import { sound } from '../season/backup.ts';
import { leagueZone } from '../season/zones.ts';

const UNO = 'ar-centro-desarrollo-1', DOS = 'ar-centro-desarrollo-2', NUEVE = 'ar-centro-super9b', /** A donde se sube desde el Desarrollo. */ OCHO = 'ar-centro-super8c', DIEZ = 'ar-centro-top10', ROSARIO = LEAGUES.rugby.find((l) => !l.up && l.gender === 'm' && l.zone !== 'Córdoba' && l.id.startsWith('ar-') && !l.id.startsWith('ar-noa') && l.clubs.length >= 8)!.id;
const edit = (sport: Sport, id: string, fmt: Fmt): OwnDivision => ({ ...editOf(leagueById(sport, id)!), fmt }), put = (sport: Sport, ...l: [string, Fmt][]) => applyDivisions(sport, l.map(([id, f]) => edit(sport, id, f)));
const start = (league: string, i = 0, seed = 5, sport: Sport = 'rugby') => { const l = leagueById(sport, league)!, id = l.clubs[i]; return newCareer({ sport, gender: l.gender as Gender, club: { id: 'x', name: 'Mi club', short: 'MIC', kit: { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' }, level: 40, gender: l.gender, group: 'propio' }, from: id, league, seed }); };
const step = (c: Career): Career => { if (!nextMatch(c)) return go(c, null); const q = simulateMine(c); return go({ ...c, rng: q.rng }, q.played); };
const year = (c: Career, see?: (c: Career) => void) => { let n = 0; while (!c.closed && n++ < 90) { c = step(c); see?.(c); } assert.ok(c.closed); return c; };
const whole = (c: Career) => { assert.ok(sound(JSON.parse(JSON.stringify(c)))); const all = c.divs.flat(); assert.equal(new Set(all).size, all.length); assert.ok(all.includes(ME)); };
const tier = (c: Career, id: string) => c.real!.tiers.findIndex((t) => t.id === id);
afterEach(() => { applyDivisions('rugby', []); applyDivisions('hockey', []); });

/** Los cruces que ya trae el catálogo, contados de los dos lados. */
const DE_FABRICA = Object.values(FORMATOS).filter((q) => q.cruce).length * 2;
test('sin cambiar nada, solo tienen formato propio las ligas que lo tienen de verdad', () => {
    for (const sport of ['rugby', 'hockey'] as const) { assert.equal(crosses(sport).size, sport === 'rugby' ? DE_FABRICA : 0); assert.ok(LEAGUES[sport].every((l) => !l.fmt || FORMATOS[l.id])); }
    assert.equal(start(UNO).real!.fmt, undefined);
});
test('una división de abajo puede tener conferencias y playoffs, y asciende el que los gana', () => {
    const ids = leagueById('rugby', NUEVE)!.clubs; put('rugby', [NUEVE, { laps: 2, cut: 4, conf: drawConf('rugby', ids, 2, 1) }]);
    let down = 0, up = 0;
    for (let seed = 1; seed <= 6; seed++) {
        const c = start(NUEVE, 0, seed), q = conferences(c)!; assert.equal(q.of.length, 2); assert.ok(q.of.flat().includes(ME)); assert.equal(titleCut(c), 4); assert.ok(rounds(c).length < (ids.length - 1) * 2 + 4);
        const e = year(c), champ = winnerOf(e.cup.ko!.at(-1)![0]), n = nextSeason(e); whole(n);
        assert.equal(finalOrder(e)[0], champ); // Para subir falta el play-out contra el último de arriba.
        const po = e.asc!.ko[0][0]; assert.equal(po.a, champ); assert.equal(n.divs[tier(n, DIEZ)].includes(champ), winnerOf(po) === champ, 'el campeón no subió'); assert.equal(e.closed!.move < 0, n.divs[tier(n, DIEZ)].includes(ME)); assert.equal(n.divs[tier(n, DIEZ)].length, c.divs[tier(c, DIEZ)].length);
        if (champ === ME) up++; else down++;
    }
    assert.ok(up + down === 6);
    // Visto desde arriba, la de abajo juega el mismo formato.
    const c = start(DIEZ, 2), t = others(year(c), true).find((q) => q.id === NUEVE)!; assert.equal(t.cut, 4); assert.equal(t.conf!.of.length, 2); assert.equal(t.ko.length, 2); assert.equal(winnerOf(t.ko[1][0]), t.champion);
});
test('dos divisiones del mismo nivel cruzan los playoffs y suben los que mejor terminan', () => {
    put('rugby', [UNO, { cruce: { with: DOS, n: 2 } }]); assert.deepEqual(crosses('rugby').get(DOS), { with: UNO, n: 2 }); assert.equal(stepOf('rugby', UNO), stepOf('rugby', DOS));
    for (const [mine, mate] of [[UNO, DOS], [DOS, UNO]]) for (let seed = 1; seed <= 4; seed++) {
        const c = start(mine, 0, seed); assert.equal(titleCut(c), 4); assert.equal(mixOf(c)!.id, mate); assert.equal(mixName(c), leagueById('rugby', mate)!.name); assert.match(whoEnters(c), /^Entran 2 de .+ y 2 de /);
        assert.equal(titleBracket(c)!.stages.length, 2);
        let on = 0; const e = year(c, (q) => { const b = titleBracket(q)!; if (b.on && q.cup.ko?.length === 1) on++; }); assert.ok(on);
        const first = e.cup.ko![0], own = new Set(c.divs[c.div]); assert.equal(first.length, 2);
        // En la primera ronda siempre se cruzan uno de cada una.
        for (const r of first) assert.notEqual(own.has(r.h), own.has(r.a));
        const other = others(e, true).find((t) => t.id === mate)!; assert.deepEqual(other.ko, e.cup.ko); assert.equal(other.champion, winnerOf(e.cup.ko![1][0])); assert.deepEqual(other.seeds, e.cup.seeds);
        const seeds = e.cup.seeds!; assert.deepEqual([...seeds].sort(), [...standings(e).slice(0, 2), ...other.rows.slice(0, 2)].map((r) => r.id).sort());
        assert.deepEqual(bracketOf(seeds, e.cup.ko!)[1].games[0].r, e.cup.ko![1][0]);
        const n = nextSeason(e), top = n.divs[tier(n, OCHO)], was = c.divs[tier(c, OCHO)], came = top.filter((id) => !was.includes(id) && (own.has(id) || c.divs[tier(c, mate)].includes(id))); whole(n);
        assert.ok(came.includes(other.champion!), 'el campeón del cruce no subió'); assert.equal(e.closed!.move < 0, came.includes(ME)); assert.equal(n.divs.flat().length, c.divs.flat().length); assert.ok(titleCut(n) === 4 || n.div !== c.div);
        assert.ok(n.divs.every((d) => d.length >= 4));
    }
});
test('el cruce se juega igual cuando el club está en otra división', () => {
    put('rugby', [UNO, { cruce: { with: DOS, n: 2 } }]); let c = start(OCHO, 2, 3);
    for (let y = 0; y < 3; y++) {
        const e = year(c, (q) => { const [a, b] = [UNO, DOS].map((id) => others(q).find((t) => t.id === id)); if (a && b) { assert.deepEqual(a.ko, b.ko); if (!q.closed) assert.equal(a.champion, null); } });
        const l = others(e, true), a = l.find((t) => t.id === UNO), b = l.find((t) => t.id === DOS);
        if (a && b) { assert.equal(a.ko.length, 2); assert.deepEqual(a.ko, b.ko); assert.equal(a.champion, b.champion); assert.ok(nextSeason(e).divs[tier(e, OCHO)].includes(a.champion!)); }
        c = nextSeason(e); whole(c); assert.ok(c.divs.every((d) => d.length >= 4), c.divs.map((d) => d.length).join());
    }
});
test('dos ligas de arriba, de zonas distintas, comparten los playoffs y el campeón es uno solo', () => {
    put('rugby', [DIEZ, { cruce: { with: ROSARIO, n: 4 } }]); const c = start(DIEZ, 0, 9); assert.equal(titleCut(c), 8); assert.ok(mixOf(c)!.far);
    // La de afuera queda como estaba: cambiar el catálogo a mitad de año no rompe nada.
    let x = c; for (let i = 0; i < 5; i++) x = step(x); applyDivisions('rugby', []); assert.equal(titleCut(x), 8);
    const e = year(x), l = others(e, true).filter((t) => t.id === ROSARIO); assert.equal(l.length, 1); assert.equal(e.cup.ko!.length, 3); assert.equal(l[0].champion, winnerOf(e.cup.ko![2][0])); assert.equal(e.cup.ko![0].flatMap((r) => [r.h, r.a]).filter((id) => l[0].ids.includes(id)).length, 4);
    let n = e; for (let y = 0; y < 2; y++) { n = nextSeason(n); whole(n); assert.equal(titleCut(n), n.div === c.div ? 8 : titleCut(n)); n = year(n); }
});
test('en una carrera empezada se elige con quién cruzar, y se saca', () => {
    let c = start(UNO, 1, 4); const q = shapeOfTour(c); assert.equal(q.cruce, null); assert.equal(q.cut, 0);
    c = editTour(c, { league: UNO, fmt: { laps: 1, cut: 0, cruce: { with: DOS, n: 3 } }, add: [], out: [] }); assert.equal(titleCut(c), 6); assert.deepEqual(shapeOfTour(c).cruce, { with: DOS, n: 3 }); assert.equal(c.cal.filter((d) => d.k === 'copa').length, 3); whole(c);
    const e = year(c); assert.equal(e.cup.ko!.length, 3); whole(nextSeason(e));
    const s = editTour(c, { league: UNO, fmt: { laps: 1, cut: 2, cruce: null }, add: [], out: [] }); assert.equal(titleCut(s), 2); assert.equal(mixOf(s), null); assert.equal(moves(s).up, 1); whole(nextSeason(year(s)));
});
test('también en hockey, con conferencias y con playoffs cruzados', () => {
    const l = LEAGUES.hockey.filter((q) => !q.up && q.gender === 'f' && q.clubs.length >= 8), [a, b] = l; put('hockey', [a.id, { laps: 1, conf: drawConf('hockey', a.clubs, 2, 2), cruce: { with: b.id, n: 2 } }]);
    const c = start(a.id, 0, 2, 'hockey'); assert.equal(titleCut(c), 4); assert.equal(conferences(c)!.of.length, 2); const e = year(c); assert.equal(e.cup.ko!.length, 2); whole(nextSeason(e));
});
test('un cruce con una liga que no está, de otra rama o que ya se cruza no cuenta', () => {
    put('rugby', [UNO, { cruce: { with: 'no-existe', n: 2 } }]); assert.equal(crosses('rugby').size, DE_FABRICA); assert.equal(titleCut(start(UNO)), 0);
    put('rugby', [UNO, { cruce: { with: DOS, n: 2 } }], [NUEVE, { cruce: { with: DOS, n: 1 } }]); assert.equal(crosses('rugby').size, DE_FABRICA + 2);
});
test('la tabla marca quién entra al playoff por el ascenso o a los cruzados', () => {
    const z = (o: object, i: number) => leagueZone({ sport: 'rugby', league: 'x', n: 8, cut: 2, up: 0, down: 1, ...o }, i);
    assert.equal(z({ up: 1 }, 0)!.label, 'Playoff por el ascenso'); assert.equal(z({ up: 1 }, 2), null); assert.equal(z({ mix: true }, 1)!.label, 'Playoffs cruzados'); assert.equal(z({}, 7)!.kind, 'baja'); assert.equal(leagueOf(start(UNO)).length > 3, true);
});
test('el formato viaja en una base de la Comunidad, y uno roto no entra', () => {
    const ids = leagueById('rugby', NUEVE)!.clubs, fmt: Fmt = { laps: 1, cut: 4, conf: drawConf('rugby', ids, 2, 1), cruce: { with: DIEZ, n: 2 } }, d = edit('rugby', NUEVE, fmt), out = (q: OwnDivision) => leerBase(armarBase('rugby', 'Mi liga', { edits: [], teams: [], divisions: [q] })), r = out(d);
    assert.ok(r.ok); assert.deepEqual(r.base.divisions[0].fmt, fmt);
    for (const bad of [{ laps: 3 }, { cut: 5 }, { conf: { names: ['A'], of: [ids], cross: 1 } }, { conf: { names: ['A', 'B'], of: [ids, ids], cross: 1 } }, { cruce: { with: DIEZ, n: 9 } }]) assert.equal(out({ ...d, fmt: bad as unknown as Fmt }).ok, false, JSON.stringify(bad));
    const gone = out({ ...d, fmt: { cruce: { with: 'no-existe', n: 2 } } }); assert.ok(gone.ok && !gone.base.divisions[0].fmt);
});
