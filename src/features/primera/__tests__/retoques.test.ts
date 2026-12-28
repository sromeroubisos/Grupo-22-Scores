import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { defaultTactics, findClub, makeSquad, nameOf, type MatchTeam } from '../data/model.ts';
import { DT, emptyInput, feed, type Body, type Input, type Side } from '../match/core.ts';
import { RugbyMatch, SALIDA } from '../match/rugby.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { newCareer, renamePlayer } from '../season/club.ts';
import { calledAway } from '../season/windows.ts';

const start = (league: string) => { const l = leagueById('rugby', league)!, id = l.clubs[0]; return newCareer({ sport: 'rugby', gender: l.gender, club: { ...findClub('rugby', id)! }, from: id, league, seed: 5 }); };

test('se le puede cambiar el nombre a un jugador, y volver al de antes', () => {
    const c = start('top14'), p = c.squad[3], one = renamePlayer(c, p.id, '  Juan  Cruz ', ' Mi   Primo '), q = one.squad[3];
    assert.equal(`${q.first}|${q.last}`, 'Juan Cruz|Mi Primo'); assert.equal(nameOf(q), 'J. Mi Primo'); assert.deepEqual(q.aka, [p.first, p.last]);
    assert.equal(c.squad[3].last, p.last, 'la partida de antes no se toca'); assert.deepEqual(q.sk, p.sk); assert.deepEqual(q.look, p.look);
    // Un segundo cambio sigue recordando el primero de todos, y volver a ese no deja rastros.
    const two = renamePlayer(one, p.id, '', 'Otro'); assert.deepEqual(two.squad[3].aka, [p.first, p.last]); assert.equal(nameOf(two.squad[3]), 'Otro');
    assert.deepEqual(renamePlayer(two, p.id, p.first, p.last), JSON.parse(JSON.stringify(c)));
    assert.equal(renamePlayer(c, p.id, 'Juan', '   '), c, 'sin apellido no cambia nada'); assert.equal(renamePlayer(c, 'nadie', 'A', 'B'), c);
    const back = unpackCareer(packCareer(one), 'rugby'); assert.ok(back.ok); assert.deepEqual(back.career.squad[3], q);
});

test('con otro nombre, su selección lo sigue llamando', () => {
    let c = start('top14'); const w = { at: 4, name: 'la ventana de noviembre' }, who = (q: typeof c) => calledAway(q.squad, 'FRA', q.tactics.formation, w).map((x) => x.p.id), was = who(c);
    assert.ok(was.length > 0); for (const p of c.squad) c = renamePlayer(c, p.id, 'Juan', `Prueba ${p.id}`);
    assert.deepEqual(who(c), was);
});

test('la patada a los palos viaja como una de verdad y pasa por arriba del travesaño', () => {
    const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby') as MatchTeam['tactics']; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 }; };
    let seen = 0;
    for (let seed = 1; seed < 9 && seen < 14; seed++) {
        const m = new RugbyMatch(team(`A${seed}`), team(`B${seed}`), { seed, seconds: 360, difficulty: 'normal', human: -1 }), inp = emptyInput(); let t = -1, d = 0, x = 0, y = 0;
        for (let s = 0; s < 60 * 900 && !m.over; s++) {
            if (m.phase === 'half') m.resume();
            m.step(inp); const p = m.placeKick;
            // El paso en que cruza ya la da por terminada.
            if (!p || p.stage < 2 || (p.stage === 3 && t < 0)) { t = -1; continue; }
            if (t < 0) { t = 0; d = Math.hypot(50 - Math.abs(p.x), p.z); x = Math.abs(m.ball.x); y = m.ball.y; continue; }
            t += DT; const now = Math.abs(m.ball.x);
            // La que se queda corta es errada y llega picando: esa no cuenta.
            if (x < 50 && now >= 50 && (p.good || Math.max(y, m.ball.y) > 3)) { seen++; assert.ok(t < 1.15 + d / 45, `de ${d.toFixed(0)} m tarda ${t.toFixed(2)} s`); if (p.good) assert.ok(Math.max(y, m.ball.y) > 3); }
            x = now; y = m.ball.y; if (p.stage === 3) t = -1;
        }
    }
    assert.ok(seen >= 8, `solo ${seen} patadas`);
});

/* ================= offside, penales e ingoal ================= */
type Inside = RugbyMatch & {
    setRuck(c: Body): void; toBase(k: string, x: number, z: number, gap: number): void; enterPlay(): void; give(b: Body): void; launch(k: string, t: Side, x: number, z: number, T: number): void;
    whistle(t: Side, x: number, z: number, why: string): void; barred(b: Body): boolean; tryTackle(d: Body, c: Body, k: number): void; brought: Side; adv: { team: Side; why: string; x: number } | null; pen: { x: number } | null; base: { x: number } | null; picking: boolean;
};
const side = (id: string): MatchTeam => { const tactics = defaultTactics('rugby') as MatchTeam['tactics']; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 }; };
const make = (seed: number, human: Side | -1 = 0) => { const m = new RugbyMatch(side('A'), side('B'), { seed, seconds: 360, difficulty: 'normal', human }) as unknown as Inside; m.enterPlay(); return { m, at: m.att(0), inp: emptyInput() }; };
const run = (m: Inside, inp: Input, ok: () => boolean, max = 900) => { for (let k = 0; k < max && !ok(); k++) m.step(inp); assert.ok(ok(), `no llegó: quedó en ${m.phase}`); };
/** Un ruck del equipo 0 a tantos metros del ingoal rival, con todos en su lugar. */
const ruck = (seed: number, line: number) => {
    const s = make(seed), { m, at } = s, x = at * (50 - line), c = m.bodies[11], d = m.bodies[15 + 12];
    m.bodies.forEach((b, k) => { b.x = b.team === 0 ? x - at * 3 : x + at * 4; b.z = ((k % 15) - 7) * 1.6; }); c.x = x; c.z = 0; d.x = x + at * 0.5; d.z = 0; c.lock = d.lock = 1.6; m.poss = 0; m.setRuck(c);
    return s;
};
/** Levanta la pelota y corre para el costado: cuántos segundos hasta que lo tacklean. */
const snipe = (seed: number, line: number) => {
    const { m, at, inp } = ruck(seed, line); for (let k = 0; k < 900 && m.phase === 'ruck'; k++) m.step(inp);
    if (m.phase !== 'base' || m.poss !== 0) return null;
    for (let k = 0; k < 40 && m.phase === 'base'; k++) m.step(inp);
    for (let k = 0; k < 60 && (m.phase as string) !== 'play'; k++) { feed(inp.c, k % 4 === 0); m.step(inp); }
    if ((m.phase as string) !== 'play' || !m.picking) return null;
    feed(inp.c, false); const c = m.ball.holder, was = m.stats[1].a, s = m.bodies[c].z > 0 ? -1 : 1; let t = 0;
    for (; t < 4 && m.stats[1].a === was && m.phase === 'play'; t += DT) { inp.mx = at * 0.5; inp.mz = s * 0.85; inp.sprint = true; m.step(inp); }
    return { t, num: m.bodies[c].num };
};

test('el que la levanta del ruck tiene por lo menos un segundo para correr por el costado, salvo a cinco metros del ingoal', () => {
    const far = [], near = []; for (let k = 1; k < 26; k++) { const a = snipe(k, 40), b = snipe(k, 3.5); if (a) far.push(a); if (b) near.push(b); }
    assert.ok(far.length > 12, `${far.length} salidas`); const mid = (l: { t: number }[]) => l.map((q) => q.t).sort((p, q) => p - q)[Math.floor(l.length / 2)];
    assert.ok(far.filter((q) => q.t < 0.95).length <= far.length * 0.12, `lo bajan a los ${far.map((q) => q.t.toFixed(2)).sort().slice(0, 5)}`); assert.ok(far.every((q) => q.num === 8), 'la levanta el nueve');
    if (near.length > 3) assert.ok(mid(near) < mid(far), 'cerca del ingoal es un choque');
});

/** Partidos enteros en los que, ruck por medio, sale con la pelota: corre un rato por atrás de su línea y encara. Cuántas veces salió, cuántas se escapó (doce metros o try) y cuántas lo tocaron antes de cruzar. */
const charges = (games: number, behind: number, gap = 0) => {
    const got = { n: 0, out: 0, back: 0 };
    for (let g = 0; g < games; g++) {
        const m = new RugbyMatch(side('A'), side('B'), { seed: 1 + g * 101, seconds: 240, difficulty: 'normal', human: 0 }) as unknown as Inside & { over: boolean; picks: number; solo: number; hueco: number }, inp = emptyInput(); let wait = 0, r = 0, go: { t: number; x: number; s: number; far: number; tk: number } | null = null;
        for (let k = 0; k < 60 * 900 && m.phase !== 'end' && !m.over; k++) {
            const at = m.att(0), mine = m.poss === 0, base = mine && m.phase === 'base' && !!m.ruck; if (base) { if (!wait) r++; wait++; } else wait = 0;
            inp.mx = inp.mz = 0; inp.pass = false; inp.side = 0; feed(inp.a, false); feed(inp.b, false); feed(inp.c, false); inp.sprint = true;
            if (base && wait === 12) { if (r % 2) { inp.pass = true; inp.side = 1; } else { m.picks = m.solo = 0; feed(inp.c, true); go = { t: -1, x: 0, s: gap ? m.hueco * gap : m.ball.z > 0 ? -1 : 1, far: 0, tk: 0 }; } }
            else if (go && m.phase === 'play' && m.poss === 0 && m.ball.holder >= 0) {
                const c = m.bodies[m.ball.holder]; if (go.t < 0) { go.t = 0; go.x = c.x; go.tk = m.stats[1].a; }
                const back = go.t < behind; inp.mx = back ? at * (gap ? 0.35 : -0.15) : at; inp.mz = back ? go.s : gap ? go.s * 0.3 : 0; go.t += DT; go.far = Math.max(go.far, (c.x - go.x) * at);
                if (back && m.stats[1].a !== go.tk) { got.back++; go.tk = m.stats[1].a; }
            } else if (go && go.t >= 0) { got.n++; if (go.far >= 12) got.out++; go = null; } else if (mine && m.phase === 'play') inp.mx = at;
            m.step(inp);
            if (k % 40 === 0 && !['play', 'ruck', 'base'].includes(m.phase)) { feed(inp.a, true); m.step(inp); }
        }
    }
    return got;
};
test('salir del ruck con la pelota: por atrás de la línea se corre libre, y para adelante se escapa a veces, no siempre', () => {
    const on = charges(9, 0), back = charges(5, 0.7); assert.ok(on.n > 14 && back.n > 6, `${on.n} y ${back.n} salidas`);
    assert.ok(on.out > 0 && on.out < on.n * 0.45, `se escapa ${on.out} de ${on.n}`); assert.equal(back.back, 0, 'lo tocan antes de cruzar la línea');
});

test('el aro marca un costado que de verdad está libre: por ahí se escapa mucho más que por el otro', () => {
    const was = SALIDA.hueco; SALIDA.hueco = { rapida: 1, media: 1, lenta: 1 };
    try {
        // Con pocas salidas manda el azar: a 60 partidos por lado son unas 200, y la diferencia medida es de 18 puntos.
        const yes = charges(60, 0.35, 1), no = charges(60, 0.35, -1); assert.ok(yes.n > 20 && no.n > 20, `${yes.n} y ${no.n} salidas`);
        assert.ok(yes.out / yes.n > no.out / no.n + 0.12, `por el aro ${yes.out} de ${yes.n}; por el otro lado ${no.out} de ${no.n}`); assert.ok(yes.out < yes.n * 0.75, 'tampoco es siempre');
    } finally { SALIDA.hueco = was; }
});
test('el que sale del ruck con la pelota lo rodea: no lo atraviesa', () => {
    let past = 0;
    for (let g = 0; g < 6; g++) {
        const m = new RugbyMatch(side('A'), side('B'), { seed: 8 + g * 31, seconds: 240, difficulty: 'normal', human: 0 }) as unknown as Inside & { over: boolean; picking: boolean; base: { x: number; z: number } }, inp = emptyInput(); let wait = 0, go = false;
        for (let k = 0; k < 60 * 500 && !m.over; k++) {
            const at = m.att(0); inp.mx = m.poss === 0 ? at : 0; feed(inp.a, false); feed(inp.c, false); inp.sprint = true;
            if (m.poss === 0 && m.phase === 'base' && m.ruck) { if (++wait === 12) { feed(inp.c, true); go = Math.abs(m.base.x) < 40; } } else wait = 0;
            if (go && m.phase === 'play' && m.picking && m.ball.holder >= 0) {
                // Cuando queda del otro lado, tiene que haber pasado por el costado.
                const c = m.bodies[m.ball.holder], z = Math.abs(c.z - m.base.z); if ((c.x - m.base.x) * at > 0.3 && m.pt < 1) { assert.ok(z > 0.6, `pasó a ${z.toFixed(2)} m del medio`); go = false; past++; }
            } else if (go && m.phase !== 'base' && m.phase !== 'play') go = false;
            m.step(inp); if (k % 40 === 0 && !['play', 'ruck', 'base'].includes(m.phase)) { feed(inp.a, true); m.step(inp); }
        }
    }
    assert.ok(past > 10, `${past} salidas`);
});

test('en un penal cerca del ingoal la defensa se para sobre la línea de goal, no atrás', () => {
    for (const t of [0, 1] as Side[]) {
        const { m, inp } = make(3 + t, -1), at = m.att(t); m.poss = t; m.bodies.forEach((b, i) => { b.x = at * (b.team === t ? 38 : i % 2 ? 44 : 57); b.z = ((i % 15) - 7) * 3; });
        m.whistle(t, at * 44, 5, 'prueba'); run(m, inp, () => m.phase === 'penalty'); for (let k = 0; k < 45 && m.phase === 'penalty'; k++) m.step(inp);
        const l = m.bodies.filter((b) => b.team !== t && b.out <= 0).map((b) => b.x * at); assert.ok(Math.max(...l) < 51.2, `uno espera a ${(Math.max(...l) - 50).toFixed(1)} m adentro del ingoal`); assert.ok(l.filter((x) => x > 48.5).length >= 10, 'están en la línea');
    }
});

test('jugar rápido: el que no volvió a los diez metros no puede tacklear, y si lo hace es penal', () => {
    let fouls = 0;
    for (let k = 1; k < 40; k++) {
        const { m, at, inp } = make(k); m.poss = 0; m.whistle(0, 0, 0, 'prueba'); run(m, inp, () => m.phase === 'penalty'); run(m, inp, () => !!m.choices && m.pt > 0.25, 60);
        m.bodies.filter((b) => b.team === 1).forEach((b, i) => { b.x = at * (i < 4 ? 3 : 12); b.z = i < 4 ? (i - 1.5) * 1.1 : (i - 7) * 3; }); m.choose('tap'); const c = m.bodies[m.ball.holder];
        const late = m.bodies.filter((b) => b.team === 1 && m.barred(b)); assert.equal(late.length, 4);
        const was = m.stats[1].c, tk = m.stats[1].a; for (let s = 0; s < 90 && m.phase === 'play' && m.stats[1].c === was && m.stats[1].a === tk; s++) {
            // Los cuatro se le quedan encima: no se van para atrás como deberían.
            for (const [i, b] of late.entries()) if (m.barred(b) && b.lock <= 0) { b.x = c.x + at * 0.9; b.z = c.z + (i - 1.5) * 0.7; } inp.mx = at * 0.2; m.step(inp);
        }
        if (m.stats[1].c > was) { fouls++; assert.ok(m.adv?.team === 0 || m.phase === 'dead', `${m.phase} ${m.adv?.team} ${m.adv?.why} ${m.notice?.text} ${m.notice?.sub}`); if (m.adv) assert.ok(m.adv.x * at >= 9.9, 'se cobra diez metros más adelante'); }
        else assert.equal(m.stats[1].a, tk, 'lo bajó un adelantado y no se cobró');
    }
    assert.ok(fouls >= 8, `solo ${fouls} cobrados`);
});

test('el que quedó adelante del pateador no juega hasta que lo habilitan', () => {
    const { m, at, inp } = make(9, -1), k = m.bodies[9]; m.bodies.forEach((b, i) => { b.x = b.team === 0 ? -at * 6 : at * 30; b.z = ((i % 15) - 7) * 3; }); k.x = 0; k.z = 0; const front = m.bodies[3]; front.x = at * 12; front.z = 2;
    m.give(k); m.ball.x = 0; m.launch('punt', 0, at * 28, 4, 1.8); assert.ok(m.barred(front)); assert.ok(!m.barred(k) && !m.barred(m.bodies[11]));
    let close = 99; for (let s = 0; s < 100 && m.barred(front); s++) { m.step(inp); if (m.barred(front)) close = Math.min(close, Math.abs(at * 28 - front.x)); }
    assert.ok(close > 14, 'mientras está adelantado no avanza'); run(m, inp, () => !m.barred(front), 400);
});

test('del ruck, el que quedó del lado equivocado vuelve antes de tacklear', () => {
    let s = ruck(4, 45); for (let n = 4; n < 30; n++) { s = ruck(n, 45); for (let k = 0; k < 900 && s.m.phase === 'ruck'; k++) s.m.step(s.inp); if (s.m.phase === 'base' && s.m.poss === 0) break; }
    const { m, at, inp } = s; assert.equal(m.phase, 'base'); assert.equal(m.poss, 0); const lost = m.bodies[15 + 5]; lost.lock = 0; lost.anim = 'move'; lost.x = m.base!.x - at * 4; lost.z = 6;
    for (let k = 0; k < 120 && m.phase === 'base'; k++) { lost.x = m.base!.x - at * 4; lost.z = 9; feed(inp.a, k % 8 < 3); m.step(inp); } assert.equal(m.phase, 'play'); assert.ok(m.barred(lost)); feed(inp.a, false);
    let steps = 0; while (m.barred(lost) && m.phase === 'play' && steps++ < 200) { assert.notEqual(m.ctl, lost.i); m.step(inp); }
});

test('la máquina no anula la que entró ella misma a su ingoal: la saca', () => {
    for (let k = 1; k < 9; k++) {
        const { m, inp } = make(k, 0), at = m.att(1), c = m.bodies[15 + 9]; m.poss = 1; m.bodies.forEach((b, i) => { b.x = b.team === 1 ? -at * 44 : -at * 36; b.z = ((i % 15) - 7) * 3; }); c.x = -at * 51.5; c.z = 3; m.give(c); m.brought = 1;
        const was = m.noticeId; let annulled = false; for (let s = 0; s < 45 && m.phase === 'play'; s++) { m.step(inp); if (m.noticeId !== was && m.notice?.text === 'Anulada') annulled = true; } assert.ok(!annulled);
    }
});
