/* El día del club: la Intermedia y la Preintermedia juegan con la Primera, y el que la rompe puede subir. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, betsLeft, cupoLeft, llamado, ME, newCareer, nextMatch, nextSeason, raise, riseBlock, rounds, simulateMine, squadMax, youthOf, youthTours, type Career } from '../season/club.ts';
import { figuraDe, LLAMADOS, rompio } from '../season/jornada.ts';

const start = (id: string, league: string, pago?: 'am' | 'pro', seed = 7, sport: Sport = 'rugby') => newCareer({ sport, gender: findClub(sport, id)!.gender, club: { ...findClub(sport, id)! }, from: id, league, seed, ...(pago ? { pago } : {}) });
const day = (c: Career) => { const m = nextMatch(c), s = m && (m.h === ME || m.a === ME) ? simulateMine(c) : null; return advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); };
const casos = [['ar-casi', 'ar-urba-top14', undefined, 'rugby'], ['ar-casi', 'ar-urba-top14', 'pro', 'rugby']] as const;

for (const [id, league, pago, sport] of casos) test(`el mismo día y contra el mismo rival (${pago ?? 'como es'})`, () => {
    let c = start(id, league, pago, 7, sport), n = 0;
    while (!c.closed) {
        const d = c.cal[c.day], g = d.k === 'liga' ? rounds(c)[d.n].find((q) => q.includes(ME)) : undefined; c = day(c);
        if (c.closed) break;
        const dia = c.inf!.dia; if (d.k !== 'liga') { if (dia) assert.ok(youthTours(c).slice(0, 2).some((t) => t.ko.flat().some((r) => r.h === ME || r.a === ME)), 'jugó sin estar en los playoffs'); continue; }
        if (!g) { assert.equal(dia, undefined, 'la Primera quedó libre'); continue; }
        n++; assert.deepEqual(dia!.map((q) => q.d), ['int', 'pre']); assert.ok(dia!.every((q) => q.rival === (g[0] === ME ? g[1] : g[0])));
        // El marcador es el de la tabla, y la figura es alguien del club que no jugó en Primera.
        dia!.forEach((q, i) => { const r = youthTours(c)[i].results.filter((z) => z.h === ME || z.a === ME).at(-1)!; assert.deepEqual(q.r, r.h === ME ? [r.hs, r.as] : [r.as, r.hs]); if (q.fig) assert.ok((q.fig.sup ? c.squad : c.inf!.kids).some((p) => p.id === q.fig!.id)); });
        if (n === 5) { assert.ok(sound(c)); const copy = unpackCareer(packCareer(c), sport); assert.ok(copy.ok); assert.deepEqual(copy.career, JSON.parse(JSON.stringify(c))); }
    }
    assert.ok(n > 8); assert.ok(youthTours(c).every((t) => t.champion)); assert.equal(nextSeason(c).inf!.dia, undefined);
});
test('un club profesional sube al que la rompió sin gastar fichas, hasta dos por año', () => {
    let c = start('ar-casi', 'ar-urba-top14', 'pro'), subidos = 0;
    while (!c.closed) {
        c = day(c); const q = c.inf?.dia?.find((z) => rompio(z) && !z.fig!.sup); if (!q || c.closed) continue;
        const p = c.inf!.kids.find((z) => z.id === q.fig!.id)!, left = betsLeft(c);
        if ((c.inf!.llamados ?? 0) >= LLAMADOS) { assert.equal(llamado(c, p.id), false); if (c.squad.length < squadMax(c) && !c.inf!.bets.includes(p.id)) assert.equal(cupoLeft(raise(c, p.id)), cupoLeft(c) - 1); continue; }
        if (c.squad.length >= squadMax(c)) continue;
        assert.equal(riseBlock(c, p), null); const n = raise(c, p.id); assert.equal(betsLeft(n), left); assert.ok(n.squad.some((z) => z.id === p.id)); assert.ok(sound(n)); c = n; subidos++;
    }
    assert.ok(subidos <= LLAMADOS); assert.ok(subidos > 0);
});
test('un año que ya había empezado sigue con su torneo, y desde el siguiente juegan juntas', () => {
    let c = start('ar-casi', 'ar-urba-top14'); delete c.inf!.junto; const antes = youthTours(c)[0].ids.length;
    for (let i = 0; i < 6; i++) c = day(c); assert.equal(c.inf!.junto, undefined); assert.equal(youthTours(c)[0].ids.length, antes); assert.ok(sound(c));
    while (!c.closed) c = day(c); assert.equal(nextSeason(c).inf!.junto, 2);
});
test('la figura sale siempre igual, no anota más que el club y una copia rota no entra', () => {
    const c = day(start('ar-casi', 'ar-urba-top14')), kids = youthOf(c).kids;
    for (let s = 0; s < 200; s++) { const a = figuraDe('rugby', s, [12, 10], 2, kids, c.squad), b = figuraDe('rugby', s, [12, 10], 2, kids.slice().reverse(), c.squad); assert.deepEqual(a, b); assert.ok(a!.g <= 2 && a!.n >= 68 && a!.n <= 99); }
    assert.equal(figuraDe('rugby', 1, [0, 0], 0, [], []), undefined);
    for (const mal of [[{ d: 'x' }], [{ d: 'int', rival: 'a', r: [1] }], 'no', [{ d: 'int', rival: 'a', r: [1, 2], fig: { id: 3 } }]]) assert.equal(sound({ ...c, inf: { ...c.inf!, dia: mal as never } }), false);
    assert.ok(kids.every((p) => ovr(p) <= Math.max(p.pot, p.was) + 1));
});
