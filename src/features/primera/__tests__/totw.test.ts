import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claveOf, findClub, nameOf, ovr, SKILL_KEYS, type Player } from '../data/model.ts';
import { squadOf } from '../data/squads.ts';
import { TOTW, totwOf } from '../data/totw.ts';
import { sound } from '../season/backup.ts';
import { cardOf } from '../season/carta.ts';
import { join, keepCards, levelOf, newCareer, openPack, sellBlock, teamFor, totwCards, totwFor, type Career } from '../season/club.ts';
import { cardTier } from '../season/packs.ts';
import { listBlock } from '../season/traspasos.ts';

const born = (): Career => ({ ...newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 3 }), credits: 9_000_000 });

test('el TOTW 1 es un quince entero, de gente que está en los planteles', () => {
    const l = TOTW.filter((q) => q.n === 1); assert.deepEqual(l.map((q) => q.pos), ['PI', 'HO', 'PI', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'WI', 'CE', 'CE', 'WI', 'FB']);
    for (const q of l) assert.ok(squadOf(q.club)?.[q.pos]?.some((p) => p.first === q.first && p.last === q.last), `${q.club} ${q.last}`);
    assert.equal(l[13].last, 'Esgró'); assert.equal(new Set(l.map((q) => `${q.club}|${claveOf(q)}`)).size, 15);
});
test('cada carta vale justo un punto más que la de siempre', () => {
    // La carta común de un sobre es la del club como es para todos, sin lo que cambió en esta partida.
    const c = born(), at: Career = { ...c, adj: {}, conti: undefined, champs: null }, l = totwFor(c); assert.equal(l.length, 15);
    for (const p of l) {
        const same = (x: { first: string; last: string }) => x.first === p.first && x.last === p.last;
        const team = teamFor(at, p.club!, levelOf(at, p.club!), true).players.find(same), was = team ? ovr(team) : squadOf(p.club!)![p.pos]!.find(same)!.ovr;
        assert.equal(ovr(p), was + 1, nameOf(p)); assert.ok(p.pot >= ovr(p)); assert.equal(p.esp, 'semana'); assert.equal(totwOf(p.club, p)?.n, 1); assert.equal(cardTier(p, ovr(p), 'rugby').id, 'semana');
        for (const k of SKILL_KEYS) assert.ok(p.sk[k] > 0 && p.sk[k] <= 99);
    }
    assert.deepEqual(totwFor(c), l);
});
test('sale en un sobre, entra al plantel, no se repite y no va al mercado', () => {
    const c = born(); let hit: { o: Career; p: Player } | undefined;
    for (let n = 0; n < 600 && !hit; n++) { const q = structuredClone(c); q.ut!.seen = { oro: n }; const o = openPack(q, 'oro'), p = o.ut!.open!.cards.find((x) => x.esp === 'semana'); if (p) hit = { o, p }; }
    assert.ok(hit, 'no salió ninguna en 600 sobres'); const { o, p } = hit!, k = keepCards(o), mine = k.squad.find((q) => q.id === p.id)!;
    assert.equal(mine.esp, 'semana'); assert.ok(sound(k)); assert.ok(!totwFor(k).some((q) => claveOf(q) === claveOf(p) && q.club === p.club));
    assert.equal(cardOf(mine), null); assert.match(listBlock(k, p.id) ?? '', /especiales/); assert.doesNotMatch(sellBlock(k, p.id) ?? '', /especial/);
});
test('ocupa el lugar de la carta común que ya tenías', () => {
    const c = born(), w = totwFor(c).find((p) => p.last === 'Esgró')!, was = teamFor(c, w.club!, levelOf(c, w.club!), true).players.find((p) => p.last === 'Esgró')!, n = c.squad.length;
    join(c, { ...was, id: 'yo-9001', club: w.club }); join(c, { ...w, id: 'yo-9002' });
    assert.equal(c.squad.length, n + 1); assert.equal(c.squad.filter((p) => p.last === 'Esgró').map((p) => p.esp).join(), 'semana');
});
test('es solo de Mi Club de rugby masculino con las regiones a la par', () => { const { even: _, ...c } = born(); void _; assert.equal(totwFor(c as Career).length, 0); });
test('para mirarlo está siempre entero y en orden, aunque ya tengas a alguno', () => {
    const c = born(), w = totwFor(c)[0]; join(c, { ...w, id: 'yo-9003' }); assert.equal(totwFor(c).length, 14);
    const l = totwCards(c, TOTW.filter((q) => q.n === 1)); assert.deepEqual(l.map((p) => p.last), TOTW.filter((q) => q.n === 1).map((q) => q.last)); assert.equal(ovr(l[0]), ovr(w));
});
