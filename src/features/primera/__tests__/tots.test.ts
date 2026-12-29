import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, nameOf, ovr, SKILL_KEYS, type Player } from '../data/model.ts';
import { TORNEOS, totOf, TOTS } from '../data/tots.ts';
import { cardOf, readCard } from '../season/carta.ts';
import { sound } from '../season/backup.ts';
import { claveOf } from '../data/model.ts';
import { keepCards, newCareer, openPack, packBlock, shopOf, totsFor, type Career } from '../season/club.ts';
import { cardSale, cardTier, packsFor, TOTS_PACK, TOTS_RATE, totsEvery, totsIn } from '../season/packs.ts';
import { cardBlock, fromList, listBlock, listCard, rangeOf, toList, trOf } from '../season/traspasos.ts';

const born = (seed = 3): Career => ({ ...newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed }), credits: 9_000_000 });
/** El primer sobre TOTS que trae a uno. */
let hit: { c: Career; p: Player } | undefined;
const uno = () => { if (hit) return hit; const c = born(); assert.ok(c.even); for (let n = 0; n < 90; n++) { const q = structuredClone(c); q.ut!.seen = { tots: n }; const o = openPack(q, 'tots'), p = o.ut!.open!.cards.find((x) => x.esp === 'tots'); if (p) return (hit = { c: o, p }); } throw new Error('no salió ninguno en noventa sobres'); };

test('son ocho equipos de quince, de clubes que están en el juego y mayores de edad', () => {
    assert.equal(TOTS.length, 120); for (const t of TORNEOS) assert.equal(TOTS.filter((q) => q.t === t.id).length, 15, t.label);
    assert.equal(new Set(TOTS.map((q) => `${q.p.club}|${claveOf(q.p)}`)).size, 120);
    for (const { p } of TOTS) { assert.ok(findClub('rugby', p.club!), p.club); assert.ok(p.age >= 18); assert.ok(ovr(p) <= 97 && p.pot >= ovr(p), nameOf(p)); for (const k of SKILL_KEYS) assert.ok(p.sk[k] > 0 && p.sk[k] <= 99, `${nameOf(p)} ${k}`); }
});
test('el sobre TOTS es aparte, caro, y casi nunca trae a uno de los buenos', () => {
    const c = born(), w = { ...shopOf(c), tots: totsFor(c) };
    assert.ok(!packsFor('rugby', true).some((q) => String(q.id) === 'tots')); assert.ok(TOTS_PACK.cost >= 2 * 4500);
    const any = totsEvery('tots', 0, w), good = totsEvery('tots', 76, w), top = totsEvery('tots', 91, w);
    assert.deepEqual([good, top], [70, 330]);
    const each = 1 / (1 - (1 - TOTS_RATE.tots! / 10000) ** 5); assert.ok(Math.abs(each - 25) < 0.5 && any > 0, `${each}`);
    for (const id of ['oro', 'plata', 'bronce'] as const) assert.ok(totsEvery(id, 0, w) === 0 || totsEvery(id, 0, w) >= 300, id);
    assert.ok(totsEvery('oro', 91, w) > top);
});
test('en los sobres comunes salen solo los de su nivel', () => {
    const c = born(), w = { ...shopOf(c), tots: totsFor(c) }, see = w.see;
    assert.ok(totsIn('oro', w).every((p) => see(ovr(p)) >= 76)); assert.ok(totsIn('plata', w).every((p) => see(ovr(p)) >= 61 && see(ovr(p)) <= 75)); assert.equal(totsIn('tots', w).length, 120);
});
test('sale con su carta, entra al plantel, no se repite y se puede vender', () => {
    const { c, p } = uno(); assert.equal(cardTier(p, ovr(p), 'rugby').id, 'tots'); assert.equal(totsFor(c).length, 120); assert.ok(cardSale('tots', p, shopOf(c)) < TOTS_PACK.cost);
    assert.equal(cardBlock(c, p), null); const l = listCard(c, p.id); assert.ok(trOf(l).list.some((q) => q.p.id === p.id)); assert.ok(sound(l));
    const k = keepCards(c), mine = k.squad.find((q) => q.id === p.id)!; assert.equal(mine.esp, 'tots'); assert.ok(!totsFor(k).some((q) => q.club === p.club && claveOf(q) === claveOf(p)));
    // Se puede listar igual que a cualquiera: lo único que lo frena es el plantel, nunca la carta.
    assert.ok(!/especial/i.test(listBlock(k, p.id) ?? '')); const t = toList(k, p.id); if (t !== k) assert.ok(fromList(t, p.id).squad.some((q) => q.esp === 'tots'));
    const r = rangeOf(k, mine); assert.ok(r.min < r.max && r.max <= 15_000);
});
test('en el mercado viaja como lo que es, y nadie puede inventar una', () => {
    for (const { p } of TOTS) { const card = cardOf(p); assert.ok(card, nameOf(p)); assert.deepEqual(readCard('rugby', 'm', JSON.parse(JSON.stringify(card))), card); }
    const card = cardOf(TOTS[0].p)!; assert.equal(readCard('rugby', 'm', { ...card, l: 'Nadie' }), null); assert.equal(readCard('rugby', 'm', { ...card, club: 'ar-tala' }), null); assert.equal(readCard('rugby', 'f', card), null);
    assert.equal(cardOf({ ...TOTS[0].p, club: 'ar-tala' }), null); assert.equal(cardOf({ ...TOTS[0].p, esp: 'navidad' }), null); assert.ok(totOf(TOTS[5].p.club, TOTS[5].p));
});
test('hace falta un club con las regiones a la par', () => { const { even: _, ...c } = born(); void _; assert.ok(packBlock(c as Career, 'tots')); assert.equal(totsFor(c as Career).length, 0); });
