/*
 * Banco de pruebas de la dificultad del quince, con equipos del juego y varias formas de atacar.
 *   npx tsx scripts/primera/banco.ts [partidos] [local:visitante,...] [dificultades] [formas] [hilos]
 *   npx tsx scripts/primera/banco.ts 40 nat-arg:nat-rsa,nat-rsa:nat-arg normal,dificil gambeta,experto
 * La persona maneja el primero del cruce. Formas: juega, gambeta, choca, corre, pases, rastron, globo, pick, experto.
 * Se juega como en la pantalla: con la dificultad acomodándose al partido (`adapt: 0`) y 6 minutos.
 */
import { spawn } from 'node:child_process';
import { CLUBS, faceOff, toMatchTeam } from '../../src/features/primera/data/model.ts';
import { emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core.ts';
import { createMatch } from '../../src/features/primera/match/run.ts';

type Forma = 'maul' | 'drop' | 'juega' | 'gambeta' | 'choca' | 'corre' | 'pases' | 'rastron' | 'globo' | 'pick' | 'experto';
interface Cuenta { g: number; e: number; pf: number; pc: number; tf: number; tc: number; tacklesRival: number; quiebres: number; perdidas: number; posesion: number; salidas: number; salidasMias: number; n: number; fines: Record<string, number> }
const nueva = (): Cuenta => ({ g: 0, e: 0, pf: 0, pc: 0, tf: 0, tc: 0, tacklesRival: 0, quiebres: 0, perdidas: 0, posesion: 0, salidas: 0, salidasMias: 0, n: 0, fines: {} });

function partido(mio: string, rival: string, difficulty: Difficulty, forma: Forma, g: number, c: Cuenta) {
    const eq = (id: string) => { const q = CLUBS.rugby.find((x) => x.id === id); if (!q) throw new Error(`no existe ${id}`); return toMatchTeam('rugby', q); };
    const f = faceOff('rugby', eq(mio), eq(rival));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', f.home, f.away, { seed: 900 + g * 13, seconds: 360, difficulty, human: 0, adapt: 0 }), inp = emptyInput();
    let q = 7 + g; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    const experto = forma === 'experto';
    let patea = 0, patada = 0, salida = 0;
    // Con FIN=1 se anota cómo termina cada posesión: el último cartel antes de que cambie de manos.
    const fin = process.env.FIN ? m.say.bind(m) : null; let cartel = '', tenia = -1;
    if (fin) m.say = (t: string, sub: string, ...r: unknown[]) => { cartel = t + (/Scrum|Penal|Line|robada/.test(t) ? ' · ' + sub : ''); fin(t, sub, ...r); };
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        if (s % 6 === 0 && m.choices) m.choose(m.choices[experto ? 0 : Math.floor(rnd() * m.choices.length)].id);
        const at = m.att(0), me = m.bodies[m.ctl], press = { a: false, b: false, c: false, d: false, e: false };
        inp.mx = inp.mz = 0; inp.sprint = false; inp.side = 0; inp.pass = false;
        const pasar = (lado = rnd() < 0.5 ? 1 : -1) => { inp.side = lado; inp.pass = true; };
        if (m.phase === 'play' && m.ball.holder >= 0 && m.bodies[m.ball.holder].team === 0 && me) {
            inp.mx = at; inp.sprint = true;
            const cerca = m.bodies.filter((b: { team: number; lock: number; out: number; x: number }) => b.team === 1 && b.lock <= 0 && b.out <= 0 && (b.x - me.x) * at > -1).map((b: { x: number; z: number }) => ({ b, d: Math.hypot(b.x - me.x, b.z - me.z) })).sort((a: { d: number }, b: { d: number }) => a.d - b.d);
            const foe = cerca[0]?.b, d = cerca[0]?.d ?? 99, lejos = foe && me.z > foe.z ? 1 : -1;
            const finta = () => { if (d < 2.3 && s % 4 < 2) press.c = true; };
            if (forma === 'maul') { if (m.action?.id === 'maul') press.a = s % 4 < 2; else if (d < 2.3 && s % 4 < 2) press.e = true; }
            else if (forma === 'drop') { if (patea > 0) { patea--; press.d = patea > 0; } else if (m.canDrop(me) && patada <= 0) { patea = 38; patada = 90; } else { if (d < 6) inp.mz = 0.45 * lejos; finta(); } }
            else if (patea > 0) { patea--; press.b = patea > 0; }
            else if (forma === 'juega') { if (d < 6) inp.mz = 0.7 * lejos; if (d < 2.4 && rnd() < 0.09) { if (rnd() < 0.55) press.c = true; else pasar(); } }
            else if (forma === 'gambeta') { if (d < 6) inp.mz = 0.45 * lejos; finta(); }
            else if (forma === 'choca') { if (d < 2.3 && s % 4 < 2) press.e = true; }
            else if (forma === 'pases') { if (d < 7 && s % 14 === 0) pasar(me.z > 0 ? -1 : 1); else if (d < 3) inp.mz = 0.7 * lejos; finta(); }
            else if (forma === 'rastron') { if (d > 3 && d < 9 && me.x * at > 0 && patada <= 0) { patea = 4; patada = 240; } else { if (d < 6) inp.mz = 0.45 * lejos; finta(); } }
            else if (forma === 'globo') { if (d > 4 && d < 11 && patada <= 0 && me.x * at < 30) { patea = 34; patada = 300; } else { if (d < 6) inp.mz = 0.45 * lejos; finta(); } }
            else if (forma === 'pick') { if (d < 2.3 && s % 4 < 2) press.e = true; if (d < 2 && s % 5 === 0) pasar(); }
            else if (forma === 'experto') {
                // Lo que hace uno bueno: finta a tiempo, descarga antes del golpe, abre cuando son dos y corre al hueco.
                const dos = cerca.length > 1 && cerca[1].d < 4;
                if (d < 6) inp.mz = 0.6 * lejos;
                if (dos && d < 5 && s % 12 === 0) pasar(me.z > 0 ? -1 : 1);
                else if (d < 1.6 && s % 8 === 0 && rnd() < 0.5) pasar(lejos);
                else finta();
            }
            patada--;
            if (me.x * at > 50) press.a = s % 8 < 2;
        } else if (m.phase === 'play' && m.ball.holder < 0 && me) {
            // La suelta: va a donde cae.
            const k = m.kick, x = k && !k.bounced ? k.lx : m.ball.x, z = k && !k.bounced ? k.lz : m.ball.z, d = Math.hypot(x - me.x, z - me.z) || 1;
            inp.mx = (x - me.x) / d; inp.mz = (z - me.z) / d; inp.sprint = true;
        } else if (m.phase === 'play' && m.ball.holder >= 0 && me) {
            const h = m.bodies[m.ball.holder], d = Math.hypot(h.x - me.x, h.z - me.z) || 1;
            inp.mx = (h.x + h.vx * 0.3 - me.x) / d; inp.mz = (h.z + h.vz * 0.3 - me.z) / d; inp.sprint = true;
            if (d < 1.9) press.b = rnd() < (experto ? 0.3 : 0.2);
        } else if (m.phase === 'base' && m.poss === 0) {
            if (m.pt > 0.3 && s % 10 === 0) {
                if (forma === 'pick' || forma === 'choca' || forma === 'maul') press.c = true;
                else if (forma === 'corre' || rnd() < 0.75) pasar(); else press.c = true;
            }
        } else if (m.phase === 'ruck' || m.phase === 'maul') { press.a = s % 30 === 0; if (experto && m.phase === 'ruck' && m.poss === 1 && m.meter?.alert) press.b = s % 4 === 0; }
        else if (m.phase === 'scrum') press.a = !!m.meter && m.meter.v > 0.66 && m.meter.v < 0.9 && (experto || Math.floor(m.pt) % 3 > 0);
        else if (m.phase === 'line' && m.meter) press.a = m.meter.v > (m.meter.lo ?? 0) + 0.04 && m.meter.v < (m.meter.hi ?? 1);
        else if (m.phase === 'place' && m.placeKick?.team === 0 && m.meter) { const p = m.placeKick; press.b = p.stage === 0 ? p.t > 0.3 : p.pw === undefined ? m.meter.v > p.need + 0.03 : Math.abs(m.meter.v) < (experto ? 0.02 : 0.05); }
        else if (m.phase === 'restart') { if (m.restartInfo?.team === 0) { inp.mz = experto ? (g % 2 ? 1 : -1) : 0; press.b = s % 80 < (experto ? 6 : 34); } }
        else if (m.phase === 'touch') press.b = s % 80 < 34;
        for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
        feed((inp.e ??= { down: false, hit: false, up: false, held: 0 }), press.e);
        const fase = m.phase, pateaba = m.restartInfo?.team;
        m.step(inp);
        if (fin && m.phase === 'ruck' && fase !== 'ruck') c.fines[(m.poss ? 'CPU  ' : 'VOS  ') + 'rucks'] = (c.fines[(m.poss ? 'CPU  ' : 'VOS  ') + 'rucks'] ?? 0) + 1;
        if (fin) { const h = m.ball.holder; if (h >= 0) { const t = m.bodies[h].team; if (tenia >= 0 && t !== tenia) { const k = (tenia ? 'CPU  ' : 'VOS  ') + (cartel || 'sin cartel (ruck/pesca/intercepción/patada)').replace(/(pescó) .*$/, '$1'); c.fines[k] = (c.fines[k] ?? 0) + 1; } if (t !== tenia) cartel = ''; tenia = t; } }
        if (fase === 'restart' && m.phase === 'play' && pateaba === 0) salida = 1;
        if (salida && m.phase === 'play' && m.ball.holder >= 0) { c.salidas++; c.salidasMias += Number(m.bodies[m.ball.holder].team === 0); salida = 0; }
        else if (salida && m.phase !== 'play') salida = 0;
    }
    c.n++; c.pf += m.score[0]; c.pc += m.score[1]; c.g += Number(m.score[0] > m.score[1]); c.e += Number(m.score[0] === m.score[1]);
    c.tf += m.scores.filter((k: { kind: string; team: number }) => k.kind.startsWith('Try') && k.team === 0).length;
    c.tc += m.scores.filter((k: { kind: string; team: number }) => k.kind.startsWith('Try') && k.team === 1).length;
    c.tacklesRival += m.stats[1].a; c.quiebres += m.stats[0].b; c.perdidas += m.stats[0].d;
    c.posesion += (100 * m.stats[0].poss) / (m.stats[0].poss + m.stats[1].poss || 1);
}

const [n = '20', cruces = 'nat-arg:nat-rsa', niveles = 'normal', formas = 'gambeta,experto', hilos = '18', parte] = process.argv.slice(2);
const celdas = cruces.split(',').flatMap((x) => niveles.split(',').flatMap((d) => formas.split(',').map((f) => ({ x, d: d as Difficulty, f: f as Forma }))));

async function main() {
    if (parte !== undefined) {
        // Una parte del trabajo: cada hilo toma uno de cada `total` partidos.
        const [i, total] = parte.split('/').map(Number), out: Record<string, Cuenta> = {};
        let j = 0;
        for (const { x, d, f } of celdas) for (let g = 0; g < Number(n); g++) {
            if (j++ % total !== i) continue;
            const [a, b] = x.split(':'); partido(a, b, d, f, g, (out[`${x} ${d} ${f}`] ??= nueva()));
        }
        process.stdout.write(JSON.stringify(out));
        return;
    }
    const total = Math.min(Number(hilos), celdas.length * Number(n)), suma: Record<string, Cuenta> = {};
    await Promise.all(Array.from({ length: total }, (_, i) => new Promise<void>((ok, mal) => {
        const h = spawn(process.execPath, [...process.execArgv, process.argv[1], n, cruces, niveles, formas, hilos, `${i}/${total}`], { stdio: ['ignore', 'pipe', 'inherit'] });
        let txt = ''; h.stdout.on('data', (t) => { txt += t; });
        h.on('close', (code) => {
            if (code) return mal(new Error(`una parte falló (${code})`));
            for (const [k, v] of Object.entries(JSON.parse(txt) as Record<string, Cuenta>)) { const s = (suma[k] ??= nueva()); for (const p of Object.keys(v) as (keyof Cuenta)[]) if (p !== 'fines') s[p] += v[p]; for (const [f, q] of Object.entries(v.fines)) s.fines[f] = (s.fines[f] ?? 0) + q; }
            ok();
        });
    })));
    const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
    console.log('cruce | dificultad | forma | gana% | empata% | puntos | tries | tackles que le completan% | pérdidas | posesión% | salidas que recupera%');
    for (const { x, d, f } of celdas) {
        const c = suma[`${x} ${d} ${f}`]; if (!c) continue;
        console.log([x, d, f, pct(c.g, c.n), pct(c.e, c.n), `${(c.pf / c.n).toFixed(1)}-${(c.pc / c.n).toFixed(1)}`, `${(c.tf / c.n).toFixed(1)}-${(c.tc / c.n).toFixed(1)}`, pct(c.tacklesRival, c.tacklesRival + c.quiebres), (c.perdidas / c.n).toFixed(1), Math.round(c.posesion / c.n), c.salidas ? pct(c.salidasMias, c.salidas) : '-'].join(' | '));
        for (const [f2, q] of Object.entries(c.fines).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log('      ' + (q / c.n).toFixed(1) + '  ' + f2);
    }
}
main();
