/* El regalo de Año Nuevo de Mi Club: cuándo llega, a quién se puede elegir y cuánto vale la carta. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { nameOf, ovr, type Gender, type Sport } from '../data/model.ts';
import { anioBlock, anioOf, anioOpciones, anioReady, oroDesde, SUBE, takeAnio, TOPE } from '../season/anio.ts';
import { sound } from '../season/backup.ts';
import { genteDe, newCareer, nextSeason, sellBlock, shownIn, simulateMine, advance, nextMatch, type Career } from '../season/club.ts';
import { giftReady } from '../season/navidad.ts';
import { cardTier } from '../season/packs.ts';
import { listBlock } from '../season/traspasos.ts';

const DAY = '2027-01-01';
const start = (sport: Sport = 'rugby', gender: Gender = 'm', seed = 7, more: Partial<Parameters<typeof newCareer>[0]> = {}): Career => newCareer({ sport, gender, seed, club: { id: 'nuevo', name: 'Los Teros', short: 'TER', kit: { a: '#0b6b3a', b: '#ffffff', shorts: '#ffffff', pattern: 'aros' }, level: 40, gender, group: 'propio' }, ...more });

test('llega del 31 de diciembre al 10 de enero, uno por año y solo en Mi Club', () => {
    assert.deepEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-10', '2027-01-11', '2027-07-01', 'ayer', ''].map(anioOf), [null, 2027, 2027, 2027, null, null, null, null]);
    const c = start(), q = anioOpciones(c, '2026-12-31', 'ar-tala-rugby-club')!, d = takeAnio(c, '2026-12-31', q.l[0].p.id, 'ar-tala-rugby-club'); assert.equal(d.anio, 2027); assert.equal(c.anio, undefined); assert.equal(d.squad.length, c.squad.length + 1); assert.ok(sound(JSON.parse(JSON.stringify(d))));
    assert.equal(anioOpciones(d, DAY), null); assert.ok(anioBlock(d, DAY)); assert.equal(takeAnio(d, DAY, q.l[1].p.id, 'ar-tala-rugby-club'), d); assert.ok(anioReady(d, '2027-12-31')); assert.ok(giftReady(d, DAY), 'el de Navidad es aparte');
    assert.equal(takeAnio(c, '2026-12-30', q.l[0].p.id), c); assert.equal(takeAnio(c, DAY, 'nadie'), c); assert.ok(!anioReady({ ...c, ut: null }, DAY));
});
test('el que es de oro sale mejorado; el que no, con el mínimo de oro', () => {
    let oro = 0, sube = 0;
    for (const even of [false, true]) for (const fav of ['club-crusaders', 'club-stade-toulousain', 'ar-tala-rugby-club', 'ar-club-la-tablada', leagueById('rugby', 'ar-urba-primera-a')!.clubs[3], undefined, 'no-existe']) {
        const c = start('rugby', 'm', 3, even ? { even: true } as never : {}), see = shownIn(c), { club, l } = anioOpciones(c, DAY, fav)!, min = oroDesde(c); assert.equal(min, 72); assert.ok(l.length >= 15, `${fav} ${l.length}`); assert.equal(new Set(l.map((o) => o.p.id)).size, l.length); if (fav && fav !== 'no-existe') assert.equal(club.id, fav);
        for (const o of l) { const at = `${fav} ${nameOf(o.p)} ${o.antes}`; assert.equal(see(ovr(o.p)), o.ahora, at); if (o.antes >= min) { oro++; assert.equal(o.ahora, Math.max(o.antes, Math.min(TOPE, o.antes + SUBE)), at); } else { sube++; assert.equal(o.ahora, min, at); } assert.ok(o.p.age >= 18 && o.p.pot >= ovr(o.p), at); assert.equal(cardTier(o.p, o.ahora, 'rugby').id, 'anio'); }
        assert.deepEqual(anioOpciones(c, '2027-01-09', fav), { club, l });
    }
    assert.ok(oro > 20 && sube > 20);
});
test('los de un club que juegan en una franquicia también se pueden elegir', () => {
    const c = start('rugby', 'm', 2, { even: true } as never), l = genteDe(c, 'ar-tala-rugby-club'); assert.ok(l.every((p, i) => !i || ovr(l[i - 1]) >= ovr(p))); assert.equal(new Set(l.map((p) => `${p.first}/${p.last}/${p.pos}`)).size, l.length);
});
test('no se vende, y si ya tenías otra versión entra en su lugar', () => {
    const c = start(), q = anioOpciones(c, DAY, 'club-crusaders')!, one = q.l.find((o) => o.antes >= 72 && o.antes < 90)!, d = takeAnio(c, DAY, one.p.id, 'club-crusaders'), p = d.squad.at(-1)!; assert.equal(nameOf(p), nameOf(one.p)); assert.equal(p.esp, 'anio'); assert.equal(d.files[p.id].end, d.season + 2); assert.match(d.news[0], /Año Nuevo/);
    const more = { ...d, squad: [...d.squad, { ...d.squad.find((x) => x.pos === p.pos)!, id: 'yo-otro' }] }; assert.match(sellBlock(more, p.id)!, /especial/); assert.match(listBlock(more, p.id)!, /especiales/);
    const suya = genteDe(c, 'club-crusaders').find((x) => x.id === one.p.id)!, con: Career = { ...c, squad: [...c.squad, { ...suya, id: 'yo-900', club: 'club-crusaders' }], files: { ...c.files, 'yo-900': { since: 1, yrs: 0, pj: 0, g: 0, end: 2 } } }, e = takeAnio(con, DAY, one.p.id, 'club-crusaders');
    assert.equal(e.squad.length, con.squad.length); assert.equal(e.squad.find((x) => x.id === 'yo-900')!.esp, 'anio'); assert.equal(e.files['yo-900'].end, e.season + 2); assert.equal(e.tr!.list.length, (con.tr?.list.length ?? 0) + 1); assert.ok(sound(JSON.parse(JSON.stringify(e))));
    // Una mejor que la del regalo no se cambia.
    const top = { ...con, squad: con.squad.map((x) => (x.id === 'yo-900' ? { ...x, esp: 'tots' as const, sk: Object.fromEntries(Object.keys(x.sk).map((k) => [k, 99])) as typeof x.sk } : x)) }, t = anioOpciones(top, DAY, 'club-crusaders')!.l.find((o) => o.p.id === one.p.id)!; assert.ok(t.tiene); assert.equal(takeAnio(top, DAY, one.p.id, 'club-crusaders'), top);
});
test('anda en hockey y en la rama femenina, y el año sigue', () => {
    for (const [sport, gender] of [['rugby', 'f'], ['hockey', 'f'], ['hockey', 'm']] as const) { const c = start(sport, gender), { club, l } = anioOpciones(c, DAY)!, d = takeAnio(c, DAY, l[0].p.id); assert.equal(club.gender, gender); assert.ok(l.every((o) => o.ahora >= oroDesde(c))); assert.equal(d.squad.length, c.squad.length + 1); assert.ok(sound(d)); }
    let c = start(); c = takeAnio(c, DAY, anioOpciones(c, DAY, 'ar-tala-rugby-club')!.l[3].p.id, 'ar-tala-rugby-club'); const id = c.squad.at(-1)!.id, was = ovr(c.squad.at(-1)!);
    for (let i = 0; i < 400 && !c.closed; i++) { if (!nextMatch(c)) { c = advance(c, null); continue; } const { played, rng } = simulateMine(c); c = advance({ ...c, rng }, played); }
    c = nextSeason(c); const p = c.squad.find((x) => x.id === id)!; assert.ok(p); assert.ok(ovr(p) >= was - 1); assert.ok(sound(c));
});
