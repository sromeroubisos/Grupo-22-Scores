import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, SKILL_KEYS } from '../data/model.ts';
import { regionOf } from '../data/regions.ts';
import { sound } from '../season/backup.ts';
import { advance, clubOf, divisionName, dropZone, leagueOf, levelOf, ME, nextMatch, nextSeason, others, porMundial, rounds, simulateMine, standings, trophies, type Career } from '../season/club.ts';
import { newCareer } from '../season/club.ts';
import { encajar, LIGA_MUNDIAL, PLAZAS, REPECHAJE, reparto } from '../season/mundial.ts';

const born = (region = 'na', seed = 5): Career => newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed, region: region as 'na' });
const pump = (c: Career, v: number) => { for (const p of c.squad) { for (const k of SKILL_KEYS) p.sk[k] = v; p.age = 25; p.inj = 0; p.energy = 100; } };
const todos = (c: Career) => [...c.divs.flat(), ...c.cont, ...Object.values(c.mundo!).flat(2)];
const largos = (c: Career) => JSON.stringify([c.divs.map((d) => d.length), Object.entries(c.mundo!).sort().map(([, w]) => w!.map((d) => d.length))]);
function year(c: Career, v: number): Career { for (let n = 0; !c.closed && n < 90; n++) { pump(c, v); c = advance(c, nextMatch(c) ? simulateMine(c).played : null); } assert.ok(c.closed); return c; }
/** El club propio, puesto en Primera antes de que se arme el año. */
function enPrimera(region: string): Career {
    let c = born(region); const i = c.div, k = c.divs[i].indexOf(ME); [c.divs[i][k], c.divs[0][9]] = [c.divs[0][9], ME]; c.div = 0;
    c = nextSeason(year(c, 97)); assert.equal(c.div, 0); return c;
}

test('se funda con diez clubes de todas las regiones, y nadie juega en dos lados', () => {
    const c = born(); assert.equal(c.cont.length, PLAZAS); assert.equal(new Set(c.cont.map(regionOf)).size, 7); assert.equal(new Set(todos(c)).size, todos(c).length);
    assert.equal(divisionName(-1, c), LIGA_MUNDIAL); for (const id of c.cont) assert.ok(levelOf(c, id) >= 84 && levelOf(c, id) <= 92, `${clubOf(c, id).name} ${levelOf(c, id)}`);
    assert.deepEqual(reparto(7), [2, 2, 2, 1, 1, 1, 1]); assert.deepEqual(born().cont, c.cont); assert.ok(sound(c));
});
test('cada año sube uno y baja uno, y ninguna división cambia de largo', () => {
    let c = born('ar'); const l = largos(c);
    for (let y = 0; y < 3; y++) {
        c = year(c, 40); const was = c.cont.slice(), l0 = others(c, true), last = l0.find((t) => t.id === 'continental')!.rows.at(-1)!.id, sube = l0.find((t) => t.id === 'sube-mundial')!;
        assert.equal(sube.ids.length, 7); c = nextSeason(c);
        assert.ok(c.cont.includes(sube.champion!)); assert.ok(!c.cont.includes(last)); assert.equal(c.cont.filter((id) => was.includes(id)).length, 9);
        const casa = regionOf(last) === 'ar' ? c.divs[0] : c.mundo![regionOf(last) as 'eu']![0]; assert.ok(casa.includes(last), 'vuelve a la Primera de su región');
        assert.equal(largos(c), l); assert.equal(new Set(todos(c)).size, todos(c).length);
    }
});
test('el campeón de Primera juega la copa por el ascenso, sube solo si la gana, y arriba baja solo el último', () => {
    let c = enPrimera('na'); assert.ok(porMundial(c)); assert.equal(c.cal.filter((d) => d.k === 'ascenso').length, 3);
    for (let y = 0; y < 6 && c.div === 0; y++) { c = year(c, 99); if (c.closed!.pos === 1) assert.equal(c.closed!.move, c.closed!.sube === 'Campeón' ? -1 : 0); else assert.equal(c.closed!.sube, undefined); assert.ok(sound(c)); c = nextSeason(c); }
    assert.equal(c.div, -1, 'con un plantel de 99 en seis años sube'); assert.equal(c.cont.filter((id) => id === ME).length, 1); assert.ok(trophies(c).some((t) => t.label === REPECHAJE));
    assert.equal(rounds(c).length, 18); assert.deepEqual(leagueOf(c), c.cont); assert.ok(c.cal.every((d) => d.k !== 'ascenso' && d.k !== 'conti'));
    c = year(c, 99); assert.equal(dropZone(c).length, 1); const pos = c.closed!.pos; c = nextSeason(c); assert.equal(!!c.champs, pos <= 4, 'los cuatro primeros van al Mundial de Clubes');
    while (c.div < 0) { const q = year(c, 30); assert.equal(q.closed!.move, q.closed!.pos === 10 ? 1 : 0); c = nextSeason(q); }
    assert.equal(c.div, 0); assert.ok(c.divs[0].includes(ME)); assert.equal(c.divs[0].length, 10); assert.ok(!c.cont.includes(ME)); assert.equal(new Set(todos(c)).size, todos(c).length);
});
test('el que no sale campeón no espera fechas ajenas', () => {
    let c = enPrimera('eu'); for (let n = 0; c.cal.slice(c.day).some((d) => d.k === 'liga') && n < 90; n++) { pump(c, 40); c = advance(c, nextMatch(c) ? simulateMine(c).played : null); }
    assert.notEqual(standings(c)[0].id, ME); assert.ok(!c.cal.slice(c.day).some((d) => d.k === 'ascenso'));
});
test('una partida de antes la suma al empezar el año que sigue', () => {
    let c = born('sa'); delete c.mun; c.cont = []; assert.ok(sound(c)); c = year(c, 50); assert.ok(!others(c, true).some((t) => t.id === 'sube-mundial'));
    c = nextSeason(c); assert.ok(c.mun); assert.equal(c.cont.length, PLAZAS); assert.equal(new Set(todos(c)).size, todos(c).length); assert.ok(c.news.some((q) => q.includes(LIGA_MUNDIAL)));
});
test('el hockey y el Modo carrera siguen como estaban', () => {
    const h = newCareer({ sport: 'hockey', gender: 'f', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 2 }); assert.ok(!h.mun); assert.equal(h.cont.length, 0);
    const r = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', 'ar-hindu-club')!, from: 'ar-hindu-club', league: 'ar-urba-top14', seed: 2 }); assert.ok(!r.mun);
});
test('al correrse un lugar, el club propio no paga el lugar del que vuelve', () => {
    const divs = [['a', 'b', 'ME'], ['c', 'd', 'e']], at = new Map(divs.flat().map((id, i) => [id, i])), puesto = (id: string) => at.get(id) ?? 99;
    const v = encajar(divs, divs, { vuelve: 'x', puesto, libre: () => 'z', quieto: 'ME' }); assert.deepEqual(v.divs, [['x', 'a', 'ME'], ['b', 'c', 'd']]); assert.equal(v.baja, 'b');
    assert.deepEqual(encajar(divs, divs, { sale: 'a', puesto, libre: () => 'z', quieto: 'ME' }).divs, [['b', 'ME', 'c'], ['d', 'e', 'z']]);
});
