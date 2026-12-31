/* Ligas a medida: divisiones distintas entre sí, play-out, descuento de puntos y cambios que valen ya o el año que viene. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, leerBase } from '../data/base.ts';
import { applyDivisions, editOf, LEAGUES, leagueById, partOf, tops, type Fmt } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { advance, editTour, lados, ME, moveClubs, moves, newCareer, nextSeason, others, rounds, shapeOfTour, siEsAhora, standings, type Career } from '../season/club.ts';
import { table } from '../season/league.ts';
import { aMedida, armar, calzar, hastaCuantos, juntar } from '../season/mi-liga.ts';
import { accesos, drawConf, type Edit } from '../season/real.ts';

afterEach(() => applyDivisions('rugby', []));
const ARG = tops('rugby', 'm').filter((q) => partOf(q.zone) === 'Argentina').map((q) => q.id), SIZES = [10, 12, 14, 30];
const go = (c: Career, n = 500) => { for (let i = 0; i < n && !c.closed; i++) c = advance(c, null); return c; };
const abrir = (league: string, k = 1, seed = 4) => { const id = leagueById('rugby', league)!.clubs[k]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed }); };
const edit = (c: Career, o: Partial<Edit> = {}, fmt: Fmt = {}): Edit => { const q = shapeOfTour(c); return { league: q.league, add: [], out: [], ...o, fmt: { laps: q.laps as 1 | 2, cut: q.cut, ...fmt } }; };
/** Cuatro divisiones de 10, 12, 14 y 30: la última en seis grupos de cinco. */
function liga(menos?: Record<string, number>) {
    const divs = aMedida(juntar('rugby', ARG), SIZES), conf = { ...drawConf('rugby', divs[3], 6, 0), mode: 'grupos' as const };
    const l = armar({ sport: 'rugby', gender: 'm', name: 'Liga', ligas: ARG, divs, swap: 2, molde: {}, code: 'y', cada: [{ swap: 0, ac: 0, fmt: { laps: 2, cut: 4, ...(menos ? { menos } : {}) } }, { swap: 1, ac: 1 }, { swap: 0, ac: 2, fmt: { laps: 1, cut: 0 } }, { swap: 2, ac: 0, fmt: { laps: 2, cut: 8, conf } }] });
    applyDivisions('rugby', l); return { l, divs };
}

test('cada división tiene su cantidad de clubes, su formato y sus ascensos, y años después sigue así', () => {
    const { l, divs } = liga(); assert.deepEqual(divs.map((d) => d.length), SIZES); assert.deepEqual(l.map((d) => [d.swap, d.ac ?? 0]), [[0, 0], [1, 1], [0, 2], [2, 0]]);
    let c = abrir(l[3].id); assert.equal(rounds(c).length, 10); assert.ok(sound(c)); assert.deepEqual(accesos(c.real!.tiers, c.divs).map((q) => [q.up, q.d, q.n]), [[0, 1, 1], [1, 0, 2]]);
    for (let y = 0; y < 3; y++) { c = go(c); assert.ok(c.closed); c = nextSeason(c); assert.deepEqual(c.divs.map((d) => d.length), SIZES); assert.equal(new Set(c.divs.flat()).size, 66); assert.ok(sound(c)); }
});
test('el tamaño de una no deja sin clubes a las que siguen, y el formato se acomoda a los clubes', () => {
    const l = Array.from({ length: 30 }, (_, i) => `c${i}`); assert.deepEqual(aMedida(l, [20, 20, 20]).map((d) => d.length), [20, 6, 4]); assert.equal(hastaCuantos(30, [10, 10, 10], 1), 16);
    const conf = drawConf('rugby', l, 6, 2), f = calzar({ conf: { ...conf, mode: 'grupos' }, cut: 8, ko: 'conf', menos: { c1: 4, c29: 2 } }, l.slice(0, 12))!; assert.equal(f.conf, undefined); assert.equal(f.ko, undefined); assert.deepEqual(f.menos, { c1: 4 });
    assert.equal(calzar({ conf }, l.slice(0, 20))!.conf!.of.flat().length, 20);
});
test('el descuento se resta en la tabla, dura una temporada y también vale en las divisiones ajenas', () => {
    const r = [{ h: 'a', a: 'b', hs: 20, as: 10, ht: 2, at: 1 }], t = table('rugby', ['a', 'b'], r, false, false, { menos: { a: 5 } }); assert.deepEqual(t.map((q) => [q.id, q.pts, q.menos]), [['b', 0, undefined], ['a', -1, 5]]);
    const id = juntar('rugby', ARG)[1], { l } = liga({ [id]: 7 }), c = go(abrir(l[0].id)), row = standings(c).find((q) => q.id === ME)!; assert.equal(row.menos, 7); assert.equal(row.pts, row.g * 4 + row.e * 2 + row.bonus - 7);
    assert.equal(standings(nextSeason(c)).some((q) => q.menos), false);
    const otro = abrir(l[1].id), up = others(go(otro), true).find((t) => t.group === 'tuya' && t.tier === 0)!; assert.equal(up.rows.find((q) => q.id === id)!.menos, 7);
});
test('a mitad de año: el play-out y el descuento van ya sin tocar lo jugado', () => {
    const c = go(abrir('ar-urba-top14'), 5), rival = c.divs[c.div].find((x) => x !== ME)!, e = edit(c, { up: undefined, down: 1, acDown: 1 }, { menos: { [rival]: 4 } }); assert.equal(siEsAhora(c, e), 'sigue');
    const despues = editTour(c, e); assert.equal(lados(despues), null); assert.ok(despues.real!.edit);
    const o = editTour(c, e, true); assert.deepEqual(o.results, c.results); assert.equal(o.day, c.day); assert.equal(o.real!.edit, undefined); assert.deepEqual(lados(o), { sube: 0, baja: 1 }); assert.equal(moves(o).down, 2); assert.equal(standings(o).find((q) => q.id === rival)!.menos, 4); assert.equal(o.cal.filter((d) => d.k === 'ascenso').length, 1); assert.ok(sound(o));
    const next = nextSeason(go(o)); assert.equal(next.divs[o.div].length, c.divs[c.div].length); assert.deepEqual(shapeOfTour(next).menos, {}); assert.equal(shapeOfTour(next).acDown, 1);
});
test('sacar un club a mitad de año: o espera, o la liga arranca de cero', () => {
    const c = go(abrir('ar-urba-top14'), 5), fuera = c.divs[c.div].find((x) => x !== ME)!, e = edit(c, { out: [fuera] }); assert.equal(siEsAhora(c, e), 'empieza');
    assert.ok(editTour(c, e).divs[c.div].includes(fuera)); const o = editTour(c, e, true); assert.equal(o.results.length, 0); assert.equal(o.day, 0); assert.equal(o.season, c.season); assert.equal(o.divs[o.div].includes(fuera), false); assert.ok(sound(o)); assert.ok(sound(nextSeason(go(o))));
    const g = editTour(c, edit(c, {}, { conf: { ...drawConf('rugby', c.divs[c.div], 2, 1), mode: 'grupos' } }), true); assert.equal(g.results.length, 0); assert.ok(go(g).closed);
});
test('en una liga amateur, mover clubes antes de la primera fecha deja la partida sana', () => {
    const c = abrir('ar-urba-top14'); assert.ok(c.am); const i = c.div, k = c.real!.tiers.findIndex((t) => t.up === i), x = c.divs[i].find((id) => id !== ME)!, y = c.divs[k][0];
    const o = moveClubs(c, c.divs.map((d, j) => (j === i ? d.map((id) => (id === x ? y : id)) : j === k ? d.map((id) => (id === y ? x : id)) : d))); assert.ok(o.divs[i].includes(y)); assert.ok(sound(o));
});
test('una liga del juego se guarda con su play-out y se lo puede sacar', () => {
    const b = leagueById('rugby', 'ar-centro-super9b')!, d = editOf(b); assert.deepEqual([d.swap, d.ac], [0, 1]);
    applyDivisions('rugby', [d]); assert.deepEqual(lados(abrir(b.id)), { sube: 1, baja: 0 });
    applyDivisions('rugby', [{ ...d, swap: 1, ac: 0 }]); assert.equal(lados(abrir(b.id)), null); assert.equal(moves(abrir(b.id)).up, 1);
});
test('la liga a medida viaja entera en una base', () => {
    const id = juntar('rugby', ARG)[1], { l } = liga({ [id]: 3 }), q = leerBase(armarBase('rugby', 'Mía', { edits: [], teams: [], divisions: l })); assert.ok(q.ok, q.ok ? '' : q.why);
    assert.deepEqual(q.base.divisions.map((d) => [d.clubs.length, d.swap, d.ac ?? 0, d.fmt?.conf?.of.length ?? 0]), [[10, 0, 0, 0], [12, 1, 1, 0], [14, 0, 2, 0], [30, 2, 0, 6]]); assert.deepEqual(q.base.divisions[0].fmt!.menos, { [id]: 3 }); assert.ok(LEAGUES.rugby.length);
});
