import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, defaultTactics, makeSquad, nameOf, type MatchTeam } from '../data/model.ts';
import { emptyInput, feed, type Difficulty } from '../match/core.ts';
import { AIR, backFromD, D, DUEL, type FoulNotice, GW, HockeyMatch, inD, L, ROOM, W } from '../match/hockey.ts';
import { runMatch } from '../match/run.ts';
import { createRng } from '../../career/engine/random.ts';
import { quick } from '../season/league.ts';
import {
    advance, autoLineup, begin, buy, CAREER_VERSION, forfeit, freshLevel, levelOf, ME, migrateCareer, newCareer, nextMatch, nextSeason, rivalLevel, simulateMine, standings, wages, type Career,
} from '../season/club.ts';

const team = (id: string, level = 65): MatchTeam => {
    const tactics = defaultTactics('hockey');
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('hockey', id, level, 'f', tactics.formation), tactics, stadium: 1 };
};
const make = (seed: number, o: { human?: 0 | 1 | -1; knockout?: boolean; difficulty?: Difficulty } = {}) =>
    new HockeyMatch(team(`A${seed % 30}`), team(`B${seed % 30}`), { seed, seconds: 240, difficulty: o.difficulty ?? 'normal', human: o.human ?? -1, knockout: o.knockout });
/** Lo que el motor no expone: en el test se arma la jugada a mano. */
type Inner = { setPiece(kind: 'pc' | 'stroke', t: 0 | 1): void; inject(): void; freeHit(t: 0 | 1, x: number, z: number, why: string): void; startDuel(t: 0 | 1): void; endQuarter(): void; clearBall(x: number, z: number): void; lastAtt: { team: number; inD: boolean } };
const inner = (m: HockeyMatch) => m as unknown as Inner;
const club = (sport: 'hockey' | 'rugby' = 'hockey', seed = 5) => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' }, level: 50, gender: 'f', group: 'propio' } });

/** Un córner corto con el medidor soltado en `v`: ¿gol directo? Devuelve también si el tiro salió de adentro. */
function corner(seed: number, v: number) {
    const m = make(seed, { human: 0 }), inp = emptyInput();
    inner(m).setPiece('pc', 0);
    const s = m.set!, half = 0.06 + m.bodies[s.taker].pie * 0.07;
    Object.assign(s, { aim: 0.14, h: v, q: Math.max(0, 1 - Math.max(0, Math.abs(v - 0.72) - half) * 3.2), stage: 2, t: 0 });
    inner(m).inject();
    let x = 0, z = 0, shot = false;
    for (let i = 0; i < 600; i++) {
        if (!m.shot && !shot) { x = m.ball.x; z = m.ball.z; }
        m.step(inp);
        if (m.score[0]) return { goal: true, inside: inD(x, z, m.att(0)) };
        if (m.shot) shot = true; else if (shot) break;
    }
    return { goal: false, inside: inD(x, z, m.att(0)) };
}
test('córner corto: el verde rinde, pasarse no, y se tira desde adentro del área', () => {
    const N = 300, green = Array.from({ length: N }, (_, i) => corner(i, 0.72)), over = Array.from({ length: N }, (_, i) => corner(i, 1));
    const g = green.filter((q) => q.goal).length / N, o = over.filter((q) => q.goal).length / N;
    assert.ok(g > 0.2 && g < 0.36, `verde ${g}`);
    assert.ok(o < 0.1, `pasado ${o}`);
    assert.ok([...green, ...over].every((q) => q.inside));
});
test('la definición mano a mano termina con los mismos tiros en la muerte súbita, y nadie se pasa de ocho segundos', () => {
    let sudden = 0;
    for (let i = 0; i < 80; i++) {
        const m = make(i, { knockout: true }), inp = emptyInput();
        inner(m).endQuarter(); m.period = 4; inner(m).endQuarter();
        for (let k = 0; k < 60 * 400 && !m.over; k++) { m.step(inp); assert.ok(!m.duel || m.duel.t <= DUEL + 2); }
        assert.ok(m.over); assert.notEqual(m.winner(), -1);
        const s = m.shootout!;
        assert.notEqual(s.goals[0], s.goals[1]);
        if (Math.max(...s.taken) > 5) { sudden++; assert.equal(s.taken[0], s.taken[1]); }
    }
    assert.ok(sudden > 5, `solo ${sudden} series largas`);
});
test('los tiros libres del ataque se juegan a cinco metros del área o más', () => {
    for (const at of [1, -1]) for (let x = 20; x <= L; x += 1.3) for (let z = -W + 0.5; z < W; z += 1.7) {
        const p = backFromD(x * at, z, at), r = Math.hypot(L - p.x * at, Math.max(0, Math.abs(p.z) - GW));
        assert.ok(r >= D + 5 - 1e-6 && Math.abs(p.z) <= W && Math.abs(p.x) <= L, `${x} ${z}`);
    }
    const m = make(1); inner(m).freeHit(0, m.att(0) * (L - 16), 0, 'Falta');
    assert.ok(L - m.fh!.x * m.att(0) >= D + 5 - 1e-6);
    // En defensa no se corre nada.
    inner(m).freeHit(1, m.att(0) * (L - 6), 2, 'Falta'); assert.equal(m.fh!.x, m.att(0) * (L - 6));
});
test('un gol en contra no vale si la pelota salió del área después del toque del ataque', () => {
    const own = (leaves: boolean) => {
        const m = make(3), at = m.att(0), inp = emptyInput(); m.phase = 'play';
        for (const b of m.bodies) { b.x = -at * 30; b.z = b.team ? 20 : -20; }
        inner(m).clearBall(at * (leaves ? L - D - 3 : L - 5), 0); inner(m).lastAtt = { team: 0, inD: true };
        m.last = { team: 1, who: m.bodies.length / 2 + 1, inD: false }; m.ball.vx = at * 24;
        for (let i = 0; i < 90; i++) m.step(inp);
        return m.score[0];
    };
    assert.equal(own(false), 1); assert.equal(own(true), 0);
});
test('contra una persona, la dificultad cambia cuántas defienden cerca de la pelota', () => {
    const near = (difficulty: Difficulty) => {
        let v = 0;
        for (let i = 0; i < 12; i++) {
            const m = make(i, { human: 0, difficulty }), inp = emptyInput(); m.phase = 'play'; const c = m.bodies[9]; c.x = 0; c.z = 0; m.ball.holder = 9; m.poss = 0;
            for (let k = 0; k < 90; k++) m.step(inp);
            v += m.bodies.filter((b) => b.team === 1 && Math.hypot(b.x - m.ball.x, b.z - m.ball.z) < 9).length;
        }
        return v;
    };
    assert.ok(near('leyenda') > near('facil'));
});
test('menos silbatos, y el resultado rápido da los mismos goles que el partido jugado', () => {
    const N = 30, r = createRng(4); let goals = 0, fouls = 0, q = 0;
    for (let i = 0; i < N; i++) {
        const m = new HockeyMatch(team(`A${i}`), team(`B${i}`), { seed: i, seconds: 360, difficulty: 'normal', human: -1 }); runMatch(m, 1500);
        goals += m.score[0] + m.score[1]; fouls += m.stats[0].c + m.stats[1].c;
    }
    for (let i = 0; i < 4000; i++) { const z = quick('hockey', 'a', 'b', 65 - 1.5, 65, r); q += z.hs + z.as; }
    assert.ok(fouls / N < 15, `infracciones ${fouls / N}`);
    assert.ok(Math.abs(goals / N - q / 4000) < 1.1, `jugado ${goals / N}, rápido ${q / 4000}`);
});

test('dejar un partido empezado es derrota, en liga y en copa, y no paga', () => {
    for (const sport of ['hockey', 'rugby'] as const) {
        let c: Career = { ...club(sport), ut: null }, cup = false, league = false;
        for (let i = 0; i < 8 && !(cup && league); i++) {
            const n = nextMatch(c); if (!n) { c = advance(c, null); continue; }
            const live = JSON.parse(JSON.stringify(begin(c))) as Career; assert.equal(live.live, true);
            const o = forfeit(live); assert.equal(o.live, false); assert.equal(o.day, c.day + 1); assert.equal(o.points, c.points); assert.ok(o.credits < c.credits);
            assert.deepEqual(o, forfeit(live));
            if (n.kind === 'copa') { cup = true; assert.ok(o.cup.out); } else { league = true; const row = standings(o).find((q) => q.id === ME)!; assert.equal(row.p, standings(c).find((q) => q.id === ME)!.p + 1); assert.equal(row.bonus, standings(c).find((q) => q.id === ME)!.bonus); }
            c = o;
        }
        assert.ok(cup && league);
        assert.equal(forfeit(c).day, c.day, 'sin partido empezado no se pierde nada');
    }
});
test('simular con el plantel cansado cuesta partidos', () => {
    const c = club(), t: Career = JSON.parse(JSON.stringify(c)); for (const p of t.squad) p.energy = 20;
    assert.equal(freshLevel(c), levelOf(c, ME)); assert.ok(freshLevel(t) < freshLevel(c) * 0.9);
    const wins = (x: Career) => { let w = 0; for (let i = 0; i < 600; i++) { const r = simulateMine({ ...x, rng: i * 7919 }).played.result; if ((r.h === ME ? r.hs - r.as : r.as - r.hs) > 0) w++; } return w; };
    assert.ok(wins(t) < wins(c) * 0.75);
});
test('la dificultad paga y los sueldos se cobran', () => {
    assert.equal(wages(club()), 0, 'en Mi Club no hay sueldos'); const c: Career = { ...club(), ut: null }, n = nextMatch(c)!, home = n.h === ME, result = { h: n.h, a: n.a, hs: home ? 3 : 0, as: home ? 0 : 3, ht: 0, at: 0 };
    const pay = (difficulty?: Difficulty) => advance(c, { result, ids: [], goals: {}, difficulty }).credits - c.credits + wages(c);
    assert.ok(pay('facil') < pay('normal') && pay('normal') < pay('dificil') && pay('dificil') < pay('leyenda')); assert.equal(pay(), pay('normal'));
    const rich = { ...c, squad: c.squad.map((p) => ({ ...p, sk: { ...p.sk, vel: 95, man: 95, def: 95, pie: 95 } })) };
    assert.ok(wages(rich) > wages(c) * 1.5);
});
test('comprar no alcanza para despegarse: el mercado es el de la división y los rivales crecen', () => {
    let c: Career = { ...club(), ut: null }, bought = 0;
    for (let s = 0; s < 8; s++) {
        while (!c.closed) {
            for (const p of c.market.slice(0, 3)) { const q = buy(c, p.id); bought += Number(q !== c); c = q; }
            assert.ok(c.market.every((p) => Math.abs(p.sk.vel) <= 99));
            c = autoLineup(c);
            if (nextMatch(c)) { const r = simulateMine(c); c = advance({ ...c, rng: r.rng }, r.played); } else c = advance(c, null);
        }
        assert.ok(bought > 0); assert.ok(levelOf(c, ME) < rivalLevel(c) + 11, `temporada ${s + 1}: ${levelOf(c, ME)} contra ${rivalLevel(c)}`);
        c = nextSeason(c);
    }
});
test('una partida de la versión anterior se pone al día, y una desconocida no explota', () => {
    const { live, ...old } = club(); assert.equal(live, false);
    const c = migrateCareer({ ...old, v: 1 } as unknown as Career)!;
    assert.equal(c.v, CAREER_VERSION); assert.equal(c.live, false); assert.ok(nextMatch(c));
    assert.equal(migrateCareer({ v: 99 } as unknown as Career), null);
    assert.ok(CLUBS.hockey.length > 0);
});
test('cada tiro tiene su gesto, la arquera despeja con el pie y el pie se ve', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
        const m = make(seed), i = emptyInput();
        for (let k = 0; k < 60 * 300 && !m.over; k++) { m.step(i); for (const b of m.bodies) { if (b.anim === 'boot') assert.equal(b.pos, 'AR'); seen.add(b.anim); } }
    }
    for (const a of ['swing', 'flick', 'back', 'boot', 'foot']) assert.ok(seen.has(a), a);
});

test('sin arquera hay una de campo más, el arco queda solo y después vuelve la misma', () => {
    const m = make(2), gk = m.bodies[0].p.id, i = emptyInput();
    assert.ok(m.swapKeeper(0)); assert.ok(m.empty[0]);
    assert.notEqual(m.bodies[0].p.id, gk); assert.notEqual(m.bodies[0].pos, 'AR');
    for (let k = 0; k < 600; k++) m.step(i);
    assert.ok(!m.empty[0] || Math.abs(m.bodies[0].x) < L - 1, 'no se queda en el arco');
    while (!m.canSwapKeeper(0)) m.step(i);
    if (m.empty[0]) assert.ok(m.swapKeeper(0));
    assert.equal(m.bodies[0].p.id, gk); assert.equal(m.bodies[0].pos, 'AR');
    inner(m).setPiece('pc', 1); assert.equal(m.swapKeeper(0), false, 'con el corto cobrado no hay cambios');
});
test('las tarjetas suben: verde, amarilla y roja, y la roja no vuelve', () => {
    const m = make(3), b = m.bodies[4], f = m as unknown as { foul(b: unknown, why: string, hard: boolean): void; booked: Map<string, number> };
    let last = 0;
    for (let k = 0; k < 400 && last < 3; k++) { b.out = 0; f.foul(b, 'Golpe al palo', true); const n = f.booked.get(b.p.id) ?? 0; assert.ok(n >= last); if (n > last) { last = n; assert.equal(b.out, [0, 120, 300, 1e9][n]); } }
    assert.equal(last, 3);
});
test('la arrastrada lleva la bocha pegada al palo, de atrás hacia adelante, y recién ahí tira', () => {
    const m = make(4, { human: 0 }), at = m.att(0), c = m.bodies[9], i = emptyInput(), g = m as unknown as { give(b: unknown): void };
    for (const b of m.bodies) if (b.team === 1 && b.pos !== 'AR') { b.x = -at * 30; b.z = 20; }
    m.phase = 'play'; c.x = at * (L - 10); c.z = 0; c.dir = at > 0 ? 0 : Math.PI; g.give(c); m.ctl = c.i;
    assert.equal(m.buttons[3], 'Arrastrada');
    for (let k = 0; k < 20; k++) { feed(i.d, true); m.step(i); }
    feed(i.d, false); m.step(i); assert.equal(c.anim, 'drag');
    const rel = () => (m.ball.x - c.x) * at, a = rel(); let k = 0, last = a;
    while (m.ball.holder === c.i && k++ < 60) { last = rel(); feed(i.d, false); m.step(i); }
    assert.ok(a < 0.2 && last > 0.8, `${a} → ${last}`); assert.ok(k >= 18 && k <= 26, `${k} pasos`);
    assert.equal(c.anim, 'flick'); assert.equal(m.shot?.who, c.i);
});

/* ---------- mejoras del partido ---------- */
type Deep = { give(b: unknown): void; passTo(c: unknown, q: unknown, p: number): void; foul(b: unknown, why: string, hard: boolean, stroke?: boolean): void; hogging(t: 0 | 1): boolean; time: number; since: number; corners: string[][] };
const deep = (m: HockeyMatch) => m as unknown as Deep;
/** Las de cada equipo lejos de la jugada, y la bocha en manos de `c`. */
function stage(m: HockeyMatch, c: { i: number }, foes = -30) {
    const at = m.att(0); m.phase = 'play';
    for (const b of m.bodies) if (b.pos !== 'AR') { b.x = at * (b.team ? foes : -34); b.z = (b.slot - 5) * 4; b.vx = b.vz = 0; }
    deep(m).give(m.bodies[c.i]); m.ctl = c.i;
}
test('llevarla más de dos segundos trae una segunda a cerrar y deja libre a una compañera, menos en Fácil', () => {
    const run = (difficulty: Difficulty) => {
        const m = make(6, { human: 0, difficulty }), inp = emptyInput(), c = m.bodies[9]; stage(m, c, 12); c.x = 0; c.z = 0;
        assert.equal(deep(m).hogging(1), false);
        let two = false, free = 0;
        for (let k = 0; k < 60 * 6; k++) {
            deep(m).since = Math.min(deep(m).since, deep(m).time - 3); for (const b of m.bodies) if (b.team) b.cd = 1;
            m.step(inp);
            if (m.ball.holder !== c.i) break;
            two ||= m.bodies.filter((b) => b.team === 1 && Math.hypot(b.x - c.x, b.z - c.z) < 1.8).length > 1;
            free = Math.max(free, ...m.bodies.filter((b) => b.team === 0 && b.slot && b !== c && b.x * m.att(0) > -20).map((b) => m.pressure(0, b.x, b.z)));
        }
        return { two, free, hog: deep(m).hogging(1) };
    };
    const n = run('normal'); assert.ok(n.hog && n.two && n.free > 4, JSON.stringify(n));
    assert.equal(run('facil').hog, false);
});
test('tirar apenas se recibe un pase rinde más que después de llevarla', () => {
    const goals = (fresh: boolean) => {
        let g = 0;
        for (let seed = 1; seed <= 250; seed++) {
            const m = make(seed, { human: 0 }), at = m.att(0), inp = emptyInput(), c = m.bodies[9]; stage(m, c); c.x = at * (L - 10); c.z = 3;
            const d = m as unknown as { fed: { who: number; t: number }; since: number; time: number }; d.time = 10; d.since = fresh ? 9.8 : 5; if (fresh) d.fed = { who: 9, t: 9.8 };
            for (let k = 0; k < 90 && !m.score[0]; k++) { feed(inp.b, k > 1 && k < 24); m.step(inp); if (k > 30 && !m.shot) break; }
            g += m.score[0];
        }
        return g / 250;
    };
    const a = goals(true), b = goals(false); assert.ok(a > b + 0.12, `${a} contra ${b}`);
});
test('tiro de primera: Tirar con el pase en viaje al área define sin pararla, y en el segundo palo es un desvío', () => {
    const run = (press: boolean, far: boolean) => {
        let shots = 0, held = 0, how = '';
        for (let seed = 1; seed <= 80; seed++) {
            const m = make(seed, { human: 0 }), at = m.att(0), inp = emptyInput(), c = m.bodies[9], q = m.bodies[8]; stage(m, c);
            c.x = at * (L - 11); c.z = -9; q.x = at * (L - (far ? 4 : 9)); q.z = far ? 2.6 : 3; deep(m).passTo(c, q, 0.3);
            assert.equal(m.buttons[1], 'Tirar'); assert.equal(m.buttons[3], '');
            for (let k = 0; k < 80; k++) {
                feed(inp.b, press && k > 3 && k < 8); m.step(inp);
                if (press && k === 5 && m.pass) assert.equal(m.buttons[1], 'De primera');
                if (m.shot) { shots++; how = m.shot.how ?? ''; break; } if (m.ball.holder === q.i) { held++; break; }
            }
        }
        return { shots, held, how };
    };
    const a = run(true, false); assert.ok(a.shots > 25 && a.shots < 75 && a.how === 'De primera', JSON.stringify(a));
    const b = run(true, true); assert.ok(b.shots > 25 && b.how === 'Desvío', JSON.stringify(b));
    const n = run(false, false); assert.equal(n.shots, 0); assert.ok(n.held > 60);
});
test('la máquina también define de primera y la levanta', () => {
    // Pasa una vez cada dos partidos y pico: con 14 el azar solo ya la hacía fallar. La exigencia es la misma, más de 3 cada 14.
    const N = 42; let first = 0, air = 0;
    for (let seed = 1; seed <= N; seed++) { const m = make(seed), i = emptyInput(); let s: unknown = null, a: unknown = null; for (let k = 0; k < 60 * 400 && !m.over; k++) { m.step(i); if (m.shot !== s) { s = m.shot; if (m.shot?.how) first++; } if (m.air && m.air !== a) { a = m.air; air++; } } }
    assert.ok(first > (3 * N) / 14 && air > (3 * N) / 14, `${first} ${air}`);
});
/** Mantiene Pase `hold` segundos con una compañera adelantada. `foe`: rival parada a esa distancia de frente. */
function lift(seed: number, hold: number, foe = 0) {
    const m = make(seed, { human: 0 }), at = m.att(0), inp = emptyInput(), c = m.bodies[9], q = m.bodies[8]; stage(m, c);
    c.x = -at * 15; c.z = 0; c.dir = at > 0 ? 0 : Math.PI; q.x = at * 4; q.z = 2;
    if (foe) { const f = m.bodies[m.bodies.length / 2 + 5]; f.x = c.x + at * foe; f.z = 0; f.cd = 9; }
    const n = Math.round(hold * 60);
    for (let k = 0; k < n; k++) { feed(inp.a, true); m.step(inp); if (foe) m.bodies[m.bodies.length / 2 + 5].x = c.x + at * foe; }
    const label = m.meter?.label, mark = m.mark && { ...m.mark };
    feed(inp.a, false); m.step(inp);
    return { m, inp, q, label, mark };
}
test('mantener Pase la levanta a espaldas de la defensa; un toque sigue yendo por el piso', () => {
    assert.equal(lift(1, 0.12).m.air, null); assert.equal(lift(1, 0.3).m.air, null); assert.ok(lift(1, 0.3).m.pass);
    let got = 0;
    for (let seed = 1; seed <= 40; seed++) {
        const { m, inp, q, label, mark } = lift(seed, AIR + 0.06); assert.ok(m.air); assert.equal(label, 'Por arriba'); assert.ok(mark);
        const a = m.air!; assert.equal(a.to, q.i); assert.ok(!inD(a.x, a.z, m.att(0))); let top = 0;
        for (let k = 0; k < 200 && m.ball.holder < 0 && m.phase === 'play'; k++) { m.step(inp); top = Math.max(top, m.ball.y); if (m.air) assert.ok(m.mark && Math.hypot(m.mark.x - a.x, m.mark.z - a.z) < 1e-9); }
        assert.ok(top > 1.6, `altura ${top}`); if (m.ball.holder === q.i) got++;
    }
    assert.ok(got > 30, `${got} de 40`);
});
test('levantarla hacia una rival que está a menos de cinco metros es peligro', () => {
    for (const foe of [1.8, 4.3]) {
        const { m, label } = lift(2, AIR + 0.06, foe);
        assert.match(label ?? '', /^Peligro/); assert.equal(m.air, null); assert.equal(m.notice?.text, 'Bocha peligrosa'); assert.equal(m.stats[0].c, 1);
    }
    const far = lift(2, AIR + 0.06, 6.5); assert.equal(far.label, 'Por arriba'); assert.ok(far.m.air);
});
test('meterse a menos de cinco metros de la que recibe por arriba es falta, y correrse no', () => {
    const run = (invade: boolean) => {
        const m = make(5, { human: 1 }), at = m.att(0), inp = emptyInput(), c = m.bodies[9], q = m.bodies[8], u = m.bodies[m.bodies.length / 2 + 7];
        stage(m, c, 34); c.x = -at * 15; c.z = 0; q.x = at * 4; q.z = 0; u.x = at * 8; u.z = 0;
        (m as unknown as { lob(c: unknown, o: unknown): void }).lob(c, { q, x: at * 5, z: 0, T: 1.5 }); m.air!.bold = -1; m.ctl = u.i;
        for (let k = 0; k < 100 && m.air; k++) { m.ctl = u.i; if (invade) { inp.mx = Math.sign(m.air.x - u.x) * 0.5; inp.mz = 0.01; } m.step(inp); if (k === 5) assert.equal(m.mark?.r, ROOM); }
        return m.notice?.text;
    };
    assert.equal(run(true), 'Cinco metros'); assert.notEqual(run(false), 'Cinco metros');
});
/** Un corto propio jugado entero con buen pulso. */
function own(seed: number, id: string, before: string[] = []) {
    const m = make(seed, { human: 0 }), inp = emptyInput(); m.phase = 'play'; deep(m).corners[0].push(...before); inner(m).setPiece('pc', 0); m.step(inp);
    const hints = m.choices!.map((c) => c.hint); assert.deepEqual(m.choices!.map((c) => c.id), ['arrastrada', 'costado', 'desvio']);
    m.choose(id); assert.equal(m.set!.play, id); const read = m.set!.read; let shot = 0;
    for (let k = 0; k < 900; k++) {
        const s = m.set, v = m.meter?.v ?? 0.5; m.step(inp); feed(inp.b, m.phase === 'set' && !!s && !!m.meter && s.t > 0.4 && (s.stage === 0 ? v < 0.17 || v > 0.83 : Math.abs(v - 0.72) < 0.05));
        if (m.shot && !shot) { shot = k / 60; assert.ok(m.last.inD); } if (m.score[0] || (m.phase !== 'set' && (m.phase !== 'play' || m.pt > 1.2))) break;
    }
    return { goal: m.score[0], shot, read, hints };
}
test('córner corto propio: tres jugadas con riesgo parecido, y repetir la misma rinde menos', () => {
    const N = 220, rate = (id: string, b?: string[]) => { let g = 0; for (let i = 0; i < N; i++) g += own(i, id, b).goal; return g / N; };
    for (const id of ['arrastrada', 'costado', 'desvio']) {
        const a = rate(id), r = rate(id, [id, id, id]); assert.ok(a > 0.15 && a < 0.36, `${id} ${a}`); assert.ok(r < a - 0.02, `${id}: ${a} y repetida ${r}`);
    }
    assert.equal(own(1, 'costado', ['costado', 'desvio']).read, 0); assert.equal(own(1, 'desvio', ['desvio']).hints[2], 'Ya la vieron: te esperan');
    for (const id of ['costado', 'desvio']) for (let i = 0; i < 20; i++) assert.ok(own(i, id).shot < 4.5);
});
test('las faltas comunes explican la regla y van marcadas; tarjetas y goles no', () => {
    const kind = (m: HockeyMatch) => (m.notice as FoulNotice | null)?.kind;
    const m = make(3, { human: 0 }), at = m.att(0); m.phase = 'play'; const r = m.bodies[m.bodies.length / 2 + 4], b = m.bodies[4]; r.x = b.x = 0;
    deep(m).foul(r, 'Golpe al palo', false); assert.equal(m.notice!.sub, 'Le pegó al palo de la tuya. Sacás vos.'); assert.equal(kind(m), 'falta');
    deep(m).foul(b, 'Pie', false); assert.equal(m.notice!.sub, `${nameOf(b.p)} la tocó con el pie. Saca ${m.teams[1].name}.`);
    r.x = at * (L - 5); r.z = 0; deep(m).foul(r, 'Pie en el área', false); assert.match(m.notice!.sub!, /Córner corto para vos\.$/);
    for (let k = 0; k < 300 && !/^Tarjeta/.test(m.notice!.text); k++) { b.out = 0; b.x = 0; deep(m).foul(b, 'Golpe al palo', true); }
    assert.match(m.notice!.text, /^Tarjeta/); assert.equal(kind(m), undefined);
    m.say('Gol'); assert.equal(kind(m), undefined);
});
test('las lecciones de los primeros pasos dejan la jugada servida, aunque haya algo en curso', () => {
    for (const human of [0, 1] as const) for (const k of ['correr', 'pase', 'defensa', 'tanto'] as const) {
        const m = new HockeyMatch(team('A1'), team('B1'), { seed: 8, seconds: 240, difficulty: 'normal', human, practice: 'cancha' }), inp = emptyInput(), at = m.att(human);
        for (let i = 0; i < 200; i++) m.step(inp);
        m.bodies[3].out = 120; inner(m).setPiece('pc', human); m.step(inp); m.lesson(k);
        assert.equal(m.phase, 'play'); assert.ok(!m.set && !m.pass && !m.meter && !m.choices && !m.notice); assert.ok(m.bodies.every((b) => b.out === 0));
        const h = m.bodies[m.ball.holder], u = m.bodies[m.ctl]; assert.equal(u.team, human); assert.equal(h.team === human, k !== 'defensa');
        if (k === 'defensa') { const d = Math.hypot(h.x - u.x, h.z - u.z); assert.ok(d > 10 && d < 14); } else assert.equal(h, u);
        if (k === 'correr' || k === 'pase') assert.ok(m.pressure(human, h.x, h.z) > 20);
        if (k === 'pase') for (const s of [1, -1]) assert.ok(m.bodies.some((b) => b.team === human && b !== h && Math.abs(b.z - s * 8) < 0.1 && Math.abs(b.x - h.x) < 4));
        if (k === 'tanto') { assert.ok(Math.abs(L - h.x * at - 20) < 0.1); assert.equal(m.bodies.filter((b) => b.team !== human && b.pos !== 'AR' && b.x * at > h.x * at).length, 1); }
        for (let i = 0; i < 60; i++) m.step(inp);
        assert.equal(m.phase, 'play'); assert.equal(m.clock, 0);
    }
});
test('misma semilla y mismos botones, mismo partido', () => {
    const run = () => {
        const m = make(17, { human: 0, difficulty: 'dificil' }), i = emptyInput(), r = createRng(99); let sum = 0;
        for (let k = 0; k < 60 * 300 && !m.over; k++) { if (m.phase === 'half') m.resume(); if (k % 20 === 0) { i.mx = r.float(-0.3, 1) * m.att(0); i.mz = r.float(-1, 1); } feed(i.a, k % 90 < (k % 180 < 90 ? 8 : 30)); feed(i.b, k % 70 < 12); feed(i.c, k % 110 < 4); m.step(i); sum += m.ball.x * 3 + m.ball.z + m.bodies[7].x; }
        return JSON.stringify([m.score, m.stats, m.scores, m.clock, sum]);
    };
    assert.equal(run(), run());
});

/* ---------- que se sienta hockey: quite, arquera y tiros ---------- */
type Raw = { give(b: unknown): void; positions(i: unknown): void; tryTackle(q: unknown, c: unknown, bonus: number, at: number): void; shoot(c: unknown, tz: number, pw: number): void; safe: number; think: number; time: number; meter: unknown };
const raw = (m: HockeyMatch) => m as unknown as Raw, RIVAL = 19;
/** Una rival encara y la que maneja la persona la espera de frente: las demás no están. */
function faceOff(seed: number, difficulty: Difficulty = 'normal') {
    const m = make(seed, { human: 0, difficulty }), at = m.att(0), u = m.bodies[5], c = m.bodies[RIVAL]; m.phase = 'play'; m.pt = 1;
    for (const b of m.bodies) if (b !== u && b !== c && b.pos !== 'AR') b.out = 1e8;
    c.x = at * 14; c.z = (seed % 7) - 3; c.vx = -at * 4; c.dir = at > 0 ? Math.PI : 0; u.x = c.x - at * 9; u.z = c.z + 0.4; u.dir = at > 0 ? 0 : Math.PI;
    raw(m).give(c); m.ctl = u.i; raw(m).safe = 0;
    return { m, at, u, c, gap: () => Math.hypot(m.ball.x - u.x, m.ball.z - u.z) };
}
/** La persona la espera y aprieta cuando `press` dice; devuelve cómo terminó. */
function duelo(seed: number, press: (gap: number, k: number) => boolean) {
    const { m, at, u, c, gap } = faceOff(seed), inp = emptyInput();
    for (let k = 0; k < 400; k++) {
        const gx = c.x + c.vx * 0.3 - at * 1.6, gz = c.z + c.vz * 0.3, l = Math.hypot(gx - u.x, gz - u.z) || 1, v = Math.min(1, l / 1.2);
        inp.mx = ((gx - u.x) / l) * v; inp.mz = ((gz - u.z) / l) * v; feed(inp.b, press(gap(), k)); m.step(inp);
        if (m.stats[0].c) return 'falta'; if (m.ball.holder !== c.i) return m.phase === 'play' ? 'gana' : 'nada'; if ((u.x - c.x) * at > 3) return 'nada';
    }
    return 'nada';
}
test('quite: se mide a la bocha, de frente a metro y medio ya llega y de atrás no la saca a través de la rival', () => {
    let front = 0, back = 0;
    for (let s = 1; s <= 40; s++) for (const side of [1, -1]) {
        const { m, at, u, c, gap } = faceOff(s), inp = emptyInput(); c.vx = c.vz = 0; raw(m).think = 9; m.ball.x = c.x - at * 0.7; m.ball.z = c.z;
        u.x = side > 0 ? m.ball.x - at * 1.5 : c.x + at * 1.6; u.z = c.z; feed(inp.b, true); assert.ok(side > 0 ? gap() < 1.55 : gap() > 2.2); m.step(inp);
        // El que llega queda 1,25 s sin poder volver a entrar; el toque al aire, 0,7.
        if (u.cd > 1) { if (side > 0) front++; else back++; }
    }
    assert.ok(front >= 38 && back === 0, `de frente ${front}, de atrás ${back}`);
});
test('quite: entrar a tiempo y una sola vez gana más y es menos falta que apretar sin parar', () => {
    const run = (how: 'tiempo' | 'sin parar') => { const o = { gana: 0, falta: 0, nada: 0 }; for (let s = 1; s <= 200; s++) { let seen = 0; o[duelo(s, (g, k) => how === 'tiempo' ? (g < 1.3 || seen > 0) && ++seen === 10 : k % 8 < 3)]++; } return o; };
    const a = run('tiempo'), b = run('sin parar'); assert.ok(a.gana > b.gana + 40 && a.falta < b.falta - 15, `${JSON.stringify(a)} contra ${JSON.stringify(b)}`);
});
test('quite: el toque que cae con la bocha recién cambiada de manos no se pierde, se juega apenas se puede', () => {
    let n = 0;
    for (let s = 1; s <= 40; s++) { const { m, at, u, c } = faceOff(s), inp = emptyInput(); c.vx = 0; raw(m).think = 9; m.ball.x = c.x - at * 0.7; m.ball.z = c.z; u.x = m.ball.x - at; u.z = c.z; raw(m).safe = 0.2; for (let k = 0; k < 24; k++) { c.vx = c.vz = 0; feed(inp.b, k < 3); m.step(inp); if (u.cd > 1) { n++; break; } } }
    assert.ok(n >= 36, `${n} de 40`);
});
test('quite: el aro aparece en la bocha cuando está a tiro, y se va al entrar', () => {
    const { m, at, u, c } = faceOff(3), inp = emptyInput(); raw(m).think = 9; m.step(inp); assert.equal(m.mark, null, 'de lejos no hay aro');
    m.ball.x = c.x - at * 0.7; u.x = m.ball.x - at; u.z = c.z; m.step(inp); assert.ok(m.mark && Math.hypot(m.mark.x - m.ball.x, m.mark.z - m.ball.z) < 0.6, 'a un metro, sí');
    feed(inp.b, true); m.step(inp); assert.equal(m.mark, null);
});
test('si te la sacan cargando el tiro, la barra se va con la bocha', () => {
    let n = 0;
    for (let s = 1; s <= 30; s++) { const m = make(s, { human: 0 }), at = m.att(0), inp = emptyInput(), c = m.bodies[9], q = m.bodies[RIVAL]; stage(m, c); c.x = 0; c.z = 0; for (let k = 0; k < 12; k++) { feed(inp.b, true); m.step(inp); } assert.ok(m.meter); q.x = m.ball.x + at; q.z = m.ball.z; raw(m).tryTackle(q, c, 1, at); if (m.ball.holder !== c.i && m.phase === 'play') { n++; assert.equal(m.meter, null); } }
    assert.ok(n > 15, `${n} robos`);
});
/** Una atacante con la bocha a `r` metros del arco y la arquera ya acomodada; las demás, lejos. */
function mouth(seed: number, r: number, cover = false) {
    const m = make(seed), at = m.att(0), inp = emptyInput(), c = m.bodies[9], k = m.bodies[11]; m.phase = 'play'; m.pt = 5; raw(m).time = 10;
    for (const b of m.bodies) if (b !== c && b.pos !== 'AR') { b.lock = 999; b.x = -at * 40; b.z = (b.slot - 5) * 4; }
    if (cover) { const q = m.bodies[13]; q.lock = 0; q.x = at * (L - r / 2); q.z = 0; }
    c.x = at * (L - r); c.z = 0; c.dir = at > 0 ? 0 : Math.PI; raw(m).give(c); k.x = at * (L - 1); k.z = 0;
    for (let q = 0; q < 90; q++) { c.x = at * (L - r); c.z = 0; c.vx = c.vz = 0; if (cover) { const d = m.bodies[13]; d.x = at * (L - r / 2); d.z = 0; } raw(m).positions(inp); (m as unknown as { integrate(x: number, z: number): void }).integrate(L + 2, 30); m.ball.x = c.x + at * 0.7; m.ball.z = 0; }
    return { m, at, c, k, inp, out: L - k.x * at };
}
test('arquera: sale a achicar a la que viene sola y se queda si hay quien la cruce', () => {
    const a = mouth(5, 12), b = mouth(5, 12, true); assert.ok(a.out > 3.2 && b.out < 2.4, `sola ${a.out.toFixed(1)}, con cruce ${b.out.toFixed(1)}`);
});
test('arquera: sigue la bocha de a poco, no espera a estar corrida un metro', () => {
    const { m, at, c, k, inp } = mouth(7, 10); c.z = 4; m.ball.z = 4;
    for (let q = 0; q < 90; q++) { c.x = at * (L - 10); c.z = 4; c.vx = c.vz = 0; raw(m).positions(inp); (m as unknown as { integrate(x: number, z: number): void }).integrate(L + 2, 30); m.ball.x = c.x + at * 0.7; m.ball.z = 4; }
    const r = Math.hypot(L - m.ball.x * at, m.ball.z), off = Math.abs((k.z * (L - m.ball.x * at) - (L - k.x * at) * m.ball.z) / r); assert.ok(off < 0.25, `a ${off.toFixed(2)} m de la línea`);
});
test('arquera: la que ya la pasó no la ataja de espaldas', () => {
    let goals = 0;
    for (let s = 1; s <= 100; s++) { const { m, at, c, k, inp } = mouth(s, 6); c.x = at * (L - 4); c.z = 1.6; k.x = at * (L - 6); k.z = 0.4; raw(m).give(c); raw(m).shoot(c, 0.3, 0.4); for (let q = 0; q < 60 && !m.score[0]; q++) m.step(inp); goals += m.score[0]; }
    assert.ok(goals > 90, `${goals} de 100 al arco vacío`);
});
test('arquera: de cerca se la vence más que de lejos', () => {
    const run = (r: number) => { let g = 0; for (let s = 1; s <= 250; s++) { const { m, c, inp } = mouth(s, r); raw(m).shoot(c, (s % 2 ? 1 : -1) * GW * 0.66, 0.55); for (let q = 0; q < 90 && !m.score[0] && m.phase === 'play'; q++) m.step(inp); g += m.score[0]; } return g / 250; };
    const a = run(5), b = run(13); assert.ok(a > b + 0.12, `a 5 m ${a}, a 13 m ${b}`);
});
test('la máquina no tira apenas pisa el área: de lejos y sola, se acerca', () => {
    let far = 0;
    for (let s = 1; s <= 200; s++) { const { m, at, c, inp } = mouth(s, 13.5); raw(m).think = 0; for (let q = 0; q < 240 && !m.shot && m.phase === 'play' && m.ball.holder === c.i; q++) m.step(inp); if (m.shot && Math.hypot(L - c.x * at, c.z) > 11.5) far++; }
    assert.ok(far < 70, `${far} de 200 tiran desde lejos`);
});
