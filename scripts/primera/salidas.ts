/*
 * Qué pasa con las salidas del medio y de 22: node scripts/primera/salidas.ts <cuántos partidos> [dificultad] [15|7] [humano: 0, 1 o -1] [va|quieto|corre] [desde qué partido]
 * Cuenta los knock-on desde la patada hasta el primer ruck: al agarrarla del aire, picando, o en el choque que viene después.
 * `va` busca donde cae, `quieto` no toca el stick y `corre` va siempre para adelante, sin mirar la pelota.
 */
import { defaultTactics, makeSquad, type MatchTeam } from '../../src/features/primera/data/model.ts';
import { DT, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

const [n = '20', difficulty = 'normal', size = '15', human = '0', how = 'va', from = '0'] = process.argv.slice(2);
const team = (id: string): MatchTeam => {
    const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics'];
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 };
};
const R: Record<string, number> = {}, inc = (k: string) => { R[k] = (R[k] ?? 0) + 1; }; let kos = 0, all = 0; const secs: number[] = [];
for (let g = Number(from); g < Number(from) + Number(n); g++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 900 + g, seconds: 360, difficulty: difficulty as Difficulty, human: Number(human) as 0 | 1 | -1 }), inp = emptyInput();
    let on: { team: number; t: number; d: number[]; got: number; bounced: boolean } | null = null;
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        const at = m.att(0), b = m.bodies[m.ctl], press = { a: false, b: false, c: false, d: false }; inp.mx = inp.mz = 0; inp.sprint = true;
        if (s % 6 === 0 && m.choices) m.choose(m.choices[0].id);
        const c = m.ball.holder >= 0 ? m.bodies[m.ball.holder] : null;
        if (m.phase === 'play' && b) {
            if (c?.team === 0 || how === 'corre') inp.mx = at;
            else if (how === 'va' || c) { const x = c ? c.x : m.kick && !m.kick.bounced ? m.kick.lx : m.ball.x, z = c ? c.z : m.kick && !m.kick.bounced ? m.kick.lz : m.ball.z, d = Math.hypot(x - b.x, z - b.z); if (d > 0.4) { inp.mx = (x - b.x) / d; inp.mz = (z - b.z) / d; } if (c && d < 1.9) press.b = s % 20 === 0; }
        } else if (m.phase === 'ruck' || m.phase === 'maul') press.a = s % 30 === 0;
        else if (m.phase === 'base') press.c = s % 20 < 3; else if (m.phase === 'line' || m.phase === 'scrum') press.a = s % 40 === 0;
        else if (m.phase === 'place') press.b = s % 40 === 0; else if (m.phase === 'restart' || m.phase === 'touch') press.b = s % 80 < 34;
        for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
        const was = m.phase, d0 = [m.stats[0].d, m.stats[1].d]; if (on && on.got < 0 && m.kick?.bounced) on.bounced = true; m.step(inp);
        if (was === 'restart' && m.kick?.kind === 'restart') { on = { team: m.kick.team, t: 0, d: d0, got: -1, bounced: false }; all++; }
        if (!on) continue;
        on.t += DT;
        const h = m.ball.holder >= 0 ? m.bodies[m.ball.holder].team : -1, ko = [0, 1].find((t) => m.stats[t].d > on!.d[t]), who = (t: number) => (t === on!.team ? 'patea' : 'recibe');
        if (ko !== undefined) { inc(`knock-on ${on.got >= 0 ? (was === 'play' && m.phase === 'play' && on.t < on.got + 0.5 ? 'apenas la agarra' : 'en el choque o el pase') : on.bounced ? 'picando' : 'del aire'} (${who(ko)})`); kos++; on = null; }
        else if (h >= 0 && on.got < 0) { on.got = on.t; secs.push(on.t); inc(`la agarra el que ${who(h)}${on.bounced ? ' picando' : ''}`); }
        else if (m.phase !== 'play' || on.t > 15) { if (on.got < 0) inc(`otra: ${m.notice?.text}`); on = null; }
    }
}
console.log(`${size} ${difficulty} humano ${human} ${how}: ${all} salidas, knock-on ${Math.round((100 * kos) / all)} % · ${Object.entries(R).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / all)} %`).join(' · ')}`);
