/*
 * Cuánto rinde el rastrón, con un jugador automático en partidos enteros: node scripts/primera/rastron.ts <derecho|uno|aprieta> <cuántos> [dificultad] [15|7] [desde qué partido]
 * `derecho` corre al ingoal y nada más. `uno` mete un rastrón cuando tiene la marca encima y va a buscarla. `aprieta` toca Patear sin parar.
 */
import { defaultTactics, makeSquad, type MatchTeam } from '../../src/features/primera/data/model.ts';
import { DT, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

const [how = 'aprieta', n = '20', difficulty = 'normal', size = '15', from = '0'] = process.argv.slice(2);
const team = (id: string): MatchTeam => {
    const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics'];
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 };
};
let plays = 0, tries = 0, kicked = 0, kickTries = 0, kicks = 0, longest = 0, lost = 0, won = 0, pf = 0, pc = 0, gain = 0; const chains: Record<number, [number, number]> = {};
for (let k = Number(from); k < Number(from) + Number(n); k++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', team(`A${k}`), team(`B${k}`), { seed: 700 + k, seconds: 360, difficulty: difficulty as Difficulty, human: 0 }), inp = emptyInput();
    let live = false, x0 = 0, chain = 0, was: unknown = null, score = 0, once = false;
    const close = (tried: boolean) => {
        if (!live) return; live = false; plays++; if (tried) tries++; gain += m.ball.x * m.att(0) - x0;
        if (chain) { kicked++; if (tried) kickTries++; kicks += chain; longest = Math.max(longest, chain); const c = (chains[Math.min(chain, 6)] ??= [0, 0]); c[1]++; if (tried) c[0]++; if (m.ball.holder >= 0 && m.bodies[m.ball.holder].team === 1) lost++; }
    };
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        const at = m.att(0), b = m.bodies[m.ctl], press = { a: false, b: false, c: false, d: false }, ball = m.ball;
        inp.mx = inp.mz = 0; inp.sprint = false; inp.side = 0; inp.pass = false;
        if (s % 6 === 0 && m.choices) m.choose(m.choices[0].id);
        const mine = m.phase === 'play' && ball.holder >= 0 && m.bodies[ball.holder].team === 0, loose = m.phase === 'play' && ball.holder < 0 && !m.pass, own = loose && m.kick?.team === 0 && m.kick.grub;
        if (mine && b) {
            if (!live) { live = true; x0 = ball.x * at; chain = 0; once = false; was = null; }
            inp.mx = at; inp.sprint = true;
            if (b.x * at > 50) press.a = s % 8 < 2;
            else if (how === 'aprieta') press.b = s % 6 < 3;
            else if (how === 'uno' && !once && (inp.b.down || m.pressure(0, b.x, b.z) < 4)) { press.b = inp.b.held < 0.08; if (inp.b.down && !press.b) once = true; }
        } else if (loose && b) {
            const d = Math.hypot(ball.x + ball.vx * 0.2 - b.x, ball.z + ball.vz * 0.2 - b.z) || 1; inp.mx = (ball.x + ball.vx * 0.2 - b.x) / d; inp.mz = (ball.z + ball.vz * 0.2 - b.z) / d; inp.sprint = true;
            if (own && how === 'aprieta' && ball.x * at < 42) press.b = s % 6 < 3;
        } else if (m.phase === 'play' && ball.holder >= 0 && b) {
            const c = m.bodies[ball.holder], d = Math.hypot(c.x - b.x, c.z - b.z) || 1; inp.mx = (c.x + c.vx * 0.3 - b.x) / d; inp.mz = (c.z + c.vz * 0.3 - b.z) / d; inp.sprint = true; if (d < 1.9) press.b = s % 20 === 0;
        } else if (m.phase === 'base' && m.poss === 0) { if (m.pt > 0.3 && s % 10 === 0) { inp.side = s % 20 ? 1 : -1; inp.pass = true; } }
        else if (m.phase === 'ruck' || m.phase === 'maul') press.a = s % 30 === 0;
        else if (m.phase === 'scrum') press.a = !!m.meter && m.meter.v > 0.66 && m.meter.v < 0.9 && Math.floor(m.pt) % 3 > 0;
        else if (m.phase === 'line' && m.meter) press.a = m.meter.v > m.meter.lo + 0.04 && m.meter.v < m.meter.hi;
        else if (m.phase === 'place' && m.placeKick?.team === 0 && m.meter) { const mid = (m.meter.lo + (m.meter.hi ?? 1)) / 2; if (Math.abs(m.meter.v - mid) < 0.03) press.b = true; }
        else if (m.phase === 'restart' || m.phase === 'touch') press.b = s % 80 < 34;
        for (const q of ['a', 'b', 'c', 'd'] as const) feed(inp[q], press[q]);
        m.step(inp);
        if (live && m.kick?.grub && m.kick.team === 0 && m.kick !== was) { was = m.kick; chain++; }
        if (live) { const got = m.score[0] - score >= 5; if (got || m.phase !== 'play' || (m.ball.holder >= 0 && m.bodies[m.ball.holder].team === 1)) close(got); }
        score = m.score[0];
    }
    pf += m.score[0]; pc += m.score[1]; if (m.score[0] > m.score[1]) won++;
}
const N = Number(n), p = (a: number, b: number) => `${b ? Math.round((100 * a) / b) : 0} % (${a}/${b})`;
console.log(`${how} ${difficulty} ${size}: try por jugada ${p(tries, plays)} · con rastrón ${p(kickTries, kicked)} · rastrones por jugada ${(kicks / (kicked || 1)).toFixed(1)}, máximo ${longest} · la levanta el rival ${p(lost, kicked)} · metros ${(gain / plays).toFixed(1)} · tries según cuántos ${Object.entries(chains).map(([k, [a, b]]) => `${k}: ${a}/${b}`).join(' ')} · partido ${(pf / N).toFixed(0)}-${(pc / N).toFixed(0)}, gana ${p(won, N)} · ${DT ? '' : ''}`);
