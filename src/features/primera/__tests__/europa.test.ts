import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findClub } from '../data/model.ts';
import { leagueById } from '../data/leagues.ts';
import { PAST } from '../data/past.ts';
import { plansFor } from '../season/caminos.ts';
import { cupFor, cupRivals, FINAL } from '../season/clubcups.ts';
import { advance, canEdit, copaFor, cupStages, editTour, euroOf, extraName, leagueOf, levelOf, ME, moves, newCareer, nextMatch, nextSeason, rounds, setPath, shapeOfTour, simulateMine, titleCut, type Career } from '../season/club.ts';
import type { Path } from '../season/clubcups.ts';
import { EURO_LEAGUES, EURO_NAME, EURO_SIDES, euroDrop, euroEntries, euroField, euroPlace, euroRank, EURO_TOP, openEuro, rollEuro } from '../season/eurocopas.ts';

const total = (q: Record<string, number>) => Object.values(q).reduce((a, b) => a + b, 0);
const start = (league: string, path?: Path, seed = 5, more: { past?: string[]; cut?: number } = {}) => { const id = leagueById('rugby', league)!.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, path, seed, ...more }); };
function season(c: Career, win: (label: string, name: string) => boolean): Career {
    for (let n = 0; !c.closed && n < 200; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const { played, rng } = simulateMine(c), h = (m.h === ME) === win(m.label, extraName(c));
        played.result = { h: m.h, a: m.a, hs: h ? 40 : 3, as: h ? 3 : 40, ht: h ? 5 : 0, at: h ? 0 : 5, ...(m.knockout ? { w: h ? 0 as const : 1 as const } : {}) }; c = advance({ ...c, rng }, played);
    }
    assert.ok(c.closed); return c;
}

test('las tres copas de Europa arrancan con grupos de 32 y todos los países adentro', () => {
    const q = openEuro();
    for (const s of EURO_SIDES) { const f = euroField(q, s); assert.equal(f.length, 32, s); assert.equal(new Set(f).size, 32, s); for (const id of f) assert.ok(findClub('rugby', id), id); }
    for (const l of EURO_LEAGUES) { assert.ok(q.now.cl[l] >= 1, l); assert.ok(EURO_SIDES.reduce((v, s) => v + q.now[s][l], 0) <= leagueById('rugby', l)!.clubs.length, l); }
    // Los de arriba van directo; el campeón de los Países Bajos arranca en la previa.
    assert.deepEqual(euroPlace(q, 'top14', 1, true), { name: EURO_NAME.cl, previa: false }); assert.deepEqual(euroPlace(q, 'nl-ereklasse', 1, true), { name: EURO_NAME.cl, previa: true });
    assert.equal(euroPlace(q, 'nl-ereklasse', 12, false), null); assert.equal(euroPlace(q, 'sra', 1, true), null);
    // El que gana una copa entra directo a la de arriba, aunque termine último.
    assert.deepEqual(euroPlace(q, 'es-dh', 9, false, EURO_NAME.co), { name: EURO_NAME.el, previa: false });
    assert.equal(euroDrop(EURO_NAME.cl), EURO_NAME.el); assert.equal(euroDrop(EURO_NAME.co), null);
});
test('en veinticinco años los lugares se mueven, el total no cambia y nadie pasa el tope', () => {
    for (let s = 0; s < 4; s++) {
        let q = openEuro(); const was = EURO_SIDES.map((k) => total(q.now[k])); let moved = 0;
        for (let y = 1; y <= 25; y++) {
            const n = rollEuro(q, y, `prueba${s}`, 'nl-ereklasse', { won: 0, lost: 0 }); assert.deepEqual(EURO_SIDES.map((k) => total(n.now[k])), was);
            for (const k of EURO_SIDES) { assert.equal(euroEntries(n, k).direct.length + euroEntries(n, k).previa.length, total(n.now[k])); assert.equal(euroField(n, k).length, 32); for (const l of EURO_LEAGUES) { assert.ok(n.now[k][l] >= (k === 'co' ? 0 : 1) && n.now[k][l] <= EURO_TOP[k], `${k} ${l}`); moved += Number(n.now[k][l] !== q.now[k][l]); } }
            assert.deepEqual(rollEuro(q, y, `prueba${s}`, 'nl-ereklasse', { won: 0, lost: 0 }), n); q = n;
        }
        assert.ok(moved > 40, `se movieron ${moved}`);
    }
});
test('ganando en Europa, la liga de los Países Bajos sube en el ranking y suma lugares', () => {
    let good = openEuro(), bad = openEuro();
    for (let y = 1; y <= 15; y++) { good = rollEuro(good, y, 'subir', 'nl-ereklasse', { won: 6, lost: 1 }); bad = rollEuro(bad, y, 'subir', 'nl-ereklasse', { won: 0, lost: 3 }); }
    assert.ok(euroRank(good).indexOf('nl-ereklasse') < euroRank(openEuro()).indexOf('nl-ereklasse') - 4); assert.ok(good.pts['nl-ereklasse'] > bad.pts['nl-ereklasse'] + 15);
    assert.ok(good.now.cl['nl-ereklasse'] + good.now.el['nl-ereklasse'] > 2);
});
test('un club de los Países Bajos juega la previa, los grupos y el resto hasta la final', () => {
    const c = nextSeason(season(start('nl-ereklasse', 'europa'), () => true)); assert.equal(c.champs!.name, EURO_NAME.cl); assert.equal(c.champs!.previa, true); assert.equal(c.champs!.rivals.length, 8);
    assert.deepEqual(cupStages(c.champs!), ['Fase previa', 'Fase de grupos', 'Fase de grupos', 'Fase de grupos', 'Octavos de final', 'Cuartos de final', 'Semifinal', 'Final']);
    assert.equal(new Set(c.champs!.rivals).size, 8); for (const id of c.champs!.rivals) assert.ok(!leagueOf(c).includes(id));
    // Los rivales se dejan jugar: ninguno queda lejísimos del nivel del club.
    for (const id of c.champs!.rivals) assert.equal(levelOf(c, id), levelOf({ ...c, champs: null }, id));
    const seen: string[] = [], d = season(c, (l, n) => { if (n === EURO_NAME.cl && l.startsWith(n)) seen.push(l.slice(n.length + 3)); return true; });
    assert.deepEqual(seen, ['Fase previa', 'Grupo, fecha 1 de 3', 'Grupo, fecha 2 de 3', 'Grupo, fecha 3 de 3', 'Octavos de final', 'Cuartos de final', 'Semifinal', 'Final']); assert.equal(d.champs!.out, 'Campeón');
    const n = nextSeason(d); assert.equal(n.champs!.previa, undefined, 'el campeón entra directo'); assert.equal(n.real!.euro!.champs[0].cl, n.you.name); assert.equal(n.real!.copas, undefined); assert.deepEqual(JSON.parse(JSON.stringify(n)), n);
});
test('perder la previa manda a la copa de abajo, y perder el grupo deja afuera', () => {
    const c = nextSeason(season(start('nl-ereklasse', 'europa'), () => true)); let drop = '';
    const d = season(c, (l, n) => { if (l.startsWith(EURO_NAME.el)) drop = n; return !l.includes('previa') && !l.includes('Grupo'); });
    assert.equal(drop, EURO_NAME.el); assert.equal(d.champs!.name, EURO_NAME.el); assert.equal(d.champs!.out, 'Fase de grupos'); assert.equal(d.champs!.grp!.results.length, 6);
    // De las dos hay campeón, y no es el club.
    const rec = nextSeason(d).history.at(-1)!.rec!; for (const t of [EURO_NAME.cl, EURO_NAME.el]) { const w = rec.copas.find((q) => q.t === t)!; assert.ok(w.w[1] && w.w[1] !== c.you.name, t); }
    assert.ok(rec.otros.some(([t]) => t === EURO_NAME.co));
});
test('el Mundial de Clubes no se juega en ninguna carrera', () => {
    for (const l of ['sra', 'us-mlr', 'super-rugby', 'jpn-d1', 'currie-premier']) { const c = nextSeason(season(start(l), () => true)); assert.equal(c.champs, null, l); }
    const c = season(nextSeason(season(start('top14'), () => true)), () => true); assert.equal(c.champs!.name, 'Champions Cup'); assert.equal(c.champs!.out, 'Campeón');
});
test('el campeón de campeones es un partido contra el campeón de la otra liga', () => {
    assert.equal(cupFor('rugby', 'sra', 1, true), FINAL); assert.equal(cupFor('rugby', 'us-mlr', 2, false), null);
    for (const [l, far] of [['sra', 'us-mlr'], ['us-mlr', 'sra']]) {
        const d = season(start(l, 'final'), () => true), c = nextSeason(d), name = leagueById('rugby', far)!.name; assert.equal(c.champs!.name, FINAL); assert.equal(c.champs!.rivals.length, 1); assert.ok(leagueById('rugby', far)!.clubs.includes(c.champs!.rivals[0]));
        assert.equal(findClub('rugby', c.champs!.rivals[0])!.name, c.history[0].rec!.otros.find(([t]) => t === name)![1]);
        assert.equal(season(c, () => true).champs!.out, 'Campeón'); assert.equal(nextSeason(season(start(l, 'final'), () => false)).champs, null);
    }
});
test('cada liga explica cómo se juega, y lo primero es siempre lo de verdad', () => {
    for (const [l, titles] of [['ar-centro-top10', 3], ['ar-urba-top14', 3], ['uy-primera', 2], ['sra', 2], ['us-mlr', 2], ['top14', 2], ['nl-ereklasse', 2], ['super-rugby', 1], ['jpn-d1', 1]] as const) {
        const p = plansFor('rugby', 'm', l); assert.equal(p.length, titles, l); assert.ok(p[0].real, l); assert.ok(p.slice(1).every((q) => !q.real), l); assert.equal(new Set(p.map((q) => q.path)).size, p.length, l);
        for (const q of p) for (const name of q.cups) if (name !== 'Torneo del Interior') assert.ok(cupRivals('rugby', 'm', l, name).ids.length > 0, `${l} ${name}`);
        for (const q of p) { const c = start(l, q.path); assert.equal(c.real!.path, q.path); assert.ok(!q.cups.includes('Mundial de Clubes')); }
    }
    const c = start('es-dh', 'liga'); assert.equal(copaFor(c, 1, true), null); assert.equal(euroOf(c), undefined);
    const n = nextSeason(season(setPath(c, 'europa'), () => true)); assert.equal(n.champs!.name, EURO_NAME.cl); assert.equal(setPath(c, 'final'), c);
});
test('los equipos de antes que se suman no le ganan a los de hoy', () => {
    const lv = (id: string) => findClub('rugby', id)!.level, now = leagueById('rugby', 'sra')!.clubs.map(lv), low = Math.min(...now);
    for (const id of ['club-olimpia-lions', 'club-cafeteros-pro', 'club-corinthians', 'club-cobras-brasil', 'club-american-raptors']) { assert.ok(PAST.sra[id], id); assert.ok(lv(id) <= low - 6, id); }
    assert.ok(lv('club-olimpia-lions') < lv('club-yacare-xv') - 6); assert.ok(lv('club-jaguares-xv') >= Math.max(...now));
});
test('el formato se cambia: enseguida si no se jugó nada, y si no, el año que viene', () => {
    const c = start('uy-primera', 'liga'), was = shapeOfTour(c), own = leagueById('rugby', 'uy-primera')!.clubs, gone = own.find((id) => leagueOf(c).includes(id))!; assert.ok(canEdit(c)); assert.equal(rounds(c).length, 20, 'una rueda y siete que siguen');
    const e = { league: 'uy-primera', fmt: { laps: 1 as const, top: undefined, cut: 8 }, add: ['club-olimpia-lions'], out: [gone] }, now = editTour(c, e);
    assert.equal(rounds(now).length, 13); assert.equal(titleCut(now), 8); assert.ok(leagueOf(now).includes('club-olimpia-lions') && !leagueOf(now).includes(gone)); assert.equal(now.real!.edit, undefined); assert.equal(now.cal.filter((d) => d.k === 'copa').length, 3); assert.equal(now.sponsor, c.sponsor);
    assert.equal(season(now, () => true).closed!.cup, 'Campeón');
    // Con una fecha jugada espera al año que viene, y se puede arrepentir.
    const m = simulateMine(c), going = advance({ ...c, rng: m.rng }, m.played), later = editTour(going, e); assert.deepEqual(later.cal, going.cal); assert.deepEqual(leagueOf(later), leagueOf(going)); assert.equal(shapeOfTour(later).cut, 8); assert.equal(editTour(later, null).real!.edit, undefined);
    const n = nextSeason(season(later, () => true)); assert.equal(titleCut(n), 8); assert.ok(leagueOf(n).includes('club-olimpia-lions')); assert.ok(leagueOf(n).includes(ME)); assert.equal(n.real!.edit, undefined); assert.ok(was.cut !== 8);
    // Sin playoffs gana la tabla.
    const flat = editTour(c, { league: 'uy-primera', fmt: { cut: 0 }, add: [], out: [] }); assert.equal(titleCut(flat), 0); assert.equal(season(flat, () => true).closed!.pos, 1);
});
test('los ascensos y los descensos también se cambian', () => {
    const c = start('ar-urba-top14', 'pais'); assert.equal(shapeOfTour(c).up, null); const down = shapeOfTour(c).down!; assert.ok(down > 0);
    const n = editTour(c, { league: 'ar-urba-top14', fmt: {}, down: 0, add: [], out: [] }); assert.equal(moves(n).down, 0); assert.equal(moves(editTour(c, { league: 'ar-urba-top14', fmt: {}, down: 3, add: [], out: [] })).down, 3);
    const d = season(n, () => false); assert.deepEqual(new Set(leagueOf(nextSeason(d))), new Set(leagueOf(n)));
});
