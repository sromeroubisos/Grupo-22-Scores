/*
 * Un jugador automático contra la máquina, para medir qué tan difícil es: npx tsx scripts/primera/jugador.ts <corre|juega|pesca> <n> [15|7] [dificultades] [cómo viene, de -1 a 1: la dificultad se adapta] [desde qué partido]
 * `corre` va derecho al ingoal y nada más. `juega` finta con la marca encima, pasa cuando lo encierran y tacklea con el botón. `pesca` es lo mismo, pescando en el verde en todos los rucks del rival.
 */
import { makeSquad, defaultTactics, type MatchTeam } from '../../src/features/primera/data/model';
import { createMatch } from '../../src/features/primera/match/run';
import { DT, emptyInput, feed, type Difficulty } from '../../src/features/primera/match/core';

const [how = 'corre', n = '4', size = '15', levels = 'facil,normal,dificil,leyenda', adapts, from = '0'] = process.argv.slice(2);
const play = how !== 'corre', gambeta = how === 'gambeta', choca = how === 'choca';
const LV = (process.env.LV ?? '65,65').split(',').map(Number);
const team = (id: string): MatchTeam => {
    const tactics = { ...defaultTactics('rugby'), ...(size === '7' ? { formation: 'seven' } : {}) } as MatchTeam['tactics'];
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, LV[id[0] === 'A' ? 0 : 1], 'm', tactics.formation), tactics, stadium: 1 };
};
for (const difficulty of levels.split(',') as Difficulty[]) {
    const T: Record<string, number> = {}, inc = (k: string, v = 1) => { T[k] = (T[k] ?? 0) + v; }, jumps: string[] = [];
    let wins = 0, blank = 0, once = 0; const ends: string[] = [];
    for (let g = Number(from); g < Number(from) + Number(n); g++) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
        const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 500 + g, seconds: 360, difficulty, human: 0, ...(adapts ? { adapt: Number(adapts) } : {}) }), inp = emptyInput();
        let last = '', q = 7 + g; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
        let hold = 0, press = { a: false, b: false, c: false, d: false }, bx = 0, bz = 0, by = 0;
        for (let s = 0; s < 60 * 1500 && !m.over; s++) {
            if (m.phase === 'half') m.resume();
            const at = m.att(0), me = m.bodies[m.ctl]; press = { a: false, b: false, c: false, d: false };
            inp.mx = inp.mz = 0; inp.sprint = false; inp.side = 0; inp.pass = false; let finta = '';
            if (s % 6 === 0 && m.choices) m.choose(m.choices[Math.floor(rnd() * m.choices.length)].id);
            if (m.phase === 'play' && m.ball.holder >= 0 && m.bodies[m.ball.holder].team === 0 && me) {
                inp.mx = at; inp.sprint = true;
                const foe = m.nearest(1, me.x + at, me.z, (b: { lock: number }) => b.lock <= 0), d = foe ? Math.hypot(foe.x - me.x, foe.z - me.z) : 99;
                if (gambeta || choca) {
                    // Lo que hace una persona que ya le agarró la mano: la finta (o el hombro) justo cuando lo tiene encima, cada vez que puede.
                    if (d < 6) inp.mz = me.z > foe.z ? 0.45 : -0.45;
                    if (d < 2.3 && s % 4 < 2) { if (choca) finta = 'choca'; else finta = 'finta'; }
                } else if (play) {
                    if (d < 6) inp.mz = me.z > foe.z ? 0.7 : -0.7;
                    if (d < 2.4 && rnd() < 0.09) { if (rnd() < 0.55) press.c = true; else { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; } }
                }
                if (me.x * at > 50) press.a = s % 8 < 2;
            } else if (m.phase === 'play' && m.poss === 1 && m.ball.holder >= 0 && me) {
                const c = m.bodies[m.ball.holder], d = Math.hypot(c.x - me.x, c.z - me.z);
                if (play) { inp.mx = (c.x + c.vx * 0.3 - me.x) / (d || 1); inp.mz = (c.z + c.vz * 0.3 - me.z) / (d || 1); inp.sprint = true; }
                if (d < 1.9) press.b = rnd() < 0.2;
            } else if (m.phase === 'base' && m.poss === 0) { if (m.pt > 0.3 && s % 10 === 0) { if (rnd() < 0.75) { inp.side = rnd() < 0.5 ? 1 : -1; inp.pass = true; } else press.c = true; } }
            else if (m.phase === 'ruck' || m.phase === 'maul') { press.a = s % 30 === 0; if (how === 'pesca' && m.phase === 'ruck' && m.poss === 1 && m.meter?.alert) press.b = s % 4 === 0; }
            else if (m.phase === 'scrum') press.a = !!m.meter && m.meter.v > 0.66 && m.meter.v < 0.9 && (Math.floor(m.pt) % 3 > 0); // un compás de cada tres se le pasa
            else if (m.phase === 'line' && m.meter) press.a = play && m.meter.v > m.meter.lo + 0.04 && m.meter.v < m.meter.hi;
            // A los palos: apunta al medio de lo verde con el error de una mano (unos cinco centésimos).
            else if (m.phase === 'place' && m.placeKick?.team === 0 && m.meter) { const mid = (m.meter.lo + (m.meter.hi ?? 1)) / 2; if (!hold && Math.abs(m.meter.v - mid) < 0.02) hold = 1 + Math.floor(rnd() * 7); else if (hold && --hold === 0) press.b = true; }
            else if (m.phase === 'restart' || m.phase === 'touch') press.b = s % 80 < 34;
            if (finta === 'finta') press.c = true;
            for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
            feed((inp.e ??= { down: false, hit: false, up: false, held: 0 }), finta === 'choca');
            const was = m.phase, notice = m.noticeId, holder = m.ball.holder; bx = m.ball.x; by = m.ball.y; bz = m.ball.z;
            const pos = m.bodies.map((b: { x: number; z: number }) => [b.x, b.z]);
            m.step(inp);
            if (['play', 'ruck', 'base'].includes(was) && ['play', 'ruck', 'base', 'maul'].includes(m.phase)) {
                const j = Math.hypot(m.ball.x - bx, m.ball.y - by, m.ball.z - bz); if (j > 1.3) { inc('saltos de pelota'); if (jumps.length < 6) jumps.push(`pelota ${j.toFixed(1)} m ${was}→${m.phase} ${holder}→${m.ball.holder}`); }
                m.bodies.forEach((b: { x: number; z: number; out: number }, i: number) => { const k = Math.hypot(b.x - pos[i][0], b.z - pos[i][1]); if (k > 1 && b.out <= 0) { inc('saltos de jugador'); if (jumps.length < 12) jumps.push(`jugador ${k.toFixed(1)} m ${was}→${m.phase}`); } });
            }
            if (m.noticeId !== notice && m.notice) inc(`aviso ${m.notice.text}`);
            if (m.phase !== last) { if (['ruck', 'scrum', 'line', 'maul'].includes(m.phase)) inc(m.phase); last = m.phase; }
            inc('s', DT); if (m.phase === 'play' && m.pt > 0 && m.poss === 0) inc('s atacando', DT);
        }
        inc('puntos a favor', m.score[0]); inc('puntos en contra', m.score[1]); ends.push(m.score.join('-')); if (m.score[0] > m.score[1]) wins++;
        inc('mis tackles', m.stats[0].a); inc('tackles rival', m.stats[1].a); inc('mis quiebres', m.stats[0].b); inc('quiebres rival', m.stats[1].b);
        inc('mis tries', m.scores.filter((k: { kind: string; team: number }) => k.kind === 'Try' && !k.team).length); inc('mis conversiones', m.scores.filter((k: { kind: string; team: number }) => k.kind === 'Conversión' && !k.team).length);
        inc('sus tries', m.scores.filter((k: { kind: string; team: number }) => k.kind === 'Try' && k.team).length);
        // Un resultado creíble: casi nadie se queda en cero ni marca una sola vez.
        for (const t of [0, 1]) { if (!m.score[t]) blank++; if (m.scores.filter((k: { kind: string; team: number }) => k.team === t && k.kind !== 'Conversión').length < 2) once++; }
        inc('mis choques', m.stats[1].a + m.stats[0].b); inc('mis perdidas', m.stats[0].d); inc('mis metros', Object.entries(m.planilla as Record<string, { metros: number }>).filter(([id]) => id.startsWith('A')).reduce((v, [, h]) => v + h.metros, 0));
        inc('posesión', (100 * m.stats[0].poss) / (m.stats[0].poss + m.stats[1].poss));
    }
    const N = Number(n), f = (v: number) => (v / N).toFixed(1), S = Object.entries(T);
    console.log(`== ${how} · ${size} · ${difficulty}: ganó ${wins} de ${n} · en cero ${Math.round((50 * blank) / N)} % · marca una vez o ninguna ${Math.round((50 * once) / N)} % · ${ends.join(' ')}`);
    console.log(S.filter(([k]) => !k.startsWith('aviso')).map(([k, v]) => `${k} ${f(v)}`).join(' | '));
    const q = (k: string) => T[k] || 0;
    console.log('>> ataque: tackle rival ' + (100 * q('tackles rival') / q('mis choques')).toFixed(1) + ' % · choques por quiebre ' + (q('mis choques') / (q('mis quiebres') || 1)).toFixed(1) + ' · perdidas cada 100 choques ' + (100 * q('mis perdidas') / q('mis choques')).toFixed(1) + ' · metros por choque ' + (q('mis metros') / q('mis choques')).toFixed(1) + ' · puntos ' + f(q('puntos a favor')) + '-' + f(q('puntos en contra')) + ' · tries ' + f(q('mis tries')) + '-' + f(q('sus tries')));
    console.log('avisos:', S.filter(([k]) => k.startsWith('aviso')).sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, v]) => `${k.slice(6)} ${f(v)}`).join(' · '));
    if (jumps.length) console.log('  ' + jumps.join('\n  '));
}
