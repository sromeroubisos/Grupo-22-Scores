/*
 * El drop cantado desde el ruck: node scripts/primera/drops.ts <cuántos> [dificultad] [15|7] [reacción en segundos] [error de fuerza]
 * Arma un ruck a cada distancia, lo canta, espera la pelota, apunta al medio y suelta en el verde. Cuenta en qué termina.
 */
import { defaultTactics, makeSquad, type MatchTeam } from '../../src/features/primera/data/model.ts';
import { DT, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

const [n = '60', difficulty = 'normal', size = '15', react = '0.3', off = '0.04'] = process.argv.slice(2);
const team = (id: string): MatchTeam => {
    const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics'];
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 };
};
for (const [D, wide] of [[12, 0], [20, 10], [28, 0], [30, 16]]) for (const nth of [0, 1, 2]) {
    const R: Record<string, number> = {}; let wait = 0, got = 0;
    for (let g = 0; g < Number(n); g++) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
        const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 4000 + g * 7, seconds: 360, difficulty: difficulty as Difficulty, human: 0 }), inp = emptyInput(), at = m.att(0);
        for (let s = 0; s < 900 && m.phase !== 'play'; s++) { feed(inp.b, s % 80 < 34); m.step(inp); }
        const c = m.bodies.find((b: { team: number; num: number }) => b.team === 0 && b.slot === (size === '7' ? 2 : 6)), x = at * (50 - D);
        for (const b of m.bodies) { b.x = x + (b.team === 0 ? -at : at) * (2 + (b.slot % 5)); b.z = wide + (b.slot - 7) * 3.4; b.lock = 0; b.vx = b.vz = 0; if (b.anim !== 'move') m.pose(b, 'move'); }
        m.kick = null; m.pass = null; m.adv = null; c.x = x; c.z = wide; m.give(c); m.lastRuck = m.gain = x; m.called[0] = nth; m.pose(c, 'fall', 1.6); m.setRuck(c);
        const was = m.score[0]; let t = 0, end = ''; let ready = -1, held = false;
        for (; t < 14 && !end; t += DT) {
            const me = m.bodies[m.ball.holder], mine = m.phase === 'play' && me && me.i === m.pocket;
            if (mine && ready < 0) ready = t;
            const need = me ? Math.min(0.86, Math.max(0.3, Math.hypot(at * 50 - me.x, me.z) / 52)) + 0.065 : 0, load = mine && ready >= 0 && t - ready > Number(react);
            if (load && !held && m.meter?.v < need + Number(off) * (g % 2 ? 1 : -1)) feed(inp.d, true); else if (load && inp.d.down) { feed(inp.d, false); held = true; } else feed(inp.d, m.phase === 'ruck' && t > 0.5 && t < 0.6);
            inp.az = load ? Math.max(-1, Math.min(1, -m.dropZ)) : undefined; feed(inp.a, m.phase === 'ruck' && Math.floor(t / DT) % 20 < 4); feed(inp.b, false); feed(inp.c, false);
            const phase = m.phase; m.step(inp);
            if (m.score[0] > was) end = 'adentro'; else if (m.kick?.kind === 'drop' && m.phase === 'dead') end = 'afuera'; else if (held && m.kick?.kind === 'drop' && m.kick.bounced) end = 'afuera';
            else if (ready >= 0 && m.phase === 'ruck') end = held ? 'lo bajan pateando' : 'lo bajan antes'; else if (phase !== m.phase && ready < 0 && !['ruck', 'base', 'play'].includes(m.phase)) end = `antes: ${m.notice?.text}`; else if (m.poss === 1 && !m.kick) end = 'la pierde';
        }
        if (ready > 0) { wait += ready; got++; } R[end || 'nada'] = (R[end || 'nada'] ?? 0) + 1;
    }
    console.log(`a ${D} m, ${wide} al costado, vez ${nth + 1}:`, Object.entries(R).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((v / Number(n)) * 100)} %`).join(' · '), `| le llega a los ${(wait / got).toFixed(1)} s`);
}
