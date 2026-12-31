import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armarBase, claseDe, leerBase } from '../data/base.ts';
import { applyDivisions, DE_FRANQUICIAS, leagueById, systemOf } from '../data/leagues.ts';
import { applyEdits, findClub, type Club } from '../data/model.ts';
import { ligaConContrato } from '../data/profesional.ts';
import { advance, autoLineup, canDraft, ME, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';
import { armarTorneo, crearVarias, enDivisiones, ocupadosDe, plantelDe } from '../season/franquicias.ts';
import { clubsOfZone, fullName, SIZE, zonasDe, ZONES } from '../season/plantel.ts';
import { FINAS, mundo } from '../season/zonas.ts';

const LANDS: Record<string, string> = { sra: 'ARG', 'super-rugby': 'NZL', 'currie-premier': 'RSA', supercopa: 'ESP', urc: 'IRL', 'us-mlr': 'USA' };
const varias = (torneo: string, n: number, zonas = zonasDe(LANDS[torneo]).map((z) => z.id)) => crearVarias({ seed: 'p', torneo, zonas, cuantas: n, ocupados: ocupadosDe(torneo, []), nombres: [] });
const cada = (n: number) => Array.from({ length: n }, (_, i) => ({ swap: i ? 2 : 0, ac: 0 }));
const poner = (teams: Club[], n: number, torneo = 'sra') => { applyEdits('rugby', [], teams); const d = armarTorneo({ torneo, name: 'Mi torneo', divs: enDivisiones(ocupadosDe(torneo, teams.map((t) => t.id)), n), code: 'pru', cada: cada(n) }); applyDivisions('rugby', d); return d; };
const sacar = () => { applyDivisions('rugby', []); applyEdits('rugby', [], []); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 80) { if (!nextMatch(c)) c = advance(c, null); else { const q = autoLineup(c), r = simulateMine(q); c = advance({ ...q, rng: r.rng }, r.played); } } assert.ok(c.closed); return c; };

test('las regiones del mundo existen y no se repiten', () => {
    assert.equal(new Set([...ZONES, ...FINAS, ...mundo()].map((z) => z.id)).size, ZONES.length + FINAS.length + mundo().length);
    for (const z of FINAS) { assert.ok(ZONES.some((q) => q.id === z.de), z.id); assert.ok(z.clubs!.length >= 2, z.id); for (const id of z.clubs!) assert.ok(findClub('rugby', id), `${z.id}: ${id}`); }
    for (const de of new Set(FINAS.map((z) => z.de))) { const l = FINAS.filter((z) => z.de === de).flatMap((z) => z.clubs!); assert.equal(new Set(l).size, l.length, `${de}: un club en dos lugares`); }
    for (const z of mundo()) if (z.leagues.length) assert.ok(clubsOfZone(z).length >= 4, z.id);
    for (const z of mundo()) for (const id of z.leagues) assert.ok(leagueById('rugby', id), `${z.id}: ${id}`);
});
test('en cada torneo se crean franquicias completas, sin repetir jugadores ni nombres, y siempre igual', () => {
    for (const t of DE_FRANQUICIAS) {
        const l = varias(t, 6), all = l.flatMap((c) => c.squad!.map(fullName)); assert.equal(new Set(l.map((c) => c.name)).size, 6, t); assert.equal(new Set(l.map((c) => c.id)).size, 6, t);
        for (const c of l) { assert.ok(c.squad!.length >= SIZE, `${t} ${c.squad!.length}`); assert.equal(new Set(c.squad!.map((p) => p.id)).size, c.squad!.length); }
        assert.ok(new Set(all).size >= all.length * 0.97, `${t}: ${new Set(all).size} de ${all.length}`);
        assert.deepEqual(varias(t, 6).map((c) => c.squad!.map(fullName)), l.map((c) => c.squad!.map(fullName)));
    }
});
test('la región pone la gente: dos regiones dan planteles distintos y Buenos Aires arma mejor que Paraguay', () => {
    const [ba, py] = varias('sra', 2, ['ar-bsas', 'par']); assert.ok(ba.level > py.level, `${ba.level} ${py.level}`); assert.equal(ba.zona, 'ar-bsas'); assert.equal(py.land, 'PAR');
    const q = plantelDe({ seed: 'x', zona: 'nz-otago', torneo: 'super-rugby', ocupados: [] }); assert.ok(q.every((p) => p.from));
});
test('veinte franquicias en cuatro divisiones: se juegan dos temporadas, con ascensos, y el torneo del juego no cambia', () => {
    const antes = JSON.stringify(leagueById('rugby', 'sra')), l = varias('sra', 20), d = poner(l, 4);
    try {
        assert.equal(d.length, 4); assert.deepEqual(d.map((x) => x.clubs.length), [7, 7, 7, 6]); assert.equal(JSON.stringify(leagueById('rugby', 'sra')), antes);
        assert.equal(systemOf('rugby', d[0].id).length, 4); for (const x of d) assert.ok(ligaConContrato('rugby', x.id, x.clubs), x.name);
        const mia = l.find((c) => d[3].clubs.includes(c.id))!; let c = newCareer({ sport: 'rugby', gender: 'm', seed: 4, league: d[3].id, from: mia.id, club: findClub('rugby', mia.id)! });
        assert.equal(c.divs.length, 4); assert.equal(c.div, 3); assert.ok(canDraft(c)); assert.equal(c.squad.length, SIZE);
        for (let i = 0; i < 2; i++) { c = nextSeason(season(c)); assert.equal(new Set(c.divs.flat()).size, 27); assert.ok(c.divs.flat().includes(ME)); assert.deepEqual(c.divs.map((x) => x.length), [7, 7, 7, 6]); }
    } finally { sacar(); }
});
test('una franquicia nueva también entra en la división que se elija', () => {
    const d = poner(varias('us-mlr', 7), 3, 'us-mlr');
    try { const c = newCareer({ sport: 'rugby', gender: 'm', seed: 4, league: d[2].id, land: 'USA', club: { id: ME, name: 'Nueva', short: 'NUE', kit: { a: '#111111', b: '#ffffff', shorts: '#111111', pattern: 'aros' }, level: 50, gender: 'm', group: 'propio' } }); assert.equal(c.div, 2); assert.equal(c.divs[2].length, 5); } finally { sacar(); }
});
test('se publica y se baja entero: divisiones, regiones, planteles y de qué torneo sale', () => {
    const l = varias('sra', 20), d = poner(l, 4);
    try {
        const q = { teams: l, edits: [], divisions: d }; assert.equal(claseDe(q), 'formato'); const text = armarBase('rugby', 'Mi torneo', q); assert.ok(text.length < 4e5, `${text.length}`);
        const r = leerBase(text); assert.ok(r.ok, r.ok ? '' : (r as { why: string }).why); assert.equal(r.base.divisions[0].fran, 'sra'); assert.equal(r.base.teams[3].zona, l[3].zona); assert.equal(r.base.teams.length, 20);
        assert.ok(!leerBase(text.replaceAll('"fran":"sra"', '"fran":"top14"')).ok);
    } finally { sacar(); }
});
test('no hay tope: ciento veinte franquicias, todas completas, se reparten en las divisiones que se quieran y se pueden subir', () => {
    const l = varias('sra', 120), d = poner(l, 10);
    try {
        for (const c of l) assert.equal(c.squad!.length, SIZE); assert.equal(new Set(l.map((c) => c.id)).size, 120); assert.equal(new Set(l.map((c) => c.name)).size, 120);
        assert.equal(d.length, 10); assert.equal(d.flatMap((x) => x.clubs).length, 127); const r = leerBase(armarBase('rugby', 'Enorme', { teams: l, edits: [], divisions: d })); assert.ok(r.ok, r.ok ? '' : (r as { why: string }).why);
        const c = newCareer({ sport: 'rugby', gender: 'm', seed: 4, league: d[9].id, from: d[9].clubs[0], club: findClub('rugby', d[9].clubs[0])! }); assert.equal(c.divs.length, 10); assert.equal(season(c).season, 1);
    } finally { sacar(); }
});
test('una región chica sola también da muchas: cuando se acaba la gente, los que faltan son inventados', () => { for (const c of varias('sra', 12, ['par'])) { assert.equal(c.squad!.length, SIZE); assert.ok(c.level > 55 && c.level < 75, `${c.level}`); } });
test('una franquicia puede ser de cualquier país en cualquier torneo, y de una provincia', () => {
    for (const [torneo, zona, land] of [['urc', 'es-este', 'ESP'], ['urc', 'ar-nea-chaco', 'ARG'], ['super-rugby', 'ar-patagonia-austral', 'ARG'], ['super-rugby', 'fr-occitania', 'FRA'], ['supercopa', 'nz-taranaki', 'NZL'], ['us-mlr', 'us-florida', 'USA'], ['sra', 'pais-ken', 'KEN']] as const) {
        const [c] = varias(torneo, 1, [zona]); assert.equal(c.land, land); assert.equal(c.squad!.length, SIZE); assert.equal(new Set(c.squad!.map(fullName)).size, SIZE); assert.ok(c.level > 50, `${torneo} ${zona} ${c.level}`);
    }
});
test('a un torneo entran clubes de otros países y equipos históricos, y se juega entero', () => {
    const ids = [...leagueById('rugby', 'super-rugby')!.clubs, 'club-jaguares', 'club-sunwolves', ...leagueById('rugby', 'es-dh')!.clubs.slice(0, 2), ...leagueById('rugby', 'ar-urba-top14')!.clubs.slice(0, 3)], divs = armarTorneo({ torneo: 'super-rugby', name: 'Mezcla', divs: enDivisiones(ids, 2), code: 'mz', cada: [{ swap: 0, ac: 0 }, { swap: 1, ac: 0 }] });
    applyDivisions('rugby', divs);
    try { const c = newCareer({ sport: 'rugby', gender: 'm', seed: 9, league: divs[0].id, from: divs[0].clubs[0], club: findClub('rugby', divs[0].clubs[0])! }); assert.equal(c.divs.flat().length, ids.length); assert.equal(season(c).season, 1); } finally { sacar(); }
});
