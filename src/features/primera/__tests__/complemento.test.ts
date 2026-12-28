/* Los nombres de los clubes: los del juego no son los de nadie, las partidas de antes los reconocen y un complemento pone otros sin tocar un resultado. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { armarBase, claseDe, contar, leerBase } from '../data/base.ts';
import { HOCKEY_ROWS, RUGBY_ROWS } from '../data/clubs.generated.ts';
import { leagueById, LEAGUES } from '../data/leagues.ts';
import { applyEdits, CLUBS, findClub, ponerNombres } from '../data/model.ts';
import { alDia, rebautizar } from '../data/nombres.ts';
import { PAST } from '../data/past.ts';
import { advance, bautizar, clubOf, ME, migrateCareer, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';

/** Como se llamaban antes. La sigla no importa: la de hoy sale del catálogo. */
const ANTES = { 'ar-casi': ['CASI', 'CAS'], 'ar-club-newman': ['Newman', 'NEW'], 'ar-hindu-club': ['Hindú Club', 'HIN'] } as const;
const start = (id: string, league: string, seed = 4) => newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed });
const day = (c: Career) => { const m = nextMatch(c), s = m && (m.h === ME || m.a === ME) ? simulateMine(c) : null; return advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); };
const dias = (c: Career, n: number) => { for (let k = 0; k < n && !c.closed; k++) c = day(c); return c; };
const entera = (c: Career) => { for (let k = 0; k < 200 && !c.closed; k++) c = day(c); assert.ok(c.closed); return c; };
/** Los resultados, sin nombres: lo que no puede cambiar. */
const cuenta = (c: Career) => JSON.stringify([c.season, c.div, c.rng, c.divs, c.closed?.pos, c.closed?.champs]);
afterEach(() => { ponerNombres('rugby'); ponerNombres('hockey'); applyEdits('rugby', []); });

test('ningún club lleva el nombre que hay que cambiar', () => {
    const txt = readFileSync(new URL('../../../../scripts/primera/fuente/nombres.txt', import.meta.url), 'utf8'), zona = /^\[(.*)\]$/, pro = new Set<string>(); let en: string[] = [];
    for (const l of txt.split('\n').map((q) => q.trim())) { const z = zona.exec(l); if (z) en = z[1].split(' '); else if (l && !l.startsWith('#') && en.includes('pro')) for (const e of l.split(';')) { const [de, a] = e.split('>').map((q) => q.trim()); if (de && a && a.replace(/=$/, '') !== de) pro.add(de); } }
    assert.ok(pro.size > 80, `${pro.size}`);
    for (const c of [...CLUBS.rugby, ...CLUBS.hockey]) if (c.group === 'pro') assert.ok(!pro.has(c.name), `${c.id}: ${c.name}`);
    for (const [id, [name]] of Object.entries(ANTES)) { assert.notEqual(findClub('rugby', id)!.name, name); assert.ok(alDia('rugby', id, name), `${id} no reconoce su nombre de antes`); }
});
test('en una liga no hay dos con el mismo nombre ni con la misma sigla', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const l of LEAGUES[sport]) {
        const all = [...l.clubs, ...Object.keys(sport === 'rugby' ? PAST[l.id] ?? {} : {})].map((id) => findClub(sport, id)).filter((c) => !!c);
        assert.equal(new Set(all.map((c) => c.name)).size, all.length, `nombres de ${l.id}`);
        for (const c of all) assert.match(c.short, /^[\p{L}\d]{1,5}$/u, `${c.id} ${c.short}`);
        // Las que ya venían repetidas entre clubes que no cambiaron de nombre no cuentan.
        const propias = new Set([...RUGBY_ROWS, ...HOCKEY_ROWS].filter((r) => r.split('|')[10]).map((r) => r.slice(0, r.indexOf('|'))));
        for (const c of all) if (propias.has(c.id)) assert.deepEqual(all.filter((q) => q.short === c.short).map((q) => q.id), [c.id], `sigla ${c.short} en ${l.id}`);
    }
});
test('una partida de antes sigue en su club, con el nombre de hoy y los mismos resultados', () => {
    // Una partida guardada cuando los clubes llevaban el otro nombre: ese nombre está en todos lados, y de ahí salen los sorteos.
    ponerNombres('rugby', ANTES); const vieja = dias(start('ar-casi', 'ar-urba-top14'), 6); assert.equal(vieja.you.name, 'CASI'); const guardada = JSON.parse(JSON.stringify(vieja)) as Career, fin = nextSeason(entera(vieja));
    ponerNombres('rugby'); const hoy = migrateCareer(guardada)!; assert.ok(hoy); assert.equal(hoy.you.name, findClub('rugby', 'ar-casi')!.name); assert.equal(hoy.cuna, 'CASI');
    assert.ok(!/"(CASI|Newman|Hindú Club)"/.test(JSON.stringify({ ...hoy, cuna: '' })), 'quedó un nombre de antes');
    // Los récords también: ahí va el nombre del rival solo.
    const M = { n: 30, s: 1, q: 'Newman', r: '40-10' }, conRec = migrateCareer({ ...guardada, rec: { golpe: M, caida: M, mejor: { n: 9, s: 1, q: 'Uno', v: 'Hindú Club', g: 2 } } })!.rec!, N = findClub('rugby', 'ar-club-newman')!.name;
    assert.deepEqual([conRec.golpe!.q, conRec.caida!.q, conRec.mejor!.v, conRec.mejor!.q], [N, N, findClub('rugby', 'ar-hindu-club')!.name, 'Uno']);
    assert.equal(cuenta(nextSeason(entera(hoy))), cuenta(fin));
    // Las que no anotaban de qué club salían se reconocen igual.
    const sin = JSON.parse(JSON.stringify(guardada)) as Career; delete sin.from; assert.equal(migrateCareer(sin)!.you.name, findClub('rugby', 'ar-casi')!.name);
});
test('poner y sacar un complemento cambia los nombres y nada más', () => {
    const c = dias(start('ar-club-newman', 'ar-urba-top14'), 5), nivel = CLUBS.rugby.map((q) => `${q.id} ${q.level} ${q.kit.a}`), propio = findClub('rugby', 'ar-club-newman')!.name;
    ponerNombres('rugby', ANTES); const con = bautizar(c); assert.equal(con.you.name, 'Newman'); assert.equal(clubOf(con, 'ar-casi').name, 'CASI'); assert.equal(findClub('rugby', 'ar-hindu-club')!.short, 'HIN'); assert.deepEqual(CLUBS.rugby.map((q) => `${q.id} ${q.level} ${q.kit.a}`), nivel);
    const lejos = nextSeason(entera(con)); ponerNombres('rugby'); const sin = bautizar(con, ANTES); assert.equal(sin.you.name, propio); assert.equal(findClub('rugby', 'ar-hindu-club')!.name === 'Hindú Club', false);
    assert.equal(cuenta(nextSeason(entera(sin))), cuenta(lejos)); assert.equal(cuenta(nextSeason(entera(c))), cuenta(lejos));
    assert.ok(!/"(CASI|Newman|Hindú Club)"/.test(JSON.stringify({ ...sin, cuna: '' })));
});
test('el nombre que alguien le puso a mano no se toca, y un club fundado tampoco', () => {
    const mio = { id: 'ar-casi', name: 'Los del Barrio', short: 'LDB' }; assert.equal(rebautizar('rugby', mio), mio); ponerNombres('rugby', ANTES); assert.equal(rebautizar('rugby', mio, ANTES), mio);
    ponerNombres('rugby'); const f = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-casi')!, id: 'propio-x', name: 'CASI', group: 'propio' }, seed: 3 }); assert.equal(bautizar({ ...f, ut: f.ut ?? ({} as never) }).you.name, 'CASI');
});
test('el archivo de un complemento: va solo, saltea lo que no conoce y no deja pasar basura', () => {
    const arma = (nombres: unknown, mas: object = {}) => leerBase(JSON.stringify({ ...JSON.parse(armarBase('rugby', 'Otros nombres', { edits: [], teams: [], divisions: [] })), nombres, ...mas }));
    const r = arma({ ...ANTES, 'no-existe': ['Nada', 'NAD'], 'sel-argentina-m': ['Otra', 'OTR'] }); assert.ok(r.ok); assert.deepEqual(Object.keys(r.base.nombres!).sort(), Object.keys(ANTES).sort()); assert.equal(claseDe(r.base), 'nombres');
    const n = contar(r.base); assert.equal(n.clase, 'nombres'); assert.equal(n.nombres, 3); assert.ok(n.muestra.includes('CASI')); const v = leerBase(armarBase('rugby', 'Otros nombres', r.base)); assert.ok(v.ok); assert.deepEqual(v.base.nombres, r.base.nombres);
    for (const mal of [{ 'no-existe': ['Nada', 'NAD'] }, { 'ar-casi': ['<b>x</b>', 'X'] }, { 'ar-casi': ['x'.repeat(41), 'X'] }, { 'ar-casi': ['CASI', 'LARGUISIMA'] }, { 'ar-casi': 'CASI' }, [], 'x']) assert.equal(arma(mal).ok, false, JSON.stringify(mal));
    assert.equal(arma(ANTES, { foco: 'x' }).ok, false); assert.equal(arma(ANTES, { teams: [{ ...findClub('rugby', 'ar-casi')!, id: 'propio-x', group: 'propio' }] }).ok, false);
    assert.ok(leagueById('rugby', 'ar-urba-top14')!.clubs.includes('ar-casi'));
});
