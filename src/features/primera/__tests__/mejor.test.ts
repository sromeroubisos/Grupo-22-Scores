import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestTeam, BENCH, findClub, ovr, slotsOf, STARTERS, type Player, type Sport } from '../data/model.ts';
import { autoLineup, newCareer, type Career } from '../season/club.ts';
import { createRng } from '../../career/engine/random.ts';

const mine = (sport: Sport, seed: number): Career => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed });
const mix = (l: Player[], seed: number) => { const rng = createRng(seed), o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };

for (const sport of ['rugby', 'hockey'] as const) {
    test(`${sport}: el mejor equipo pone a cada uno en su puesto`, () => {
        for (let seed = 1; seed <= 25; seed++) {
            const c = mine(sport, seed), l = bestTeam(sport, mix(c.squad, seed), c.tactics.formation), slots = slotsOf(sport, c.tactics.formation); assert.equal(l.length, c.squad.length); assert.equal(new Set(l.map((p) => p.id)).size, l.length);
            slots.forEach((s, i) => { if (l[i].pos !== s.pos) assert.ok(!l.slice(slots.length).some((p) => p.pos === s.pos && !p.inj), `${seed}: ${l[i].pos} de ${s.pos} con uno en el banco`); });
            // Entre los del mismo puesto, titular el mejor; con todos descansados no hay otra cosa que mirar.
            slots.forEach((s, i) => { if (l[i].pos === s.pos) for (const p of l.slice(slots.length)) if (p.pos === s.pos) assert.ok(ovr(p) <= ovr(l[i]) + 1, `${seed}: ${s.pos}`); });
        }
    });
    test(`${sport}: entre dos parejos juega el descansado; un crack algo cansado sigue adentro`, () => {
        const c = mine(sport, 3), slots = slotsOf(sport, c.tactics.formation), base = bestTeam(sport, c.squad, c.tactics.formation), i = slots.findIndex((s, k) => base.slice(slots.length).some((p) => p.pos === s.pos) && base[k].pos === s.pos), a = base[i], b = base.slice(slots.length).find((p) => p.pos === a.pos)!;
        const twin = { ...b, sk: { ...a.sk }, energy: 100 }, go = (energy: number, other: Player) => bestTeam(sport, base.map((p) => (p === a ? { ...a, energy } : p === b ? other : p)), c.tactics.formation).slice(0, slots.length).map((p) => p.id);
        assert.ok(go(45, twin).includes(b.id) && !go(45, twin).slice(i, i + 1).includes(a.id)); const low = { ...b, sk: Object.fromEntries(Object.entries(a.sk).map(([k, v]) => [k, v - 14])) as Player['sk'], energy: 100 }; assert.ok(go(80, low).includes(a.id));
    });
    test(`${sport}: los lastimados quedan al final, y el banco cubre los puestos`, () => {
        const c = mine(sport, 9), S = STARTERS[sport], hurt = c.squad.slice(0, 3).map((p) => p.id), q = autoLineup({ ...c, squad: c.squad.map((p) => (hurt.includes(p.id) ? { ...p, inj: 2 } : p)) });
        assert.ok(!q.squad.slice(0, S + BENCH[sport] - 2).some((p) => p.inj)); assert.ok(new Set(q.squad.slice(S, S + BENCH[sport]).map((p) => p.pos)).size >= 4);
    });
}
test('un apertura no juega de hooker: aunque sea el mejor de todos, antes va un forward', () => {
    for (let seed = 1; seed <= 20; seed++) {
        const c = mine('rugby', seed), l = c.squad.filter((p) => p.pos !== 'HO').map((p) => (p.pos === 'AP' ? { ...p, sk: Object.fromEntries(Object.keys(p.sk).map((k) => [k, 95])) as Player['sk'] } : p)), slots = slotsOf('rugby', c.tactics.formation), t = bestTeam('rugby', l, c.tactics.formation), k = slots.findIndex((s) => s.pos === 'HO');
        assert.ok(['PI', 'SL', 'TL', 'OC'].includes(t[k].pos), t[k].pos); assert.equal(t[slots.findIndex((s) => s.pos === 'AP')].pos, 'AP');
    }
});
