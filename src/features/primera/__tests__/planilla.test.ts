import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../match/run.ts';
import { findClub, toMatchTeam, type MatchTeam, type Sport } from '../data/model.ts';
import { fixture, quick } from '../season/league.ts';
import { emptyInput } from '../match/core.ts';
import { HECHOS, lineas, ordenar, scorers, sheetOf, tallySide, topBy, works } from '../season/scorers.ts';
import { createRng } from '../../career/engine/random.ts';
import { LEAGUES } from '../data/leagues.ts';

const league = (sport: Sport) => LEAGUES[sport].find((l) => l.clubs.length >= 8)!;
const teams = (sport: Sport) => { const l = league(sport).clubs; return [l[0], l[1]].map((id) => { const t = toMatchTeam(sport, findClub(sport, id)!); return { ...t, players: t.players.slice() }; }) as [MatchTeam, MatchTeam]; };

for (const sport of ['rugby', 'hockey'] as const) {
    test(`${sport}: la tabla de goleo suma lo mismo que los resultados, y siempre da igual`, () => {
        const ids = league(sport).clubs.slice(0, 8), rng = createRng(3), R = fixture(ids, false).flat().map(([h, a]) => quick(sport, h, a, 60, 58, rng)), squad = (id: string) => toMatchTeam(sport, findClub(sport, id)!);
        const all = scorers(sport, R, squad, 9);
        assert.deepEqual(all, scorers(sport, R, squad, 9));
        for (const id of ids) {
            const mine = all.filter((q) => q.team === id), pts = R.reduce((v, r) => v + (r.h === id ? r.hs : r.a === id ? r.as : 0), 0), tries = R.reduce((v, r) => v + (r.h === id ? r.ht : r.a === id ? r.at : 0), 0);
            assert.equal(mine.reduce((v, q) => v + q.pts, 0), pts);
            assert.equal(mine.reduce((v, q) => v + q.n, 0), sport === 'rugby' ? tries : pts);
        }
        const top = topBy(all, 'n'); assert.ok(top.length === 10 && top.every((q, i) => !i || top[i - 1].n >= q.n));
    });
    test(`${sport}: el que juega se cansa, y los cambios recomendados son por gente más fresca de su puesto`, () => {
        const [a, b] = teams(sport), m = createMatch(sport, a, b, { seed: 5, seconds: 240, difficulty: 'normal', human: 0, knockout: false });
        m.human = -1; m.opt.human = 0; // la juega la computadora, pero los cambios de ese lado son de la persona
        const S = m.slots(0).length; let seen = false;
        for (let i = 0; i < 60000 && !m.over; i++) {
            if (m.phase === 'half') m.resume();
            m.step({ mx: 0, mz: 0, sprint: false, a: { down: false, hit: false, up: false, held: 0 }, b: { down: false, hit: false, up: false, held: 0 }, c: { down: false, hit: false, up: false, held: 0 }, d: { down: false, hit: false, up: false, held: 0 } });
            const l = !seen && m.stopped && m.clock / m.whole > 0.56 ? m.advice(0) : [];
            if (l.length) {
                seen = true; const pl = m.teams[0].players, slots = m.slots(0), out = l.map((q) => pl[q.slot]), into = l.map((q) => pl[q.bench]);
                l.forEach((q, k) => { assert.equal(into[k].pos, slots[q.slot].pos); assert.ok(m.fuelOf(into[k]) > m.fuelOf(out[k])); assert.ok(q.bench >= S); });
                // La primera línea va antes que nadie, salvo que ya haya entrado una fresca.
                if (sport === 'rugby' && [0, 1, 2].some((q) => m.fuelOf(pl[q]) < 0.74)) assert.ok(['PI', 'HO'].includes(slots[l[0].slot].pos));
                for (const q of l) assert.ok(m.substitute(0, q.slot, q.bench));
                assert.deepEqual(l.map((q) => pl[q.slot].id), into.map((p) => p.id));
            }
        }
        assert.ok(m.over && seen);
        const mins = m.minutes(), sum = m.teams[0].players.reduce((v, p) => v + (mins[p.id] ?? 0), 0);
        assert.ok(sum > S * 0.85 && sum < S * 1.01, String(sum));
        assert.equal(sheetOf(sport, m.scores, 0).reduce((v, q) => v + q[3], 0), m.score[0]);
    });
}

test('las estadísticas por jugador: de lo jugado en la cancha va lo que pasó, de los dos equipos, y de lo simulado un número creíble', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const [A, B] = teams(sport), squad = (id: string) => (id === A.id ? A : B), m = createMatch(sport, A, B, { seed: 5, seconds: 160, difficulty: 'normal', human: -1, knockout: false }), inp = emptyInput();
        for (let i = 0; i < 60000 && !m.over; i++) { if (m.phase === 'half' || m.phase === 'break') m.resume(); m.step(inp); }
        const base = { h: A.id, a: B.id, hs: m.score[0], as: m.score[1], ht: 0, at: 0 }, ids = (t: MatchTeam) => t.players.map((p) => p.id);
        const l = works(sport, [{ ...base, nu: tallySide(m.planilla, 0, ids(A)), nr: tallySide(m.planilla, 1, ids(B)) }], squad, 1);
        for (const k of HECHOS) assert.equal(l.reduce((v, q) => v + q[k], 0), Object.values(m.planilla).reduce((v, q) => v + Math.round(q[k]), 0), k);
        // Lo guardado antes traía solo tackles y metros, y de los propios: se sigue leyendo.
        const p = A.players[2], old = works(sport, [{ ...base, nu: { s: 0, l: [[p.id, 7, 41]] } }], squad, 1).filter((q) => q.team === A.id);
        assert.equal(old.length, 1); assert.deepEqual([old[0].tackles, old[0].metros, old[0].quiebres], [7, 41, 0]);
        const sim = works(sport, Array.from({ length: 30 }, (_, i) => ({ ...base, hs: sport === 'rugby' ? 17 + i : i, as: 17, ht: 2, at: 2 })), squad, 1);
        for (const k of HECHOS) if (sport === 'rugby' || !['errados', 'palos', 'tiros'].includes(k)) { const n = sim.reduce((v, q) => v + q[k], 0) / 60; assert.ok(n > 0.4 && n < 500, `${sport} ${k} ${n}`); }
        const t = ordenar(lineas(scorers(sport, [base], squad, 1), sim), 'pases'); assert.ok(t.length > 10 && t.every((q, i) => !i || t[i - 1].pases >= q.pases));
    }
});
