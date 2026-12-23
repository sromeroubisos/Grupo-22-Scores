/*
 * Qué tan fácil es el 50:22 recibiendo la salida rival: npx tsx scripts/primera/cincuenta22.ts <n> [15|7] [dificultades] [metros antes de la raya] [metros pasado el 22] [desde qué x]
 * El que recibe corre hasta que lo aprietan y patea al rincón, con el error de una mano.
 */
import { makeSquad, defaultTactics, type MatchTeam } from '../../src/features/primera/data/model';
import { createMatch } from '../../src/features/primera/match/run';
import { emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core';

const [n = '60', size = '15', levels = 'facil,normal,dificil,leyenda', touch = '4', deep = '-1', start = '-8'] = process.argv.slice(2), L = 50, FULL = 1.05;
const team = (id: string): MatchTeam => {
    const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics'];
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 };
};
for (const difficulty of levels.split(',') as Difficulty[]) {
    const T: Record<string, number> = {}, inc = (k: string) => { T[k] = (T[k] ?? 0) + 1; }; let kicks = 0, gap = 0;
    for (let g = 0; g < Number(n); g++) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
        const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 900 + g, seconds: 360, difficulty, human: 0 }), inp = emptyInput();
        let q = 11 + g * 37; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
        m.kickoff(1); const at = m.att(0); let need = 0, tx = 0, tz = 0, kicked = false, end = '';
        const spare = 5 + rnd() * 5, from = Number(start) - rnd() * 4;
        for (let s = 0; s < 60 * 25 && !end; s++) {
            inp.mx = inp.mz = 0; inp.sprint = false; inp.ax = inp.az = undefined; let b = false;
            const h = m.ball.holder, me = m.bodies[m.ctl];
            if (!kicked && m.phase === 'play' && h >= 0 && m.bodies[h].team === 0 && me) {
                const foe = m.nearest(1, me.x, me.z, (o: { lock: number }) => o.lock <= 0), d = Math.hypot(foe.x - me.x, foe.z - me.z), x = me.x * at;
                if (!need && (d < spare || x > from)) {
                    const side = me.z >= 0 ? 1 : -1, most = 9 + 28 + me.pie * 24; tz = side * (35 - Number(touch) + (rnd() - 0.5) * 2);
                    tx = Math.min(L - 22 + Number(deep) + (rnd() - 0.5) * 3, x + Math.sqrt(Math.max(1, most ** 2 - (tz - me.z) ** 2)));
                    need = Math.min(1, Math.max(0.3, (Math.hypot(tx - x, tz - me.z) - 9) / (28 + me.pie * 24))) * FULL;
                }
                if (need) { inp.ax = tx - x; inp.ax *= at; inp.az = tz - me.z; b = inp.b.held < need; } else { inp.mx = at; inp.sprint = true; }
            }
            feed(inp.b, b); for (const k of ['a', 'c', 'd'] as const) feed(inp[k], false);
            const notice = m.noticeId; m.step(inp);
            if (!kicked && m.kick?.team === 0 && m.kick.kind === 'punt') { kicked = true; kicks++; const f = m.nearest(1, m.kick.lx, m.kick.lz, () => true); gap += Math.hypot(f.x - m.kick.lx, f.z - m.kick.lz); }
            if (m.noticeId !== notice && m.notice) { const t = m.notice.text; if (kicked) end = t; else if (!/^(Salida|Patea)/.test(t)) end = `sin patear: ${t}`; }
            if (kicked && !end && m.ball.holder >= 0) end = m.bodies[m.ball.holder].team ? 'la agarra el rival' : 'la agarro yo';
            if (!kicked && m.phase === 'ruck') end = 'sin patear: tackle';
        }
        inc(end || 'nada');
    }
    const ok = T['50:22'] ?? 0;
    console.log(`50:22 ${Math.round((100 * ok) / Math.max(1, kicks))} % · ${difficulty.padEnd(8)} ${kicks} patadas, el más cercano a ${(gap / kicks).toFixed(0)} m de la caída · ${Object.entries(T).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
}
