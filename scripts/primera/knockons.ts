/*
 * Cuántos knock-on hay en un partido entero y de dónde salen: node scripts/primera/knockons.ts <cuántos partidos> [dificultad] [15|7] [humano: 0 o -1] [desde qué partido]
 */
import { defaultTactics, makeSquad, type MatchTeam } from '../../src/features/primera/data/model.ts';
import { emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

const [n = '12', difficulty = 'normal', size = '15', human = '0', from = '0'] = process.argv.slice(2);
const team = (id: string): MatchTeam => {
    const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics'];
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 };
};
const R: Record<string, number> = {}, inc = (k: string, v = 1) => { R[k] = (R[k] ?? 0) + v; }; const pts = [0, 0];
for (let g = Number(from); g < Number(from) + Number(n); g++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 700 + g, seconds: 360, difficulty: difficulty as Difficulty, human: Number(human) as 0 | -1 }), inp = emptyInput();
    let q = 7 + g; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    // La causa se lee de lo que estaba pasando al caerse.
    const was = m.knockOn.bind(m); let how = '';
    m.knockOn = (b: { team: number }, x: number, z: number) => { const why = how || (m.kick ? (m.kick.kind === 'restart' ? 'salida' : m.kick.bounced ? 'pelota suelta' : 'patada alta') : 'pase'); inc(why); inc(`equipo ${b.team}`); inc('total'); how = ''; was(b, x, z); };
    const tackle = m.tackled?.bind(m); if (tackle) m.tackled = (...a: unknown[]) => { how = 'choque'; tackle(...a); how = ''; };
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        const at = m.att(0), me = m.bodies[m.ctl], press = { a: false, b: false, c: false, d: false }; inp.mx = inp.mz = 0; inp.sprint = false; inp.side = 0; inp.pass = false;
        if (human === '0') {
            if (s % 6 === 0 && m.choices) m.choose(m.choices[Math.floor(rnd() * m.choices.length)].id);
            const c = m.ball.holder >= 0 ? m.bodies[m.ball.holder] : null;
            if (m.phase === 'play' && c?.team === 0 && me) {
                inp.mx = at; inp.sprint = true; const foe = m.nearest(1, me.x + at, me.z, (b: { lock: number }) => b.lock <= 0), d = foe ? Math.hypot(foe.x - me.x, foe.z - me.z) : 99;
                if (d < 6) inp.mz = me.z > foe.z ? 0.7 : -0.7; if (d < 2.4 && rnd() < 0.09) { if (rnd() < 0.55) press.c = true; else { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; } } if (me.x * at > 50) press.a = s % 8 < 2;
            } else if (m.phase === 'play' && me) {
                const x = c ? c.x + c.vx * 0.3 : m.kick && !m.kick.bounced ? m.kick.lx : m.ball.x, z = c ? c.z + c.vz * 0.3 : m.kick && !m.kick.bounced ? m.kick.lz : m.ball.z, d = Math.hypot(x - me.x, z - me.z) || 1;
                if (d > 0.4) { inp.mx = (x - me.x) / d; inp.mz = (z - me.z) / d; inp.sprint = true; } if (c && d < 1.9) press.b = rnd() < 0.2;
            } else if (m.phase === 'base' && m.poss === 0) { if (m.pt > 0.3 && s % 10 === 0) { if (rnd() < 0.75) { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; } else press.c = true; } }
            else if (m.phase === 'ruck' || m.phase === 'maul') press.a = s % 30 === 0; else if (m.phase === 'line' || m.phase === 'scrum') press.a = s % 40 === 0;
            else if (m.phase === 'place') press.b = s % 40 === 0; else if (m.phase === 'restart' || m.phase === 'touch') press.b = s % 80 < 34;
            for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
        }
        m.step(inp); for (const x of m.sfx) if (x === 'pass') inc('· pases');
    }
    pts[0] += m.score[0]; pts[1] += m.score[1];
}
console.log(`${size} ${difficulty} humano ${human}, ${n} partidos: por partido ${Object.entries(R).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / Number(n)).toFixed(1)}`).join(' · ')} · tanteador ${pts.map((p) => (p / Number(n)).toFixed(0)).join('-')}`);
