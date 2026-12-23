/*
 * Un jugador automático de hockey contra la máquina, para medir qué tan difícil es:
 * npx tsx scripts/primera/jugador-hockey.ts <principiante|normal|experto> <n> [dificultades] [fija|adapta] [semilla] [velocidad,quite,cabeza: para probar otra calibración]
 * `principiante` va derecho al arco, remata y aprieta quite. `normal` esquiva a la que tiene encima, pasa cuando la encierran, apunta y cambia de jugadora.
 * `experto` es alguien que ya jugó un rato: suelta la bocha antes de que lo doblen y entra al quite apenas la tiene a tiro.
 * Con `adapta` los partidos van seguidos y cada uno arrastra cómo venía el anterior, igual que en el juego.
 */
import { makeSquad, defaultTactics, type MatchTeam } from '../../src/features/primera/data/model';
import { createMatch } from '../../src/features/primera/match/run';
import { CPU, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core';

const [how = 'normal', n = '10', levels = 'facil,normal,dificil,leyenda', mode = 'fija', from = '0', tune] = process.argv.slice(2), pro = how === 'experto', good = how === 'normal' || pro, L = 45.7;
if (tune) { const [speed, tackle, brain] = tune.split(',').map(Number); for (const d of levels.split(',') as Difficulty[]) CPU.hockey[d] = { speed, tackle, brain }; }
const team = (id: string): MatchTeam => ({ id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('hockey', id, 65, 'f', defaultTactics('hockey').formation), tactics: defaultTactics('hockey'), stadium: 1 });
type B = { x: number; z: number; vx: number; vz: number; lock: number; pos: string; team: number; i: number };

async function main() {
    const next = mode === 'adapta' ? (await import('../../src/features/primera/match/adapt')).nextLean : null;
    for (const difficulty of levels.split(',') as Difficulty[]) {
        let lean = 0, w = 0, d = 0, gf = 0, ga = 0, close = 0, poss = 0, shots = [0, 0], tilt = 0, steps = 0, corners = [0, 0]; const ends: string[] = [], leans: number[] = [];
        for (let g = Number(from); g < Number(from) + Number(n); g++) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
            const m: any = createMatch('hockey', team(`A${g}`), team(`B${g}`), { seed: 900 + g, seconds: 360, difficulty, human: 0, ...(next ? { adapt: lean } : {}) }), inp = emptyInput();
            let q = 7 + g * 31, own = 0, hold = 0, key: 'a' | 'b' = 'a', side = 1, wait = 0; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
            for (let s = 0; s < 60 * 1500 && !m.over; s++) {
                if (m.phase === 'half') m.resume();
                const at = m.att(0), me: B | undefined = m.bodies[m.ctl], press = { a: false, b: false, c: false, d: false };
                inp.mx = inp.mz = 0; inp.sprint = false;
                const mine = m.phase === 'play' && me && m.ball.holder === m.ctl; if (!mine) own = 0;
                if (hold > 0) { hold--; press[key] = true; if (key === 'b') inp.mz = side; inp.mx = mine ? at * 0.6 : 0; }
                else if (mine) {
                    const dx = L - me.x * at, r = Math.hypot(dx, me.z), foes = m.bodies.filter((f: B) => f.team === 1 && f.lock <= 0) as B[], f = foes.reduce((a, b) => Math.hypot(a.x - me.x, a.z - me.z) < Math.hypot(b.x - me.x, b.z - me.z) ? a : b), near = Math.hypot(f.x - me.x, f.z - me.z), ahead = (f.x - me.x) * at > -0.5;
                    inp.mx = (at * dx) / (r || 1); inp.mz = -me.z / (r || 1); inp.sprint = true; wait--; own++;
                    if (good && near < 5 && ahead) inp.mz += me.z > f.z ? 0.6 : -0.6;
                    if (r < 13.5 && rnd() < (good ? 0.12 : 0.06)) { key = 'b'; hold = good ? 20 + Math.floor(rnd() * 16) : 6 + Math.floor(rnd() * 40); side = rnd() < 0.5 ? 1 : -1; }
                    else if (pro && own > 140 && near < 6 && wait <= 0) { wait = 14; key = 'a'; hold = 3; own = 0; }
                    else if (good && near < 2.6 && ahead && wait <= 0) { wait = 14; if (rnd() < 0.5) press.c = true; else { key = 'a'; hold = 3; } }
                    else if (!good && near < 2.2 && wait <= 0) { wait = 40; if (rnd() < 0.4) { key = 'a'; hold = 3; } }
                } else if (m.phase === 'play' && me && m.poss === 1 && m.ball.holder >= 0) {
                    const c: B = m.bodies[m.ball.holder], dd = Math.hypot(c.x - me.x, c.z - me.z), k = good ? 0.35 : 0;
                    // Se pone entre la bocha y el arco propio antes de ir al quite.
                    const gx = c.x + c.vx * k - (good ? at * 0.9 : 0), gz = c.z + c.vz * k, l = Math.hypot(gx - me.x, gz - me.z) || 1;
                    inp.mx = (gx - me.x) / l; inp.mz = (gz - me.z) / l; inp.sprint = true; wait--;
                    if (dd < 2 && rnd() < (pro ? 0.3 : good ? 0.14 : 0.07)) press.b = true; else if (good && dd > 9 && wait <= 0) { wait = 40; press.a = true; }
                } else if (m.phase === 'play' && me) { const l = Math.hypot(m.ball.x - me.x, m.ball.z - me.z) || 1; inp.mx = (m.ball.x - me.x) / l; inp.mz = (m.ball.z - me.z) / l; inp.sprint = true; }
                else if (m.set && m.meter?.kind === 'power') press.b = m.meter.v > (good ? m.meter.lo - 0.03 : 0.5) && m.meter.v < m.meter.hi + 0.05 && rnd() < 0.2;
                else if (m.set && m.choices) { if (rnd() < 0.05) press[(['a', 'b', 'c'] as const)[Math.floor(rnd() * 3)]] = true; }
                else if (m.set && m.meter?.kind === 'aim') press.b = (m.meter.v < 0.24 || m.meter.v > 0.76) && m.meter.v > 0.1 && m.meter.v < 0.9 && rnd() < 0.15;
                else if (m.set) press.b = s % 40 === 0;
                else if (m.phase !== 'play' && s % 45 === 0) { key = 'a'; hold = 3; }
                for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
                m.step(inp); tilt += m.tilt ?? 0; steps++;
            }
            const [a, b] = m.score, S = m.stats; gf += a; ga += b; if (a > b) w++; else if (a === b) d++; if (Math.abs(a - b) <= 1) close++;
            ends.push(`${a}-${b}`); poss += S[0].poss / (S[0].poss + S[1].poss); shots = [shots[0] + S[0].a, shots[1] + S[1].a]; corners = [corners[0] + S[0].b, corners[1] + S[1].b];
            if (next) { lean = next('hockey', lean, a - b); leans.push(lean); }
        }
        const N = Number(n), f = (v: number) => (v / N).toFixed(1);
        console.log(JSON.stringify({ how, difficulty, mode, N, w, d, l: N - w - d, gf, ga, close }), `goles ${f(gf)}-${f(ga)} tiros ${f(shots[0])}-${f(shots[1])} cortos ${f(corners[0])}-${f(corners[1])} bocha ${((poss * 100) / N).toFixed(0)}% corrimiento ${(tilt / steps).toFixed(2)}${leans.length ? ` cómo viene ${leans.at(-1)}` : ''} · ${ends.join(' ')}`);
    }
}
main();
