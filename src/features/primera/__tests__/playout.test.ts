/* Córdoba 2027: el último del Top 9 A y el campeón del Súper 8 B juegan un partido por el lugar. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES, systemOf } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { advance, ME, newCareer, nextMatch, nextSeason, poSide, simulateMine, standings, type Career } from '../season/club.ts';

const liga = (id: string) => LEAGUES.rugby.find((l) => l.id === id)!;
const start = (league: string, seed = 5) => { const l = liga(league), club = findClub('rugby', l.clubs[0])!; return newCareer({ sport: 'rugby', gender: 'm', club, from: club.id, league, short: false, seed }); };
/** Juega el año: `liga` y `final` dicen si gana los de la liga y si gana el play-out. */
function anio(c: Career, gana: { liga: boolean; final: boolean }): { c: Career; vs?: string; local?: boolean } {
    let vs: string | undefined, local: boolean | undefined;
    for (let n = 0; !c.closed && n < 200; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const k = c.cal[c.day].k, home = m.h === ME, { played, rng } = simulateMine(c), si = home === (k === 'ascenso' ? gana.final : gana.liga);
        if (k === 'ascenso') { vs = m.rival; local = home; }
        played.result = { h: m.h, a: m.a, hs: si ? 40 : 3, as: si ? 3 : 40, ht: si ? 5 : 0, at: si ? 0 : 5, ...(m.knockout ? { w: si ? 0 as const : 1 as const } : {}) };
        c = advance({ ...c, rng }, played);
    }
    assert.ok(c.closed); return { c, vs, local };
}
const nombre = (c: Career) => c.real!.tiers[c.div].id;

test('las cuatro categorías de Córdoba tienen los clubes de 2027', () => {
    assert.deepEqual(['ar-centro-top10', 'ar-centro-super9b', 'ar-centro-super8c'].map((id) => [liga(id).name, liga(id).clubs.length]), [['Top 9 A', 9], ['Súper 8 B', 8], ['Súper 8 C', 10]]);
    assert.equal(liga('ar-centro-desarrollo-1').clubs.length + liga('ar-centro-desarrollo-2').clubs.length, 28);
    for (const id of ['ar-carlos-paz-rugby-club', 'ar-los-teros-r-c', 'ar-los-hurones']) assert.ok(liga('ar-centro-super9b').clubs.includes(id), id);
    const s = systemOf('rugby', 'ar-centro-desarrollo-1').map((l) => l.id); for (const id of ['ar-centro-top10', 'ar-centro-super9b', 'ar-centro-super8c', 'ar-noa-andina']) assert.ok(s.includes(id), id);
});
test('el último del Top 9 recibe al campeón del B: si gana se queda y si pierde baja', () => {
    for (const final of [true, false]) {
        const c = start('ar-centro-top10'); assert.equal(poSide(c), 'baja');
        const q = anio(c, { liga: false, final }); assert.equal(standings(q.c).at(-1)!.id, ME); assert.equal(q.local, true); assert.ok(q.vs && q.c.divs[c.real!.tiers.findIndex((t) => t.id === 'ar-centro-super9b')].includes(q.vs));
        const e = nextSeason(q.c); assert.equal(nombre(e), final ? 'ar-centro-top10' : 'ar-centro-super9b'); assert.equal(e.divs[e.real!.tiers.findIndex((t) => t.id === 'ar-centro-top10')].length, 9); assert.equal(e.divs[e.div].includes(q.vs!), false); assert.ok(sound(e));
    }
});
test('el campeón del B sube solo si gana el play-out, de visitante', () => {
    for (const final of [true, false]) {
        const c = start('ar-centro-super9b'); assert.equal(poSide(c), 'sube');
        const q = anio(c, { liga: true, final }); assert.equal(q.local, false); assert.ok(q.vs);
        const e = nextSeason(q.c); assert.equal(nombre(e), final ? 'ar-centro-top10' : 'ar-centro-super9b'); assert.deepEqual(e.divs.flat().sort(), c.divs.flat().sort()); assert.ok(sound(e));
    }
});
test('si lo juegan otros, el que mira desde el C ve siempre la misma pirámide y algún año el último se salva', () => {
    let salvo = 0, bajo = 0;
    for (let seed = 1; seed <= 12; seed++) {
        const c = start('ar-centro-super8c', seed); assert.equal(poSide(c), undefined);
        const q = anio(c, { liga: false, final: false }), a = nextSeason(q.c), b = nextSeason(q.c), top = c.real!.tiers.findIndex((t) => t.id === 'ar-centro-top10');
        assert.deepEqual(a.divs, b.divs); assert.equal(a.divs[top].length, 9);
        if (a.divs[top].every((id) => c.divs[top].includes(id))) salvo++; else bajo++;
    }
    assert.ok(salvo > 0 && bajo > 0, `${salvo} se salvaron, ${bajo} bajaron`);
});
