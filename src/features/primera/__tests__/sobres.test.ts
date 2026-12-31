import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, slotsOf } from '../data/model.ts';
import { createRng } from '../../career/engine/random.ts';
import { advance, CAP_GAMES, freshCards, igualDe, keepCards, ME, migrateCareer, newCareer, nextMatch, nextSeason, openPack, packBlock, rivalLevel, saleOf, saleValue, sellCard, sellPack, setPar, shopOf, shownIn, simulateMine, teamFor, type Career } from '../season/club.ts';
import { backBlock, cambiar } from '../season/traspasos.ts';
import { CARDS, cardSale, draw, MAX_REPEAT, packChance, packCost, packRange, packsFor, tierOf, type Pack } from '../season/packs.ts';
import { sound } from '../season/backup.ts';

const full = (p: { first: string; last: string }) => `${p.first} ${p.last}`;
/** Con los clubes en su nivel de siempre, que es el de las cartas: lo que suben o bajan en cada partida no las toca. */
const mine = (sport: 'rugby' | 'hockey', seed: number, gender: 'm' | 'f' = 'm'): Career => ({ ...newCareer({ sport, gender, club: { ...findClub(sport, sport === 'rugby' ? 'ar-hindu-club' : 'ar-hindu-club')! ?? findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed }), adj: {} });
const rich = (c: Career): Career => ({ ...c, credits: 1e6, ut: { ...c.ut!, own: { basico: 9, bronce: 9, plata: 9, oro: 9, platino: 9 } } });

test('las cartas salen de los planteles: cada uno juega hoy en el club que dice, con esa valoración', () => {
    let same = 0, all = 0;
    for (const sport of ['rugby', 'hockey'] as const) for (let seed = 1; seed <= 7; seed++) {
        let c = rich(mine(sport, seed, sport === 'hockey' ? 'f' : 'm')); const kinds = packsFor(sport), pack = kinds[seed % kinds.length].id, r = packRange(pack, shopOf(c)), see = shownIn(c); c = openPack(c, pack);
        const l = c.ut!.open!.cards; assert.equal(new Set(l.map(full)).size, 5);
        for (const p of l) {
            const q = teamFor(c, p.club!).players.find((x) => full(x) === full(p)); assert.ok(q, full(p)); assert.equal(q.pos, p.pos);
            assert.ok(see(ovr(p)) >= r.from - 1 && see(ovr(p)) <= (pack === 'oro' ? 98 : r.to + 1), `${pack} ${see(ovr(p))}`); assert.ok(p.pot >= ovr(p)); all++; if (Math.abs(see(ovr(q)) - see(ovr(p))) <= 1) same++;
            assert.ok(!c.squad.some((x) => full(x) === full(p)));
        }
        assert.ok(sound(c));
    }
    assert.ok(same / all > 0.8, `${same} de ${all}`);
});
test('te quedás con todos: van a la reserva, y cada uno sigue también en su club', () => {
    for (let seed = 1; seed <= 8; seed++) {
        const a = openPack(rich(mine('rugby', seed)), 'oro'), l = freshCards(a), b = keepCards(a); assert.equal(b.squad.length, a.squad.length + l.length); assert.deepEqual(b.squad.slice(0, a.squad.length), a.squad, 'el equipo no se toca'); assert.equal(b.ut!.open, null);
        for (const p of l) {
            const was = teamFor(a, p.club!), now = teamFor(b, p.club!);
            assert.ok(b.squad.some((x) => full(x) === full(p))); assert.ok(b.files[p.id]); assert.ok(b.ut!.album.includes(p.club!)); /* Tener su carta no lo saca de su plantel. */ assert.deepEqual(now, was); assert.equal(b.gone, undefined);
            assert.equal(new Set(now.players.map(full)).size, now.players.length); assert.deepEqual(teamFor(b, p.club!), now); assert.ok(slotsOf('rugby', now.tactics.formation).length === 15);
        }
        assert.match(b.news[0], /reserva/); assert.ok(sound(b)); const back = migrateCareer(JSON.parse(JSON.stringify(b)))!; assert.deepEqual(teamFor(back, l[0].club!), teamFor(b, l[0].club!));
    }
});
test('se vende a uno solo y los demás siguen en el sobre; al vender el último, se cierra', () => {
    let c = openPack(rich(mine('rugby', 4)), 'plata'); const l = freshCards(c), pay = cardSale('plata', l[1], shopOf(c)), one = sellCard(c, l[1].id);
    assert.equal(one.credits, c.credits + pay); assert.deepEqual(freshCards(one).map((p) => p.id), l.filter((_, i) => i !== 1).map((p) => p.id)); assert.equal(one.squad.length, c.squad.length); assert.equal(sellCard(one, l[1].id), one, 'no se vende dos veces'); assert.ok(sound(one));
    assert.equal(keepCards(one).squad.length, c.squad.length + l.length - 1);
    for (const p of l) c = sellCard(c, p.id); assert.equal(c.ut!.open, null); assert.equal(packBlock(c, 'oro'), null);
});
test('no hay tope: con cientos en el plantel se abren sobres, los que uno quiera, y entran todos', () => {
    const c = mine('rugby', 6), lots = Array.from({ length: 300 }, (_, i) => ({ ...c.squad[i % c.squad.length], id: `z${i}` })); let d = rich({ ...c, squad: [...c.squad, ...lots], files: { ...c.files, ...Object.fromEntries(lots.map((p) => [p.id, { since: 1, yrs: 0, pj: 0, g: 0, end: 2 }])) } });
    for (let i = 0; i < 12; i++) { d = rich(d); assert.equal(packBlock(d, 'bronce'), null); const o = openPack(d, 'bronce'), n = freshCards(o).length; d = keepCards(o); assert.equal(d.squad.length, o.squad.length + n); }
    assert.ok(d.squad.length > 340); assert.ok(sound(d)); const m = simulateMine(d); assert.ok(sound(advance({ ...d, rng: m.rng }, m.played)));
});
test('de un repetido se elige cuál queda: cambian de lugar, nada se pierde y se puede volver atrás', () => {
    let seen = 0;
    for (let seed = 1; seed <= 60 && seen < 4; seed++) {
        let c = rich(mine('rugby', seed)); for (let i = 0; i < 4; i++) c = keepCards(openPack(c, 'plata'));
        const o = openPack(c, 'plata'), id = o.ut!.open!.rep?.[0]; if (!id) continue; seen++;
        const k = igualDe(o, o.tr!.list.find((q) => q.p.id === id)!.p); assert.ok(k >= 0); const was = o.squad[k];
        const a = { ...o, squad: o.squad.map((p, i) => (i === k ? { ...p, energy: 61, inj: 2, pj: 7, goals: 3, sk: { ...p.sk, vel: p.sk.vel + 5 } } : p)) }, b = cambiar(a, id), now = b.squad[k], out = b.tr!.list.find((q) => q.p.id === id)!;
        assert.equal(b.squad.length, a.squad.length); assert.equal(b.tr!.list.length, a.tr!.list.length); assert.equal(now.id, was.id); assert.equal(now.sk.vel, was.sk.vel); assert.deepEqual([now.energy, now.inj, now.pj, now.goals], [61, 2, 7, 3], 'cambiar de versión no cura ni descansa');
        assert.equal(out.p.sk.vel, was.sk.vel + 5); assert.ok(out.rep); assert.equal(out.p.club, was.club); assert.ok(sound(b)); assert.equal(new Set([...b.squad, ...b.tr!.list.map((q) => q.p)].map((p) => p.id)).size, b.squad.length + b.tr!.list.length);
        assert.ok(saleValue(now, b.files[now.id]) <= saleValue(now)); assert.equal(b.files[now.id].hold, b.files[now.id].pj + 7 + CAP_GAMES);
        const back = cambiar(b, id); assert.equal(back.squad[k].sk.vel, was.sk.vel + 5); assert.equal(back.squad.length, a.squad.length); assert.ok(sound(back));
        // Si el del plantel ya no está, el repetido entra como cualquiera.
        const sin = { ...a, squad: a.squad.filter((_, i) => i !== k) }; assert.equal(cambiar(sin, id), sin); assert.equal(backBlock(sin, sin.tr!.list.find((q) => q.p.id === id)!), null); assert.match(backBlock(a, a.tr!.list.find((q) => q.p.id === id)!)!, /Ya lo ten/);
    }
    assert.ok(seen >= 3, `${seen}`);
});
test('el que salió de un sobre se vende a precio de sobre hasta que juega cuarenta partidos', () => {
    const c = keepCards(openPack(rich(mine('rugby', 2)), 'plata')), p = c.squad.at(-1)!, b = c.files[p.id]; assert.equal(saleValue(p, b), Math.min(saleValue(p), cardSale('plata', p, shopOf(c)))); assert.ok(saleValue(p, b) <= saleValue(p)); assert.equal(saleValue({ ...p, pj: CAP_GAMES }, b), saleValue(p));
});
test('una partida de antes, con un sobre abierto de jugadores inventados, se cierra igual', () => {
    const c = openPack(rich(mine('rugby', 3)), 'plata'); for (const p of c.ut!.open!.cards) p.last = `Inventado${p.id}`; delete c.gone;
    const b = keepCards(c); assert.equal(b.gone, undefined); assert.equal(b.news.length, 1); assert.equal(packBlock(b, 'oro'), null);
    assert.equal(sound({ ...b, gone: { 'ar-casi': 3 } } as never), false);
});
const shops = [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'f']].map(([s, g]) => shopOf(mine(s as 'rugby', 2, g as 'm')));
test('cada sobre trae solo gente de su nivel, y cuanto mejor, más raro', () => {
    for (const w of shops) for (const own of packsFor(w.sport)) {
        const lucky = own.id === 'oro'; assert.equal(own.bands?.reduce((a, [, , n]) => a + n, 0) ?? 10000, 10000);
        const rng = createRng(7), N = lucky ? 200000 : 40000, n = new Map<number, number>(); for (let i = 0; i < N; i++) { const v = draw(rng, own.id, w); n.set(v, (n.get(v) ?? 0) + 1); }
        const at = (v: number) => n.get(v) ?? 0; for (let v = own.low; v + 3 <= Math.min(own.to, w.sport === 'rugby' ? 82 : 88); v++) assert.ok(at(v) > at(v + 3), `${own.id} ${v}`);
        // De bronce no sale plata, de plata no sale oro. Arriba del oro solo está el platino, casi nunca.
        const max = Math.max(...n.keys()), min = Math.min(...n.keys()); assert.ok(min >= own.low); assert.ok(max <= (lucky ? 97 : own.to), `${own.id} ${max}`);
        if (lucky) for (const from of w.sport === 'rugby' ? [80, 83, 85] : [80, 84, 90]) { const up = [...n].filter(([v]) => v >= from).reduce((a, [, k]) => a + k, 0) / N; assert.ok(Math.abs((1 - (1 - up) ** CARDS) * 100 - packChance(own.id, from, w)) < 1, `${from}`); }
    }
    // En uno de cada dos sobres de oro hay al menos uno de 80 o más.
    for (const w of shops) { const [a, b, c, d] = (w.sport === 'rugby' ? [80, 83, 85, 98] : [80, 84, 90, 91]).map((v) => packChance('oro', v, w)); assert.ok(a > 50 && a < 75 && b < a / 3 && c < b / 4 && d <= c, `${a} ${b} ${c} ${d}`); assert.equal(packChance('plata', 76, w), 0);
    // Un sobre de bronce ronda los 55.
    const rng = createRng(3); let sum = 0; for (let i = 0; i < 20000; i++) sum += draw(rng, 'bronce', w); assert.ok(Math.abs(sum / 20000 - 55) < 1.5, `${sum / 20000}`); }
});
test('vender el sobre: vuelve una parte, y solo se sale ganando con un platino', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const { id } of packsFor(sport)) {
        let back = 0, wins = 0; const N = 30, from = rich(mine(sport, 1)), w = shopOf(from);
        for (let seed = 1; seed <= N; seed++) {
            const a = openPack({ ...from, open: { ...from.open!, seed: seed * 7919 } }, id), l = freshCards(a), pay = saleOf(a), b = sellPack(a); back += pay;
            assert.equal(pay, l.reduce((v, p) => v + cardSale(id, p, w), 0)); assert.equal(b.credits, a.credits + pay); assert.equal(b.ut!.open, null); assert.deepEqual(b.squad, a.squad); assert.equal(sellPack(b), b);
            if (pay > packCost(id, w)) { wins++; assert.ok(id === 'oro' && l.some((p) => w.see(ovr(p)) > (sport === 'rugby' ? 84 : 89)), `${id} ${seed}`); }
        }
        const share = back / N / packCost(id, w); assert.ok(share > 0.2 && share < 0.75, `${id} ${share}`); assert.ok(wins < N / 10, `${id} ${wins}`);
    }
});
test('los repetidos pasan solos a la lista de traspasos y no cuentan como nuevos', () => {
    let seen = 0;
    for (let seed = 1; seed <= 60 && seen < 6; seed++) {
        let c = rich(mine('rugby', seed)); for (let i = 0; i < 4; i++) { c = keepCards(openPack(c, 'plata')); }
        const was = c, a = openPack(c, 'plata'), rep = a.ut!.open!.rep ?? []; assert.ok(rep.length <= MAX_REPEAT); if (!rep.length) continue;
        seen++; assert.equal((a.tr?.list.length ?? 0) - (was.tr?.list.length ?? 0), rep.length);
        for (const id of rep) {
            const p = a.ut!.open!.cards.find((q) => q.id === id)!, q = a.tr!.list.find((x) => x.p.id === id)!; assert.ok(q.rep); assert.ok(a.squad.some((x) => full(x) === full(p) && x.club === p.club)); assert.equal(sellCard(a, id), a);
        }
        const b = keepCards(a); assert.equal(b.squad.length, a.squad.length + CARDS - rep.length); assert.equal(b.tr!.list.length, a.tr!.list.length); assert.ok(sound(b));
    }
    assert.ok(seen >= 3, `${seen}`);
});
test('los colores de las cartas: bronce hasta 60; en rugby plata hasta 71, oro hasta 84 y platino de 85; en hockey, 75, 90 y 91', () => {
    for (const s of ['rugby', 'hockey'] as const) { assert.deepEqual((s === 'rugby' ? [55, 60, 61, 71, 72, 84, 85, 99] : [55, 60, 61, 75, 76, 90, 91, 99]).map((v) => tierOf(v, s).id), ['bronce', 'bronce', 'plata', 'plata', 'oro', 'oro', 'platino', 'platino']); for (const q of packsFor(s)) for (const v of [q.low, q.to]) assert.equal(tierOf(v, s).id, q.id); }
    assert.equal(tierOf(12, 'rugby').id, 'basico'); assert.equal(tierOf(12, 'hockey').id, 'bronce');
});
test('en rugby cada sobre es una franja de valoración, igual en cualquier división, y cuesta más cuanto más alta', () => {
    const c = mine('rugby', 2), l = packsFor('rugby'); assert.deepEqual(l.map((q) => q.id), ['basico', 'bronce', 'plata', 'oro']); assert.deepEqual(packsFor('hockey').map((q) => q.id), ['bronce', 'plata', 'oro']);
    for (let i = 1; i < l.length; i++) assert.equal(l[i].from, l[i - 1].to + 1);
    for (const q of [c, setPar({ ...c, div: 0 }, true), newCareer({ sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 2 })]) {
        const w = shopOf(q); l.forEach((k, i) => { assert.equal(packRange(k.id, w).from, k.low); assert.equal(packRange(k.id, w).to, k.to); if (i) assert.ok(packCost(k.id, w) > packCost(l[i - 1].id, w) * 1.4, `${k.id} ${packCost(k.id, w)}`); });
    }
});
test('el sobre trae a los de verdad con su valoración: en el de oro hay figuras del mundo, y entran enteras', () => {
    let c = rich(mine('rugby', 4)); const see = shownIn(c); c = openPack(c, 'oro'); const l = c.ut!.open!.cards; assert.ok(l.every((p) => see(ovr(p)) >= 75.5 && findClub('rugby', p.club!)), l.map((p) => see(ovr(p))).join());
    const p = l[0], was = see(ovr(p)); c = keepCards(c); assert.equal(see(ovr(c.squad.find((q) => q.id === p.id)!)), was); assert.ok(sound(c));
    // Al año siguiente sigue siendo una figura: el tope de la partida no la achica.
    c = { ...c, squad: c.squad.map((q) => (q.id === p.id ? { ...q, age: 25 } : q)), files: { ...c.files, [p.id]: { ...c.files[p.id], end: c.season + 3 } } }; for (let i = 0; i < 90 && !c.closed; i++) { const q = nextMatch(c) ? simulateMine(c) : null; c = advance(q ? { ...c, rng: q.rng } : c, q?.played ?? null); }
    const n = nextSeason(c).squad.find((q) => q.id === p.id)!; assert.ok(n && see(ovr(n)) >= was - 1, `${was} a ${n && see(ovr(n))}`); assert.ok(teamFor(c, ME).players.length > 0);
});
test('comprar sobres para revender lo que traen no da ganancia', () => {
    for (const c of [rich(mine('rugby', 5)), rich(mine('hockey', 5))]) for (const q of packsFor(c.sport)) { const w = shopOf(c); let v = 0; for (let i = 0; i < 12; i++) { const n = keepCards(openPack({ ...c, open: { ...c.open!, seed: 1000 + i * 7919 } }, q.id)); v += n.squad.slice(c.squad.length).reduce((a, p) => a + saleValue(p, n.files[p.id]), 0); } assert.ok(v > 0 && v / 12 < packCost(q.id, w) * 0.95, `${q.id}: ${v / 12}`); }
});
test('en una partida de rugby de antes, los sobres sin abrir pasan a los de la división, y el premio grande es el que sigue', () => {
    const c = mine('rugby', 6), was = { ...c, ut: { ...c.ut!, own: { bronce: 2, plata: 1, oro: 3 }, abs: undefined } } as Career, n = migrateCareer(was)!, l = packsFor('rugby').map((q) => q.id), at = (k: Pack) => n.ut!.own[k] ?? 0;
    assert.equal(l.reduce((v, k) => v + at(k), 0), 6); assert.equal(n.ut!.abs, 2); assert.equal(migrateCareer(n), n); const top = l.filter((k) => at(k) > 0).pop()!; assert.ok(at(top) >= 3); assert.ok(packRange(top, shopOf(n)).to > shownIn(n)(rivalLevel(n)) + 5);
    const h = mine('hockey', 6, 'f'); assert.deepEqual(migrateCareer(h)!.ut, h.ut);
    // Los de las siete franjas pasan al sobre que trae esa gente, también el que quedó abierto.
    const o = openPack(rich(c), 'plata'), seven = { ...o, ut: { ...o.ut!, own: { basico: 1, bronce: 2, plata: 3, oro: 4, platino: 5, esmeralda: 6, leyenda: 7 }, open: { ...o.ut!.open!, pack: 'esmeralda' }, abs: 1 } } as unknown as Career, m = migrateCareer(seven)!;
    assert.deepEqual(m.ut!.own, { basico: 1, bronce: 5, plata: 4, oro: 18 }); assert.equal(m.ut!.open!.pack, 'oro'); assert.deepEqual(m.ut!.open!.cards, o.ut!.open!.cards); assert.equal(migrateCareer(m), m); assert.ok(sound(m)); assert.equal(sellPack(m).ut!.open, null);
});
