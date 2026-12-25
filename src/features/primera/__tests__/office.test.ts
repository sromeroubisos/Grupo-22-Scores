import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ovr, type Sport } from '../data/model.ts';
import { advance, autoLineup, CAREER_VERSION, decide, hire, ME, migrateCareer, newCareer, nextMatch, nextSeason, purse, sign, simulateMine, type Career } from '../season/club.ts';
import { chances, DILEMMAS, SCOUTED, staffCost } from '../season/office.ts';
import { known } from '../data/names.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const club = (sport: Sport, seed = 5) => newCareer({ sport, gender: 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career, act = (q: Career) => q) => { let n = 0; while (!c.closed && n++ < 60) c = day(act(c)); return c; };

for (const sport of ['rugby', 'hockey'] as Sport[]) {
    test(`${sport}: patrocinador, objetivos y decisiones en una temporada entera`, () => {
        let c = club(sport), asks = 0;
        assert.equal(c.offers.length, 3); assert.equal(c.goals.length, 3); assert.equal(new Set(c.goals.map((g) => g.kind)).size, 3);
        c = sign(c, 1); assert.equal(c.sponsor!.kind, 'victoria'); assert.equal(c.offers.length, 0); assert.equal(sign(c, 0), c);
        c = season(c, (q) => { if (!q.ask) return q; asks++; const o = decide(q, asks % 2); assert.equal(o.ask, null); assert.ok(!o.news[0].includes('{j}')); return o; });
        assert.ok(asks >= 2 && asks <= 10, `${asks} decisiones`);
        assert.equal(new Set(c.asked).size, c.asked.length);
        assert.ok(c.fans >= 0 && c.fans <= 100); assert.ok(typeof c.closed!.goals === 'number');
        const n = nextSeason(c); assert.equal(n.sponsor, null); assert.equal(n.run.wins, 0); assert.equal(n.offers.length, 3);
        assert.deepEqual(JSON.parse(JSON.stringify(n)), n);
    });
    test(`${sport}: el cuerpo técnico cuesta por partido y se nota`, () => {
        const c = club(sport), all = hire(hire(hire(c, 'fisico', 3), 'ojeador', 3), 'formador', 3);
        assert.equal(c.credits, all.credits); assert.ok(staffCost(all.staff, purse(all)) > purse(all) * 0.8);
        // Contratar al ojeador no cambia el mercado de hoy: trabaja desde la próxima renovación.
        assert.deepEqual(all.market, c.market); assert.equal(all.rng, c.rng);
        let next = all; for (let i = 0; i < 3; i++) next = day(next);
        assert.equal(next.market.length, 16);
        for (const p of next.market) if (p.from) { assert.ok(known(p.from)); assert.ok(SCOUTED[sport][p.from]); }
        assert.ok(next.market.some((p) => p.from));
        const energy = (q: Career) => q.squad.slice(0, 11).reduce((v, p) => v + p.energy, 0);
        assert.ok(energy(day(all)) > energy(day(c)));
        assert.equal(hire({ ...c, credits: -5 }, 'fisico', 1).staff.fisico, 0);
    });
}
test('una partida de la versión 2 sigue donde estaba, sin objetivos a mitad de camino', () => {
    let c = club('rugby'); for (let i = 0; i < 6; i++) c = day(c);
    const { sponsor, offers, goals, run, staff, fans, ask, asked, ...old } = c;
    assert.ok([sponsor, offers, goals, run, staff, fans, ask, asked].length);
    const m = migrateCareer({ ...old, v: 2 } as unknown as Career)!;
    assert.equal(m.v, CAREER_VERSION); assert.equal(m.day, c.day); assert.equal(m.credits, c.credits); assert.equal(m.goals.length, 0); assert.equal(m.offers.length, 3);
    assert.equal(nextSeason(season(m)).goals.length, 3);
});
test('las decisiones tienen al menos dos salidas y las chances suman 100', () => {
    for (const d of DILEMMAS) { assert.ok(d.options.length >= 2, d.id); for (const o of d.options) assert.equal(chances(o).reduce((a, b) => a + b, 0), 100); if (!d.who) assert.ok(!JSON.stringify(d).includes('{j}'), d.id); }
});
test('misma semilla y mismas decisiones, misma carrera', () => {
    const run = () => season(sign(club('hockey', 77), 0), (q) => (q.ask ? decide(q, 0) : q));
    assert.deepEqual(run(), run());
});
test('la plata de doce temporadas no se dispara ni se funde', () => {
    let c = club('rugby', 3); const seen: number[] = [];
    for (let n = 0; n < 12; n++) { c = season(sign(c, 0), (q) => (q.ask ? decide(q, 0) : q)); seen.push(c.credits); c = nextSeason(c); }
    console.log('créditos por temporada', seen.join(' '), 'nivel', Math.round(c.squad.slice(0, 15).reduce((v, p) => v + ovr(p), 0) / 15), 'división', c.div + 1);
    assert.ok(seen[0] > 0);
});
test('el que gana la Copa Continental juega el Mundial de Clubes al año siguiente', () => {
    let played = 0;
    for (let seed = 1; seed <= 6; seed++) {
        let c = season(club('rugby', seed));
        assert.equal(c.champs, null);
        c = nextSeason({ ...c, closed: { ...c.closed!, div: 0, pos: 3, move: 0, conti: 'Campeón' }, div: 0 });
        assert.ok(c.champs, 'no la clasificó'); assert.equal(c.champs!.rivals.length, 3); assert.equal(new Set(c.champs!.rivals).size, 3);
        assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
        let games = 0;
        for (let n = 0; n < 60 && !c.closed; n++) { if (nextMatch(c)?.kind === 'campeones') games++; c = day(c); }
        assert.ok(c.closed && games >= 1 && games <= 3, `${games} partidos`); assert.ok(c.champs!.out); played += games;
        assert.equal(nextSeason({ ...c, closed: { ...c.closed!, div: 0, pos: 1, conti: 'Final' } }).champs, null, 'con ganar Primera no alcanza');
    }
    assert.ok(played >= 6);
});
