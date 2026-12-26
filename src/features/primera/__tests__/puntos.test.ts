import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { quick } from '../season/league.ts';
import { createRng } from '../../career/engine/random.ts';

const team = (id: string): MatchTeam => {
    const tactics = defaultTactics('rugby');
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 };
};
/** Uno que juega más o menos: corre, finta con la marca encima, pasa cuando lo encierran y tacklea con el botón. Nada de azar del entorno: su propia cuenta. */
function played(g: number): RugbyMatch {
    const m = new RugbyMatch(team(`A${g}`), team(`B${g}`), { seed: 500 + g, seconds: 360, difficulty: 'normal', human: 0, adapt: 0 }), inp = emptyInput();
    let q = 7 + g; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        if (s % 6 === 0 && m.choices) m.choose(m.choices[Math.floor(rnd() * m.choices.length)].id);
        const at = m.att(0), me = m.bodies[m.ctl], c = m.ball.holder >= 0 ? m.bodies[m.ball.holder] : null, press = { a: false, b: false, c: false, d: false };
        inp.mx = inp.mz = 0; inp.sprint = false; inp.side = 0; inp.pass = false;
        const pass = () => { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; };
        if (m.phase === 'play' && c?.team === 0 && me) {
            const foes = m.bodies.filter((b) => b.team === 1 && b.lock <= 0 && b.out <= 0).map((b) => ({ b, d: Math.hypot(b.x - me.x - at, b.z - me.z) })).sort((x, y) => x.d - y.d), foe = foes[0]?.b, d = foe ? Math.hypot(foe.x - me.x, foe.z - me.z) : 99;
            inp.mx = at; inp.sprint = true;
            if (foe && d < 6) inp.mz = me.z > foe.z ? 0.7 : -0.7;
            if (d < 2.4 && rnd() < 0.09) { if (rnd() < 0.55) press.c = true; else pass(); }
            if (me.x * at > 50) press.a = s % 8 < 2;
        } else if (m.phase === 'play' && c?.team === 1 && me) {
            const d = Math.hypot(c.x - me.x, c.z - me.z) || 1;
            inp.mx = (c.x + c.vx * 0.3 - me.x) / d; inp.mz = (c.z + c.vz * 0.3 - me.z) / d; inp.sprint = true;
            if (d < 1.9) press.b = rnd() < 0.2;
        } else if (m.phase === 'base' && m.poss === 0) { if (s % 10 === 0) { if (rnd() < 0.75) pass(); else press.c = true; } }
        else if (m.phase === 'ruck' || m.phase === 'maul') press.a = s % 30 === 0;
        else if (m.phase === 'scrum') press.a = !!m.meter && m.meter.v > 0.66 && m.meter.v < 0.9;
        else if (m.phase === 'line' && m.meter) press.a = m.meter.v > (m.meter.lo ?? 0) + 0.04 && m.meter.v < (m.meter.hi ?? 1);
        else if (m.phase === 'place' && m.meter) press.b = m.placeKick!.team === m.human && ((q) => (q.stage === 0 ? q.t > 0.3 : q.pw === undefined ? m.meter!.v > q.need + 0.03 : Math.abs(m.meter!.v) < 0.03))(m.placeKick!);
        else if (m.phase === 'restart' || m.phase === 'touch') press.b = s % 80 < 34;
        for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
        m.step(inp);
    }
    return m;
}

test('parejos y en Normal, los dos equipos marcan varias veces: nada de 3 a 0', () => {
    // Con doce partidos el promedio se mueve dos puntos para cada lado por pura suerte: hacen falta más.
    const G = Array.from({ length: 24 }, (_, g) => played(g)), teams = G.flatMap((m) => ([0, 1] as const).map((t) => ({ t, pts: m.score[t], n: m.scores.filter((k) => k.team === t && k.kind !== 'Conversión').length })));
    const mean = (t: number) => teams.filter((k) => k.t === t).reduce((v, k) => v + k.pts, 0) / G.length, all = G.map((m) => m.score.join('-')).join(' ');
    assert.ok(G.every((m) => m.over), all);
    for (const t of [0, 1]) assert.ok(mean(t) >= 11 && mean(t) <= 30, `${mean(t).toFixed(1)} puntos de promedio: ${all}`);
    assert.ok(teams.filter((k) => !k.pts).length <= 4, `se quedan en cero: ${all}`);
    assert.ok(teams.filter((k) => k.n < 2).length <= 14, `marcan una vez o ninguna: ${all}`);
});
test('lo que se simula es del mismo mundo que lo que se juega', () => {
    const rng = createRng(9), N = 4000; let pts = 0, zero = 0, tries = 0;
    for (let i = 0; i < N; i++) { const r = quick('rugby', 'a', 'b', 65, 65, rng); pts += r.hs + r.as; tries += r.ht + r.at; zero += Number(!r.hs) + Number(!r.as); }
    assert.ok(pts / N / 2 > 16 && pts / N / 2 < 23, `${pts / N / 2} puntos por equipo`); assert.ok(tries / N / 2 > 2 && tries / N / 2 < 3.5); assert.ok(zero / N / 2 < 0.05);
});
