import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, findClub, nameOf, ovr, STARTERS, type Gender, type Sport } from '../data/model.ts';
import { allSquads } from '../data/squads.ts';
import { askRange, BUYS, buyStop, cardOf, MAX_LIVE, net, PAIR, playerOf, price, readCard, cartaSale, sameMan, sellStop, SPEND, WAIT, type Deal } from '../season/carta.ts';
import { sound } from '../season/backup.ts';
import { advance, answer, cheer, amateurs, founder, leaveBlock, letGo, sell, sellBlock, migrateCareer, newCareer, nextMatch, nextSeason, shownIn, simulateMine, type Career } from '../season/club.ts';
import { askFor, backBlock, buyBlock, cardIn, endBuy, FIRST_BUY, fromList, fromMarket, liveOf, listBlock, publish, published, quick, rangeOf, settleSales, startBuy, toList, toMarket, trOf } from '../season/traspasos.ts';

const born = (seed = 3, sport: Sport = 'rugby', gender: Gender = 'm', old?: true): Career => ({ ...newCareer({ old, sport, gender, club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed }), credits: 5000 });
/** Con todo el plantel fichado: los fundadores no se venden. Ya jugó las fechas que hacen falta para comprar. */
const go = (seed = 3, sport: Sport = 'rugby', gender: Gender = 'm', day = FIRST_BUY, old?: true): Career => { const c = structuredClone(born(seed, sport, gender, old)); c.day = day; c.squad.forEach((p, i) => { const id = `yo-f${i}`; c.files[id] = c.files[p.id]; delete c.files[p.id]; p.id = id; }); return c; };
const spare = (c: Career) => c.squad.slice(STARTERS[c.sport]).find((p) => !listBlock(c, p.id))!;
/** Como la carga: `sound` puede lanzar si algo está muy roto. */
const whole = (c: Career) => { try { return sound(c); } catch { return false; } };
/** Uno en la lista, publicado y confirmado. */
const onSale = (c: Career, id = 'a') => { const p = spare(c), l = toList(c, p.id); return { p, c: published(publish(l, p.id, id, askFor(c, p), 24), id, true) }; };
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
    const { c, p } = onSale(go()); assert.ok(backBlock(c, trOf(c).list[0])); assert.equal(fromList(c, p.id), c); assert.equal(quick(c, p.id), c); assert.equal(publish(c, p.id, 'b', askFor(c, p), 24), c);
});
test('sin señal la publicación queda anotada; si la rechazan, vuelve a la lista', () => {
    const c = go(), p = spare(c), l = publish(toList(c, p.id), p.id, 'a', askFor(c, p), 24);
    assert.equal(liveOf(l).length, 1); assert.equal(liveOf(l)[0].net!.live, undefined); assert.ok(sound(l));
    assert.equal(liveOf(published(l, 'a', false)).length, 0); assert.equal(published(l, 'zz', true), l);
});
test('el precio tiene límites y hay un tope de publicaciones', () => {
    const c = go(), p = spare(c), l = toList(c, p.id), r = rangeOf(l, p); assert.ok(r.min < askFor(c, p) && r.max > askFor(c, p));
    for (const bad of [r.min - 1, r.max + 1, NaN, Infinity]) assert.equal(publish(l, p.id, 'a', bad, 24), l);
    assert.equal(publish(l, p.id, 'a', askFor(c, p), 5), l);
    const many: Career = { ...l, tr: { buy: null, list: Array.from({ length: MAX_LIVE + 1 }, (_, i) => ({ p: { ...p, id: `r${i}` }, rep: true, ...(i < MAX_LIVE ? { net: { id: `n${i}`, price: price(p), hours: 1, live: true } } : {}) })) } };
    assert.equal(publish(many, `r${MAX_LIVE}`, 'x', price(p), 1), many);
});
test('venta rápida: entra lo mismo que vendiéndolo del plantel', () => {
    const c = go(), p = spare(c), q = quick(toList(c, p.id), p.id); assert.equal(q.credits, c.credits + cartaSale(p)); assert.equal(trOf(q).list.length, 0);
});
test('comprar: los créditos se apartan antes, y vuelven si no se pudo', () => {
    const c = go(), a = startBuy(c, 'v', 300); assert.equal(a.credits, c.credits - 300); assert.ok(buyBlock(a, 1)); assert.equal(startBuy(a, 'w', 10), a); assert.ok(sound(a));
    const no = endBuy(a, 'v', null); assert.equal(no.credits, c.credits); assert.equal(trOf(no).buy, null); assert.equal(endBuy(no, 'v', card()), no, 'una respuesta que llega dos veces no suma dos jugadores');
    const si = endBuy(a, 'v', card()); assert.equal(si.squad.length, c.squad.length + 1); assert.equal(endBuy(si, 'v', card()), si); assert.equal(new Set(si.squad.map((p) => p.id)).size, si.squad.length);
    assert.ok(si.files[si.squad.at(-1)!.id]); assert.ok(sound(si)); assert.equal(startBuy(c, 'v', c.credits + 1), c); assert.match(buyBlock(c, c.credits + 1)!, /Faltan/);
});
test('si al llegar ya lo tenés, queda en la lista; aunque haya muchos, uno nuevo entra al plantel', () => {
    const c = go(), a = startBuy(c, 'v', 300), k = card(), twice = endBuy(startBuy(endBuy(a, 'v', k), 'w', 10), 'w', k);
    assert.equal(trOf(twice).list.length, 1); assert.ok(trOf(twice).list[0].rep);
    const packed = { ...a, squad: [...a.squad, ...Array.from({ length: 80 }, (_, i) => ({ ...a.squad[0], id: `z${i}` }))] }, r = endBuy(packed, 'v', k);
    assert.equal(r.squad.length, packed.squad.length + 1); assert.equal(trOf(r).list.length, 0);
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
test('al pasar de temporada los de la lista siguen en venta, y son la misma carta: en Mi Club nadie envejece', () => {
    const s = onSale(go()); let c = s.c; const age = trOf(c).list[0].p.age;
    for (let n = 0; n < 120 && !c.closed; n++) { if (c.party.length) c = cheer(c); if (c.bid) c = answer(c, 'rechazar'); const m = nextMatch(c); if (m) { const r = simulateMine(c); c = advance({ ...c, rng: r.rng }, r.played); } else c = advance(c, null); }
    while (c.party.length) c = cheer(c); assert.ok(c.closed); const n = nextSeason(c), q = trOf(n).list.find((x) => x.p.id === s.p.id);
    if (q) { assert.equal(q.p.age, age); assert.deepEqual(q.p.sk, trOf(c).list.find((x) => x.p.id === s.p.id)!.p.sk); assert.equal(q.net?.id, 'a'); assert.ok(sound(n)); }
});
test('un jugador vale lo mismo en cualquier liga: la carta viaja con la valoración que se ve y vuelve igual', () => {
    const ar = go(4, 'rugby', 'm', FIRST_BUY, true), par = go(4), eu: Career = { ...newCareer({ old: true, sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 4 }), credits: 50000, day: FIRST_BUY }, ho = go(4, 'hockey', 'f');
    assert.ok(amateurs(ar) && !amateurs(par) && !amateurs(eu) && !amateurs(ho));
    for (const from of [ar, par, eu]) for (const p of from.squad) {
        const v = shownIn(from)(ovr(p)), k = cardIn(from, p)!; assert.equal(ovr(playerOf(k, 'x')), v); assert.deepEqual(readCard('rugby', 'm', JSON.parse(JSON.stringify(k))), k);
        for (const to of [ar, par, eu]) { const got = endBuy(startBuy(to, 'v', 10), 'v', k), q = got.squad.length > to.squad.length ? got.squad.at(-1)! : trOf(got).list.at(-1)!.p; assert.equal(shownIn(to)(ovr(q)), v, `${v}`); assert.ok(sound(got)); }
    }
});
test('el precio del mercado entra en los límites del servidor, y cada uno lo lee en los créditos de su liga', () => {
    const ar = go(4, 'rugby', 'm', FIRST_BUY, true), par = go(4), eu: Career = { ...newCareer({ old: true, sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 4 }), credits: 50000 }, ho = go(4, 'hockey', 'f');
    for (const c of [ar, par, eu, ho]) for (const p of c.squad) {
        const k = cardIn(c, p)!, server = askRange(c.sport, playerOf(k, 'x')), mine = rangeOf(c, p); assert.ok(mine.min < mine.max);
        for (const ask of [mine.min, mine.max, Math.min(mine.max, Math.max(mine.min, askFor(c, p)))]) { const sent = toMarket(c, p, ask); assert.ok(Number.isInteger(sent) && sent >= server.min && sent <= server.max && sent <= 100_000); assert.ok(Math.abs(fromMarket(c, k, sent) - ask) <= Math.max(2, ask * 0.03) || ask <= 20, `${ask} ${sent} ${fromMarket(c, k, sent)}`); }
        // Lo que vale en esta partida cae cómodo entre los límites, en cualquier liga.
        if (askFor(c, p) > 20) assert.ok(mine.min < askFor(c, p) && mine.max > askFor(c, p) * 1.4, `${askFor(c, p)} ${JSON.stringify(mine)}`);
    }
});
test('comprar lo más barato que se puede y revenderlo rápido no da ganancia, en ninguna liga', () => {
    const ar = { ...go(4, 'rugby', 'm', FIRST_BUY, true), credits: 1e6 }, par = { ...go(4), credits: 1e6 }, eu: Career = { ...newCareer({ old: true, sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 4 }), credits: 1e6, day: FIRST_BUY }; let paid = 0, back = 0;
    for (const from of [ar, par, eu]) for (const to of [ar, par, eu]) for (const p of from.squad) {
        const k = cardIn(from, p)!, ask = fromMarket(to, k, askRange('rugby', playerOf(k, 'x')).min), got = endBuy(startBuy(to, 'v', ask), 'v', k), q = got.squad.length > to.squad.length ? got.squad.at(-1)! : trOf(got).list.at(-1)!.p;
        paid += ask; back += cartaSale(q); assert.ok(cartaSale(q) <= ask * 1.06 + 5, `${cartaSale(q)} de ${ask}`);
    }
    assert.ok(back <= paid * 1.02, `${back} de ${paid}`);
});

test('un club recién fundado no compra hasta que juega unas fechas', () => {
    const c = go(3, 'rugby', 'm', 0); assert.match(buyBlock(c, 10)!, /fecha 11/); assert.equal(startBuy(c, 'v', 10), c);
    assert.equal(buyBlock({ ...c, day: FIRST_BUY }, 10), null); assert.equal(buyBlock({ ...c, season: 2 }, 10), null);
});
test('se pide hasta el doble; de 80 para arriba, hasta cinco veces', () => {
    const at = (v: number) => { const p = { ...go().squad[2] }; p.sk = Object.fromEntries(Object.keys(p.sk).map((k) => [k, v])) as typeof p.sk; p.pot = Math.max(p.pot, v); p.age = 26; return p; };
    for (const sport of ['rugby', 'hockey'] as const) for (const [v, k] of [[60, 2], [79, 2], [80, 5], [92, 5]] as const) { const r = askRange(sport, at(v)); assert.ok(Math.abs(r.max / (r.min / 0.35) - k) < 0.12, `${sport} ${v} ${JSON.stringify(r)}`); }
});
test('los topes de compra: por día, por persona y por cuenta nueva', () => {
    const DAY = 86_400_000, now = 1000 * DAY, old = now - 100 * DAY, deal = (o: Partial<Deal>): Deal => ({ seller: 'z', buyer: 'yo', price: 100, at: now - 1000, ...o }), many = (n: number, o: Partial<Deal> = {}) => Array.from({ length: n }, (_, i) => deal({ seller: `z${i}`, ...o }));
    assert.equal(buyStop('yo', 'otro', 100, old, [], now), null);
    assert.match(buyStop('yo', 'otro', 100, now - (WAIT * DAY - 1), [], now)!, /cuenta nueva/); assert.equal(buyStop('yo', 'otro', 100, now - WAIT * DAY, [], now), null);
    assert.equal(buyStop('yo', 'otro', 100, old, many(BUYS - 1), now), null); assert.match(buyStop('yo', 'otro', 100, old, many(BUYS), now)!, /hoy/); assert.equal(buyStop('yo', 'otro', 100, old, many(BUYS, { at: now - DAY }), now), null);
    assert.match(buyStop('yo', 'otro', 200, old, [deal({ price: SPEND - 100 })], now)!, /hoy/); assert.equal(buyStop('yo', 'otro', 100, old, [deal({ price: SPEND - 100 })], now), null);
    // Cuentan las dos direcciones; con otras personas no.
    const pair = [deal({ seller: 'otro', at: now - 5 * DAY }), deal({ seller: 'yo', buyer: 'otro', at: now - 9 * DAY }), deal({ seller: 'otro', at: now - 20 * DAY })]; assert.equal(pair.length, PAIR);
    assert.match(buyStop('yo', 'otro', 10, old, pair, now)!, /esa persona/); assert.equal(buyStop('yo', 'nadie', 10, old, pair, now), null); assert.equal(buyStop('yo', 'otro', 10, old, pair.slice(1), now), null);
    assert.equal(buyStop('yo', 'otro', 10, old, pair.map((d) => ({ ...d, at: d.at - 30 * DAY })), now), null);
});
test('los topes de venta: la misma carta no se vende sin fin, y las figuras van de a una', () => {
    const k = card(), up = { ...k, sk: k.sk.map((v) => v + 1), age: k.age + 1 }, other = { ...k, l: 'Otro' }, best = { ...k, sk: k.sk.map(() => 93), pot: 95 }, top = { ...k, sk: k.sk.map(() => 99), pot: 99 };
    assert.ok(sameMan(k, up) && !sameMan(k, other) && sameMan(k, JSON.parse(JSON.stringify(k))));
    assert.equal(sellStop(k, [], [], 0), null); assert.equal(sellStop(k, [up], [], 0), null, 'un repetido se puede vender'); assert.match(sellStop(up, [k, k], [], 0)!, /dos veces/); assert.equal(sellStop(k, [k, k], [up], 0), null, 'si lo volvió a comprar, sí'); assert.equal(sellStop(k, [other, other], [], 0), null);
    assert.equal(sellStop(k, [], [], 1), null); assert.equal(sellStop(best, [], [], 0), null); assert.match(sellStop(best, [], [], 1)!, /semana/); assert.match(sellStop(top, [], [], 0)!, /no entra/);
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
