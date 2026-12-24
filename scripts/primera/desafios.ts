/*
 * Qué tan difícil es el desafío del día, con jugadores automáticos: node scripts/primera/desafios.ts <derecho|hueco|juega> <cuántos> [dificultad] [desde qué día del año] [un solo día] [metros más atrás]
 * `derecho` saca la pelota y corre al ingoal. `hueco` corre buscando el espacio entre los que marcan. `juega` además finta y pasa.
 */
import { armar, desafioDe } from '../../src/features/primera/daily/desafio.ts';
import { DT, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

const [how = 'hueco', n = '60', level = '', from = '0', solo = '', atras = ''] = process.argv.slice(2);
const N = Number(n), dias = solo ? [solo] : Array.from({ length: N }, (_, i) => new Date(Date.UTC(2028, 0, 1 + Number(from) + Math.floor((i * 366) / N))).toISOString().slice(0, 10));
let made = 0, first = 0, ever = 0, secs = 0; const difs: number[] = [], times: number[] = [], by: Record<string, [number, number]> = {}, kinds: Record<string, number> = {};
for (const dia of dias) {
    const d = desafioDe(dia)!, { home, away, opt } = armar(d); if (atras) opt.start.x -= Number(atras);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', home, away, { ...opt, ...(level ? { difficulty: level as Difficulty } : {}) }), inp = emptyInput(), me = d.vos, at = m.att(me);
    let q = 11 + opt.seed % 9973, rucks = 0, last = '', quick = false, s0 = 0; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    for (let s = 0; s < 60 * 900 && !m.over; s++) {
        const b = m.bodies[m.ctl], press = { a: false, b: false, c: false, d: false };
        inp.mx = inp.mz = 0; inp.sprint = false; inp.side = 0; inp.pass = false;
        if (s % 6 === 0 && m.choices) m.choose((m.choices.find((c: { id: string }) => /palos|pen/.test(c.id)) ?? m.choices[0]).id);
        const mine = m.phase === 'play' && m.ball.holder >= 0 && m.bodies[m.ball.holder].team === me;
        if (mine && b) {
            inp.mx = at; inp.sprint = true;
            if (how !== 'derecho') {
                // El rumbo con más lugar adelante, de cinco.
                let best = -1e9; for (const z of [-0.9, -0.45, 0, 0.45, 0.9]) {
                    let v = -Math.abs(z) * 1.6 - (Math.abs(b.z + z * 8) > 31 ? 9 : 0);
                    for (const f of m.bodies) { if (f.team === me || f.out > 0 || f.lock > 0) continue; const dx = (f.x - b.x) * at, dz = f.z - b.z; if (dx < -1 || dx > 14) continue; const off = Math.abs(dz - z * dx); v -= Math.max(0, 4 - off) * (1 - dx / 18); }
                    if (v > best) { best = v; inp.mz = z; }
                }
            }
            const foe = m.pressure(me, b.x, b.z);
            if (how === 'juega' && foe < 2.4 && rnd() < 0.09) { if (rnd() < 0.5) press.c = true; else { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; } }
            if (b.x * at > 50) press.a = s % 8 < 2;
        } else if (m.phase === 'play' && m.ball.holder >= 0 && b) {
            const c = m.bodies[m.ball.holder], k = Math.hypot(c.x - b.x, c.z - b.z); inp.mx = (c.x + c.vx * 0.3 - b.x) / (k || 1); inp.mz = (c.z + c.vz * 0.3 - b.z) / (k || 1); inp.sprint = true; if (k < 1.9) press.b = rnd() < 0.2;
        } else if (m.phase === 'base' && m.poss === me) { if (m.pt > 0.3 && s % 10 === 0) { if (how === 'juega' && rnd() < 0.5) { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; } else press.c = true; } }
        else if (m.phase === 'ruck' || m.phase === 'maul') press.a = s % 30 === 0;
        else if (m.phase === 'scrum') press.a = !!m.meter && m.meter.v > 0.66 && m.meter.v < 0.9 && Math.floor(m.pt) % 3 > 0;
        else if (m.phase === 'line' && m.meter) press.a = m.meter.v > m.meter.lo + 0.04 && m.meter.v < m.meter.hi;
        else if (m.phase === 'place' && m.placeKick?.team === me && m.meter) { const mid = (m.meter.lo + (m.meter.hi ?? 1)) / 2; if (Math.abs(m.meter.v - mid) < 0.02 + rnd() * 0.04) press.b = true; }
        else if (m.phase === 'restart' || m.phase === 'touch') press.b = s % 80 < 34;
        for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
        m.step(inp); s0 += DT; if (m.first >= 0 && !quick && m.live - m.first < 0.05 && rucks <= 1) quick = true;
        if (m.phase !== last) { if (m.phase === 'ruck') rucks++; last = m.phase; }
        if (solo && s % 30 === 0) console.log((s * DT).toFixed(1), m.phase, m.poss === me ? 'mía' : 'de ellos', `x ${(m.ball.x * at).toFixed(0)} z ${m.ball.z.toFixed(0)}`, `marca ${mine ? m.pressure(me, b.x, b.z).toFixed(1) : '-'}`, m.score.join('-'), m.notice?.text ?? '');
    }
    const k = opt.start.from, x = (by[k] ??= [0, 0]); x[1]++;
    if (m.first >= 0) { ever++; times.push(m.first); if (quick) first++; }
    if (m.made) { made++; x[0]++; difs.push(m.score[me] - m.score[me ? 0 : 1]); }
    for (const v of m.scores) { const t = `${v.team === me ? '' : 'rival '}${v.kind}`; kinds[t] = (kinds[t] ?? 0) + 1; }
    secs += s0;
}
times.sort((a, b) => a - b); difs.sort((a, b) => a - b); const p = (v: number) => `${Math.round((100 * v) / dias.length)} %`;
console.log(`${how} ${level || 'como está'}${atras ? ` ${atras} m más atrás` : ''}: gana ${p(made)} · se puso arriba ${p(ever)} · en la primera jugada ${p(first)} · arriba a los ${times[times.length >> 1]?.toFixed(0)} s · diferencia del medio ${difs[difs.length >> 1]} · dura ${(secs / dias.length).toFixed(0)} s · ${Object.entries(by).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(' ')} · ${JSON.stringify(kinds)}`);
