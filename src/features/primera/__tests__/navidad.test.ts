/* El regalo de Navidad de Mi Club: cuándo llega, quién viene y qué se puede hacer con él. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, nameOf, ovr, type Gender, type Sport } from '../data/model.ts';
import { squadOf } from '../data/squads.ts';
import { sound } from '../season/backup.ts';
import { freshCards, amateurs, ME, newCareer, openPack, sell, sellBlock, shownIn, squadMax, teamFor, wages, type Career } from '../season/club.ts';
import { giftBlock, giftClub, giftOf, giftReady, takeGift, xmasOf } from '../season/navidad.ts';
import { listBlock } from '../season/traspasos.ts';
import { cardOf } from '../season/carta.ts';

const DAY = '2026-12-25';
const start = (sport: Sport = 'rugby', gender: Gender = 'm', seed = 7, more: Partial<Parameters<typeof newCareer>[0]> = {}): Career => newCareer({ sport, gender, seed, club: { id: 'nuevo', name: 'Los Teros', short: 'TER', kit: { a: '#0b6b3a', b: '#ffffff', shorts: '#ffffff', pattern: 'aros' }, level: 40, gender, group: 'propio' }, ...more });

test('llega del 20 de diciembre al 6 de enero, y enero es de la Navidad anterior', () => {
    assert.deepEqual(['2026-12-19', '2026-12-20', '2026-12-31', '2027-01-01', '2027-01-06', '2027-01-07', '2026-07-01', 'ayer', ''].map(xmasOf), [null, 2026, 2026, 2026, 2026, null, null, null, null]);
});
test('uno por Navidad, y solo en Mi Club', () => {
    const c = start(), d = takeGift(c, DAY); assert.equal(d.squad.length, c.squad.length + 1); assert.equal(d.nav, 2026); assert.equal(c.nav, undefined); assert.ok(sound(d));
    assert.equal(takeGift(d, DAY), d); assert.equal(giftOf(d, '2027-01-06'), null); assert.ok(giftBlock(d, '2027-01-03')); assert.ok(giftReady(d, '2027-12-20')); assert.ok(!giftReady({ ...d, nav: 2027 }, DAY));
    assert.equal(takeGift(c, '2026-12-19'), c); const real = { ...c, ut: null }; assert.ok(!giftReady(real, DAY)); assert.equal(takeGift(real, DAY), real);
});
test('el jugador es del club, vale 85 justos de los que se ven y ya no crece', () => {
    for (const region of ['ar', 'sa', 'eu', 'oc'] as const) for (const fav of ['club-crusaders', 'club-stade-toulousain', 'ar-tala-rugby-club', 'ar-newman', undefined, 'no-existe']) for (const seed of [1, 2, 3, 4]) {
        const c = start('rugby', 'm', seed, { region }), g = giftOf(c, DAY, fav)!, see = shownIn(c), { p, club } = g, at = `${region} ${fav} ${seed}`;
        assert.equal(see(ovr(p)), 85, at); assert.equal(see(p.pot), 85, at); assert.equal(p.pot, ovr(p)); assert.equal(p.esp, 'navidad'); assert.equal(p.club, club.id); assert.ok(p.age >= 24 && p.age <= 27);
        assert.deepEqual(giftOf(c, '2026-12-31', fav), g); if (fav?.startsWith('club-')) assert.equal(club.id, fav);
        const l = Object.values(squadOf(club.id) ?? {}).flat(); assert.equal(g.made, !l.length); if (l.length) assert.ok(l.some((q) => nameOf(q) === nameOf(p) && q.age >= 18), at);
    }
});
test('cualquier club del catálogo sirve, y los que ya valían más no bajan', () => {
    const c = start(), see = shownIn(c); let made = 0;
    for (const q of CLUBS.rugby.filter((x) => x.gender === 'm' && (x.group === 'club' || x.group === 'pro'))) { const g = giftOf(c, DAY, q.id)!; assert.equal(g.club.id, q.id); if (g.made) made++; assert.equal(see(ovr(g.p)), 85, q.id); }
    assert.ok(made > 0);
});
test('no repite a uno que ya tiene', () => {
    let c = start(); const seen = new Set<string>();
    for (let y = 2026; y < 2034; y++) { const g = giftOf(c, `${y}-12-24`, 'club-crusaders')!; assert.ok(!seen.has(nameOf(g.p)), nameOf(g.p)); seen.add(nameOf(g.p)); c = takeGift(c, `${y}-12-24`, 'club-crusaders'); }
    assert.equal(c.squad.filter((p) => p.esp === 'navidad').length, 8); assert.equal(new Set(c.squad.map((p) => p.id)).size, c.squad.length);
    const d = openPack({ ...c, credits: 99999 }, 'oro'); assert.ok(freshCards(d).every((p) => !seen.has(nameOf(p))));
});
test('firma por tres temporadas, va a la reserva, ocupa lugar y no se vende', () => {
    const c = start(), d = takeGift(c, DAY, 'club-crusaders'), p = d.squad.at(-1)!; assert.equal(p.esp, 'navidad'); assert.equal(d.files[p.id].end, d.season + 2);
    assert.ok(!teamFor(d, 'club-crusaders').players.some((q) => nameOf(q) === nameOf(p))); assert.ok(teamFor(d, ME).players.some((q) => q.id === p.id));
    const more = { ...d, squad: [...d.squad, { ...d.squad.find((q) => q.pos === p.pos)!, id: 'yo-otro' }] }; assert.match(sellBlock(more, p.id)!, /especial/); assert.equal(sell(more, p.id), more); assert.match(listBlock(more, p.id)!, /especiales/); assert.equal(cardOf(p, amateurs(d)), null);
    const full = { ...c, squad: Array.from({ length: squadMax(c) }, (_, i) => ({ ...c.squad[i % c.squad.length], id: `yo-x${i}` })) }; assert.match(giftBlock(full, DAY)!, /completo/); assert.equal(takeGift(full, DAY), full); assert.ok(giftOf(full, DAY));
    assert.ok(wages(d) >= wages(c));
});
test('en hockey y en la rama femenina también anda', () => {
    for (const [sport, gender] of [['rugby', 'f'], ['hockey', 'f'], ['hockey', 'm']] as const) for (const fav of [undefined, 'club-crusaders']) {
        const c = start(sport, gender), g = giftOf(c, DAY, fav)!, d = takeGift(c, DAY, fav); assert.equal(g.club.gender, gender); assert.notEqual(g.club.group, 'sel'); assert.equal(shownIn(c)(ovr(g.p)), 85); assert.equal(d.squad.length, c.squad.length + 1); assert.ok(sound(d)); assert.equal(giftClub(c).id, g.club.id);
        if (gender === 'f') assert.equal(g.p.look.style, 3);
    }
});
