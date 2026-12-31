import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { apropiar, armarBase, contar, FORMATO_BASE, leerBase, loMio, MAX_BASE, ponerBase, sacarBase, type Armado, type Base } from '../data/base.ts';
import { applyDivisions, editOf, LEAGUES, originalLeague, type OwnDivision } from '../data/leagues.ts';
import { countryOf } from '../data/names.ts';
import { applyEdits, CLUBS, clubTactics, defaultTactics, findClub, genericSquad, makeSquad, originalClub, type Club, type Sport } from '../data/model.ts';

const own = (sport: Sport, id: string, name: string): Club => { const tactics = defaultTactics(sport), gender = sport === 'hockey' ? 'f' : 'm'; return { id, name, short: 'XX', kit: { a: '#b3202c', b: '#ffffff', shorts: '#14203a', pattern: 'aros' }, level: 60, gender, group: 'propio', tactics, land: 'ARG', squad: genericSquad(sport, id, 60, gender, tactics.formation) }; };
const squadFor = (sport: Sport, c: Club) => makeSquad(sport, c.id, c.level, c.gender, clubTactics(sport, c).formation, 3, countryOf(c.id, c.group));
const touched = (sport: Sport, i: number, name: string): Club => { const c = CLUBS[sport].filter((q) => q.group !== 'sel')[i], tactics = clubTactics(sport, c); return { ...c, name, tactics, squad: squadFor(sport, c) }; };
const read = (sport: Sport, q: Armado, nombre = 'Base'): Base => { const r = leerBase(armarBase(sport, nombre, q)); assert.ok(r.ok, r.ok ? '' : r.why); return r.base; };
const raw = (q: Armado) => JSON.parse(armarBase('rugby', 'Base', q));
const bad = (v: unknown) => { const r = leerBase(typeof v === 'string' ? v : JSON.stringify(v)); assert.ok(!r.ok, 'entró algo que no debía'); return r.why; };
const empty = { edits: [], teams: [], divisions: [] };

describe('base de datos: ida y vuelta', () => {
    afterEach(() => { for (const s of ['rugby', 'hockey'] as const) { applyDivisions(s, []); applyEdits(s, [], []); } });
    for (const sport of ['rugby', 'hockey'] as const) it(`${sport}: todos los clubes del catálogo pasan enteros`, () => {
        const all = CLUBS[sport];
        for (let i = 0; i < all.length; i += 100) {
            const edits = all.slice(i, i + 100).map((c) => ({ ...c })), b = read(sport, { ...empty, edits });
            assert.deepEqual(b.edits.map((c) => [c.id, c.name, c.kit.a, c.gender, c.group]), edits.map((c) => [c.id, c.name, c.kit.a, c.gender, c.group]));
        }
    });
    for (const sport of ['rugby', 'hockey'] as const) it(`${sport}: los planteles vuelven iguales, jugador por jugador`, () => {
        for (let i = 0; i < CLUBS[sport].length; i += 23) {
            const c = CLUBS[sport][i], tactics = clubTactics(sport, c), squad = squadFor(sport, c), got = read(sport, { ...empty, edits: [{ ...c, tactics, squad }] }).edits[0];
            assert.deepEqual(got.squad!.map((p) => [p.id, p.first, p.last, p.pos, p.age, p.sk, p.pot, p.from, p.look]), squad.map((p) => [p.id, p.first, p.last, p.pos, p.age, p.sk, p.pot, p.from, p.look]), c.name);
        }
    });
    it('trae clubes nuevos y una división armada con ellos', () => {
        const teams = ['a1', 'a2', 'a3', 'a4'].map((q) => own('rugby', `propio-${q}`, `Club ${q}`)), top = LEAGUES.rugby.find((l) => !l.up)!;
        const d: OwnDivision = { id: 'mia-x', name: 'Liga del Barrio', zone: top.zone, gender: 'm', up: top.id, swap: 1, down: null, clubs: teams.map((t) => t.id) };
        const b = read('rugby', { ...empty, teams, divisions: [d] });
        assert.deepEqual(b.divisions, [d]); assert.equal(b.teams.length, 4);
        applyEdits('rugby', b.edits, b.teams); applyDivisions('rugby', b.divisions);
        assert.equal(findClub('rugby', 'propio-a1')!.name, 'Club a1'); assert.ok(LEAGUES.rugby.some((l) => l.id === 'mia-x'));
    });
    it('la imagen subida no viaja y la fatiga tampoco', () => {
        const c = touched('rugby', 0, 'Otro nombre'); c.kit = { ...c.kit, badge: { shape: 'clasico', field: 'liso', symbol: 'sigla', top: 'nada', tone: 'camiseta', img: 'secreto' } }; c.squad![0] = { ...c.squad![0], energy: 20, inj: 5, goals: 9 };
        const q = read('rugby', { ...empty, edits: [c] }).edits[0];
        assert.equal(JSON.stringify(q).includes('secreto'), false); assert.deepEqual([q.squad![0].energy, q.squad![0].inj, q.squad![0].goals], [100, 0, 0]);
    });
});

describe('base de datos: lo que viene de afuera', () => {
    const q = { ...empty, edits: [touched('rugby', 0, 'Uno')], teams: [own('rugby', 'propio-z', 'Nuevo')] };
    it('rechaza lo que no es una base', () => {
        for (const v of ['', 'hola', '[]', '{}', 'null', { ...raw(q), formato: 'otra' }, { ...raw(q), sport: 'futbol' }]) assert.match(bad(v), /no es una base/);
        assert.match(bad({ ...raw(q), version: 9 }), /más nueva/); assert.match(bad(raw(empty)), /vacía/); assert.match(bad(' '.repeat(MAX_BASE + 1)), /grande/);
        assert.equal(raw(q).formato, FORMATO_BASE);
    });
    it('rechaza cualquier parte que no sea del juego', () => {
        const break_ = (f: (b: ReturnType<typeof raw>) => void) => { const b = raw(q); f(b); assert.match(bad(b), /no reconoce/); };
        break_((b) => { b.edits[0].id = 'no-existe'; }); break_((b) => { b.edits[0].id = '__proto__'; }); break_((b) => { b.teams[0].id = b.edits[0].id; });
        break_((b) => { b.edits[0].name = '<img src=x>'; }); break_((b) => { b.edits[0].name = 'x'.repeat(41); }); break_((b) => { b.edits[0].name = ''; });
        break_((b) => { b.edits[0].kit.a = 'url(http://x)'; }); break_((b) => { b.edits[0].kit.pattern = 'lunares'; }); break_((b) => { b.teams[0].level = 400; });
        break_((b) => { b.teams[0].squad[0].sk.vel = 9999; }); break_((b) => { b.teams[0].squad[0].pos = 'AR'; }); break_((b) => { b.teams[0].squad[0].from = 'ZZZ'; }); break_((b) => { b.teams[0].squad.length = 5; });
        break_((b) => { b.teams[0].squad[1].id = b.teams[0].squad[0].id; }); break_((b) => { b.teams[0].tactics.formation = 'x'; }); break_((b) => { b.edits.push(b.edits[0]); }); break_((b) => { b.edits = {}; });
        break_((b) => { b.divisions = [{ id: 'mia-1', name: 'D', zone: 'Z', gender: 'm', up: 'no-hay', swap: 1, down: null, clubs: CLUBS.rugby.slice(0, 5).map((c) => c.id) }]; });
    });
    it('no deja pasar campos de más', () => {
        const b = raw(q); b.edits[0].group = 'sel'; b.edits[0].extra = 1; b.edits[0].squad[0].extra = 1; b.otra = 1;
        const r = leerBase(JSON.stringify(b)); assert.ok(r.ok); assert.equal(JSON.stringify(r.base).includes('extra'), false); assert.equal(r.base.edits[0].group, originalClub('rugby', b.edits[0].id)!.group);
    });
    it('tiene un tope de clubes', () => { const teams = Array.from({ length: 301 }, (_, i) => ({ ...own('rugby', `propio-${i}`, `C ${i}`), squad: undefined })); assert.match(bad(raw({ ...empty, teams })), /no reconoce|hasta/); });
});

describe('base de datos: poner y sacar', () => {
    const mine = { edits: [touched('rugby', 0, 'El mío'), touched('rugby', 5, 'Solo mío')], teams: [own('rugby', 'propio-yo', 'Mi equipo')], divisions: [] };
    const one: Base = { nombre: 'Uno', sport: 'rugby', edits: [touched('rugby', 0, 'De Tomi'), touched('rugby', 1, 'Otro')], teams: [own('rugby', 'propio-t', 'De la base')], divisions: [] };
    const two: Base = { nombre: 'Dos', sport: 'rugby', edits: [touched('rugby', 5, 'De otra')], teams: [], divisions: [] };
    const no = () => false, names = (q: Armado) => [...q.edits, ...q.teams].map((c) => c.name).sort();
    it('se suma a lo propio y al sacarla queda todo como estaba', () => {
        const on = ponerBase(mine, null, one, 'tomixd2010', no); assert.deepEqual(names(on), ['De Tomi', 'De la base', 'Mi equipo', 'Otro', 'Solo mío']); assert.equal(on.base.autor, 'tomixd2010');
        assert.deepEqual(names(loMio(on, on.base)), names(mine)); assert.deepEqual(names(sacarBase(on, on.base, no)), names(mine));
    });
    it('una segunda base reemplaza a la primera sin perder lo propio', () => {
        const a = ponerBase(mine, null, one, 'a', no), b = ponerBase(a, a.base, two, 'b', no); assert.deepEqual(names(b), ['De otra', 'El mío', 'Mi equipo']);
        assert.deepEqual(names(sacarBase(b, b.base, no)), names(mine));
    });
    it('el equipo que usa una carrera se queda', () => { const on = ponerBase(mine, null, one, 'a', no); assert.ok(names(sacarBase(on, on.base, (id) => id === 'propio-t')).includes('De la base')); });
    it('la división que usa una carrera se queda con sus clubes, y al actualizar la base no se duplica nada', () => {
        const teams = ['a', 'b', 'c', 'd'].map((x) => own('rugby', `propio-${x}`, `Club ${x}`)), d: OwnDivision = { id: 'mia-t', name: 'Liga', zone: 'Zona', gender: 'm', up: null, swap: 0, down: null, clubs: teams.map((x) => x.id) }, b = { ...one, teams, divisions: [d] }, usa = (id: string) => id === 'mia-t';
        const on = ponerBase(mine, null, b, 'a', no), off = sacarBase(on, on.base, usa); assert.deepEqual([off.divisions.length, off.teams.length], [1, 5]);
        const again = ponerBase(on, on.base, b, 'a', usa); assert.deepEqual([again.divisions.length, again.teams.length, again.base.teams.length], [1, 5, 4]); assert.deepEqual(names(sacarBase(again, again.base, no)), names(mine));
    });
    it('no pisa un equipo propio con el mismo código', () => { const on = ponerBase({ ...mine, teams: [own('rugby', 'propio-t', 'Era mío')] }, null, one, 'a', no); assert.deepEqual(on.teams.map((c) => c.name), ['Era mío']); assert.deepEqual(sacarBase(on, on.base, no).teams.map((c) => c.name), ['Era mío']); });
    it('lo que se retoca de una base pasa a ser propio', () => {
        const on = ponerBase(mine, null, one, 'a', no), id = one.edits[0].id, edits = on.edits.map((c) => (c.id === id ? { ...c, name: 'Retocado' } : c)), base = apropiar(on.base, on, { ...on, edits })!;
        assert.deepEqual(base.edits, [one.edits[1].id]); assert.deepEqual(base.antes, []); assert.deepEqual(base.teams, on.base.teams); assert.deepEqual(names(sacarBase({ ...on, edits }, base, no)), ['Mi equipo', 'Retocado', 'Solo mío']);
        assert.deepEqual(apropiar(on.base, on, { ...on, teams: [] })!.teams, []); assert.equal(apropiar(null, on, on), null);
    });
    it('cuenta lo que trae', () => { const n = contar(one); assert.deepEqual([n.clubes, n.nuevos, n.divisiones], [2, 1, 0]); assert.ok(n.jugadores! >= 60); assert.deepEqual(n.muestra, ['De la base', 'De Tomi', 'Otro']); });
});

it('una liga del juego cambiada viaja en la base, en su lugar de siempre, y al quitarla vuelve la propia', () => {
    const was = originalLeague('rugby', 'ar-centro-super9b')!, d = { ...editOf(was), name: 'La de ellos' }, mia = { ...editOf(was), name: 'La mía' }, pack = (x: object) => leerBase(armarBase('rugby', 'x', { edits: [], teams: [], divisions: [x as OwnDivision] }));
    const r = pack({ ...d, up: null, zone: 'Otra' }); assert.ok(r.ok); assert.deepEqual(r.base.divisions, [d]);
    assert.ok(!pack({ ...d, id: 'no-existe' }).ok); assert.ok(!pack({ ...d, gender: 'f' }).ok);
    const q = { edits: [], teams: [], divisions: [mia] }, on = ponerBase(q, null, r.base, 'otro', () => true); assert.deepEqual(on.divisions, [d]);
    assert.deepEqual(sacarBase(on, on.base, () => true).divisions, [mia]);
    // Cambiada encima, pasa a ser propia: al quitar la base queda esa sola.
    const otra = { ...on, divisions: [{ ...d, name: 'Tocada' }] }; assert.deepEqual(sacarBase(otra, apropiar(on.base, on, otra), () => false).divisions.map((x) => x.name), ['Tocada']);
});
it('la ficha de una base enorme entra en lo que acepta la base de datos', () => {
    const teams = Array.from({ length: 300 }, (_, i) => ({ ...own('rugby', `propio-g${i}`, `札幌ラグビークラブ ${i}`) })), n = contar({ edits: [], teams, divisions: [] });
    assert.equal(n.nuevos, 300); assert.ok(n.muestra.length > 60); assert.ok(new TextEncoder().encode(JSON.stringify(n)).length < 5700);
});
