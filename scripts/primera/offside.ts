/*
 * Mide si las reglas del offside se cumplen: npx tsx scripts/primera/offside.ts <partidos> [-1 máquina contra máquina | 0 con jugador]
 * Cuenta tackles de los que estaban adelantados, cuánto tiempo tiene el que la levanta del ruck, y dónde se para la defensa en los penales.
 */
import { makeSquad, defaultTactics, type MatchTeam } from '../../src/features/primera/data/model';
import { createMatch } from '../../src/features/primera/match/run';
import { DT, emptyInput, feed } from '../../src/features/primera/match/core';
const [n = '6', who = '-1'] = process.argv.slice(2), human = Number(who) as -1 | 0, L = 50;
const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby') as MatchTeam['tactics']; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 }; };
const T: Record<string, number> = {}, inc = (k: string, v = 1) => { T[k] = (T[k] ?? 0) + v; }, picks: number[] = [], gains: number[] = [], late: number[] = [];
for (let g = 0; g < Number(n); g++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se miran campos internos del motor
    const m: any = createMatch('rugby', team(`A${g}`), team(`B${g}`), { seed: 900 + g, seconds: 360, difficulty: 'normal', human }), inp = emptyInput();
    let tied: number[] = [], line = { team: 0, x: 0, from: 0, kind: '' }, ahead: number[] = [], kick: number[] = [], pick: { t: number; x: number; z: number } | null = null, tap: { x: number; at: number; who: number[] } | null = null, max = 0, q = 11 + g, side = 1;
    const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    for (let s = 0; s < 60 * 1500 && !m.over; s++) {
        if (m.phase === 'half') m.resume();
        const press = { a: false, b: false, c: false, d: false }, at0 = m.att(0); inp.mx = inp.mz = 0; inp.sprint = false; inp.pass = false; inp.side = 0;
        if (human === 0) {
            if (s % 6 === 0 && m.choices) m.choose(m.choices.some((c: { id: string }) => c.id === 'tap') ? 'tap' : m.choices[Math.floor(rnd() * m.choices.length)].id);
            // El que juega la levanta siempre y corre para el costado.
            if (m.phase === 'base' && m.poss === 0) { if (m.pt > 0.3 && s % 10 === 0) press.c = true; side = rnd() < 0.5 ? 1 : -1; }
            else if (m.phase === 'play' && m.poss === 0) { inp.mx = at0 * 0.55; inp.mz = side * 0.85; inp.sprint = true; }
            else if (m.phase === 'play' && m.ball.holder >= 0) { const c = m.bodies[m.ball.holder], me = m.bodies[m.ctl], d = Math.hypot(c.x - me.x, c.z - me.z) || 1; inp.mx = (c.x - me.x) / d; inp.mz = (c.z - me.z) / d; inp.sprint = true; if (d < 1.9) press.b = rnd() < 0.2; }
            else if (m.phase === 'ruck') press.a = s % 30 === 0;
            else if (m.phase === 'restart' || m.phase === 'touch' || m.phase === 'place') press.b = s % 80 < 34;
        }
        for (const k of ['a', 'b', 'c', 'd'] as const) feed(inp[k], press[k]);
        const was = m.phase, base = m.base, poss = m.poss, k0 = m.kick, tk = [m.stats[0].a, m.stats[1].a], hold = m.ball.holder, note = m.noticeId, pen = m.pen, bound: number[] = m.bodies.filter((b: { anim: string }) => b.anim === 'bind').map((b: { i: number }) => b.i), pens = m.stats[0].c + m.stats[1].c;
        m.step(inp); const at = m.att(poss);
        if (m.noticeId !== note && m.notice) { const t = m.notice.text + (m.notice.sub?.includes('Offside') || m.notice.sub?.includes('diez') ? ` ${m.notice.sub.split(',')[0]}` : ''); if (/Penal|Anulada|Offside/.test(t)) inc(`aviso ${t}${/Anulada/.test(t) ? ` (${m.notice.sub})` : ''}`); }
        // Sale la pelota: quién quedó del lado equivocado de la línea.
        if (was === 'base' && m.phase === 'play' && base) { ahead = m.bodies.filter((b: { team: number; x: number; out: number }) => b.team !== poss && b.out <= 0 && (b.x - Math.min(base.x * at + base.gap, L) * at) * at < -0.6).map((b: { i: number }) => b.i); kick = []; tied = bound; line = { team: poss, x: Math.min(base.x * at + base.gap, L) * at, from: base.x, kind: base.kind }; if (m.picking) pick = { t: 0, x: base.x, z: base.z }; }
        if (m.kick && m.kick !== k0 && !m.kick.fumble) { const a = m.att(m.kick.team); kick = m.bodies.filter((b: { team: number; x: number }) => b.team === m.kick.team && (b.x - m.kick.x0) * a > 0.5).map((b: { i: number }) => b.i); ahead = []; }
        if (kick.length) { const a = m.att(m.bodies[kick[0]].team), front = Math.max(...m.squad(m.bodies[kick[0]].team).filter((b: { i: number }) => !kick.includes(b.i)).map((b: { x: number }) => b.x * a)); kick = kick.filter((i) => m.bodies[i].x * a > front); }
        // Volvió atrás de la línea, o el rival ya corrió cinco metros: está habilitado.
        if (ahead.length) { const a = m.att(line.team), c = m.ball.holder >= 0 ? m.bodies[m.ball.holder] : null; ahead = c && (c.team !== line.team || (c.x - line.from) * a > 5) ? [] : ahead.filter((i) => (m.bodies[i].x - line.x) * a < -0.2); }
        if (pick) pick.t += DT;
        for (const t of [0, 1]) if (m.stats[t].a > tk[t] && hold >= 0) {
            const c = m.bodies[hold], d = m.bodies.filter((b: { team: number; anim: string; at: number }) => b.team === t && b.anim === 'dive' && b.at < 0.05).sort((p: { x: number; z: number }, r: { x: number; z: number }) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(r.x - c.x, r.z - c.z))[0];
            inc('tackles'); if (d && ahead.includes(d.i)) inc(m.stats[0].c + m.stats[1].c > pens ? 'tackle de un adelantado en el ruck, cobrado' : `tackle de un adelantado en el ruck, sin cobrar (${tied.includes(d.i) ? 'estaba atado en la formación' : `suelto, ${line.kind}, ${d.num < 8 ? 'forward' : 'back'}`})`); if (d && kick.includes(d.i)) inc('tackle de un adelantado en la patada');
            if (pick && (human < 0 || c.team === 0)) { if (L - pick.x * m.att(c.team) > 6) { picks.push(pick.t); gains.push((c.x - pick.x) * m.att(c.team)); } }
            if (tap && d && tap.who.includes(d.i) && (d.x - tap.x) * tap.at < 10) { inc('tackle a menos de diez tras jugar rápido'); if (m.adv || m.stats[0].c + m.stats[1].c > pens) inc('… y se cobró'); }
            pick = null; tap = null;
        }
        if (m.phase !== 'play') { if (m.phase !== was) { ahead = []; kick = []; pick = null; tap = null; } }
        if (m.phase === 'penalty' && m.base) { const a = m.att(m.poss), lim = Math.min(m.pen.x * a + 10, L); if (m.pt > 0.6 && m.pen.x * a > 38) { max = Math.max(...m.bodies.filter((b: { team: number; out: number }) => b.team !== m.poss && b.out <= 0).map((b: { x: number }) => b.x * a)); late.push(max - lim); } }
        if (was === 'penalty' && m.phase === 'play' && pen) { const a = m.att(pen.team); tap = { x: pen.x, at: a, who: m.bodies.filter((b: { team: number; x: number }) => b.team !== pen.team && (b.x - pen.x) * a < Math.min(10, L - pen.x * a) - 0.5).map((b: { i: number }) => b.i) }; inc('jugados rápido'); inc('defensores a menos de diez', tap.who.length); }
    }
    inc('puntos', m.score[0] + m.score[1]);
}
const f = (l: number[]) => { const o = l.slice().sort((a, b) => a - b), at = (k: number) => (o[Math.floor(o.length * k)] ?? 0).toFixed(2); return `${o.length} · 10 % ${at(0.1)} · mitad ${at(0.5)} · 90 % ${at(0.9)}`; };
console.log(Object.entries(T).map(([k, v]) => `${k}: ${(v / Number(n)).toFixed(2)}`).join('\n')); console.log('del ruck al tackle (s):', f(picks), '\nmetros:', f(gains), '\nmás atrás de la línea en penales cerca:', f(late));
