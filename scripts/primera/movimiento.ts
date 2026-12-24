/* Cómo se mueven los que no llevan la pelota: npx tsx scripts/primera/movimiento.ts rugby 3 [carpeta del motor]
   Aceleraciones, arranques y frenadas, vueltas sobre sí mismos, corridas de espaldas a la jugada y corrimientos sin dar pasos. */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
type Sport = 'rugby' | 'hockey';
const [sport = 'rugby', n = '3', dir = 'src/features/primera'] = process.argv.slice(2) as [Sport, string, string];
const from = (f: string) => import(pathToFileURL(resolve(dir, f)).href);
async function main() {
    const M = await from('data/model.ts'), R = await from('match/run.ts'), C = await from('match/core.ts');
    const team = (id: string) => { const tactics = M.defaultTactics(sport); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: M.makeSquad(sport, id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
    const ac: number[] = [], br: number[] = [], w: number[] = [];
    const by = [0, 0, 0, 0], tm = [0, 0, 0, 0]; let T = 0, turns = 0, starts = 0, back = 0, slow = 0, slide = 0, run = 0, flick = 0, side = 0;
    const live = new Set(['play', 'base', 'ruck', 'maul', 'open', 'scrum']);
    for (let g = 0; g < Number(n); g++) {
        const m: any = R.createMatch(sport, team(`A${g}`), team(`B${g}`), { seed: 1000 + g, seconds: 360, difficulty: 'normal', human: -1 }), inp = C.emptyInput();
        const was = new Map<number, any>();
        for (let s = 0; s < 60 * 1500 && !m.over; s++) {
            if (m.phase === 'half') m.resume();
            m.step(inp);
            if (!live.has(m.phase)) { was.clear(); continue; }
            for (const b of m.bodies) {
                const o = was.get(b.i), sp = Math.hypot(b.vx, b.vz);
                const ok = b.out <= 0 && b.lock <= 0 && b.anim === 'move' && b.i !== m.ball.holder && b.pos !== 'AR';
                if (!ok) { was.delete(b.i); continue; }
                const now = { x: b.x, z: b.z, vx: b.vx, vz: b.vz, dir: b.dir, sp, moving: o?.moving ?? sp > 1, sg: o?.sg ?? 0 };
                if (o && Math.hypot(b.x - o.x, b.z - o.z) < 0.5) {
                    T += 1 / 60; const a = Math.hypot(b.vx - o.vx, b.vz - o.vz) * 60;
                    if (a > 0.3) (sp >= o.sp ? ac : br).push(a);
                    const d = Math.atan2(Math.sin(b.dir - o.dir), Math.cos(b.dir - o.dir)); turns += Math.abs(d); { const k = sp < 0.6 ? 0 : sp < 2.5 ? 1 : sp < 5 ? 2 : 3; by[k] += Math.abs(d); tm[k] += 1 / 60; } w.push(Math.abs(d) * 60);
                    const sg = Math.abs(d) * 60 > 1 ? Math.sign(d) : now.sg; if (now.sg && sg !== now.sg) flick++; now.sg = sg;
                    if (now.moving && sp < 0.4) now.moving = false; else if (!now.moving && sp > 1.4) { now.moving = true; starts++; }
                    slide += Math.max(0, Math.hypot(b.x - o.x - b.vx / 60, b.z - o.z - b.vz / 60) - 0.0005);
                    const toBall = Math.atan2(m.ball.z - b.z, m.ball.x - b.x), off = Math.abs(Math.atan2(Math.sin(toBall - b.dir), Math.cos(toBall - b.dir))), near = Math.hypot(m.ball.x - b.x, m.ball.z - b.z) < 25;
                    if (sp < 4 && near) { slow += 1 / 60; if (off > 1.9) back += 1 / 60; }
                    if (sp > 0.6) { run += 1 / 60; const go = Math.atan2(b.vz, b.vx); if (Math.abs(Math.atan2(Math.sin(go - b.dir), Math.cos(go - b.dir))) > 0.9) side += 1 / 60; }
                }
                was.set(b.i, now);
            }
        }
    }
    const q = (l: number[], k: number) => { const o = l.slice(0, 400000).sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(o.length * k))].toFixed(1) : '-'; };
    const min = T / 60;
    console.log(`== ${sport} · ${dir} · ${n} partidos · ${min.toFixed(0)} minutos de jugador`);
    console.log(`m/s² al acelerar: mediana ${q(ac, 0.5)}, 90% ${q(ac, 0.9)} | al frenar o doblar: mediana ${q(br, 0.5)}, 90% ${q(br, 0.9)}`);
    console.log(`por jugador y minuto: arranques ${(starts / min).toFixed(1)} | vueltas enteras ${(turns / Math.PI / 2 / min).toFixed(2)} | cambios de sentido del giro ${(flick / min).toFixed(1)} | m corridos sin dar un paso ${(slide / min).toFixed(2)}`);
    console.log(`vueltas por minuto según el ritmo: parado ${((by[0] / 6.283) / (tm[0] / 60)).toFixed(1)} (${((100 * tm[0]) / T).toFixed(0)}% del tiempo) | al paso ${((by[1] / 6.283) / (tm[1] / 60)).toFixed(1)} (${((100 * tm[1]) / T).toFixed(0)}%) | al trote ${((by[2] / 6.283) / (tm[2] / 60)).toFixed(1)} (${((100 * tm[2]) / T).toFixed(0)}%) | corriendo ${((by[3] / 6.283) / (tm[3] / 60)).toFixed(1)} (${((100 * tm[3]) / T).toFixed(0)}%)`);
    console.log(`giro rápido (rad/s) 95%: ${q(w, 0.95)} | % al trote o parado, cerca, de espaldas a la pelota ${((100 * back) / slow).toFixed(1)} | % del andar de costado o para atrás ${((100 * side) / run).toFixed(1)}`);
}
void main();
