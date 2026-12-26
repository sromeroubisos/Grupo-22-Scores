import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, defaultTactics, makeSquad, ovr, STARTERS, type MatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { createMatch, runMatch } from '../match/run.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { isReg, advance, autoLineup, buy, ME, newCareer, nextMatch, nextSeason, price, pyramid, simulateMine, standings, teamFor, train, type Career } from '../season/club.ts';
import { newLeague, nextGame, playGame, problem } from '../season/custom.ts';
import { fixture } from '../season/league.ts';

const SPORTS: Sport[] = ['rugby', 'hockey'];
const team = (sport: Sport, id: string, level: number): MatchTeam => {
    const tactics = defaultTactics(sport);
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, level, 'm', tactics.formation), tactics, stadium: 1 };
};
const play = (sport: Sport, seed: number, a = 70, b = 70, knockout = false) => {
    const m = createMatch(sport, team(sport, 'A', a), team(sport, 'B', b), { seed, seconds: 240, difficulty: 'normal', human: -1, knockout });
    runMatch(m, 1500);
    return m;
};

for (const sport of SPORTS) {
    test(`${sport}: la misma semilla juega el mismo partido`, () => {
        const a = play(sport, 11), b = play(sport, 11);
        assert.deepEqual([a.score, a.scores, a.stats, a.bodies.map((q) => [q.x, q.z])], [b.score, b.scores, b.stats, b.bodies.map((q) => [q.x, q.z])]);
    });
    test(`${sport}: los partidos terminan, sin números rotos, y el mejor gana seguido`, () => {
        // A 240 segundos, 80 contra 62 gana cerca del 83%: con 24 partidos, 15 deja margen sin esconder un motor parejo.
        let w = 0, total = 0;
        for (let i = 0; i < 24; i++) {
            const m = play(sport, 100 + i, 80, 62);
            assert.ok(m.over);
            assert.ok(m.bodies.every((q) => Number.isFinite(q.x + q.z)));
            for (const t of [0, 1]) assert.equal(m.score[t], m.scores.filter((s) => s.team === t).reduce((v, s) => v + s.points, 0));
            if (m.score[0] > m.score[1]) w++;
            total += m.score[0] + m.score[1];
        }
        assert.ok(w >= 15, `ganó ${w} de 24`);
        assert.ok(total > 12);
    });
    test(`${sport}: un mata-mata siempre tiene ganador`, () => { for (let i = 0; i < 12; i++) assert.notEqual(play(sport, 300 + i, 60, 60, true).winner(), -1); });

    test(`${sport}: tres temporadas completas mantienen las divisiones enteras`, () => {
        for (const gender of ['f', 'm'] as const) {
            const kit = { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' as const };
            const run = () => {
                let c: Career = newCareer({ sport, gender, seed: 5, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender, group: 'propio' } });
                for (let s = 0; s < 3; s++) {
                    while (!c.closed) {
                        c = autoLineup(c);
                        if (nextMatch(c)) { const r = simulateMine(c); c = advance({ ...c, rng: r.rng }, r.played); } else c = advance(c, null);
                        assert.ok(c.squad.slice(0, STARTERS[sport]).every((p) => !p.inj), 'titular lesionado');
                    }
                    assert.ok(standings(c).every((r) => r.pj === 18));
                    c = nextSeason(c);
                    const all = c.divs.flat();
                    assert.equal(new Set(all).size, all.length);
                    assert.ok(c.divs.every((d, i) => d.length === (isReg(c, i) ? 100 : 10)));
                    assert.ok(c.divs[c.div].includes(ME));
                    assert.equal(new Set(c.squad.map((p) => p.id)).size, c.squad.length);
                }
                return c;
            };
            const a = run();
            assert.deepEqual(a, run());
            assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
            assert.equal(teamFor(a, ME).players.length, a.squad.length);
        }
    });
    test(`${sport}: comprar y entrenar cobran lo que dicen y respetan el techo`, () => {
        const club = CLUBS[sport].find((c) => c.group === 'club')!;
        let c = newCareer({ sport, gender: club.gender, club, from: club.id, seed: 9 });
        c = { ...c, credits: 99999, points: 5000 };
        const p = c.market[0], after = buy(c, p.id);
        assert.equal(after.credits, 99999 - price(p));
        assert.ok(after.squad.some((q) => q.id === p.id));
        let t = c; for (let i = 0; i < 300; i++) t = train(t, c.squad[0].id, 'fue');
        assert.ok(ovr(t.squad[0]) <= t.squad[0].pot);
        assert.equal(buy({ ...c, credits: 0 }, p.id).squad.length, c.squad.length);
    });
    test(`${sport}: una liga propia llega a un campeón en todos los formatos`, () => {
        const ids = CLUBS[sport].slice(0, 8).map((c) => c.id);
        for (const [legs, playoff] of [[1, 0], [2, 4], [1, 8], [0, 0]] as const) {
            assert.equal(problem({ name: 'x', teams: ids, legs, playoff }), null);
            let l = newLeague({ id: 'l', name: 'x', sport, gender: 'm', teams: ids, humans: [ids[0]], legs, playoff, difficulty: 'normal', seconds: 240 }, 3);
            for (let n = 0; n < 200 && nextGame(l); n++) l = playGame(l, []);
            assert.ok(ids.includes(l.champion!));
        }
    });
}
test('el fixture cruza a todos una vez de local y una de visitante', () => {
    for (const n of [4, 5, 10, 16]) {
        const ids = Array.from({ length: n }, (_, i) => `t${i}`), all = fixture(ids, true).flat().map((p) => p.join('-'));
        assert.equal(all.length, n * (n - 1));
        assert.equal(new Set(all).size, all.length);
    }
});
test('la pirámide no repite clubes', () => {
    for (const s of SPORTS) for (const g of ['f', 'm'] as const) { const l = pyramid(s, g).flat(); assert.equal(new Set(l).size, l.length); assert.ok(l.length >= 30); }
});

test('rugby: el pase directo sale para el lado que se pide', () => {
    const got = { '1': 0, '-1': 0 };
    for (let seed = 1; seed <= 6; seed++) {
        const m = new RugbyMatch(team('rugby', 'A', 75), team('rugby', 'B', 60), { seed, seconds: 240, difficulty: 'facil', human: 0 }), inp = emptyInput();
        for (let i = 0; i < 240 * 60 && !m.over; i++) {
            if (m.phase === 'half') m.resume();
            if (m.choices) m.choose(m.choices[0].id);
            const side = i % 2 ? 1 : -1, mine = m.phase === 'play' && m.ball.holder === m.ctl && m.bodies[m.ctl]?.team === 0;
            // Patea las salidas y los palos; con la pelota corre un rato y pasa.
            feed(inp.b, (m.phase === 'restart' || m.phase === 'place') && i % 60 < 30);
            inp.mx = mine ? m.att(0) : 0; inp.side = side; inp.pass = mine && i % 40 < 2;
            const before = m.pass; m.step(inp);
            if (inp.pass && m.pass && m.pass !== before) { assert.equal(Math.sign(m.pass.z1 - m.pass.z0), side); got[`${side}`]++; }
        }
    }
    assert.ok(got['1'] >= 5 && got['-1'] >= 5, JSON.stringify(got));
});
