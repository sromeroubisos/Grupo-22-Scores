import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ERAS, eraOf, hasPast, oldOf } from '../data/eras.ts';
import { cuts } from '../data/past.ts';
import { findClub } from '../data/model.ts';
import { advance, autoLineup, canMove, conferences, editTour, ME, moveClubs, newCareer, nextMatch, nextSeason, others, rounds, shapeOfTour, simulateMine, standings, titleCut, type Career } from '../season/club.ts';
import { drawConf } from '../season/real.ts';

const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 80) c = day(c); assert.ok(c.closed); return c; };
const start = (id: string, league: string, more: object = {}, seed = 7) => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed, ...more } as Parameters<typeof newCareer>[0]);
const games = (c: Career) => { const n: Record<string, number> = {}; for (const g of rounds(c).flat()) for (const id of g) n[id] = (n[id] ?? 0) + 1; return n; };

test('épocas: los equipos existen, no se repiten y el corte entra', () => {
    for (const [league, l] of Object.entries(ERAS)) { assert.ok(hasPast(league)); for (const e of l) {
        for (const id of e.teams) assert.ok(findClub('rugby', id), `${e.id}: ${id}`);
        assert.equal(new Set(e.teams).size, e.teams.length, e.id); assert.ok(cuts(e.teams.length).includes(e.cut), `${e.id}: ${e.cut}`);
        if (e.conf) { assert.deepEqual(e.conf.of.flat().sort(), e.teams.slice().sort(), e.id); assert.equal(e.conf.names.length, e.conf.of.length); assert.ok(e.cut >= e.conf.of.length); }
    } }
    for (const l of Object.keys(ERAS)) for (const id of Object.keys(oldOf(l))) assert.ok(findClub('rugby', id), id);
});
test('épocas: cada una se juega entera, dos temporadas, y nadie juega dos veces el mismo día', () => {
    const who: Record<string, string> = { 'super-rugby': 'club-crusaders', urc: 'club-leinster', sra: 'club-selknam', 'us-mlr': 'club-old-glory-dc' };
    for (const [league, l] of Object.entries(ERAS)) for (const e of l) {
        let c = start(who[league], league, { era: e.id }); const n = games(c), conf = conferences(c);
        assert.equal(c.divs[0].length, e.teams.length, e.id); assert.equal(!!conf, !!e.conf); assert.equal(titleCut(c), e.cut);
        for (const d of rounds(c)) assert.equal(new Set(d.flat()).size, d.length * 2, e.id);
        const v = Object.values(n); assert.ok(Math.max(...v) - Math.min(...v) <= 4, `${e.id}: ${Math.min(...v)} a ${Math.max(...v)}`); assert.ok(Math.max(...v) <= 24, `${e.id}: ${Math.max(...v)}`);
        for (let y = 0; y < 2; y++) {
            c = season(c); const rows = standings(c); if (conf) { const q = conferences(c)!; assert.equal(new Set(rows.slice(0, q.of.length).map((r) => q.of.findIndex((z) => z.includes(r.id)))).size, q.of.length, e.id); }
            assert.ok(c.closed!.cup); c = nextSeason(c); assert.equal(c.divs[0].length, e.teams.length);
        }
    }
});
test('épocas: el que no estaba ese año entra igual, y los que vuelven dejan su liga de hoy', () => {
    const c = start('club-moana-pasifika', 'super-rugby', { era: 'super-2011' }); assert.equal(c.divs[0].length, 16); assert.ok(conferences(c)!.of.some((z) => z.includes(ME) && z.length === 6));
    const b = start('club-bulls', 'super-rugby', { past: ['club-bulls', 'club-jaguares'] }); assert.equal(b.divs[0].length, 13);
    const urc = others(b).find((t) => t.id === 'urc')!; assert.equal(urc.ids.length, 15); assert.ok(!urc.ids.includes('club-bulls'));
    assert.equal(others(start('club-crusaders', 'super-rugby')).find((t) => t.id === 'urc')!.ids.length, 16);
    assert.equal(eraOf('super-rugby', 'nada'), undefined);
});
test('conferencias a mano: se arman, se sacan y aguantan que entren y salgan clubes', () => {
    let c = start('club-leinster', 'urc'); const was = shapeOfTour(c); assert.equal(was.conf, null);
    const conf = drawConf('rugby', c.divs[0], 4, 2); assert.deepEqual(conf.of.map((z) => z.length), [4, 4, 4, 4]);
    const e = { league: 'urc', fmt: { laps: 2 as const, cut: 8, conf }, add: ['club-jaguares'], out: ['club-zebre-parma'] };
    c = editTour(c, e); assert.equal(conferences(c)!.of.flat().length, 16); assert.ok(conferences(c)!.of.some((z) => z.includes('club-jaguares'))); assert.equal(c.cal.filter((d) => d.k === 'liga').length, rounds(c).length);
    c = season(c); c = nextSeason(c); assert.ok(conferences(c));
    c = editTour(c, { league: 'urc', fmt: { laps: 1, cut: 4, conf: null }, add: [], out: [] }); assert.equal(conferences(c), null); assert.equal(rounds(c).length, 15);
});
test('mover clubes de división: antes de la primera fecha, sin perder a nadie ni mover el propio', () => {
    const c = start('ar-casi', 'ar-urba-top14'); assert.ok(canMove(c)); const [a, b] = [c.divs[0].find((id) => id !== ME)!, c.divs[1][0]];
    const d = c.divs.map((l, i) => l.map((id) => (i === 0 && id === a ? b : i === 1 && id === b ? a : id))), o = moveClubs(c, d); assert.ok(o.divs[0].includes(b)); assert.ok(o.divs[1].includes(a)); assert.ok(nextMatch(o));
    assert.equal(moveClubs(c, c.divs.map((l, i) => (i ? l : l.slice(1)))), c);
    assert.equal(moveClubs(c, c.divs.map((l, i) => (i === 0 ? l.filter((id) => id !== ME) : i === 1 ? [...l, ME] : l))), c);
    assert.equal(canMove(day(o)), false); assert.ok(season(o).closed);
});
