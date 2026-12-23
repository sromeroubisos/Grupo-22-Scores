/* Cuenta fases, avisos y metros de un partido máquina contra máquina: npx tsx scripts/primera/traza.ts rugby 5 */
import { makeSquad, defaultTactics, type MatchTeam, type Sport } from '../../src/features/primera/data/model';
import { createMatch } from '../../src/features/primera/match/run';
import { emptyInput } from '../../src/features/primera/match/core';
const [sport = 'rugby', n = '5'] = process.argv.slice(2) as [Sport, string];
const team = (id: string): MatchTeam => { const tactics = defaultTactics(sport); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
const starts: Record<string, number> = {}, secs: Record<string, number> = {}, says: Record<string, number> = {}, zone: number[] = Array(10).fill(0);
let gain = 0, gains = 0, punts = 0, x0 = 0, ph = 0, phN = 0, passes = 0;
for (let i = 0; i < Number(n); i++) {
    const m: any = createMatch(sport, team(`A${i}`), team(`B${i}`), { seed: 1000 + i, seconds: 360, difficulty: 'normal', human: -1 });
    const inp = emptyInput(); let last = '', id = 0, prev = 0, lastPoss = 0, bx = 0;
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        m.step(inp); if (m.phase === 'half') m.resume();
        for (const q of m.sfx) if (q === 'pass') passes++; else if (q === 'kick') punts++;
        if (m.phase !== last) {
            starts[m.phase] = (starts[m.phase] ?? 0) + 1;
            if (m.phase === 'ruck') { gain += (m.ruck.x - bx) * m.att(m.poss); gains++; }
            if (m.phase === 'base') { bx = m.base.x; }
            last = m.phase;
        }
        if (m.poss !== lastPoss) { ph += prev; phN++; lastPoss = m.poss; } prev = m.phases ?? 0;
        secs[m.phase] = (secs[m.phase] ?? 0) + 1 / 60;
        zone[Math.min(9, Math.max(0, Math.floor((m.ball.x * m.att(m.poss) + 60) / 12)))] += 1 / 60;
        if (m.notice && m.notice.id !== id) { id = m.notice.id; const k = m.notice.text + (['Penal'].includes(m.notice.text) ? ' ' + m.notice.sub : ''); says[k] = (says[k] ?? 0) + 1; }
    }
}
const N = Number(n), f = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' · ');
console.log('fases', f(starts)); console.log('segundos', f(secs)); console.log('avisos', f(says));
console.log('metros por fase', (gain / gains).toFixed(2), 'pases', passes / N, 'patadas', punts / N, 'fases por posesión', (ph / phN).toFixed(1), 'zona', zone.map((z) => (z / N).toFixed(0)).join(' '));
void x0;
