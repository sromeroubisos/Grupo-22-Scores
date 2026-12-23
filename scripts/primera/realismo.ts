/* Compara cómo se juega con lo que se ve en partidos reales: npx tsx scripts/primera/realismo.ts rugby 6 [carpeta del motor] */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
type Sport = 'rugby' | 'hockey';
const [sport = 'rugby', n = '6', dir = 'src/features/primera'] = process.argv.slice(2) as [Sport, string, string];
const from = (f: string) => import(pathToFileURL(resolve(dir, f)).href);
async function main() {
    const M = await from('data/model.ts'), R = await from('match/run.ts'), C = await from('match/core.ts');
    const team = (id: string) => { const tactics = M.defaultTactics(sport); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: M.makeSquad(sport, id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
    const A: Record<string, number[]> = {}, add = (k: string, v: number) => (A[k] ??= []).push(v), T: Record<string, number> = {}, inc = (k: string, v = 1) => { T[k] = (T[k] ?? 0) + v; };
    for (let g = 0; g < Number(n); g++) {
        const m: any = R.createMatch(sport, team(`A${g}`), team(`B${g}`), { seed: 1000 + g, seconds: 360, difficulty: 'normal', human: -1 }), inp = C.emptyInput();
        let last = '', t0 = 0, t = 0, line = 0, holder = -1, since = 0, hx = 0, hz = 0, from = '', pass: any = null, inD = false, moved = 0;
        for (let s = 0; s < 60 * 1500 && !m.over; s++) {
            m.step(inp); t += 1 / 60; if (m.phase === 'half') m.resume();
            for (const q of m.sfx) if (q === 'pass') inc('pases'); else if (q === 'kick') inc(sport === 'rugby' ? 'patadas' : 'tiros');
            if (m.phase !== last) {
                if (m.phase === 'ruck') {
                    inc('rucks'); t0 = t;
                    if (last === 'play' && from === 'ruck') { const d = (m.ruck.x - line) * m.att(m.poss); add('metros por fase', d); add('% fases que ganan metros', d > 0 ? 100 : 0); }
                }
                if (last === 'base' && m.phase === 'play') {
                    if (from === 'ruck') { add('s del tackle a la salida', t - t0); }
                    const d = m.poss === 0 ? 1 : 0, at = m.att(m.poss), L = m.squad(d).filter((b: any) => ![10, 13, 14, 8].includes(b.num));
                    const xs = L.map((b: any) => (b.x - m.ball.x) * at); add('m fondo de la línea defensiva (desvío)', Math.sqrt(xs.reduce((v: number, x: number) => v + (x - xs.reduce((a: number, b: number) => a + b, 0) / xs.length) ** 2, 0) / xs.length));
                    if (m.squad(d).length === 15) add('m atrás el fullback', (m.at(d, 14).x - m.ball.x) * at);
                }
                if (m.phase === 'base') { from = m.base.kind; line = m.base.x; if (m.base.kind === 'ruck' && last === 'ruck') { for (const u of [0, 1]) add(u === m.poss ? 'hombres en el ruck, ataque' : 'hombres en el ruck, defensa', m.bodies.filter((b: any) => b.team === u && b.anim === 'bind').length); } }
                last = m.phase;
            }
            if (m.phase === 'ruck' && s % 15 === 0) { const l = m.bodies.filter((b: any) => b.out <= 0 && b.lock <= 0 && b.anim !== 'bind'); if (m.pt > 1) add('% parados o al paso con el ruck armado', (100 * l.filter((b: any) => Math.hypot(b.vx, b.vz) < 2).length) / l.length); }
            if (m.phase !== 'play') { holder = -1; pass = null; continue; }
            inc('s de juego', 1 / 60);
            const h = m.ball.holder;
            if (h !== holder) {
                if (holder >= 0) { add('s con la pelota', t - since); add('m corridos con la pelota', moved); }
                if (holder >= 0 && h < 0) { hx = m.ball.x; hz = m.ball.z; }
                if (h >= 0) { if (pass && m.bodies[h].team === pass.team) { add('m de cada pase', Math.hypot(m.ball.x - hx, m.ball.z - hz)); inc('pases buenos'); } since = t; moved = 0; }
                holder = h;
            }
            pass = h >= 0 ? null : m.pass ? { team: m.pass.team ?? m.bodies[m.pass.to].team } : pass;
            if (h >= 0) { const c = m.bodies[h]; moved += Math.hypot(c.vx, c.vz) / 60; }
            if (s % 15 === 0) {
                const l = m.bodies.filter((b: any) => b.out <= 0 && b.lock <= 0 && b.pos !== 'AR' && b.i !== h), sp = l.map((b: any) => Math.hypot(b.vx, b.vz));
                add('m/s promedio de los demás', sp.reduce((a: number, b: number) => a + b, 0) / sp.length); add('% a fondo (más de 6 m/s)', (100 * sp.filter((v: number) => v > 6).length) / sp.length); add('% parados o al paso (menos de 2)', (100 * sp.filter((v: number) => v < 2).length) / sp.length);
                if (h >= 0) {
                    const c = m.bodies[h], R = m.bodies.filter((b: any) => b.team !== c.team && b.out <= 0 && b.pos !== 'AR').map((b: any) => Math.hypot(b.x - c.x, b.z - c.z)).sort((a: number, b: number) => a - b);
                    add('m/s del que la lleva', Math.hypot(c.vx, c.vz)); add('m hasta el primer rival', R[0]); add('m hasta el segundo', R[1]); add('rivales a menos de 5 m', R.filter((d: number) => d < 5).length);
                    const own = m.bodies.filter((b: any) => b.team === c.team && b.i !== h && b.out <= 0 && b.pos !== 'AR'); add('m entre compañeros (al más cercano)', own.reduce((v: number, b: any) => v + Math.min(...own.filter((q: any) => q !== b).map((q: any) => Math.hypot(q.x - b.x, q.z - b.z))), 0) / own.length);
                }
            }
            if (sport === 'hockey' && h >= 0) { const c = m.bodies[h], at = m.att(c.team), dx = 45.7 - c.x * at, dz = Math.max(0, Math.abs(c.z) - 1.83), now = dx * dx + dz * dz < 14.63 ** 2; if (now && !inD) inc('entradas al área'); inD = now; }
        }
        inc('puntos', m.score[0] + m.score[1]);
        for (const q of m.scores) inc('· ' + q.kind);
    }
    const N = Number(n);
    console.log(`== ${sport} · ${dir} · ${n} partidos`);
    console.log('por partido:', Object.entries(T).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(' | '));
    if (T.rucks) console.log('por ruck:', `pases ${(T.pases / T.rucks).toFixed(2)} | patadas ${(T.patadas / T.rucks).toFixed(2)}`);
    for (const [k, v] of Object.entries(A)) { const o = v.slice().sort((a, b) => a - b); console.log(k.padEnd(42), (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2).padStart(7), ' mediana', o[o.length >> 1].toFixed(2), ' 10-90%', o[Math.floor(o.length * 0.1)].toFixed(1), o[Math.floor(o.length * 0.9)].toFixed(1)); }
}
void main();
