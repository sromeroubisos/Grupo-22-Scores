/* Las ligas armadas a mano en las copas de América, las copas que se crean en la carrera y los cambios en cualquier división. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, leerBase } from '../data/base.ts';
import { applyDivisions, copaDeTodos, entran, leagueById, LEAGUES, type OwnDivision, type SharedCup } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { plansFor } from '../season/caminos.ts';
import { advance, copaFor, copasMias, cuposOf, editTour, escalera, extraName, ME, newCareer, nextMatch, nextSeason, olvidar, paisCopas, placesOf, plansOf, setFijos, setPath, shapeOfTour, siEsAhora, simulateMine, standings, sumarCopas, trophies, under, type Career } from '../season/club.ts';
import { conPropia, field, hasta, landOf, LANDS, openCupos, paisDe, rollYear, TOP, topOf } from '../season/cupos.ts';
import { fitForm } from '../season/comun.ts';
import type { Edit } from '../season/real.ts';
import { leagueZone } from '../season/zones.ts';

afterEach(() => applyDivisions('rugby', []));
const ARG = ['ar-urba-top14', 'ar-centro-top10', 'ar-litoral-top10', 'ar-noa-a', 'ar-oeste-oro', 'ar-urba-primera-a'].flatMap((id) => leagueById('rugby', id)!.clubs).filter((id, i, l) => l.indexOf(id) === i), CHI = leagueById('rugby', 'cl-top10')!.clubs;
const sum = (q: Record<string, number>) => LANDS.reduce((v, l) => v + q[l], 0);
/** Tres divisiones de 20, 16 y 12. */
function liga(cup?: SharedCup, clubs = ARG, sizes = [20, 16, 12]) {
    let at = 0; const d = sizes.map((n, i): OwnDivision => ({ id: `mia-t-${i}`, name: `Liga, ${i + 1}`, zone: 'Argentina', gender: 'm', up: i ? `mia-t-${i - 1}` : null, down: null, swap: i ? 2 : 0, clubs: clubs.slice(at, (at += n)), ...(cup && !i ? { cup } : {}), fmt: { laps: 1, cut: 8 } }));
    applyDivisions('rugby', d); return d;
}
const abrir = (league = 'mia-t-0', k = 1, seed = 4) => { const id = leagueById('rugby', league)!.clubs[k]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed }); };
/** Juega hasta el final del año o `n` fechas. `gana`: si gana todo. */
function go(c: Career, n = 500, gana?: boolean): Career {
    for (let i = 0; i < n && !c.closed; i++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const { played, rng } = simulateMine(c), h = (m.h === ME) === gana; if (gana !== undefined) played.result = { h: m.h, a: m.a, hs: h ? 40 : 3, as: h ? 3 : 40, ht: h ? 5 : 0, at: h ? 0 : 5, ...(m.knockout ? { w: h ? 0 as const : 1 as const } : {}) }; c = advance({ ...c, rng }, played);
    }
    return c;
}
const edit = (c: Career, o: Partial<Edit> = {}, i = c.div): Edit => { const q = shapeOfTour(c, i); return { league: q.league, add: [], out: [], ...o, fmt: { laps: q.laps as 1 | 2, cut: q.cut, ...o.fmt } }; };
const sana = (c: Career) => { assert.ok(sound(JSON.parse(JSON.stringify(c)))); const all = c.divs.flat(); assert.equal(new Set(all).size, all.length); assert.ok(c.divs[c.div].includes(ME)); };

test('una liga a mano da los lugares de su país: 32 y 32, y los de afuera no son de la liga', () => {
    liga(); const c = abrir(), q = cuposOf(c)!; assert.equal(paisCopas(c), 'ARG'); assert.equal(q.own!.league, 'mia-t-0'); assert.equal(sum(q.now.lib), 32); assert.equal(sum(q.now.sud), 32);
    const lib = q.now.lib.ARG, sud = q.now.sud.ARG; assert.ok(lib >= 4 && lib <= TOP && sud >= 4 && sud <= TOP);
    for (const [p, to] of [[1, 'Libertadores'], [lib, 'Libertadores'], [lib + 1, 'Sudamericana'], [lib + sud, 'Sudamericana'], [lib + sud + 1, null]] as const) assert.equal(copaFor(c, p, false), to, `puesto ${p}`);
    const suyos = new Set(leagueById('rugby', 'mia-t-0')!.clubs); for (const s of ['lib', 'sud'] as const) { const f = field(q, s, 'x'); assert.equal(f.length, 32); assert.equal(f.filter((id) => suyos.has(id)).length, q.now[s].ARG); assert.equal(f.filter((id) => !suyos.has(id) && landOf(id) === 'ARG').length, 0); }
    assert.match(leagueZone({ sport: 'rugby', gender: 'm', league: 'mia-t-0', cut: 0, n: 20, places: placesOf(c) } as never, 0)?.label ?? 'Libertadores', /Libertadores/);
    assert.deepEqual(plansOf(c).map((p) => p.path), [undefined, 'liga']); assert.equal(plansFor('rugby', 'm', 'mia-t-1').length, 2); assert.equal(cuposOf(setPath(c, 'liga'))!.own!.land, 'ARG');
});
test('también con una liga chilena, y una de varios países no entra', () => {
    liga(undefined, CHI, [10]); const c = abrir(); assert.equal(paisCopas(c), 'CHI'); const q = cuposOf(c)!; assert.equal(sum(q.now.lib), 32); assert.equal(sum(q.now.sud), 32); assert.equal(topOf('ARG', q), 14); assert.ok(q.now.lib.CHI + q.now.sud.CHI <= 9); sana(nextSeason(go(c)));
    assert.equal(paisDe(['prem', 'top14'].flatMap((id) => leagueById('rugby', id)!.clubs)), null); assert.equal(paisDe([...CHI.slice(0, 5), ...ARG.slice(0, 5)]), null);
});
test('en veinte años siempre suman 32 y la liga no pasa el tope ni se queda afuera', () => {
    for (const n of [4, 8, 20, 30]) { const own = { land: 'ARG', league: 'mia-t-0', ids: ARG.slice(0, n) }; liga(undefined, ARG, [n]); let q = conPropia(openCupos(), own, true);
        for (let y = 1; y <= 20; y++) { q = conPropia(rollYear(q, y, `s${n}`, '', { won: 0, lost: 0 }), own); for (const s of ['lib', 'sud'] as const) { assert.equal(sum(q.now[s]), 32); assert.ok(q.now[s].ARG <= TOP && q.now[s].ARG >= 1, `${n} ${s} ${q.now[s].ARG}`); } assert.ok(q.now.lib.ARG + q.now.sud.ARG <= n); assert.equal(new Set([...field(q, 'lib', 'z'), ...field(q, 'sud', 'z')]).size, 64); } }
});
test('el campeón juega la Libertadores al año siguiente y nunca se cruza con uno de su liga', () => {
    liga(); let c = go(abrir(), 500, true); assert.ok(c.closed); c = nextSeason(c); assert.equal(extraName(c), 'Libertadores'); assert.ok(c.cal.some((d) => d.k === 'campeones')); sana(c);
    const mios = new Set(c.divs.flat()); for (const id of c.champs!.rivals) assert.ok(!mios.has(id), id); assert.equal(c.real!.cupos!.own, undefined);
    c = go(c, 500, true); assert.equal(c.closed!.champs, 'Campeón'); assert.ok(trophies(c).some((t) => t.label === 'Libertadores'));
});
test('una carrera ya empezada las toma: este año si ya jugó otro, y si no, el que viene', () => {
    liga(); const vieja = (c: Career) => { const o = structuredClone(c); delete o.real!.cupos; if (o.champs) { o.champs = null; o.cal = o.cal.filter((d) => d.k !== 'campeones'); } o.news = []; return o; };
    const dos = go(vieja(nextSeason(go(abrir(), 500, true))), 3), o = sumarCopas(dos); assert.equal(extraName(o), 'Libertadores'); assert.equal(o.day, dos.day); assert.deepEqual(o.results, dos.results); assert.equal(o.cal.slice(0, o.day).some((d) => d.k === 'campeones'), false); assert.ok(o.news.some((t) => t.startsWith('Tu liga ahora da')), o.news.join()); sana(o);
    assert.equal(sumarCopas(o), o); const fin = nextSeason(go(o)); sana(fin);
    const uno = sumarCopas(go(vieja(abrir()), 4)); assert.equal(uno.champs ?? null, null); assert.ok(uno.real!.cupos); sana(uno); assert.equal(extraName(nextSeason(go(uno, 500, true))), 'Libertadores');
    applyDivisions('rugby', []); const real = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', ARG[0])!, from: ARG[0], league: 'ar-urba-top14', seed: 2 }); assert.equal(sumarCopas(real), real);
});
test('los lugares se pueden elegir y quedan fijos', () => {
    liga(); let c = setFijos(abrir(), { lib: 3, sud: 5 }); assert.deepEqual(c.real!.fijos, { lib: 3, sud: 5 }); assert.equal(copaFor(c, 3, false), 'Libertadores'); assert.equal(copaFor(c, 4, false), 'Sudamericana'); assert.equal(copaFor(c, 9, false), null);
    for (let y = 0; y < 3; y++) { c = nextSeason(go(c)); const q = placesOf(c).cupos!; assert.deepEqual([q.now.lib.ARG, q.now.sud.ARG], [3, 5]); assert.equal(sum(q.now.lib), 32); assert.equal(sum(q.now.sud), 32); sana(c); }
    assert.equal(setFijos(c, { lib: 99, sud: 0 }).real!.fijos!.lib, hasta(cuposOf(c)!, 'ARG')); assert.equal(setFijos(c, null).real!.fijos, undefined);
});
test('la copa de todo el país reparte los lugares de arriba para abajo y siempre entra la que la organiza', () => {
    const l = [{ id: 'a', n: 30 }, { id: 'b', n: 36 }, { id: 'c', n: 22 }, { id: 'd', n: 24 }, { id: 'e', n: 40 }], q = copaDeTodos('Copa', 'a', l), total = (x: SharedCup) => l.reduce((v, d) => v + (x.por?.[d.id] === undefined ? 0 : x.por[d.id] || d.n), 0);
    assert.deepEqual(q.por, { a: 0, b: 17, c: 9, d: 4, e: 4 }); assert.equal(total(q), 64); assert.deepEqual(q.with, ['b', 'c', 'd', 'e']);
    const abajo = copaDeTodos('Copa', 'e', l); assert.equal(total(abajo), 64); assert.ok(entran(abajo, 'e') >= 4); assert.ok(!abajo.with.includes('e') && abajo.with.includes('a')); assert.equal(copaDeTodos('Copa', 'a', [{ id: 'a', n: 10 }]).with.length, 0);
});
test('ganar la copa del país lleva a la Libertadores', () => {
    const d = liga(); liga({ ...copaDeTodos('Copa Argentina', d[0].id, d.map((x) => ({ id: x.id, n: x.clubs.length }))), lib: true }); let c = abrir('mia-t-0', 1); assert.deepEqual(copasMias(c).map((q) => [q.k, q.name, q.lib, q.juega]), [['local', 'Copa Argentina', true, true]]);
    for (let n = 0; n < 200 && !c.closed; n++) { const k = c.cal[c.day]?.k; c = go(c, 1, k === 'local'); } assert.equal(c.closed!.local, 'Campeón'); assert.equal(c.closed!.copaN, 'Copa Argentina'); assert.ok(standings(c).findIndex((r) => r.id === ME) > 15); const o = nextSeason(c); assert.equal(extraName(o), 'Libertadores'); sana(o); assert.ok(trophies(o).some((t) => t.label === 'Copa Argentina'));
    // Si la gana otro, su lugar es de él.
    let z = abrir('mia-t-0', 1, 9); z = go(z, 500, false); assert.ok(z.closed); sana(nextSeason(z));
});
test('una copa nueva con el año empezado no toca la tabla; la que ya tiene partidos no se cambia', () => {
    liga(); const c = go(abrir(), 4), sola = { name: 'Copa de la Liga', with: [] }, e = edit(c, { fmt: { cups: { cup: sola, inter: null, cup3: null, cup4: null } } }); assert.equal(siEsAhora(c, e), 'sigue');
    const o = editTour(c, e, true); assert.deepEqual(o.results, c.results); assert.equal(o.day, c.day); assert.ok(o.local); assert.equal(o.cal.filter((d) => d.k === 'liga').length, c.cal.filter((d) => d.k === 'liga').length); assert.equal(o.cal.slice(0, o.day).some((d) => d.k === 'local'), false); sana(o);
    const luego = editTour(c, e); assert.equal(luego.local ?? null, null); const n = nextSeason(go(luego)); assert.ok(n.local); sana(n);
    let p = o; while (!p.local!.ko.length) p = go(p, 1); assert.equal(siEsAhora(p, edit(p, { fmt: { cups: { cup: null } } })), 'empieza'); assert.equal(siEsAhora(p, edit(p, { fmt: { cups: { cup: sola, cup3: { name: 'Otra', with: [], top: 4 } } } })), 'sigue');
    const fin = go(o); assert.ok(fin.closed!.local); sana(nextSeason(fin));
});
test('cuatro copas a la vez, cada una en su lugar del año, con el club propio invitado el primer año', () => {
    liga(); const cups = { cup: { name: 'Una', with: [] }, inter: { name: 'Dos', with: ['cl-top10'], top: 4, groups: 2 }, cup3: { name: 'Tres', with: ['mia-t-1'], por: { 'mia-t-0': 6, 'mia-t-1': 2 } }, cup4: { name: 'Cuatro', with: [], top: 4 } } as const;
    let c = editTour(abrir('mia-t-0', 19), edit(abrir('mia-t-0', 19), { fmt: { cups: structuredClone(cups) as never } })); assert.deepEqual(copasMias(c).map((q) => [q.name, q.juega]), [['Una', true], ['Dos', true], ['Tres', true], ['Cuatro', true]]); sana(c);
    assert.equal(fitForm(8, { groups: 2 }).groups, 2); c = go(c, 500, true); const h = c.closed!; assert.equal(h.local, 'Campeón'); assert.deepEqual(h.inter, ['Dos', 'Campeón']); assert.deepEqual(h.mas, [['Tres', 'Campeón'], ['Cuatro', 'Campeón']]); const t = trophies(c).map((q) => q.label); for (const n of ['Una', 'Dos', 'Tres', 'Cuatro']) assert.ok(t.includes(n), n);
    sana(nextSeason(c)); const flojo = nextSeason(go(editTour(abrir('mia-t-0', 19), edit(abrir('mia-t-0', 19), { fmt: { cups: structuredClone(cups) as never } })), 500, false)); assert.equal(copasMias(flojo).some((q) => q.name === 'Cuatro' && q.juega), false);
});
test('se puede cambiar cualquier división: vale el año que viene, o ya si no empezó', () => {
    liga(); const c = abrir('mia-t-1'); assert.deepEqual(escalera(c).map((q) => q.name), ['Liga, 1', 'Liga, 2', 'Liga, 3'].map((n) => escalera(c).find((q) => q.name.endsWith(n.slice(-1)))!.name)); assert.ok(under(c, 0)!.ids.includes(ME));
    const ya = editTour(c, edit(c, { fmt: { cut: 4 }, up: undefined, down: 3 }, 0)); assert.equal(shapeOfTour(ya, 0).cut, 4); assert.equal(shapeOfTour(ya, 0).down, 3); assert.equal(shapeOfTour(ya).cut, 8); assert.equal(ya.real!.otras, undefined); sana(ya);
    const mitad = go(c, 5), e = editTour(mitad, edit(mitad, { fmt: { cut: 2 } }, 2)); assert.equal(e.day, mitad.day); assert.ok(e.real!.otras!['mia-t-2']); assert.equal(shapeOfTour(e, 2).cut, 2); sana(e); assert.equal(olvidar(e, 'mia-t-2').real!.otras, undefined);
    const dos = editTour(e, edit(e, { fmt: { cut: 4 } })), n = nextSeason(go(dos)); assert.equal(shapeOfTour(n, 2).cut, 2); assert.equal(shapeOfTour(n, n.real!.tiers.findIndex((t) => t.id === 'mia-t-1')).cut, 4); assert.equal(n.real!.otras, undefined); sana(n);
    const mas = nextSeason(go(editTour(mitad, edit(mitad, { size: 24 }, 0)))); assert.equal(mas.divs[0].length, 24); sana(mas); assert.equal(editTour(c, { ...edit(c), league: 'no-existe' }), c);
});
test('las cuatro copas viajan en la base de datos y una rara no entra', () => {
    const d = liga({ name: 'Copa Argentina', with: ['mia-t-1'], por: { 'mia-t-0': 0, 'mia-t-1': 12 }, lib: true }), q = { ...d[0], cup3: { name: 'Otra', with: [], top: 4 } }, r = leerBase(armarBase('rugby', 'Prueba', { edits: [], teams: [], divisions: [q, d[1], d[2]] })); assert.ok(r.ok); if (!r.ok) return;
    assert.deepEqual(r.base.divisions[0].cup, d[0].cup); assert.equal(r.base.divisions[0].cup3!.name, 'Otra'); applyDivisions('rugby', r.base.divisions); assert.equal(LEAGUES.rugby.find((l) => l.id === 'mia-t-0')!.cup!.por!['mia-t-1'], 12);
    assert.equal(leerBase(armarBase('rugby', 'Prueba', { edits: [], teams: [], divisions: [{ ...q, cup: { ...d[0].cup!, por: { 'mia-t-1': -3 } } }, d[1], d[2]] })).ok, false);
});
