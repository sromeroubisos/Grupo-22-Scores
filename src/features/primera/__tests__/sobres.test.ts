import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, slotsOf } from '../data/model.ts';
import { createRng } from '../../career/engine/random.ts';
import { advance, ME, migrateCareer, newCareer, nextMatch, nextSeason, openPack, packBlock, pickCard, rivalLevel, saleOf, salePrice, sellPack, setPar, shopOf, shownIn, simulateMine, teamFor, type Career } from '../season/club.ts';
import { CARDS, draw, luckyPacks, MAX_REPEAT, packCost, packRange, packSale, packsFor, tierOf, tiersFor, type Pack } from '../season/packs.ts';
import { isAmateur } from '../data/scale.ts';
import { sound } from '../season/backup.ts';

const full = (p: { first: string; last: string }) => `${p.first} ${p.last}`;
const mine = (sport: 'rugby' | 'hockey', seed: number, gender: 'm' | 'f' = 'm') => newCareer({ sport, gender, club: { ...findClub(sport, sport === 'rugby' ? 'ar-hindu-club' : 'ar-hindu-club')! ?? findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed });
const rich = (c: Career): Career => ({ ...c, credits: 1e6, ut: { ...c.ut!, own: { basico: 9, bronce: 9, plata: 9, oro: 9, platino: 9, esmeralda: 9, leyenda: 9 } } });

test('las cartas salen de los planteles: cada uno juega hoy en el club que dice, con esa valoración', () => {
    let same = 0, all = 0;
    for (const sport of ['rugby', 'hockey'] as const) for (let seed = 1; seed <= 7; seed++) {
        let c = rich(mine(sport, seed, sport === 'hockey' ? 'f' : 'm')); const kinds = packsFor(sport, c.gender), pack = kinds[seed % kinds.length].id, r = packRange(pack, shopOf(c)), see = shownIn(c); c = openPack(c, pack);
        const l = c.ut!.open!.cards; assert.equal(new Set(l.map(full)).size, 5);
        for (const p of l) {
            const q = teamFor(c, p.club!).players.find((x) => full(x) === full(p)); assert.ok(q, full(p)); assert.equal(q.pos, p.pos);
            assert.ok(see(ovr(p)) >= r.from - 1 && see(ovr(p)) <= 98, `${pack} ${see(ovr(p))}`); assert.ok(p.pot >= ovr(p)); all++; if (Math.abs((isAmateur(sport, p.club!) ? see(ovr(q)) : ovr(q)) - see(ovr(p))) <= 1) same++;
            assert.ok(!c.squad.some((x) => full(x) === full(p)));
        }
        assert.ok(sound(c));
    }
    assert.ok(same / all > 0.8, `${same} de ${all}`);
});
test('el que elegís deja su club, que pone a otro del mismo puesto y la misma valoración', () => {
    for (let seed = 1; seed <= 8; seed++) {
        const a = openPack(rich(mine('rugby', seed)), 'oro'), p = a.ut!.open!.cards[seed % 5], was = teamFor(a, p.club!), i = was.players.findIndex((x) => full(x) === full(p)), b = pickCard(a, p.id), now = teamFor(b, p.club!);
        assert.ok(b.squad.some((x) => full(x) === full(p))); assert.ok(!now.players.some((x) => full(x) === full(p)));
        assert.equal(now.players.length, was.players.length); assert.equal(now.players[i].pos, was.players[i].pos); assert.ok(Math.abs(ovr(now.players[i]) - ovr(was.players[i])) <= 1);
        assert.equal(new Set(now.players.map(full)).size, now.players.length); assert.deepEqual(teamFor(b, p.club!), now);
        // Los demás siguen igual, y los que no elegiste no se mueven.
        now.players.forEach((x, k) => { if (k !== i) assert.deepEqual(x, was.players[k]); });
        for (const q of a.ut!.open!.cards) if (q.id !== p.id && q.club !== p.club) assert.ok(teamFor(b, q.club!).players.some((x) => full(x) === full(q)));
        assert.match(b.news[1], /pone en su lugar a/); assert.ok(sound(b)); assert.ok(slotsOf('rugby', now.tactics.formation).length === 15);
        const back = migrateCareer(JSON.parse(JSON.stringify(b)))!; assert.deepEqual(teamFor(back, p.club!), now);
    }
});
test('una partida de antes, con un sobre abierto de jugadores inventados, se sigue eligiendo', () => {
    const c = openPack(rich(mine('rugby', 3)), 'plata'); c.ut!.open!.cards[0].last = 'Inventado'; delete c.gone;
    const b = pickCard(c, c.ut!.open!.cards[0].id); assert.equal(b.gone, undefined); assert.equal(b.news.length, 1); assert.equal(packBlock(b, 'oro'), null);
    assert.equal(sound({ ...b, gone: { 'ar-casi': 3 } } as never), false);
});
const shops = [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'f']].map(([s, g]) => shopOf(mine(s as 'rugby', 2, g as 'm')));
test('cuanto mejor es el jugador, menos sale; y la chance que se muestra es la de verdad', () => {
    for (const w of shops) for (const own of packsFor(w.sport, w.gender)) {
        const rng = createRng(7), N = 40000, n = new Map<number, number>(); for (let i = 0; i < N; i++) { const v = draw(rng, own.id, w); n.set(v, (n.get(v) ?? 0) + 1); }
        const at = (v: number) => n.get(v) ?? 0, top = tiersFor(w.sport, w.gender).at(-1)!.to;
        for (let v = own.low; v + 3 <= own.to; v++) assert.ok(at(v) > at(v + 3), `${own.id} ${v}`);
        const up = [...n].filter(([v]) => v > own.to).reduce((a, [, k]) => a + k, 0) / N;
        assert.ok(Math.abs((1 - (1 - up) ** CARDS) * 100 - luckyPacks(own.id, w)) < 3, `${own.id} ${up} ${luckyPacks(own.id, w)}`);
        assert.ok([...n.keys()].every((v) => v >= own.low && v <= top));
    }
    // En hockey, un sobre de bronce ronda los 55.
    const rng = createRng(3); let sum = 0; for (let i = 0; i < 20000; i++) sum += draw(rng, 'bronce', shops[2]); assert.ok(Math.abs(sum / 20000 - 55.5) < 1.5, `${sum / 20000}`);
});
test('vender el sobre: vuelve una parte, y solo se gana si tocó alguien de un nivel más alto', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const { id, to: up } of packsFor(sport, 'm')) {
        let back = 0, wins = 0; const N = 30, from = rich(mine(sport, 1)), w = shopOf(from);
        for (let seed = 1; seed <= N; seed++) {
            const a = openPack({ ...from, rng: seed * 7919 }, id), l = a.ut!.open!.cards, pay = saleOf(a), b = sellPack(a); back += pay;
            assert.equal(pay, packSale(id, l.filter((p) => !a.ut!.open!.rep?.includes(p.id)), w)); assert.equal(b.credits, a.credits + pay); assert.equal(b.ut!.open, null); assert.deepEqual(b.squad, a.squad); assert.equal(sellPack(b), b);
            if (pay > packCost(id, w)) { wins++; assert.ok(l.some((p) => w.see(ovr(p)) > up), `${id} ${seed}`); }
        }
        const share = back / N / packCost(id, w); assert.ok(share > 0.25 && share < 0.75, `${id} ${share}`); assert.ok(wins < N / 4, `${id} ${wins}`);
    }
});
test('los repetidos pasan solos a la lista de traspasos y no gastan la elección', () => {
    let seen = 0;
    for (let seed = 1; seed <= 60 && seen < 6; seed++) {
        let c = rich(mine('rugby', seed)); for (let i = 0; i < 4; i++) { c = openPack(c, 'plata'); const free = c.ut!.open!.cards.find((p) => !c.ut!.open!.rep?.includes(p.id))!; c = pickCard(c, free.id); }
        const was = c, a = openPack(c, 'plata'), rep = a.ut!.open!.rep ?? []; assert.ok(rep.length <= MAX_REPEAT); if (!rep.length) continue;
        seen++; assert.equal((a.tr?.list.length ?? 0) - (was.tr?.list.length ?? 0), rep.length);
        for (const id of rep) {
            const p = a.ut!.open!.cards.find((q) => q.id === id)!, q = a.tr!.list.find((x) => x.p.id === id)!; assert.ok(q.rep); assert.ok(a.squad.some((x) => full(x) === full(p) && x.club === p.club)); assert.equal(pickCard(a, id), a);
        }
        const free = a.ut!.open!.cards.find((p) => !rep.includes(p.id)); if (free) { const b = pickCard(a, free.id); assert.equal(b.squad.length, a.squad.length + 1); assert.equal(b.tr!.list.length, a.tr!.list.length); assert.ok(sound(b)); }
    }
    assert.ok(seen >= 3, `${seen}`);
});
test('el color de la carta sube con la valoración, y es el de su sobre', () => {
    assert.deepEqual([40, 60, 61, 75, 76, 90, 91, 99].map((v) => tierOf(v, 'hockey').id), ['bronce', 'bronce', 'plata', 'plata', 'oro', 'oro', 'platino', 'platino']);
    for (const q of packsFor('rugby', 'm')) for (const v of [q.low, q.to]) assert.equal(tierOf(v, 'rugby').id, q.id); assert.equal(tierOf(12, 'rugby').id, 'basico'); assert.equal(tierOf(97, 'rugby').id, 'leyenda');
});
test('en rugby cada sobre es una franja de valoración, igual en cualquier división, y cuesta más cuanto más alta', () => {
    const c = mine('rugby', 2), l = packsFor('rugby', 'm'); assert.deepEqual(l.map((q) => q.id), ['basico', 'bronce', 'plata', 'oro', 'platino', 'esmeralda', 'leyenda']);
    for (let i = 1; i < l.length; i++) assert.equal(l[i].from, l[i - 1].to + 1);
    for (const q of [c, setPar({ ...c, div: 0 }, true), newCareer({ sport: 'rugby', gender: 'm', region: 'eu', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 2 })]) {
        const w = shopOf(q); l.forEach((k, i) => { assert.equal(packRange(k.id, w).from, k.low); assert.equal(packRange(k.id, w).to, k.to); if (i) assert.ok(packCost(k.id, w) > packCost(l[i - 1].id, w) * 1.4, `${k.id} ${packCost(k.id, w)}`); });
    }
    // Las chicas de los clubes no llegan a 80: esos sobres no se venden.
    assert.deepEqual(packsFor('rugby', 'f').map((q) => q.id), ['basico', 'bronce', 'plata', 'oro', 'platino']); assert.deepEqual(packsFor('hockey', 'f').map((q) => q.id), ['bronce', 'plata', 'oro']);
});
test('el sobre trae a los de verdad con su valoración: en el leyenda hay figuras del mundo, y entran enteras', () => {
    let c = rich(mine('rugby', 4)); const see = shownIn(c); c = openPack(c, 'leyenda'); const l = c.ut!.open!.cards; assert.ok(l.every((p) => see(ovr(p)) >= 88 && findClub('rugby', p.club!)!.group === 'pro'), l.map((p) => see(ovr(p))).join());
    const p = l[0], was = see(ovr(p)); c = pickCard(c, p.id); assert.equal(see(ovr(c.squad.find((q) => q.id === p.id)!)), was); assert.ok(sound(c));
    // Al año siguiente sigue siendo una figura: el tope de la partida no la achica.
    c = { ...c, squad: c.squad.map((q) => (q.id === p.id ? { ...q, age: 25 } : q)), files: { ...c.files, [p.id]: { ...c.files[p.id], end: c.season + 3 } } }; for (let i = 0; i < 90 && !c.closed; i++) { const q = nextMatch(c) ? simulateMine(c) : null; c = advance(q ? { ...c, rng: q.rng } : c, q?.played ?? null); }
    const n = nextSeason(c).squad.find((q) => q.id === p.id)!; assert.ok(n && see(ovr(n)) >= was - 1, `${was} a ${n && see(ovr(n))}`); assert.ok(teamFor(c, ME).players.length > 0);
});
test('comprar sobres para revender al mejor no da ganancia', () => {
    for (const c of [rich(mine('rugby', 5)), rich(mine('hockey', 5))]) for (const q of packsFor(c.sport, 'm')) { const w = shopOf(c); let v = 0; for (let i = 0; i < 12; i++) v += Math.max(...openPack({ ...c, rng: 1000 + i * 7919 }, q.id).ut!.open!.cards.map(salePrice)); assert.ok(v / 12 < packCost(q.id, w) * 0.95, `${q.id}: ${v / 12} de ${packCost(q.id, w)}`); }
});
test('en una partida de rugby de antes, los sobres sin abrir pasan a los de la división, y el premio grande es el que sigue', () => {
    const c = mine('rugby', 6), was = { ...c, ut: { ...c.ut!, own: { bronce: 2, plata: 1, oro: 3 }, abs: undefined } } as Career, n = migrateCareer(was)!, l = packsFor('rugby', 'm').map((q) => q.id), at = (k: Pack) => n.ut!.own[k] ?? 0;
    assert.equal(l.reduce((v, k) => v + at(k), 0), 6); assert.equal(n.ut!.abs, 1); assert.equal(migrateCareer(n), n); const top = l.filter((k) => at(k) > 0).pop()!; assert.ok(at(top) >= 3); assert.ok(packRange(top, shopOf(n)).to > shownIn(n)(rivalLevel(n)) + 5);
    const h = mine('hockey', 6, 'f'); assert.deepEqual(migrateCareer(h)!.ut, h.ut);
});
