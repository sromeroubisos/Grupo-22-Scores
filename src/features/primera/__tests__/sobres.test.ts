import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, slotsOf } from '../data/model.ts';
import { migrateCareer, newCareer, openPack, packBlock, pickCard, rivalLevel, teamFor, type Career } from '../season/club.ts';
import { packRange, tierOf } from '../season/packs.ts';
import { sound } from '../season/backup.ts';

const full = (p: { first: string; last: string }) => `${p.first} ${p.last}`;
const mine = (sport: 'rugby' | 'hockey', seed: number, gender: 'm' | 'f' = 'm') => newCareer({ sport, gender, club: { ...findClub(sport, sport === 'rugby' ? 'ar-hindu-club' : 'ar-hindu-club')! ?? findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed });
const rich = (c: Career): Career => ({ ...c, credits: 1e6, ut: { ...c.ut!, own: { bronce: 9, plata: 9, oro: 9 } } });

test('las cartas salen de los planteles: cada uno juega hoy en el club que dice, con esa valoración', () => {
    let same = 0, all = 0;
    for (const sport of ['rugby', 'hockey'] as const) for (let seed = 1; seed <= 6; seed++) {
        let c = rich(mine(sport, seed, sport === 'hockey' ? 'f' : 'm')); const pack = (['bronce', 'plata', 'oro'] as const)[seed % 3], r = packRange(pack, rivalLevel(c)); c = openPack(c, pack);
        const l = c.ut!.open!.cards; assert.equal(new Set(l.map(full)).size, 5);
        for (const p of l) {
            const q = teamFor(c, p.club!).players.find((x) => full(x) === full(p)); assert.ok(q, full(p)); assert.equal(q.pos, p.pos);
            assert.ok(ovr(p) >= r.from - 1 && ovr(p) <= r.star + 1); assert.ok(p.pot >= ovr(p)); all++; if (Math.abs(ovr(q) - ovr(p)) <= 1) same++;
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
test('el color de la carta sube con la valoración', () => { assert.deepEqual([40, 60, 72, 82, 90].map((v) => tierOf(v).id), ['bronce', 'plata', 'oro', 'esmeralda', 'leyenda']); });
