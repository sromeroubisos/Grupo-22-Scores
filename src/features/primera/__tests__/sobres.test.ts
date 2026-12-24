import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, slotsOf } from '../data/model.ts';
import { createRng } from '../../career/engine/random.ts';
import { migrateCareer, newCareer, openPack, packBlock, pickCard, saleOf, sellPack, teamFor, type Career } from '../season/club.ts';
import { CARDS, draw, luckyPacks, MAX_REPEAT, packCost, PACKS, packRange, packSale, tierOf, TIERS } from '../season/packs.ts';
import { sound } from '../season/backup.ts';

const full = (p: { first: string; last: string }) => `${p.first} ${p.last}`;
const mine = (sport: 'rugby' | 'hockey', seed: number, gender: 'm' | 'f' = 'm') => newCareer({ sport, gender, club: { ...findClub(sport, sport === 'rugby' ? 'ar-hindu-club' : 'ar-hindu-club')! ?? findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed });
const rich = (c: Career): Career => ({ ...c, credits: 1e6, ut: { ...c.ut!, own: { bronce: 9, plata: 9, oro: 9 } } });

test('las cartas salen de los planteles: cada uno juega hoy en el club que dice, con esa valoración', () => {
    let same = 0, all = 0;
    for (const sport of ['rugby', 'hockey'] as const) for (let seed = 1; seed <= 6; seed++) {
        let c = rich(mine(sport, seed, sport === 'hockey' ? 'f' : 'm')); const pack = (['bronce', 'plata', 'oro'] as const)[seed % 3], r = packRange(pack); c = openPack(c, pack);
        const l = c.ut!.open!.cards; assert.equal(new Set(l.map(full)).size, 5);
        for (const p of l) {
            const q = teamFor(c, p.club!).players.find((x) => full(x) === full(p)); assert.ok(q, full(p)); assert.equal(q.pos, p.pos);
            assert.ok(ovr(p) >= r.from - 1 && ovr(p) <= 98); assert.ok(p.pot >= ovr(p)); all++; if (Math.abs(ovr(q) - ovr(p)) <= 1) same++;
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
test('los niveles: bronce hasta 60, plata hasta 75, oro hasta 90 y platino de ahí para arriba', () => {
    assert.deepEqual([40, 60, 61, 75, 76, 90, 91, 99].map((v) => tierOf(v).id), ['bronce', 'bronce', 'plata', 'plata', 'oro', 'oro', 'platino', 'platino']);
    assert.deepEqual(PACKS.map((q) => packRange(q.id)), [{ from: 52, to: 60 }, { from: 61, to: 75 }, { from: 76, to: 90 }]);
});
test('cuanto mejor es el jugador, menos sale; y la chance que se muestra es la de verdad', () => {
    for (const { id, odds } of PACKS) {
        const rng = createRng(7), N = 60000, n = new Map<number, number>(); for (let i = 0; i < N; i++) { const v = draw(rng, id); n.set(v, (n.get(v) ?? 0) + 1); }
        const own = TIERS.find((t) => t.id === id)!, at = (v: number) => n.get(v) ?? 0;
        for (let v = own.low; v + 3 <= own.to; v++) assert.ok(at(v) > at(v + 3), `${id} ${v}`);
        const up = [...n].filter(([v]) => v > own.to).reduce((a, [, k]) => a + k, 0) / N, want = odds.reduce((a, [, k]) => a + k, 0) / 1000;
        assert.ok(Math.abs(up - want) < 0.006, `${id} ${up}`); assert.ok(Math.abs((1 - (1 - up) ** CARDS) * 100 - luckyPacks(id)) < 3);
        assert.ok([...n.keys()].every((v) => v >= own.low && v <= 97));
    }
    // Un sobre de bronce ronda los 55.
    const rng = createRng(3); let sum = 0; for (let i = 0; i < 20000; i++) sum += draw(rng, 'bronce'); assert.ok(Math.abs(sum / 20000 - 55.5) < 1.5, `${sum / 20000}`);
});
test('vender el sobre: vuelve una parte, y solo se gana si tocó alguien de un nivel más alto', () => {
    for (const { id } of PACKS) {
        let back = 0, wins = 0; const N = 40, up = TIERS.find((t) => t.id === id)!.to;
        for (let seed = 1; seed <= N; seed++) {
            const a = openPack({ ...rich(mine('rugby', seed)) }, id), l = a.ut!.open!.cards, pay = saleOf(a), b = sellPack(a); back += pay;
            assert.equal(pay, packSale(id, l.filter((p) => !a.ut!.open!.rep?.includes(p.id)))); assert.equal(b.credits, a.credits + pay); assert.equal(b.ut!.open, null); assert.deepEqual(b.squad, a.squad); assert.equal(sellPack(b), b);
            if (pay > packCost(id)) { wins++; assert.ok(l.some((p) => ovr(p) > up), `${id} ${seed}`); }
        }
        const share = back / N / packCost(id); assert.ok(share > 0.25 && share < 0.75, `${id} ${share}`); assert.ok(wins < N / 4, `${id} ${wins}`);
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
