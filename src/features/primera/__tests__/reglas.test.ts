import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, feed, type Body, type Side } from '../match/core.ts';
import { HockeyMatch, L, RULES } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { runMatch } from '../match/run.ts';

const team = (sport: Sport, id: string): MatchTeam => {
    const tactics = defaultTactics(sport);
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, 68, sport === 'hockey' ? 'f' : 'm', tactics.formation), tactics, stadium: 1 };
};
const hockey = (seed: number, human: Side | -1 = -1) => new HockeyMatch(team('hockey', `A${seed % 20}`), team('hockey', `B${seed % 20}`), { seed, seconds: 240, difficulty: 'normal', human });
const rugby = (seed: number, human: Side | -1 = 0) => new RugbyMatch(team('rugby', 'A'), team('rugby', 'B'), { seed, seconds: 360, difficulty: 'normal', human });
/** Lo que el motor no expone y hace falta para armar la jugada. */
type H = { toggleKeeper(t: Side): void; setPiece(k: 'pc' | 'stroke', t: Side): void; kickOff(t: Side): void };
type R = { enterPlay(): void; launch(k: string, t: Side, x: number, z: number, T: number): void };

test('un sancionado no se puede cambiar', () => {
    for (const m of [hockey(1, 0), rugby(1)]) {
        const b = m.bodies.find((q) => q.team === 0 && q.slot === 4)!, S = m.bodies.length / 2; b.out = 120;
        assert.ok(m.serving(0, 4)); for (let k = S; k < S + 5; k++) assert.equal(m.substitute(0, 4, k), false);
        assert.equal(m.subs[0], 0); b.out = 0; assert.ok([0, 1, 2, 3, 4].some((k) => m.substitute(0, 4, S + k)));
    }
});
test('hockey: si vuelve la arquera, la sanción la cumple otra y el arco no queda vacío', () => {
    const m = hockey(2, 0), h = m as unknown as H, k = m.bodies.find((q) => q.team === 0 && q.slot === 0)!;
    h.toggleKeeper(0); k.out = 200; h.toggleKeeper(0);
    assert.equal(k.pos, 'AR'); assert.equal(k.out, 0); assert.equal(m.bodies.filter((q) => q.team === 0 && q.out > 0).length, 1);
});
test('hockey: el penal atajado termina la jugada', () => {
    let saved = 0;
    for (let i = 0; i < 120; i++) {
        const m = hockey(i), inp = emptyInput(); (m as unknown as H).setPiece('stroke', 0); let seen = false;
        for (let k = 0; k < 480; k++) { const goals = m.score[0]; m.step(inp); if (!seen && m.notice?.text === 'Ataja') { seen = true; saved++; } if (seen) assert.equal(m.score[0], goals, 'gol de rebote'); if (seen && m.phase === 'fh') break; }
    }
    assert.ok(saved > 10, `${saved} atajados`);
});
test('hockey: con la chicharra no valen goles, salvo el córner corto o el penal que ya estaba', () => {
    let goals = 0;
    for (let i = 0; i < 25; i++) {
        const m = hockey(i), inp = emptyInput(); let last = 0;
        for (let k = 0; k < 1e6 && !m.over; k++) {
            if (m.phase === 'half') m.resume();
            const end = 900 * m.period; m.step(inp); const now = m.score[0] + m.score[1];
            if (now > last) { goals++; assert.ok(m.clock <= end + 0.5, `gol en ${m.clock}`); } last = now;
        }
    }
    assert.ok(goals > 20);
});
test('hockey: la que abre el partido saca los dos primeros cuartos y la otra, los dos últimos (regla 6.3)', () => {
    const m = hockey(3), h = m as unknown as H, l: Side[] = [], first = (m as unknown as { firstPush: Side }).firstPush, was = h.kickOff.bind(m);
    h.kickOff = (t) => { if (m.phase === 'break' || m.phase === 'half') l.push(t); was(t); };
    const inp = emptyInput(); for (let k = 0; k < 1e6 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(inp); }
    const o = first === 0 ? 1 : 0; assert.deepEqual(l, [first, o, o]);
});
test('rugby: la que sale por el costado del ingoal no es un line', () => {
    const kick = (kind: string, from: number, x: number, z: number, T: number) => {
        const m = rugby(3), r = m as unknown as R, at = m.att(0); r.enterPlay();
        m.bodies.forEach((b: Body, k) => { b.x = -45 * at; b.z = (k % 15) * 3 - 21; b.vx = b.vz = 0; });
        Object.assign(m.ball, { x: from * at, y: 0.4, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 }); r.launch(kind, 0, x * at, z, T);
        const inp = emptyInput(); for (let k = 0; k < 900 && !['line', 'scrum', 'restart'].includes(m.phase); k++) m.step(inp);
        return m.phase;
    };
    assert.notEqual(kick('punt', 20, 53, 37, 2), 'line'); assert.equal(kick('restart', 0, 56, 0, 3), 'scrum');
});

/* ---------- reglamento FIH 2027 (rige desde el 1 de noviembre de 2026) y reglamento de torneos 2026 ---------- */
type Air = { team: Side; to: number; x: number; z: number; t: number; T: number; bold: number; judged: boolean };
type K = H & {
    nextStroke(): void; endQuarter(): void; startDuel(t: Side): void; clearBall(x: number, z: number): void; freeHit(t: Side, x: number, z: number, why: string, wait?: number): void;
    foul(b: Body, why: string, hard: boolean, stroke?: boolean): void; give(b: Body): void; passTo(c: Body, q: Body, p: number): void; lob(c: Body, o: { q: Body; x: number; z: number; T: number }): void;
    fh: { team: Side; x: number; z: number; why: string } | null; air: Air | null; rng: { chance(p: number): boolean };
};
const inside = (m: HockeyMatch) => m as unknown as K;
/** Todas lejos de la jugada, y la bocha en manos de `c` si se la pasa. */
function clean(m: HockeyMatch, c?: Body) {
    m.phase = 'play'; m.bodies.forEach((b) => { if (b.pos !== 'AR') { b.x = -m.att(b.team) * 34; b.z = (b.slot - 5) * 4; b.vx = b.vz = 0; } });
    if (c) { inside(m).give(c); m.ctl = c.i; }
}
test('hockey: en la definición patean siempre las mismas cinco, la otra abre la segunda serie y una suspendida puede patear', () => {
    const m = hockey(4), h = inside(m), l: { t: Side; who: number }[] = [], best = m.bodies.filter((b) => b.team === 0 && b.pos !== 'AR').sort((a, b) => b.pie + b.man - a.pie - a.man || a.i - b.i);
    best[0].out = 100; best[1].out = 1e9; // una verde sin terminar y una roja
    m.opt.knockout = true; m.period = 4; h.endQuarter(); assert.ok(m.shootout);
    for (let k = 0; k < 22; k++) { h.nextStroke(); l.push({ t: m.duel!.team, who: m.duel!.taker }); }
    for (const t of [0, 1]) assert.equal(new Set(l.filter((q) => q.t === t).map((q) => q.who)).size, 5);
    for (let k = 1; k < 10; k++) assert.notEqual(l[k].t, l[k - 1].t);
    assert.notEqual(l[10].t, l[0].t); assert.equal(l[20].t, l[0].t);
    assert.ok(l.some((q) => q.who === best[0].i)); assert.ok(!l.some((q) => q.who === best[1].i));
});
test('hockey: en la definición, la falta de la arquera sin intención repite el intento; voltearla ya pasada es penal', () => {
    const run = (why: string) => {
        const m = hockey(5), h = inside(m), inp = emptyInput(); m.opt.knockout = true; m.period = 4; h.endQuarter(); h.nextStroke();
        const was = { ...m.duel! }, taken = [...m.shootout!.taken]; h.foul(m.bodies.find((b) => b.team !== was.team && b.pos === 'AR')!, why, true);
        for (let k = 0; k < 150 && !(m.duel && m.phase === 'play') && !m.set; k++) m.step(inp);
        return { again: m.duel?.team === was.team && m.duel.taker === was.taker && m.shootout!.taken.join() === taken.join(), stroke: m.set?.kind === 'stroke' };
    };
    assert.deepEqual(run('Golpe al palo'), { again: true, stroke: false }); assert.deepEqual(run('Quite desde atrás'), { again: false, stroke: true });
});
test('hockey: en la bocha alta, la que llegó sola la juega, y después del primer toque se puede ir a buscar (regla 9.10)', () => {
    // Una defensora esperándola donde cae y la atacante a catorce metros: es de ella.
    let clear = 0;
    for (let i = 0; i < 20; i++) {
        const m = hockey(i, 1), h = inside(m), at = m.att(0), inp = emptyInput(), c = m.bodies[9], q = m.bodies[8], u = m.bodies[m.bodies.length / 2 + 7]; clean(m, c);
        c.x = -at * 20; c.z = 0; q.x = -at * 9; q.z = 0; u.x = at * 5; u.z = 0; h.lob(c, { q, x: at * 5, z: 0, T: 1.4 }); if (!h.air) continue; h.air.bold = -1; u.x = h.air.x; u.z = h.air.z;
        for (let k = 0; k < 130 && h.air; k++) { m.ctl = u.i; q.x = -at * 9; m.step(inp); }
        assert.notEqual(m.notice?.text, 'Cinco metros'); if (m.ball.holder === u.i) clear++;
    }
    assert.ok(clear > 6, `${clear} controladas`);
    // La que recibe la toca y no la domina: ya no hay cinco metros que respetar.
    const m = hockey(3, 1), h = inside(m), at = m.att(0), c = m.bodies[9], q = m.bodies[8]; clean(m, c); c.x = -at * 20; c.z = 0; q.x = at * 5; q.z = 0;
    h.lob(c, { q, x: at * 5, z: 0, T: 1.4 }); assert.ok(h.air); Object.assign(m.ball, { x: q.x, z: q.z, y: 0.3, vx: at * 2, vz: 0, vy: 0 }); h.air.t = 1; h.rng.chance = (p) => p === 0.55; m.step(emptyInput());
    assert.equal(m.ball.holder, -1); assert.equal(m.last.who, q.i); assert.equal(h.air, null);
});
test('hockey: el tiro que pega arriba de la rodilla a menos de cinco metros es peligro; abajo, córner corto (regla 13.3 m)', () => {
    const hit = (y: number, far: number) => {
        const m = hockey(6), h = inside(m), at = m.att(0), c = m.bodies[9], d = m.bodies[m.bodies.length / 2 + 4]; clean(m); c.x = at * (L - 13); c.z = 0; d.x = c.x + at * far; d.z = 0;
        h.clearBall(d.x - at * 0.5, 0); Object.assign(m.ball, { y, vx: at * 15 }); m.last = { team: 0, who: c.i, inD: true }; m.shot = { team: 0, who: c.i, t: 0, tried: [], bonus: 0 }; h.rng.chance = () => true; m.step(emptyInput());
        const why = m.notice?.text; for (let k = 0; k < 120 && m.phase === 'dead'; k++) m.step(emptyInput()); return [why, m.set?.kind ?? `sale ${h.fh?.team}`];
    };
    assert.deepEqual(hit(0.8, 3), ['Bocha peligrosa', 'sale 1']); assert.deepEqual(hit(0.2, 3), ['Pie en el área', 'pc']); assert.deepEqual(hit(0.8, 7), ['Pie en el área', 'pc']);
});
test('hockey: sacarla por el fondo propio a propósito es córner corto; si se desvía, córner largo (regla 7.4)', () => {
    const run = (aimed: boolean) => {
        const m = hockey(7, 0), h = inside(m), at = m.att(0), inp = emptyInput(), c = m.bodies[4]; clean(m, c); for (const b of m.bodies) if (b.pos !== 'AR') b.x = at * 20; c.x = aimed ? -at * (L - 6) : 0; c.z = 14;
        if (!aimed) { h.clearBall(-at * (L - 6), 14); m.last = { team: 0, who: c.i, inD: false }; m.ball.vx = -at * 12; }
        for (let k = 0; k < 240 && !m.set && m.phase !== 'fh'; k++) { if (aimed) { inp.mx = -at; feed(inp.b, k > 2 && k < 20); } m.step(inp); }
        return m.set?.kind ?? h.fh?.why;
    };
    assert.equal(run(true), 'pc'); assert.equal(run(false), 'Córner largo');
});
test('hockey: la falta a propósito de la defensa adentro de sus 23 es córner corto aunque sea afuera del área (regla 12.3 c)', () => {
    const run = (deep: number, why: string, card = false) => { const m = hockey(8), h = inside(m), at = m.att(0), d = m.bodies[m.bodies.length / 2 + 4]; clean(m); d.x = m.ball.x = at * (L - deep); d.z = m.ball.z = 12; h.rng.chance = () => card; h.foul(d, why, true); for (let k = 0; k < 120 && m.phase === 'dead'; k++) m.step(emptyInput()); return m.set?.kind ?? h.fh?.why; };
    assert.equal(run(20, 'Quite desde atrás'), 'pc'); assert.equal(run(20, 'Golpe al palo', true), 'pc'); assert.equal(run(20, 'Golpe al palo'), 'Golpe al palo'); assert.equal(run(30, 'Quite desde atrás'), 'Quite desde atrás');
});
/** Un saque del ataque desde la línea de 23. `run`: cuántos metros la lleva antes de dársela a la que espera en el área. */
function near23(seed: number, run: number) {
    const m = hockey(seed, 0), h = inside(m), at = m.att(0), inp = emptyInput(), q = m.bodies[8]; clean(m); for (const b of m.bodies) if (b.team && b.pos !== 'AR') b.x = -at * 20; m.bodies[9].x = at * 20; m.bodies[9].z = 15;
    h.freeHit(0, at * (L - 22.9), 15, 'Córner largo', 0.3); for (let k = 0; k < 200 && m.phase === 'fh'; k++) { inp.mz = -1; m.step(inp); }
    const c = m.bodies[m.ball.holder], x0 = c.x, z0 = c.z; inp.mx = run ? at * 0.1 : 0; inp.mz = run ? -1 : 0;
    for (let k = 0; k < 200 && Math.hypot(c.x - x0, c.z - z0) < run; k++) m.step(inp);
    inp.mx = inp.mz = 0; q.x = at * (L - 8); q.z = 2; q.vx = q.vz = 0; m.notice = null; h.passTo(c, q, 0.4);
    for (let k = 0; k < 150 && m.phase === 'play' && m.ball.holder < 0; k++) m.step(inp);
    return { text: (m.notice as { text: string } | null)?.text, fh: h.fh };
}
test('hockey: el tiro libre desde las 23 no entra directo al área: antes recorre cinco metros y se vuelve a jugar (regla 13.2 f)', () => {
    let late = 0;
    for (let i = 0; i < 12; i++) { const a = near23(i, 0); assert.equal(a.text, 'Directa al área'); assert.equal(a.fh?.team, 1); if (near23(i, 6.5).text === 'Directa al área') late++; }
    assert.equal(late, 0);
    // La máquina conoce la regla: casi nunca la comete.
    let n = 0, long = 0;
    for (let i = 0; i < 12; i++) { const m = hockey(i), h = inside(m), f = h.foul.bind(m), s = h.freeHit.bind(m); h.foul = (b, why, ...r) => { if (why === 'Directa al área') n++; f(b, why, ...r); }; h.freeHit = (t, x, z, why, w) => { if (why === 'Córner largo') long++; s(t, x, z, why, w); }; runMatch(m); }
    assert.ok(long > 20 && n <= 3, `${n} en ${long} córners largos`);
});
test('hockey: cada cobro explica la regla la primera vez', () => {
    const src = readFileSync('src/app/juegos/minijuegos/primera/MatchScreen.tsx', 'utf8'), from = src.indexOf('hockey: {', src.indexOf('export const WHY')), why = src.slice(from, src.indexOf('};', from));
    for (const k of [...Object.keys(RULES), 'Córner corto', 'Córner largo', 'Penal', 'No vale']) assert.ok(why.includes(`${/[^\p{L}]/u.test(k) ? `'${k}'` : k}: '`), k);
});
