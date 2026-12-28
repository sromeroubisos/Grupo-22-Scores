/*
 * Cuántas salidas propias recupera el que patea: npx tsx scripts/primera/salida-propia.ts [n] [dificultad]
 * Patea a cada lado con distinta fuerza y corre al punto donde cae, que es lo que hace una persona.
 */
import { makeSquad, defaultTactics, type MatchTeam } from '../../src/features/primera/data/model.ts';
import { DT, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

const [n = '40', difficulty = 'normal'] = process.argv.slice(2);
const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 }; };
for (const side of [-1, 1]) for (const hold of [4, 16, 30, 50]) {
    let mine = 0, theirs = 0, other = 0;
    for (let g = 0; g < Number(n); g++) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se arma la salida a mano
        const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 300 + g, seconds: 360, difficulty: difficulty as Difficulty, human: 0 }), inp = emptyInput();
        m.setRestart(0, 0, false);
        let got = -1;
        for (let s = 0; s < 60 * 12 && got < 0; s++) {
            const k = m.kick, me = m.bodies[m.ctl], press = s >= 30 && s < 30 + hold;
            inp.mx = inp.mz = 0; inp.sprint = false;
            if (!k) inp.mz = s >= 6 ? side : 0;
            else if (me) { const x = k.bounced ? m.ball.x : k.lx, z = k.bounced ? m.ball.z : k.lz, d = Math.hypot(x - me.x, z - me.z) || 1; inp.mx = (x - me.x) / d; inp.mz = (z - me.z) / d; inp.sprint = true; }
            feed(inp.b, press); m.step(inp);
            if (m.ball.holder >= 0 && s > 30 && m.phase === 'play' && !m.kick) got = m.bodies[m.ball.holder].team;
            else if (s > 60 && m.phase !== 'restart' && m.phase !== 'play') got = 2;
            void DT;
        }
        if (got === 0) mine++; else if (got === 1) theirs++; else other++;
    }
    console.log(`lado ${side > 0 ? 'derecho ' : 'izquierdo'} · fuerza ${String(hold).padStart(2)}: la recupero ${Math.round((100 * mine) / Number(n))} % · la reciben ${Math.round((100 * theirs) / Number(n))} % · otra cosa ${Math.round((100 * other) / Number(n))} %`);
}
