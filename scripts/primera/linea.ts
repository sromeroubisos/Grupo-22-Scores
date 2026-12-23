/*
 * Qué tan ordenada sale la línea de un scrum o un line: npx tsx scripts/primera/linea.ts <n> [15|7] [semilla]
 * Cuenta, en los primeros tres segundos, los backs sin pelota que corren al revés de la jugada y los que cruzan la cancha.
 */
import { makeSquad, defaultTactics, type MatchTeam } from '../../src/features/primera/data/model';
import { createMatch } from '../../src/features/primera/match/run';
import { emptyInput } from '../../src/features/primera/match/core';

const [n = '6', size = '15', seed0 = '1'] = process.argv.slice(2);
const team = (id: string): MatchTeam => { const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics']; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
let plays = 0, wrong = 0, bad = 0, wide = 0, jumps = 0;
for (let g = 0; g < Number(n); g++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: Number(seed0) * 100 + g, seconds: 480, difficulty: 'normal', human: -1 }), inp = emptyInput();
    let t = -1, side: 0 | 1 = 0, ball = 0, from = new Map<number, number>(), aim = new Map<number, number>();
    const end = () => {
        const dir = Math.sign(m.ball.z - ball), gone = Math.abs(m.ball.z - ball);
        if (t > 1.2 && gone > 4) {
            plays++; let k = 0;
            for (const b of m.squad(side)) if (b.num > 8 && from.has(b.i)) { const d = (b.z - from.get(b.i)!) * dir; if (d < -4) k++; if (Math.abs(d) > gone + 9) wide++; }
            wrong += k; if (k >= 2) bad++;
        }
        t = -1;
    };
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        const kind = m.phase === 'base' ? m.base.kind : '', poss = m.poss;
        m.step(inp);
        if (kind && kind !== 'ruck' && m.phase === 'play' && m.poss === poss) { t = 0; side = poss; ball = m.ball.z; aim = new Map(); from = new Map(m.squad(side).map((b: { i: number; z: number }) => [b.i, b.z])); }
        if (t < 0) continue;
        if (m.phase !== 'play' || m.poss !== side || m.kick || t > 3) { end(); continue; }
        t += 1 / 60;
        for (const b of m.squad(side)) if (b.num > 8 && b.i !== m.ball.holder) { const p = aim.get(b.i); if (p !== undefined && Math.abs(b.tz - p) > 9) jumps++; aim.set(b.i, b.tz); }
    }
}
console.log(`${size} · ${plays} salidas · corren al revés ${(wrong / plays).toFixed(2)} backs por salida · dos o más en ${Math.round((100 * bad) / plays)} % · cruzan la cancha ${(wide / plays).toFixed(2)} · cambios de destino ${(jumps / plays).toFixed(1)}`);
