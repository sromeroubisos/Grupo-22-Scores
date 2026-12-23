/* Mide partidos máquina contra máquina: npx tsx scripts/primera/medir.ts rugby 20 [nivelA nivelB] */
import { makeSquad, defaultTactics, type MatchTeam, type Sport } from '../../src/features/primera/data/model';
import { createMatch, runMatch } from '../../src/features/primera/match/run';

const [sport = 'rugby', n = '20', a = '70', b = '70'] = process.argv.slice(2) as [Sport, string, string, string];
const team = (id: string, level: number): MatchTeam => {
    const tactics = defaultTactics(sport);
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, level, 'm', tactics.formation), tactics, stadium: 1 };
};
const kinds: Record<string, number> = {}, S = [0, 0], W = [0, 0, 0];
const st = { a: 0, b: 0, c: 0, d: 0 }, res: string[] = [];
let real = 0;
const t0 = Date.now();
for (let i = 0; i < Number(n); i++) {
    const m = createMatch(sport, team(`A${i}`, Number(a)), team(`B${i}`, Number(b)), { seed: 1000 + i, seconds: 360, difficulty: 'normal', human: -1 });
    let steps = 0; const s0 = m.step.bind(m); m.step = (x) => { steps++; s0(x); };
    runMatch(m, 1500);
    if (!m.over) console.log('NO TERMINÓ', i, m.phase, m.clock);
    real += steps / 60;
    S[0] += m.score[0]; S[1] += m.score[1]; W[m.score[0] > m.score[1] ? 0 : m.score[0] < m.score[1] ? 2 : 1]++;
    for (const k of m.scores) kinds[k.kind] = (kinds[k.kind] ?? 0) + 1;
    for (const q of m.stats) { st.a += q.a; st.b += q.b; st.c += q.c; st.d += q.d; }
    res.push(m.score.join('-'));
}
const N = Number(n), f = (v: number) => (v / N).toFixed(2);
console.log(sport, `${a} v ${b}`, 'goles/puntos', f(S[0]), f(S[1]), 'G/E/P', W.join('/'), 'reales por partido', (real / N).toFixed(0) + 's', 'cpu', ((Date.now() - t0) / N).toFixed(0) + 'ms');
console.log(Object.entries(kinds).map(([k, v]) => `${k} ${f(v)}`).join(' · '));
console.log('planilla (los dos):', Object.entries(st).map(([k, v]) => `${k} ${f(v)}`).join(' · '));
console.log(res.join(' '));
