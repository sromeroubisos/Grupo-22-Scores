/** Busca saltos: cuadros en los que la pelota o un jugador se mueve más de lo que puede. npx tsx scripts/primera/saltos.ts [15|7] [n] */
import { CLUBS, defaultTactics, makeSquad, toSevenTeam, type MatchTeam } from '../../src/features/primera/data/model.ts';
import { emptyInput } from '../../src/features/primera/match/core.ts';
import { RugbyMatch } from '../../src/features/primera/match/rugby.ts';
const seven = process.argv[2] === '7', n = Number(process.argv[3] ?? 6);
const clubs = CLUBS.rugby.filter((c) => c.group === 'sel').slice(0, 12);
const team = (k: number): MatchTeam => { const c = clubs[k % clubs.length]; if (seven) return toSevenTeam(c); const t = defaultTactics('rugby'); return { id: c.id, name: c.name, short: c.short, kit: c.kit, players: makeSquad('rugby', c.id, 75, 'm', t.formation), tactics: t, stadium: 1 }; };
const seen: Record<string, number[]> = {};
for (let g = 0; g < n; g++) {
    const m = new RugbyMatch(team(g * 2), team(g * 2 + 1), { seed: 900 + g, seconds: 360, difficulty: 'normal', human: -1, seven } as ConstructorParameters<typeof RugbyMatch>[2]);
    const i = emptyInput(); let from = m.phase, holder = -1, b = { x: m.ball.x, z: m.ball.z }, p = m.bodies.map((q) => ({ x: q.x, z: q.z }));
    for (let k = 0; k < 90000 && !m.over; k++) {
        if (m.phase === 'half') m.resume();
        m.step(i);
        const d = Math.hypot(m.ball.x - b.x, m.ball.z - b.z), w = Math.max(...m.bodies.map((q, j) => Math.hypot(q.x - p[j].x, q.z - p[j].z)));
        if (d > 1.3) (seen[`pelota ${from}>${m.phase}${holder >= 0 ? ' en mano' : ''}`] ??= []).push(d);
        if (w > 0.6) (seen[`jugador ${from}>${m.phase}`] ??= []).push(w);
        from = m.phase; holder = m.ball.holder; b = { x: m.ball.x, z: m.ball.z }; p = m.bodies.map((q) => ({ x: q.x, z: q.z }));
    }
}
for (const [k, v] of Object.entries(seen).sort((x, y) => y[1].length - x[1].length)) console.log(k.padEnd(38), (v.length / n).toFixed(2), 'por partido · máx', Math.max(...v).toFixed(1), 'm');
