import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { inventClub } from '../data/invent.ts';
import { applyDivisions, editOf, leagueById, LEAGUES, originalLeague, spotsIn, systemOf, tops, zoneOf, type OwnDivision } from '../data/leagues.ts';
import { applyEdits, BENCH, defaultTactics, findClub, FULL, genericSquad, STARTERS, toMatchTeam, type Club, type Sport } from '../data/model.ts';
import { advance as go, clubOf, devClubs, divisionName, editTour, hasTier, leagueOf, levelOf, localName, ME, newCareer, nextMatch, nextSeason, planDev, planDivision, purse, simulateMine, standings, teamFor, type Career } from '../season/club.ts';
import { others } from '../season/club.ts';
import { sound } from '../season/backup.ts';
import { newLeague, reformat, restarts } from '../season/custom.ts';

const clubs = (n: number, land = 'ARG', level = 40, sport: Sport = 'rugby'): Club[] => { const l: Club[] = []; for (let i = 0; i < n; i++) l.push(inventClub(sport, 'm', land, level + (i % 4), `prueba-${land}-${i}`, l.map((q) => q.name))); return l; };
const put = (teams: Club[], list: OwnDivision[]) => { applyEdits('rugby', [], teams); applyDivisions('rugby', list); };
const mine = (l: Club[], o: Partial<OwnDivision> = {}): OwnDivision => ({ id: 'mia-1', name: 'Zona Sierras', zone: 'Córdoba', gender: 'm', up: 'ar-centro-super9b', swap: 1, down: null, clubs: l.map((q) => q.id), ...o });
/** Una fecha: la propia se simula. */
const advance = (c: Career): Career => { if (!nextMatch(c)) return go(c, null); const q = simulateMine(c); return go({ ...c, rng: q.rng }, q.played); };
const year = (c: Career) => { let n = 0; while (!c.closed && n++ < 90) c = advance(c); assert.ok(c.closed); return c; };
afterEach(() => put([], []));

test('un club inventado es genérico, no repite nombre y sale siempre igual', () => {
    const l = clubs(20); assert.equal(new Set(l.map((q) => q.name)).size, 20); assert.equal(new Set(l.map((q) => q.id)).size, 20);
    assert.deepEqual(l, clubs(20));
    for (const q of l) { assert.ok(!findClub('rugby', q.id)); assert.ok(q.short.length >= 2, q.name); }
});
test('los 30 de un equipo creado son inventados, con nombres del lugar, y al partido van 23', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const land of ['ARG', 'URU', 'JPN']) {
        const l = genericSquad(sport, 'x', 60, 'm', sport === 'rugby' ? 'xv' : '433', land);
        assert.equal(l.length, FULL); assert.equal(new Set(l.map((p) => p.id)).size, FULL);
        const m = toMatchTeam(sport, { id: 'propio-a', name: 'A', short: 'AAA', kit: { a: '#000000', b: '#ffffff', shorts: '#000000', pattern: 'liso' }, level: 60, gender: 'm', group: 'propio', land, squad: l });
        assert.equal(m.players.length, STARTERS[sport] + BENCH[sport]);
    }
});
test('una división nueva se cuelga de la liga elegida, y sin ella todo vuelve a ser como era', () => {
    const before = JSON.stringify(systemOf('rugby', 'ar-centro-top10')), l = clubs(8);
    put(l, [mine(l)]);
    const sys = systemOf('rugby', 'ar-centro-top10'); assert.ok(sys.some((q) => q.id === 'mia-1' && q.up === 'ar-centro-super9b')); assert.equal(zoneOf(l[0].id), 'Córdoba');
    put(l, []); assert.equal(JSON.stringify(systemOf('rugby', 'ar-centro-top10')), before); assert.equal(zoneOf(l[0].id), '');
});
test('entre dos ligas, la de abajo pasa a subir a la nueva', () => {
    const l = clubs(6); put(l, [mine(l, { up: 'ar-centro-top10', down: 'ar-centro-super9b' })]);
    assert.equal(leagueById('rugby', 'ar-centro-super9b')!.up, 'mia-1'); assert.equal(leagueById('rugby', 'mia-1')!.up, 'ar-centro-top10');
    assert.ok(spotsIn('rugby', 'ar-centro-top10').some((q) => q.up.id === 'mia-1' && q.down?.id === 'ar-centro-super9b'));
});
test('el club real que se pasa a la división nueva deja la suya', () => {
    const l = clubs(5), was = leagueById('rugby', 'ar-centro-super9b')!.clubs[8]; put(l, [mine(l, { clubs: [...l.map((q) => q.id), was] })]);
    assert.ok(!leagueById('rugby', 'ar-centro-super9b')!.clubs.includes(was)); assert.equal(systemOf('rugby', 'mia-1').filter((q) => q.clubs.includes(was)).length, 1);
});
test('una liga nueva sin nada arriba queda como la más alta de su zona', () => {
    const l = clubs(6, 'URU'); put(l, [mine(l, { up: null, zone: 'Uruguay' })]);
    assert.ok(tops('rugby', 'm').some((q) => q.id === 'mia-1')); assert.equal(systemOf('rugby', 'mia-1').length, 1);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: l[0], from: l[0].id, league: 'mia-1', seed: 5 }); c = nextSeason(year(c)); assert.equal(c.season, 2); assert.equal(c.real!.tiers.length, 1);
});
test('se juega una carrera en la división nueva: se asciende, se desciende y el que gana sube', () => {
    const l = clubs(8, 'VEN', 38); put(l, [mine(l, { up: 've-liga', zone: 'Venezuela', swap: 2 })]);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { ...l[0] }, from: l[0].id, league: 'mia-1', seed: 11 });
    assert.equal(c.real!.tiers.length, 2); assert.equal(divisionName(c.div, c), 'Zona Sierras'); assert.equal(leagueOf(c).length, 8);
    const size = c.divs.map((d) => d.length); let moved = 0;
    for (let y = 0; y < 3; y++) { const was = c.divs.map((d) => new Set(d)); c = nextSeason(year(c)); assert.deepEqual(c.divs.map((d) => d.length), size); if (c.divs[0].some((id) => !was[0].has(id))) moved++; assert.ok(c.divs.flat().includes(ME)); }
    assert.ok(moved >= 2); assert.ok(sound(JSON.parse(JSON.stringify(c))));
});
test('una copa en común junta a los clubes de las dos ligas', () => {
    const l = clubs(8, 'VEN', 38), cup = { name: 'Copa del Este', with: ['ve-liga'] }; put(l, [mine(l, { up: 've-liga', zone: 'Venezuela', cup })]);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: l[0], from: l[0].id, league: 'mia-1', seed: 3 });
    assert.ok(c.local); assert.equal(localName(c, c.div), 'Copa del Este');
    const all = [...c.local.byes, ...c.local.pairs.flat()]; assert.equal(new Set(all).size, c.divs.flat().length); assert.ok(all.includes(ME));
    // Cambiar el formato antes de la primera fecha no se lleva las fechas de esa copa.
    const cups = c.cal.filter((q) => q.k === 'local').length, e = editTour(c, { league: 'mia-1', fmt: { laps: 1 }, add: [], out: [] }); assert.ok(cups > 1); assert.equal(e.cal.filter((q) => q.k === 'local').length, cups); assert.ok(year(e).closed!.local);
    c = year(c); assert.ok(c.closed!.local); assert.ok(purse(c) > 0);
    // Desde la otra liga también se juega.
    const top = leagueById('rugby', 've-liga')!.clubs[0], d = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', top)!, from: top, league: 've-liga', seed: 3 }); assert.equal(localName(d, d.div), 'Copa del Este'); assert.ok(d.local);
});
test('una copa con una liga de otro país trae a los de afuera, y si no la juego se juega igual', () => {
    const l = clubs(6, 'ARG', 38), cup = { name: 'Copa del Río', with: ['uy-primera'] }; put(l, [mine(l, { cup })]);
    const c = newCareer({ sport: 'rugby', gender: 'm', club: l[0], from: l[0].id, league: 'mia-1', seed: 3 }); assert.equal(c.local!.byes.length + c.local!.pairs.flat().length, 6 + leagueById('rugby', 'uy-primera')!.clubs.length);
    const from = leagueById('rugby', 'ar-centro-top10')!.clubs[0], d = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', from)!, from, league: 'ar-centro-top10', seed: 3 });
    assert.equal(d.local, null); assert.ok(others(d).some((t) => t.name === 'Copa del Río'));
});
test('una carrera empezada suma la división el año que viene y la puede sacar', () => {
    const l = clubs(6), from = leagueById('rugby', 'ar-centro-top10')!.clubs[2]; put(l, []);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', from)!, from, league: 'ar-centro-top10', seed: 9 }); const d = mine(l); put(l, [d]);
    // Sin jugar nada, entra enseguida.
    assert.ok(hasTier(planDivision(c, d), 'mia-1'));
    c = advance(c); c = planDivision(c, d); assert.ok(!hasTier(c, 'mia-1')); assert.equal(c.real!.plan!.add.length, 1); assert.equal(planDivision(c, d, true).real!.plan, undefined);
    c = nextSeason(year(c)); assert.ok(hasTier(c, 'mia-1')); assert.ok(others(c).some((t) => t.name === 'Zona Sierras'));
    c = advance(c); c = planDivision(c, d, true); c = nextSeason(year(c)); assert.ok(!hasTier(c, 'mia-1')); assert.ok(sound(JSON.parse(JSON.stringify(c)))); c = nextSeason(year(c)); assert.equal(c.season, 4);
});
test('Mi Club suma la división de Desarrollo: arranca ahí o en la última de siempre', () => {
    const l = clubs(4); put(l, []);
    const base = { sport: 'rugby' as const, gender: 'm' as const, club: { id: ME, name: 'Prueba', short: 'PRU', kit: l[0].kit, level: 50, gender: 'm' as const, group: 'propio' as const }, seed: 21 };
    const plain = newCareer(base), low = newCareer({ ...base, dev: { clubs: l.map((q) => q.id), here: true } }), high = newCareer({ ...base, dev: { clubs: l.map((q) => q.id), here: false } });
    assert.equal(low.divs.length, plain.divs.length + 1); assert.equal(low.div, plain.divs.length); assert.equal(low.dev, low.div); assert.equal(high.div, plain.div); assert.equal(divisionName(low.div, low), 'División de Desarrollo');
    for (const c of [low, high]) { assert.equal(c.divs[c.dev!].length, c.divs[0].length); for (const q of l) assert.ok(c.divs[c.dev!].includes(q.id)); for (const id of c.divs.flat()) assert.notEqual(clubOf(c, id).name, 'Club invitado', id); assert.ok(c.local || c.conti); assert.equal(purse(c) <= purse(plain), true); }
    assert.equal(purse(high), purse(plain));
    let c = low; const size = c.divs.map((d) => d.length); for (let y = 0; y < 3; y++) { c = nextSeason(year(c)); assert.deepEqual(c.divs.map((d) => d.length), size); }
    assert.ok(sound(JSON.parse(JSON.stringify(c))));
});
test('Mi Club empezado suma la división el año que viene, y los clubes nuevos reemplazan a los inventados', () => {
    const l = clubs(3), all = [...l, inventClub('rugby', 'm', 'JPN', 40, 'lejos')]; put(all, []);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { id: ME, name: 'Prueba', short: 'PRU', kit: l[0].kit, level: 50, gender: 'm', group: 'propio' }, seed: 22 });
    assert.deepEqual(devClubs(c, all).map((q) => q.id), l.map((q) => q.id));
    c = advance(c); c = planDev(c, [l[0].id]); assert.equal(c.dev, undefined); c = nextSeason(year(c)); assert.ok(c.dev !== undefined && c.divs[c.dev].includes(l[0].id)); const n = c.divs[c.dev!].length;
    c = planDev(c, [l[1].id, l[2].id]); assert.equal(c.divs[c.dev!].length, n); assert.ok(c.divs[c.dev!].includes(l[1].id)); assert.ok(standings(c).length);
    // Borrado de la lista, el club sigue en la partida con su nombre.
    put([], []); assert.equal(clubOf(c, l[1].id).name, l[1].name);
});
test('cambiar una liga propia: solo el corte no la reinicia', () => {
    const ids = leagueById('rugby', 'ar-centro-top10')!.clubs.slice(0, 8), l = newLeague({ name: 'L', sport: 'rugby', gender: 'm', teams: ids.slice(0, 6), humans: [ids[0]], legs: 1, playoff: 2 } as Parameters<typeof newLeague>[0], 4);
    const same = { teams: l.teams, humans: [ids[1]], legs: 1 as const, playoff: 4 as const }; assert.ok(!restarts(l, same)); assert.equal(reformat(l, same, 9).playoff, 4); assert.equal(reformat(l, same, 9).rng, l.rng);
    const more = { ...same, teams: ids }; assert.ok(restarts(l, more)); const o = reformat(l, more, 9); assert.equal(o.teams.length, 8); assert.equal(o.results.length, 0); assert.equal(o.champion ?? null, null);
});

test('un club creado entra a Mi Club con jugadores genéricos y nivel bajo, tenga lo que tenga en el editor', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) {
        const gender = 'm' as const, stars = genericSquad(sport, 'x', 95, gender, sport === 'rugby' ? 'xv' : '433').map((q) => ({ ...q, first: 'Crack', last: `Editado${q.id}` }));
        const own: Club = { id: 'propio-crack', name: 'Crack', short: 'CRA', kit: { a: '#000000', b: '#ffffff', shorts: '#000000', pattern: 'liso' }, level: 95, gender, group: 'propio', land: 'ARG', squad: stars, tactics: defaultTactics(sport) };
        applyEdits(sport, [], [own]);
        const c = newCareer({ sport, gender, seed: 9, club: { id: ME, name: 'Mío', short: 'MIO', kit: own.kit, level: 50, gender, group: 'propio' }, dev: { clubs: [own.id], here: true } }), t = teamFor(c, own.id);
        const rest = c.divs[c.dev!].filter((id) => id !== ME && id !== own.id).map((id) => levelOf(c, id)), at = levelOf(c, own.id);
        assert.ok(at <= Math.max(...rest) + 6 && at >= Math.min(...rest) - 6, `${sport}: ${at} contra ${Math.min(...rest)} a ${Math.max(...rest)}`);
        assert.ok(t.players.every((q) => !q.last.startsWith('Editado'))); assert.equal(t.name, 'Crack');
        assert.ok(clubOf(c, own.id).squad === undefined);
        applyEdits(sport, [], []);
    }
});

/* ---------- las ligas del juego, cambiadas ---------- */
const TOP = 'ar-centro-top10', LOW = 'ar-centro-super9b', cambiada = (id: string, o: Partial<OwnDivision> = {}): OwnDivision => ({ ...editOf(originalLeague('rugby', id)!), ...o });
test('una liga del juego se cambia y, sin el cambio, vuelve a ser la original', () => {
    const before = JSON.stringify(LEAGUES.rugby), l = clubs(1), was = originalLeague('rugby', TOP)!, up = originalLeague('rugby', LOW)!.clubs[0], ids = [...was.clubs.slice(1), up, l[0].id];
    put(l, [cambiada(TOP, { name: 'Mi Top', clubs: ids })]);
    const q = leagueById('rugby', TOP)!; assert.equal(q.name, 'Mi Top'); assert.deepEqual(q.clubs, ids); assert.equal(q.own, undefined); assert.ok(zoneOf(l[0].id));
    assert.ok(!leagueById('rugby', LOW)!.clubs.includes(up), 'el que sube deja la suya'); assert.equal(leagueById('rugby', LOW)!.up, TOP);
    const c = newCareer({ sport: 'rugby', gender: 'm', club: l[0], from: l[0].id, league: TOP, seed: 4 }); assert.equal(divisionName(c.div, c), 'Mi Top'); assert.equal(leagueOf(c).length, ids.length); assert.ok(sound(JSON.parse(JSON.stringify(nextSeason(year(c))))));
    put(l, []); assert.equal(JSON.stringify(LEAGUES.rugby), before);
});
test('si dos ligas cambiadas quieren al mismo club, se queda con la última, y ninguna queda sin torneo', () => {
    const x = originalLeague('rugby', LOW)!.clubs[0], a = cambiada(TOP, { clubs: [...originalLeague('rugby', TOP)!.clubs, x] }), b = cambiada(LOW), en = () => systemOf('rugby', TOP).filter((q) => q.clubs.includes(x)).map((q) => q.id);
    put([], [b, a]); assert.deepEqual(en(), [TOP]); put([], [a, b]); assert.deepEqual(en(), [LOW]);
    put([], [cambiada(TOP, { clubs: [...originalLeague('rugby', TOP)!.clubs, ...originalLeague('rugby', LOW)!.clubs] })]);
    for (const q of systemOf('rugby', TOP)) assert.ok(q.clubs.length >= 4, q.id); const all = systemOf('rugby', TOP).flatMap((q) => q.clubs); assert.equal(new Set(all).size, all.length);
});
test('una división propia se cuelga igual de una liga cambiada', () => {
    const l = clubs(6); put(l, [mine(l), cambiada(LOW, { name: 'Otra' })]);
    assert.equal(leagueById('rugby', 'mia-1')!.up, LOW); assert.equal(leagueById('rugby', LOW)!.name, 'Otra');
});
