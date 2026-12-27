/* Lo que se arma a medida: el tipo de tabla con conferencias, la forma del cuadro y las copas entre ligas. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, leerBase } from '../data/base.ts';
import { applyDivisions, editOf, leagueById, LEAGUES, type Fmt, type OwnDivision, type SharedCup } from '../data/leagues.ts';
import type { Gender, Sport } from '../data/model.ts';
import { blankBracket, koForms, koSeeds, sortConf } from '../season/around.ts';
import { sound } from '../season/backup.ts';
import { bracketOf } from '../season/bracket.ts';
import { advance as go, editTour, finalOrder, IN_GROUPS, interName, ME, newCareer, nextMatch, nextSeason, others, shapeOfTour, sharedNext, simulateMine, standings, titleBracket, type Career } from '../season/club.ts';
import { comunDays, comunGames, fitForm, groupDays, groupTables, openComun, stepComun } from '../season/comun.ts';
import { quick, winnerOf } from '../season/league.ts';
import { drawConf } from '../season/real.ts';
import { createRng } from '../../career/engine/random.ts';

const NUEVE = 'ar-centro-super9b', DIEZ = 'ar-centro-top10', UNO = 'ar-centro-desarrollo-1', AFUERA = LEAGUES.rugby.filter((l) => !l.up && l.gender === 'm' && !l.id.startsWith('ar-') && l.clubs.length >= 8).slice(0, 3).map((l) => l.id);
const put = (sport: Sport, ...l: [string, Partial<OwnDivision>][]) => applyDivisions(sport, l.map(([id, p]) => ({ ...editOf(leagueById(sport, id)!), ...p })));
const start = (league: string, i = 0, seed = 5, sport: Sport = 'rugby') => { const l = leagueById(sport, league)!; return newCareer({ sport, gender: l.gender as Gender, club: { id: 'x', name: 'Mi club', short: 'MIC', kit: { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' }, level: 40, gender: l.gender, group: 'propio' }, from: l.clubs[i], league, seed }); };
const step = (c: Career): Career => { if (!nextMatch(c)) return go(c, null); const q = simulateMine(c); return go({ ...c, rng: q.rng }, q.played); };
const year = (c: Career, see?: (c: Career) => void) => { let n = 0; while (!c.closed && n++ < 120) { c = step(c); see?.(c); } assert.ok(c.closed); return c; };
const whole = (c: Career) => { assert.ok(sound(JSON.parse(JSON.stringify(c)))); const all = c.divs.flat(); assert.equal(new Set(all).size, all.length); assert.ok(all.includes(ME)); };
afterEach(() => { applyDivisions('rugby', []); applyDivisions('hockey', []); });

const row = (id: string, pts: number) => ({ id, pts, p: 0, w: 0, d: 0, l: 0, pf: 0, pc: 0, bonus: 0 }) as never;
test('las tres tablas: con los punteros arriba, solo por puntos o una por conferencia', () => {
    const rows = [row('a1', 30), row('a2', 28), row('a3', 26), row('b1', 20), row('b2', 10), row('b3', 5)], conf = { of: [['a1', 'a2', 'a3'], ['b1', 'b2', 'b3']] }, ids = (mode?: 'general' | 'grupos') => sortConf(rows, { ...conf, mode }).map((r) => r.id);
    assert.deepEqual(ids(), ['a1', 'b1', 'a2', 'a3', 'b2', 'b3']); assert.deepEqual(ids('general'), ['a1', 'a2', 'a3', 'b1', 'b2', 'b3']); assert.deepEqual(ids('grupos'), ['a1', 'b1', 'a2', 'b2', 'a3', 'b3']);
});
test('cada forma del cuadro: sorteo, cruzadas y final entre conferencias', () => {
    const ids = ['a1', 'b1', 'a2', 'b2'], conf = { of: [['a1', 'a2'], ['b1', 'b2']], names: ['A', 'B'], mode: 'grupos' as const }, first = (l: string[]) => bracketOf(l, [])[0].games.map((g) => [g.h, g.a].sort().join()).sort();
    assert.deepEqual(koForms(4, conf), ['', 'sorteo', 'cruce', 'conf']); assert.deepEqual(first(koSeeds(ids, 'cruce', conf, 1)), ['a1,b2', 'a2,b1']); assert.deepEqual(first(koSeeds(ids, 'conf', conf, 1)), ['a1,a2', 'b1,b2']);
    for (let s = 0; s < 20; s++) assert.deepEqual([...koSeeds(ids, 'sorteo', conf, s)].sort(), [...ids].sort());
    assert.ok(new Set(Array.from({ length: 20 }, (_, s) => first(koSeeds(ids, 'sorteo', conf, s)).join('|'))).size > 1); assert.deepEqual(koSeeds(ids, undefined, conf, 1), ids);
    for (const cut of [2, 4, 6, 8]) for (const f of koForms(cut, conf)) assert.ok(blankBracket(cut, conf, f || undefined).length, `${cut} ${f}`);
});
test('una liga se juega entera con cada tabla y cada cuadro', () => {
    const ids = leagueById('rugby', NUEVE)!.clubs;
    for (const mode of [undefined, 'general', 'grupos'] as const) for (const ko of [undefined, 'sorteo', 'cruce', 'conf'] as const) {
        put('rugby', [NUEVE, { fmt: { laps: 1, cut: 4, conf: { ...drawConf('rugby', ids, 2, 1), ...(mode ? { mode } : {}) }, ...(ko ? { ko } : {}) } }]);
        const c = start(NUEVE, 0, 3), at = `${mode} ${ko}`; assert.equal(shapeOfTour(c).ko, ko ?? null, at); assert.equal(titleBracket(c)!.stages.length, 2, at); const e = year(c), n = nextSeason(e); whole(e); whole(n); assert.equal(finalOrder(e)[0], winnerOf(e.cup.ko![1][0]), at); assert.equal(n.real!.fmt![NUEVE].conf!.mode, mode, at);
        const from = (id: string) => c.real!.fmt![NUEVE].conf!.of.findIndex((z) => z.includes(id));
        if (mode === 'grupos') { const four = standings(e).slice(0, 4).map((r) => from(r.id)); assert.equal(four.filter((q) => q === 0).length, 2, at); if (ko === 'conf') for (const r of e.cup.ko![0]) assert.equal(from(r.h), from(r.a), at); if (ko === 'cruce') for (const r of e.cup.ko![0]) assert.notEqual(from(r.h), from(r.a), at); }
        // Visto desde otra división, igual.
        const t = others(year(start(DIEZ, 1, 2)), true).find((q) => q.id === NUEVE)!; assert.equal(t.ko.length, 2, at); assert.equal(t.champion, winnerOf(t.ko[1][0]), at);
    }
});
test('el formato de una copa siempre entra con los clubes que hay', () => {
    for (let n = 4; n <= 64; n++) for (const groups of [0, 2, 4, 8]) for (const pass of [1, 2, 4]) for (const laps of [1, 2] as const) {
        const f = fitForm(n, { groups, pass, laps }), ids = Array.from({ length: n }, (_, i) => `t${i}`), q = openComun(ids, { groups, pass, laps }), at = `${n} ${groups} ${pass} ${laps}`;
        if (f.groups) { assert.ok(q.grp!.of.every((g) => g.length >= 3 && g.length <= 10 && g.length > f.pass), at); assert.ok(f.groups * f.pass <= 16, at); assert.equal(q.grp!.of.flat().length, n, at); }
        const days = comunDays(q, n); assert.ok(days <= 16, `${at}: ${days}`); if (n % 5) continue;
        for (let d = 0; d < days; d++) { const l = comunGames(q, d); assert.ok(l.length, `${at} fecha ${d}`); assert.equal(new Set(l.flat()).size, l.length * 2, at); stepComun('rugby', q, d, l.map(([h, a], i) => quick('rugby', h, a, 50, 50, createRng(n * 100 + d * 10 + i), d >= groupDays(q)))); }
        assert.equal(q.pairs.length, 0, at); assert.equal(q.byes.length, 1, at);
    }
});
const mundo: SharedCup = { name: 'Copa de los Mares', with: AFUERA, groups: 4, pass: 2, top: 4 };
test('la copa internacional se juega durante el año y después hay que clasificar', () => {
    put('rugby', [DIEZ, { inter: mundo }]); let c = start(DIEZ, 0, 7), won = 0, inside = 0, outside = 0;
    for (let y = 0; y < 5; y++) {
        const plays = !!c.inter; if (plays) { inside++; assert.equal(interName(c), mundo.name); assert.equal(c.inter!.grp!.of.length, 4); assert.equal(c.inter!.grp!.of.flat().length, 16); assert.ok(sharedNext(c, 'inter')!.name.startsWith('Grupo, fecha 1 de ')); } else outside++;
        const seen = new Set<string>(), e = year(c, (q) => { const m = nextMatch(q); if (m?.kind === 'inter') seen.add(m.label); whole(q); });
        if (plays) { assert.ok([...seen].some((q) => q.includes('Grupo, fecha')) || c.day === 0); assert.ok(e.inter!.out); assert.deepEqual(e.closed!.inter, [mundo.name, e.inter!.out]); assert.equal(e.inter!.ko.length, 3); if (e.inter!.out === 'Campeón') won++; else if (e.inter!.out === IN_GROUPS) assert.ok(!groupTables('rugby', e.inter!.grp!).some((t) => t.slice(0, 2).some((r) => r.id === ME))); assert.ok(!others(e, true).some((t) => t.name === mundo.name)); }
        else { const t = others(e, true).find((q) => q.name === mundo.name)!; assert.equal(t.tables!.length, 4); assert.ok(t.champion); }
        const top = finalOrder(e).slice(0, 4), n = nextSeason(e); whole(n); if (n.div === c.div) assert.equal(!!n.inter, top.includes(ME)); assert.deepEqual(n.history.at(-1)!.inter, plays ? [mundo.name, e.inter!.out] : undefined); c = n;
    }
    assert.ok(inside > 0); assert.ok(inside + outside === 5 && won >= 0);
});
test('la copa en común puede tener grupos, y convive con la internacional', () => {
    put('rugby', [NUEVE, { cup: { name: 'Copa del Centro', with: [UNO], groups: 4, pass: 1 }, inter: { ...mundo, groups: 0, top: 2 } }]); const c = start(NUEVE, 0, 4); assert.equal(c.local!.grp!.of.length, 4); assert.equal(c.inter!.grp, undefined); assert.equal(c.inter!.pairs.length * 2 + c.inter!.byes.length, 8);
    const e = year(c); assert.ok(e.local!.out && e.inter!.out); assert.equal(e.local!.ko.length, 2); whole(nextSeason(e));
    // La otra liga de la copa en común también la juega.
    assert.equal(shapeOfTour(start(UNO)).from.cup?.league, leagueById('rugby', NUEVE)!.name); assert.ok(start(UNO).local);
});
test('en una carrera empezada se arman, se cambian y se sacan', () => {
    let c = start(DIEZ, 0, 11); assert.equal(c.inter, undefined); const base = { league: DIEZ, add: [], out: [] }, fmt: Fmt = { laps: 1, cut: 4 };
    c = editTour(c, { ...base, fmt: { ...fmt, ko: 'sorteo', cups: { cup: null, inter: mundo } } }); whole(c); assert.ok(c.inter); assert.deepEqual(shapeOfTour(c).inter, mundo); assert.equal(shapeOfTour(c).ko, 'sorteo');
    let x = c; for (let i = 0; i < 4; i++) x = step(x); const later = editTour(x, { ...base, fmt: { ...fmt, cups: { cup: null, inter: { ...mundo, name: 'Copa Nueva', groups: 0 } } } }); whole(later); assert.equal(interName(later), mundo.name); assert.equal(shapeOfTour(later).inter!.name, 'Copa Nueva');
    const n = nextSeason(year(later)); whole(n); if (n.div === c.div) { assert.equal(shapeOfTour(n).inter!.name, 'Copa Nueva'); if (n.inter) { assert.equal(interName(n), 'Copa Nueva'); assert.equal(n.inter.grp, undefined); } }
    const s = editTour(c, { ...base, fmt: { ...fmt, cups: { cup: null, inter: null } } }); whole(s); assert.equal(s.inter, undefined); assert.equal(shapeOfTour(s).inter, null); whole(nextSeason(year(s)));
});
test('en hockey también, y una carrera sin copas a medida queda como estaba', () => {
    const l = LEAGUES.hockey.filter((q) => !q.up && q.gender === 'f' && q.clubs.length >= 8), a = l[0]; const was = start(a.id, 0, 2, 'hockey'); assert.equal(was.inter, undefined); assert.equal(was.real!.order, undefined); assert.equal(nextSeason(year(was)).real!.order, undefined);
    put('hockey', [a.id, { inter: { name: 'Copa Mundo', with: [l[1].id, l[2].id], groups: 2, pass: 2, laps: 2, top: 4 } }]); const c = start(a.id, 0, 2, 'hockey'); assert.equal(c.inter!.grp!.laps, 2); whole(nextSeason(year(c)));
});
test('todo viaja en una base de la Comunidad, y algo roto no entra', () => {
    const d: OwnDivision = { ...editOf(leagueById('rugby', DIEZ)!), cup: { name: 'Copa del Centro', with: [NUEVE], groups: 2, pass: 1, laps: 2 }, inter: mundo, fmt: { cut: 4, ko: 'cruce', conf: { ...drawConf('rugby', leagueById('rugby', DIEZ)!.clubs, 2, 1), mode: 'grupos' } } };
    const text = (armarBase('rugby', 'Prueba', { edits: [], teams: [], divisions: [d] })), back = leerBase(text); assert.ok(back.ok, JSON.stringify(back)); const got = JSON.stringify(back); for (const t of ['"mode":"grupos"', '"ko":"cruce"', '"laps":2', '"top":4', 'Copa de los Mares']) assert.ok(got.includes(t), `${t} en ${got.slice(0, 600)}`);
    const bad = (from: string, to: string) => { const t = text.replace(from, to); assert.notEqual(t, text, from); return leerBase(t); }; for (const r of [bad('"mode":"grupos"', '"mode":"otra"'), bad('"ko":"cruce"', '"ko":"x"'), bad('"groups":4', '"groups":5')]) assert.equal(r.ok, false);
});
