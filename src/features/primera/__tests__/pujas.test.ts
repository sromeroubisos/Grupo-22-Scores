import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, findClub, STARTERS } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { cardOf, MAX_BIDS, net, nextBid } from '../season/carta.ts';
import { newCareer, type Career } from '../season/club.ts';
import { askFor, bidBlock, bidded, endBuy, FIRST_BUY, listBlock, publish, published, rangeOf, settleBids, settleSales, startBid, startBuy, toList, toMarket, trOf } from '../season/traspasos.ts';

const go = (seed = 3): Career => { const c = structuredClone({ ...newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed }), credits: 5000 }); c.day = FIRST_BUY; c.squad.forEach((p, i) => { const id = `yo-f${i}`; c.files[id] = c.files[p.id]; delete c.files[p.id]; p.id = id; }); return c; };
const carta = cardOf({ ...go(8).squad[2], club: CLUBS.rugby.find((q) => q.group === 'club' && q.gender === 'm')!.id })!;
const con = (c: Career, id = 'a', ask = 300) => bidded(startBid(c, id, ask, ask, 'Pérez'), id, true);
const va = (estado: 'ganando' | 'superado' | 'ganado' | 'perdido' | 'no', precio: number | null = 300) => ({ a: { estado, precio, carta: estado === 'ganado' ? carta : null } });

test('al pujar se apartan los créditos; si el servidor no la toma, vuelven', () => {
    const c = go(), p = startBid(c, 'a', 300, 300, 'Pérez'); assert.equal(p.credits, c.credits - 300); assert.ok(sound(p)); assert.equal(startBid(p, 'a', 400, 400, 'Pérez'), p);
    assert.equal(bidded(p, 'a', false).credits, c.credits); assert.equal(bidded(p, 'a', true).credits, p.credits); assert.equal(bidded(c, 'x', false), c);
});
test('superada o perdida, los créditos vuelven una sola vez', () => {
    for (const e of ['superado', 'perdido', 'no'] as const) { const c = go(), r = settleBids(con(c), va(e)); assert.equal(r.c.credits, c.credits); assert.equal(r.said.length, 1); assert.equal(settleBids(r.c, va(e)).c, r.c); }
    const c = con(go()); assert.equal(settleBids(c, va('ganando')).c, c); assert.equal(settleBids(c, {}).c, c);
});
test('ganada, llega el jugador y no se devuelve nada', () => {
    const c = go(), n = c.squad.length + trOf(c).list.length, r = settleBids(con(c), va('ganado')).c;
    assert.equal(r.credits, c.credits - 300); assert.equal(r.squad.length + trOf(r).list.length, n + 1); assert.ok(sound(r)); assert.equal(settleBids(r, va('ganado')).c, r);
});
test('no hay tope: el que ganás entra al plantel aunque haya muchos', () => {
    const c = go(); while (c.squad.length < 60) c.squad.push({ ...structuredClone(c.squad[20]), id: `x${c.squad.length}` }); const r = settleBids(con(c), va('ganado')).c;
    assert.equal(r.squad.length, c.squad.length + 1); assert.equal(trOf(r).list.length, 0); assert.equal(r.credits, c.credits - 300);
});
test('si lo comprás teniendo una puja, vuelve lo de la puja y el jugador llega una vez', () => {
    const c = go(), b = startBuy(con(c), 'a', 900), r = endBuy(b, 'a', carta); assert.equal(r.credits, c.credits - 900); assert.equal(trOf(r).pujas?.length, 0); assert.equal(settleBids(r, va('ganado', 900)).c, r);
});
test('hay un tope de pujas y no se puja lo que no se tiene', () => {
    let c = go(); assert.ok(bidBlock(c, c.credits + 1)); for (let i = 0; i < MAX_BIDS; i++) c = con(c, `p${i}`, 10); assert.ok(bidBlock(c, 10)); assert.equal(trOf(c).pujas!.length, MAX_BIDS); assert.ok(bidBlock({ ...go(), day: 0 }, 10));
});
test('cada puja supera a la anterior', () => { for (const v of [1, 50, 99, 100, 101, 1000, 14_999]) assert.ok(nextBid(v) >= v + 5 && nextBid(v) >= v * 1.05); });
test('el que vende cobra lo que se pagó de verdad: la puja o la compra rápida', () => {
    const c = go(), p = c.squad.slice(STARTERS.rugby).find((q) => !listBlock(c, q.id))!, l = toList(c, p.id), ask = askFor(l, p), start = rangeOf(l, p).min; assert.ok(start < ask);
    assert.equal(publish(l, p.id, 'a', ask, 24, ask), l); assert.equal(publish(l, p.id, 'a', ask, 24, start - 1), l);
    const v = published(publish(l, p.id, 'a', ask, 24, start), 'a', true); assert.equal(trOf(v).list[0].net!.start, start); assert.ok(sound(v));
    assert.equal(settleSales(v, { a: 'vendido' }).c, v, 'sin saber cuánto se pagó, espera'); assert.equal(settleSales(v, { a: 'vendido' }, { a: start }).c.credits, c.credits + net(start)); assert.equal(settleSales(v, { a: 'vendido' }, { a: toMarket(v, p, ask) }).c.credits, c.credits + net(ask));
});
