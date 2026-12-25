import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, findClub, nameOf, ovr, STARTERS, type Gender, type Sport } from '../data/model.ts';
import { allSquads } from '../data/squads.ts';
import { askRange, cardOf, MAX_LIVE, net, playerOf, price, readCard, salePrice } from '../season/carta.ts';
import { sound } from '../season/backup.ts';
import { advance, answer, cheer, amateurs, founder, leaveBlock, letGo, sell, sellBlock, squadMax, migrateCareer, newCareer, nextMatch, nextSeason, shownIn, simulateMine, type Career } from '../season/club.ts';
import { backBlock, buyBlock, cardIn, endBuy, fromList, fromMarket, liveOf, listBlock, publish, published, quick, rangeOf, settleSales, startBuy, toList, toMarket, trOf } from '../season/traspasos.ts';

const born = (seed = 3, sport: Sport = 'rugby', gender: Gender = 'm'): Career => ({ ...newCareer({ sport, gender, club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed }), credits: 5000 });
/** Con todo el plantel fichado: los fundadores no se venden. */
const go = (seed = 3, sport: Sport = 'rugby', gender: Gender = 'm'): Career => { const c = structuredClone(born(seed, sport, gender)); c.squad.forEach((p, i) => { const id = `yo-f${i}`; c.files[id] = c.files[p.id]; delete c.files[p.id]; p.id = id; }); return c; };
const spare = (c: Career) => c.squad.slice(STARTERS[c.sport]).find((p) => !listBlock(c, p.id))!;
/** Como la carga: `sound` puede lanzar si algo está muy roto. */
const whole = (c: Career) => { try { return sound(c); } catch { return false; } };
/** Uno en la lista, publicado y confirmado. */
const onSale = (c: Career, id = 'a') => { const p = spare(c), l = toList(c, p.id); return { p, c: published(publish(l, p.id, id, price(p), 24), id, true) }; };
const card = (sport: Sport = 'rugby', gender: Gender = 'm') => cardOf({ ...go(8, sport, gender).squad[2], club: CLUBS[sport].find((q) => q.group === 'club' && q.gender === gender)!.id })!;

test('pasar a la lista y volver deja al jugador como estaba, con su contrato', () => {
    const c = go(), p = spare(c), bio = c.files[p.id], l = toList(c, p.id);
    assert.equal(l.squad.length, c.squad.length - 1); assert.deepEqual(trOf(l).list, [{ p, bio }]); assert.equal(l.files[p.id], undefined); assert.ok(sound(l));
    const b = fromList(l, p.id); assert.deepEqual(b.squad.find((q) => q.id === p.id), p); assert.deepEqual(b.files[p.id], bio); assert.equal(trOf(b).list.length, 0); assert.ok(sound(b));
    assert.equal(c.tr, undefined, 'la partida de antes no se toca');
});
test('un titular o el único de un puesto no se pueden listar', () => {
    const c = go(); for (const p of c.squad) if (listBlock(c, p.id)) assert.equal(toList(c, p.id), c);
    assert.ok(c.squad.some((p) => !listBlock(c, p.id)));
});
test('una venta se cobra una sola vez, menos lo que queda en el mercado', () => {
    const { c, p } = onSale(go()), ask = trOf(c).list[0].net!.price, a = settleSales(c, { a: 'vendido' });
    assert.equal(a.c.credits, c.credits + net(ask)); assert.ok(net(ask) < ask); assert.equal(trOf(a.c).list.length, 0); assert.ok(a.said[0].includes(nameOf(p)));
    const b = settleSales(a.c, { a: 'vendido' }); assert.equal(b.c, a.c); assert.deepEqual(b.said, []); assert.ok(sound(a.c));
});
test('lo que vence o se retira vuelve a la lista; lo activo y lo de otra cuenta no se tocan', () => {
    const { c, p } = onSale(go());
    for (const s of ['activo', 'ajeno'] as const) assert.equal(settleSales(c, { a: s }).c, c);
    assert.equal(settleSales(c, { otra: 'vendido' }).c, c); assert.equal(settleSales(c, {}).c, c);
    for (const s of ['vencido', 'retirado', 'no'] as const) { const r = settleSales(c, { a: s }).c; assert.equal(trOf(r).list[0].p.id, p.id); assert.equal(trOf(r).list[0].net, undefined); assert.equal(r.credits, c.credits); }
});
test('en venta no se puede usar, vender rápido ni publicar de nuevo', () => {
    const { c, p } = onSale(go()); assert.ok(backBlock(c, trOf(c).list[0])); assert.equal(fromList(c, p.id), c); assert.equal(quick(c, p.id), c); assert.equal(publish(c, p.id, 'b', price(p), 24), c);
});
test('sin señal la publicación queda anotada; si la rechazan, vuelve a la lista', () => {
    const c = go(), p = spare(c), l = publish(toList(c, p.id), p.id, 'a', price(p), 24);
    assert.equal(liveOf(l).length, 1); assert.equal(liveOf(l)[0].net!.live, undefined); assert.ok(sound(l));
    assert.equal(liveOf(published(l, 'a', false)).length, 0); assert.equal(published(l, 'zz', true), l);
});
test('el precio tiene límites y hay un tope de publicaciones', () => {
    const c = go(), p = spare(c), l = toList(c, p.id), r = rangeOf(l, p); assert.ok(r.min < price(p) && r.max > price(p));
    for (const bad of [r.min - 1, r.max + 1, NaN, Infinity]) assert.equal(publish(l, p.id, 'a', bad, 24), l);
    assert.equal(publish(l, p.id, 'a', price(p), 5), l);
    const many: Career = { ...l, tr: { buy: null, list: Array.from({ length: MAX_LIVE + 1 }, (_, i) => ({ p: { ...p, id: `r${i}` }, rep: true, ...(i < MAX_LIVE ? { net: { id: `n${i}`, price: price(p), hours: 1, live: true } } : {}) })) } };
    assert.equal(publish(many, `r${MAX_LIVE}`, 'x', price(p), 1), many);
});
test('venta rápida: entra lo mismo que vendiéndolo del plantel', () => {
    const c = go(), p = spare(c), q = quick(toList(c, p.id), p.id); assert.equal(q.credits, c.credits + salePrice(p)); assert.equal(trOf(q).list.length, 0);
});
test('comprar: los créditos se apartan antes, y vuelven si no se pudo', () => {
    const c = go(), a = startBuy(c, 'v', 300); assert.equal(a.credits, c.credits - 300); assert.ok(buyBlock(a, 1)); assert.equal(startBuy(a, 'w', 10), a); assert.ok(sound(a));
    const no = endBuy(a, 'v', null); assert.equal(no.credits, c.credits); assert.equal(trOf(no).buy, null); assert.equal(endBuy(no, 'v', card()), no, 'una respuesta que llega dos veces no suma dos jugadores');
    const si = endBuy(a, 'v', card()); assert.equal(si.squad.length, c.squad.length + 1); assert.equal(endBuy(si, 'v', card()), si); assert.equal(new Set(si.squad.map((p) => p.id)).size, si.squad.length);
    assert.ok(si.files[si.squad.at(-1)!.id]); assert.ok(sound(si)); assert.equal(startBuy(c, 'v', c.credits + 1), c); assert.match(buyBlock(c, c.credits + 1)!, /Faltan/);
});
test('si al llegar no hay lugar o ya lo tenés, queda en la lista', () => {
    const c = go(), a = startBuy(c, 'v', 300), k = card(), twice = endBuy(startBuy(endBuy(a, 'v', k), 'w', 10), 'w', k);
    assert.equal(trOf(twice).list.length, 1); assert.ok(trOf(twice).list[0].rep);
    const packed = { ...a, squad: [...a.squad, ...Array.from({ length: squadMax(a) - a.squad.length }, (_, i) => ({ ...a.squad[0], id: `z${i}` }))] }, r = endBuy(packed, 'v', k);
    assert.equal(r.squad.length, squadMax(a)); assert.equal(trOf(r).list.length, 1); assert.equal(trOf(r).list[0].rep, undefined);
});
test('la carta va y vuelve igual, sin nombre de pila ni nada escrito por la gente', () => {
    for (const [sport, gender] of [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'm'], ['hockey', 'f']] as const) for (const p of go(5, sport, gender).squad) {
        const k = cardOf(p)!; assert.ok(k, nameOf(p)); assert.ok(k.f.length <= 1); assert.deepEqual(readCard(sport, gender, JSON.parse(JSON.stringify(k))), k); assert.equal(ovr(playerOf(k, 'x')), ovr(p)); assert.ok(JSON.stringify(k).length < 400);
        // Con otro nombre puesto por la persona, viaja el del juego.
        assert.deepEqual(cardOf({ ...p, first: 'Hola', last: 'Mundo Propio', aka: [p.first, p.last] }), k); assert.equal(cardOf({ ...p, last: 'Mundo Propio' }), null);
    }
});
test('todos los jugadores de los planteles reales se pueden vender', () => {
    const p = go(1).squad[0], l = allSquads(); assert.ok(l.length > 5000, `${l.length}`);
    assert.deepEqual(l.filter((q) => !cardOf({ ...p, first: q.first, last: q.last })).map((q) => q.last).slice(0, 5), []);
});
test('el servidor no acepta cartas inventadas', () => {
    const k = card(); assert.ok(readCard('rugby', 'm', k));
    for (const o of [{ l: 'Texto Cualquiera' }, { l: '<b>x</b>' }, { f: 'Juan' }, { f: '1' }, { pos: 'ZZ' }, { age: 12 }, { age: 22.5 }, { sk: [99] }, { sk: k.sk.map(() => 120) }, { sk: k.sk.map(() => '50') }, { pot: 5 }, { pot: 150 }, { club: 'no-existe' }, { club: 7 }, { from: 'XXX' }, { from: 'arg' }, { look: ['red', '#000000', 0, 0] }, { look: ['#000000', '#000000', 9, 0] }, { look: null }]) assert.equal(readCard('rugby', 'm', { ...k, ...o }), null, JSON.stringify(o));
    for (const raw of [null, 'x', 7, [], {}]) assert.equal(readCard('rugby', 'm', raw), null);
    assert.equal(readCard('rugby', 'f', k), null, 'club de la otra rama'); assert.equal(Object.hasOwn(readCard('rugby', 'm', { ...k, extra: 'hola' })!, 'extra'), false);
});
test('una partida sin traspasos sigue igual, y una rota no se carga', () => {
    const c = go(); assert.equal(c.tr, undefined); assert.ok(sound(c)); const { c: s } = onSale(c); assert.deepEqual(migrateCareer(JSON.parse(JSON.stringify(s)))!.tr, s.tr);
    for (const tr of [7, { list: 3, buy: null }, { list: [{}], buy: null }, { list: [], buy: { id: 4, price: 1 } }, { list: [{ p: s.tr!.list[0].p, net: { id: 'a', price: 'x', hours: 1 } }], buy: null }]) assert.equal(whole({ ...c, tr } as never), false, JSON.stringify(tr).slice(0, 60));
});
test('al pasar de temporada los de la lista cumplen años y siguen en venta', () => {
    const s = onSale(go()); let c = s.c; const age = trOf(c).list[0].p.age;
    for (let n = 0; n < 120 && !c.closed; n++) { if (c.party.length) c = cheer(c); if (c.bid) c = answer(c, 'rechazar'); const m = nextMatch(c); if (m) { const r = simulateMine(c); c = advance({ ...c, rng: r.rng }, r.played); } else c = advance(c, null); }
    while (c.party.length) c = cheer(c); assert.ok(c.closed); const n = nextSeason(c), q = trOf(n).list.find((x) => x.p.id === s.p.id);
    if (q) { assert.equal(q.p.age, age + 1); assert.equal(q.net?.id, 'a'); assert.ok(sound(n)); }
});
test('un jugador vale lo mismo en cualquier liga: la carta viaja con la valoración que se ve y vuelve igual', () => {
    const ar = go(4), eu: Career = { ...newCareer({ sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 4 }), credits: 50000 }, ho = go(4, 'hockey', 'f');
    assert.ok(amateurs(ar) && !amateurs(eu) && !amateurs(ho));
    for (const from of [ar, eu]) for (const p of from.squad) {
        const v = shownIn(from)(ovr(p)), k = cardIn(from, p)!; assert.equal(ovr(playerOf(k, 'x')), v); assert.deepEqual(readCard('rugby', 'm', JSON.parse(JSON.stringify(k))), k);
        for (const to of [ar, eu]) { const got = endBuy(startBuy(to, 'v', 10), 'v', k), q = got.squad.length > to.squad.length ? got.squad.at(-1)! : trOf(got).list.at(-1)!.p; assert.equal(shownIn(to)(ovr(q)), v, `${v}`); assert.ok(sound(got)); }
    }
});
test('el precio del mercado entra en los límites del servidor, y cada uno lo lee en los créditos de su liga', () => {
    const ar = go(4), eu: Career = { ...newCareer({ sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 4 }), credits: 50000 }, ho = go(4, 'hockey', 'f');
    for (const c of [ar, eu, ho]) for (const p of c.squad) {
        const k = cardIn(c, p)!, server = askRange(c.sport, playerOf(k, 'x')), mine = rangeOf(c, p); assert.ok(mine.min < mine.max);
        for (const ask of [mine.min, mine.max, Math.min(mine.max, Math.max(mine.min, price(p)))]) { const sent = toMarket(c, p, ask); assert.ok(Number.isInteger(sent) && sent >= server.min && sent <= server.max && sent <= 100_000); assert.ok(Math.abs(fromMarket(c, k, sent) - ask) <= Math.max(2, ask * 0.03) || ask <= 20, `${ask} ${sent} ${fromMarket(c, k, sent)}`); }
        // Lo que vale en esta partida cae cómodo entre los límites, en cualquier liga.
        if (price(p) > 20) assert.ok(mine.min < price(p) && mine.max > price(p) * 3, `${price(p)} ${JSON.stringify(mine)}`);
    }
});
test('comprar lo más barato que se puede y revenderlo rápido no da ganancia, en ninguna liga', () => {
    const ar = { ...go(4), credits: 1e6 }, eu: Career = { ...newCareer({ sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 4 }), credits: 1e6 }; let paid = 0, back = 0;
    for (const from of [ar, eu]) for (const to of [ar, eu]) for (const p of from.squad) {
        const k = cardIn(from, p)!, ask = fromMarket(to, k, askRange('rugby', playerOf(k, 'x')).min), got = endBuy(startBuy(to, 'v', ask), 'v', k), q = got.squad.length > to.squad.length ? got.squad.at(-1)! : trOf(got).list.at(-1)!.p;
        paid += ask; back += salePrice(q); assert.ok(salePrice(q) <= ask * 1.06 + 5, `${salePrice(q)} de ${ask}`);
    }
    assert.ok(back <= paid * 1.02, `${back} de ${paid}`);
});

test('los fundadores de Mi Club no se venden de ninguna forma, pero se los puede dejar libres', () => {
    for (const [sport, gender] of [['rugby', 'm'], ['hockey', 'f']] as [Sport, Gender][]) {
        const c = born(3, sport, gender), l = c.squad.filter((p) => !leaveBlock(c, p.id)); assert.ok(l.length > 0);
        assert.ok(c.squad.every((p) => founder(c, p)));
        for (const p of l) { assert.match(sellBlock(c, p.id)!, /fundador/); assert.equal(sell(c, p.id), c); assert.equal(toList(c, p.id), c); }
        const q = letGo(c, l[0].id); assert.equal(q.credits, c.credits); assert.equal(q.squad.length, c.squad.length - 1); assert.ok(!q.files[l[0].id]);
        // Al que es titular o hace falta tampoco se lo deja ir.
        assert.equal(letGo(c, c.squad[0].id), c);
        // Ningún rival pide a un fundador.
        let n = c; for (let i = 0; i < 40 && !n.closed; i++) { n = nextMatch(n) ? (() => { const r = simulateMine(n); return advance({ ...n, rng: r.rng }, r.played); })() : advance(n, null); if (n.bid) assert.ok(!founder(n, n.squad.find((p) => p.id === n.bid!.pid)!)); }
    }
    // En el Modo carrera no hay fundadores.
    const real = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', 'ar-hindu-club')!, from: 'ar-hindu-club', league: 'ar-urba-top14', seed: 4 });
    assert.ok(real.squad.every((p) => !founder(real, p)));
});

test('un juvenil subido no es fundador: se vende desde la temporada siguiente', () => {
    const base = go(5), p = spare(base), id = 'inf-7', c = structuredClone(base), q = c.squad.find((x) => x.id === p.id)!;
    c.files[id] = { ...c.files[p.id], since: c.season }; delete c.files[p.id]; q.id = id;
    assert.ok(!founder(c, q)); assert.match(sellBlock(c, id)!, /Recién subió/); assert.equal(toList(c, id), c);
    const next = { ...c, season: c.season + 1 }; assert.equal(sellBlock(next, id), null); assert.ok(sell(next, id).credits > next.credits);
});
