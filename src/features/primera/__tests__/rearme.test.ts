/* El rearme de un año al otro: la tabla dice a dónde va cada uno, los clubes que se mandan a mano y los formatos hechos. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { advance, cadena, canDestino, destinar, editTour, ME, moves, mueveClubes, newCareer, nextSeason, rumbo, shapeOfTour, standings, subeDe, titleCut, usarFormato, vaA, zonaCon, type Career } from '../season/club.ts';
import { medidas, pisosDe } from '../season/rearme.ts';
import type { Edit } from '../season/real.ts';
import { sound } from '../season/backup.ts';

const open = (league: string, seed = 4, n = 1) => { const l = LEAGUES.rugby.find((q) => q.id === league)!, id = l.clubs[n]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed }); };
const edit = (c: Career, o: Partial<Edit>): Edit => { const q = shapeOfTour(c); return { league: q.league, fmt: { laps: q.laps as 1 | 2, cut: q.cut }, add: [], out: [], ...o }; };
const go = (c: Career, n = 400) => { for (let i = 0; i < n && !c.closed; i++) c = advance(c, null); return c; };
const whole = (c: { divs: string[][] }) => c.divs.flat().slice().sort(), sets = (d: string[][]) => d.map((x) => x.slice().sort());
const base = go(open('ar-urba-top14'), 3), T = base.real!.tiers, tier = (c: Career, k: number) => c.real!.tiers[cadena(c)[k]].id;

test('con la temporada terminada, lo que marca la tabla es lo que pasa', () => {
    const top = base.divs[base.div].length;
    for (const c of [base, editTour(base, edit(base, { size: top - 3 })), editTour(base, edit(base, { size: top + 2 })), destinar(editTour(base, edit(base, { size: top - 2 })), base.divs[base.div][5], tier(base, 2))]) {
        const end = go(c), q = rumbo(end)!; assert.deepEqual(sets(q.divs), sets(nextSeason(end).divs)); assert.deepEqual(whole(q), whole(base));
    }
});
test('achicar la liga marca a todos los que bajan, y sin cambios guardados no marca nada de más', () => {
    const n = base.divs[base.div].length, c = editTour(base, edit(base, { size: n - 4 })), q = rumbo(c)!, rows = standings(c), caen = rows.filter((r) => zonaCon(q, c.div, r.id, null)?.kind === 'baja');
    assert.ok(!mueveClubes(base) && mueveClubes(c)); assert.equal(caen.length, 4, 'quedan los primeros de la tabla'); assert.deepEqual(caen.map((r) => r.id), rows.slice(-caen.length).map((r) => r.id)); assert.match(zonaCon(q, c.div, rows.at(-1)!.id, null)!.label, /^Descenso a /);
});
test('el que se queda a mano no baja, y baja el que seguía: nadie más cambia', () => {
    const libre = nextSeason(go(base)), end = go(base), i = base.div, rows = standings(end).map((r) => r.id), d = moves(end).down, salvo = rows.at(-1)!, sigue = rows[rows.length - d - 1]; if (salvo === ME || sigue === ME) throw new Error('otra semilla');
    const next = nextSeason(destinar(end, salvo, T[i].id)); assert.ok(!libre.divs[i].includes(salvo) && next.divs[i].includes(salvo)); assert.ok(libre.divs[i].includes(sigue) && !next.divs[i].includes(sigue));
    assert.deepEqual(next.divs.map((x) => x.length), libre.divs.map((x) => x.length)); assert.deepEqual(next.divs[i].filter((id) => !libre.divs[i].includes(id)), [salvo]); assert.equal(next.real!.destinos, undefined, 'vale por una vez');
});
test('uno puede caer dos divisiones, y las cantidades quedan iguales', () => {
    const end = go(base), libre = nextSeason(end), [a, , b] = cadena(base), id = standings(end).map((r) => r.id).filter((x) => x !== ME).at(-1)!, c = destinar(end, id, T[b].id), q = vaA(rumbo(c)!, a, id)!; assert.equal(q.baja, 2);
    const next = nextSeason(c); assert.ok(next.divs[b].includes(id)); assert.deepEqual(next.divs.map((x) => x.length), libre.divs.map((x) => x.length)); assert.deepEqual(whole(next), whole(libre)); assert.ok(go(next).closed);
});
test('elegir el propio cambia lo que se anuncia, y arrepentirse lo deja como estaba', () => {
    const end = go(base), c = destinar(end, ME, tier(base, 1)); assert.equal(c.closed!.pasa ?? c.closed!.move, 1); assert.equal(nextSeason(c).div, cadena(base)[1]);
    const o = destinar(c, ME, null); assert.deepEqual(o.real, end.real); assert.equal(o.closed!.pasa, end.closed!.pasa); assert.ok(canDestino(end) && sound(c)); assert.equal(destinar(end, 'nadie', T[0].id), end); assert.equal(destinar(end, ME, 'no-existe'), end);
});
test('el campeón sube directo y los que siguen juegan el playoff', () => {
    const i = cadena(base)[1], c = open(T[i].id, 7), ko = editTour(c, edit(c, { fmt: { cut: 4, sube: null }, up: 2 })); assert.equal(subeDe(ko) ?? null, null);
    const e = editTour(c, edit(c, { fmt: { cut: 4, sube: 'espera' }, up: 2 })); assert.equal(subeDe(e), 'espera'); assert.equal(shapeOfTour(e).sube, 'espera'); assert.ok(sound(ko) && sound(e));
    const end = go(e), first = standings(end)[0].id, next = nextSeason(end), up = end.divs[end.div].filter((id) => next.divs[cadena(base)[0]].includes(id)); assert.ok(up.includes(first)); assert.equal(up.length, 2);
    const jugaron = new Set(end.cup.ko!.flat().flatMap((r) => [r.h, r.a])); assert.ok(!jugaron.has(first)); assert.ok(up.filter((id) => id !== first).every((id) => jugaron.has(id)));
});
test('un formato hecho, en toda la liga: cambian las cantidades y no se pierde ningún club', () => {
    for (const id of ['top14', 'ar-urba-top14', 'uy-primera', 'sra']) {
        const pisos = pisosDe('rugby', id); assert.ok(pisos.length > 0, id);
        const c = usarFormato(base, pisos, { clubes: true }), q = rumbo(c)!, l = cadena(base), want = medidas(l.map((i) => base.divs[i].length), pisos);
        assert.equal(c.divs, base.divs.length ? c.divs : null); assert.deepEqual(c.divs, base.divs, 'este año no cambia'); assert.deepEqual(l.map((i) => q.divs[i].length), want, id); assert.deepEqual(whole(q), whole(base)); assert.ok(sound(c), id);
        const end = go(c), next = nextSeason(end); assert.deepEqual(l.map((i) => next.divs[i].length), want, id); assert.deepEqual(whole(next), whole(base)); assert.ok(go(next).closed);
    }
});
test('en una sola división no toca las otras, y antes de empezar vale enseguida', () => {
    const c = open('ar-urba-top14'), q = usarFormato(c, pisosDe('rugby', 'top14'), { solo: c.div, clubes: false }); assert.equal(titleCut(q), 6); assert.deepEqual(q.divs, c.divs); for (const k of cadena(c).slice(1)) assert.deepEqual(q.real!.fmt?.[T[k].id], c.real!.fmt?.[T[k].id]);
    assert.ok(go(q).closed); const u = usarFormato(c, pisosDe('rugby', 'top14'), { clubes: true }); assert.deepEqual(whole(u), whole(c)); assert.ok(go(u).closed);
});
