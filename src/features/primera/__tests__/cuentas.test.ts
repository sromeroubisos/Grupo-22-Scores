/* Lo que hizo cada uno en el partido (`Match.planilla`). Quién hizo los tantos es otra cosa: está en planilla.test.ts. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, defaultTactics, makeSquad, nameOf, toSevenTeam, type MatchTeam, type Player, type Sport } from '../data/model.ts';
import { emptyInput, other, type Body, type Match, type Planilla, type Side } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';

const K: (keyof Planilla)[] = ['tackles', 'errados', 'metros', 'quiebres', 'pases', 'robos', 'perdidas', 'penales', 'asistencias', 'palos', 'tiros'];
const team = (sport: Sport, id: string): MatchTeam => {
    const tactics = defaultTactics(sport);
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, 68, 'm', tactics.formation), tactics, stadium: 1 };
};
const xv = (seed: number, human: Side | -1 = -1, seconds = 240) => new RugbyMatch(team('rugby', `A${seed}`), team('rugby', `B${seed}`), { seed, seconds, difficulty: 'normal', human });
const seven = (seed: number) => new RugbyMatch(toSevenTeam(CLUBS.rugby[seed % 20]), toSevenTeam(CLUBS.rugby[(seed + 7) % 20]), { seed, seconds: 180, difficulty: 'normal', human: -1 });
const hockey = (seed: number, knockout = false) => new HockeyMatch(team('hockey', `A${seed}`), team('hockey', `B${seed}`), { seed, seconds: 240, difficulty: 'normal', human: -1, knockout });
/** Lo privado del motor que hace falta para mirar o armar una jugada. */
interface Inside { enterPlay(): void; give(b: Body): void; penalty(t: Side, x: number, z: number, why: string, who?: Body, by?: Body): void; knockOn(b: Body, x: number, z: number): void; foul(b: Body, why: string, hard: boolean): void; tryTackle(q: Body, c: Body, bonus: number, at: number): void }
/** Juega el partido entero; `look` mira después de cada paso. */
const play = <M extends Match>(m: M, look?: (m: M) => void): M => {
    const i = emptyInput();
    for (let k = 0; k < 60 * 1500 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(i); look?.(m); }
    assert.ok(m.over, 'no terminó'); return m;
};
const sums = (m: Match, t: Side): Planilla => {
    const s = Object.fromEntries(K.map((k) => [k, 0])) as unknown as Planilla;
    for (const p of m.teams[t].players) { const h = m.planilla[p.id]; if (h) for (const k of K) s[k] += h[k]; }
    return s;
};
const SIDES: Side[] = [0, 1];

test('rugby: lo de cada uno suma lo del equipo', () => {
    for (const m of [xv(1), xv(2), xv(3), seven(4), seven(5), seven(6)]) {
        // Los del montón: el árbitro cobra sin nombrar a nadie. Los de scrum robados tampoco son de uno.
        const pile = [0, 0], pack = [0, 0], g = m as unknown as Inside, pen = g.penalty.bind(m); let seen = -1;
        g.penalty = (t, x, z, why, who, by = who) => { const was = m.stats[other(t)].c; pen(t, x, z, why, who, by); if (m.stats[other(t)].c > was && by?.team !== other(t)) pile[other(t)]++; };
        play(m, () => { if (m.noticeId !== seen) { seen = m.noticeId; if (m.notice?.text === 'Scrum robado') pack[other(m.poss)]++; } });
        for (const t of SIDES) {
            const s = sums(m, t), q = m.stats[t], r = m.stats[other(t)];
            assert.equal(s.tackles, q.a, 'tackles'); assert.equal(s.quiebres, q.b, 'quiebres'); assert.equal(s.errados, r.b, 'cada quiebre es un tackle errado del otro');
            assert.equal(s.penales + pile[t], q.c, 'penales'); assert.equal(s.perdidas + pack[t], q.d, 'pérdidas'); assert.ok(s.robos <= r.d, 'nadie roba más de lo que el otro pierde');
        }
    }
});
test('hockey: lo de cada una suma lo del equipo', () => {
    for (const seed of [1, 2, 3, 4]) {
        // Al quite se gana, se comete falta, o la dejan atrás: eso último es el regate de la otra.
        const m = hockey(seed), g = m as unknown as Inside, go = g.tryTackle.bind(m), won = [0, 0], past = [0, 0];
        g.tryTackle = (q, c, b, at) => { const w = m.planilla[q.p.id].tackles, f = m.stats[0].c + m.stats[1].c, r = m.planilla[c.p.id].quiebres; go(q, c, b, at); const ok = m.planilla[q.p.id].tackles > w, bad = m.stats[0].c + m.stats[1].c > f; if (ok) won[q.team]++; if (!ok && !bad) { past[c.team]++; assert.equal(m.ball.holder, c.i, 'la sigue llevando'); } assert.equal(m.planilla[c.p.id].quiebres - r, !ok && !bad ? 1 : 0); };
        play(m);
        for (const t of SIDES) {
            assert.equal(sums(m, t).tackles, won[t], 'quites ganados'); assert.equal(sums(m, t).quiebres, past[t], 'regates'); assert.ok(past[t] > 0);
            const s = sums(m, t), q = m.stats[t], r = m.stats[other(t)];
            // `d` se llama Pérdidas en la pantalla, pero el motor cuenta las que recupera cada equipo: por eso va con los robos.
            assert.equal(s.robos, q.d, 'robos'); assert.equal(s.penales, q.c, 'faltas'); assert.ok(s.perdidas <= r.d, 'las que quedan de un tiro no las perdió nadie');
            assert.equal(s.errados, 0); assert.ok(s.pases > 10 && s.metros > 20);
        }
    }
});
test('los penales y las faltas son del que los comete', () => {
    const count = (m: Match) => Object.entries(m.planilla).filter(([, h]) => h.penales > 0).map(([id, h]) => [id, h.penales]);
    for (const t of SIDES) {
        const m = xv(71), g = m as unknown as Inside, by = m.at(other(t), 6); g.enterPlay(); g.penalty(t, 0, 0, 'Offside', undefined, by);
        assert.deepEqual(count(m), [[by.p.id, 1]], 'a favor de uno, lo comete el otro'); assert.equal(m.stats[other(t)].c, 1); assert.equal(m.stats[t].c, 0);
        const n = xv(71), h = n as unknown as Inside; h.enterPlay(); h.penalty(t, 0, 0, 'Se derrumba el scrum'); assert.deepEqual(count(n), [], 'los del montón no son de nadie'); assert.equal(n.stats[other(t)].c, 1);
        const k = hockey(72), f = k.at(t, 4); (k as unknown as Inside).foul(f, 'Golpe al palo', false); assert.deepEqual(count(k), [[f.p.id, 1]]); assert.equal(k.stats[t].c, 1);
    }
});
test('están los que pisaron la cancha y nadie más, con números sanos', () => {
    for (const m of [xv(7), seven(8), hockey(9)] as Match[]) {
        const on = new Set(m.bodies.map((b) => b.p.id)); play(m, () => { for (const b of m.bodies) on.add(b.p.id); });
        assert.deepEqual(new Set(Object.keys(m.planilla)), on); assert.ok(on.size > m.bodies.length, 'hubo cambios');
        for (const h of Object.values(m.planilla)) { assert.deepEqual(Object.keys(h), K); for (const k of K) { assert.ok(Number.isFinite(h[k]) && h[k] >= 0, k); if (k !== 'metros') assert.ok(Number.isInteger(h[k]), k); } }
        assert.deepEqual(JSON.parse(JSON.stringify(m.planilla)), m.planilla, 'se puede guardar tal cual');
    }
});
test('el que entra arranca de cero y al que sale no le suman más', () => {
    let subs = 0, busy = 0;
    for (const seed of [11, 12, 13]) {
        const m = xv(seed), out: [Player, Player, string][] = [], sub = m.substitute.bind(m), row = (p: Player) => JSON.stringify({ ...m.planilla[p.id], metros: 0 });
        m.substitute = (t, slot, k) => { const was = m.teams[t].players[slot], ok = sub(t, slot, k); if (ok) { const now = m.teams[t].players[slot]; out.push([was, now, row(was)]); assert.ok(K.every((q) => m.planilla[now.id][q] === 0), 'entra en cero'); } return ok; };
        play(m); subs += out.length;
        for (const [was, now, h] of out) { assert.equal(row(was), h, 'el que salió'); if (K.some((q) => m.planilla[now.id][q] > 0)) busy++; }
    }
    assert.ok(subs > 10 && busy > subs / 2, `${busy} de ${subs}`);
});
test('los metros son los que ganó hacia adelante', () => {
    for (const t of SIDES) {
        const m = xv(21, t), g = m as unknown as Inside, i = emptyInput(); g.enterPlay();
        const at = m.att(t), b = m.bodies[m.at(t, 11).i], run = (dir: number, n: number) => { i.mx = dir; for (let k = 0; k < n; k++) { m.bodies.forEach((q) => { if (q !== b) { q.x = -at * 40; q.vx = q.vz = 0; } }); m.step(i); assert.equal(m.phase, 'play'); } };
        b.x = -at * 10; b.z = 0; g.give(b); m.ctl = b.i; run(at, 1); const from = b.x, was = m.planilla[b.p.id].metros;
        run(at, 120); assert.ok((b.x - from) * at > 6, 'corrió'); assert.equal(m.planilla[b.p.id].metros, was, 'se anotan cuando la suelta');
        const far = (b.x - from) * at; g.knockOn(b, b.x, b.z); m.step(emptyInput());
        const got = m.planilla[b.p.id]; assert.ok(Math.abs(got.metros - was - far) < 0.6, `${got.metros} por ${far}`); assert.equal(got.perdidas, 1);
        // Para atrás no resta.
        const n = xv(22, t), h = n as unknown as Inside, c = n.at(t, 11), j = emptyInput(); h.enterPlay(); c.x = at * 5; c.z = 0; h.give(c); n.ctl = c.i; j.mx = -at;
        for (let k = 0; k < 60; k++) { n.bodies.forEach((q) => { if (q !== c) { q.x = -at * 40; q.vx = q.vz = 0; } }); n.step(j); }
        assert.ok((c.x - at * 5) * at < -1, 'retrocedió'); h.knockOn(c, c.x, c.z); n.step(emptyInput()); assert.ok(n.planilla[c.p.id].metros < 0.3);
    }
});
test('el que pesca se lleva el robo', () => {
    let seen = -1, n = 0;
    for (const seed of [31, 32, 33, 34, 35, 36]) { const was: Record<string, number> = {}; seen = -1; play(xv(seed, -1, 360), (m) => {
        const s = m.notice?.sub ?? '';
        if (m.noticeId !== seen) { seen = m.noticeId; if (s.startsWith('La pescó ')) { const up = m.bodies.filter((b) => m.planilla[b.p.id].robos > (was[b.p.id] ?? 0)); assert.equal(up.length, 1); assert.equal(`La pescó ${nameOf(up[0].p)}`, s); n++; } }
        for (const b of m.bodies) if (m.planilla[b.p.id].robos !== was[b.p.id]) was[b.p.id] = m.planilla[b.p.id].robos;
    }); }
    assert.ok(n > 0, 'nadie pescó en seis partidos');
});
test('la definición de hockey no va a la planilla, salvo las faltas', () => {
    let n = 0;
    for (let seed = 40; seed < 60 && n < 2; seed++) {
        const m = hockey(seed, true); let was = '';
        const row = () => JSON.stringify(Object.entries(m.planilla).map(([id, h]) => [id, { ...h, penales: 0 }]).filter(([, h]) => Object.values(h).some((v) => v > 0)));
        play(m, () => { if (m.shootout && !was) was = row(); });
        if (was) { n++; assert.equal(row(), was); }
    }
    assert.ok(n > 0, 'ninguno llegó a la definición');
});
test('contar no decide nada, salvo quién sale en los cambios, ni arma objetos por paso', () => {
    // Los cambios sí miran cómo viene jugando cada uno: acá se juega sin ese dato.
    const ciego = <M extends Match>(m: M): M => Object.assign(m, { notaDe: () => null });
    for (const mk of [() => ciego(xv(61)), () => ciego(seven(62)), () => ciego(hockey(63, true))] as (() => Match)[]) {
        const a = play(mk()), rows = new Map<string, Planilla>(), b = mk(); let k = 0;
        // Al segundo le ensucian la planilla todo el tiempo: si alguna decisión la mirara, saldría otro partido.
        play(b, (m) => { if (++k % 50 === 0) for (const h of Object.values(m.planilla)) { h.tackles += 1000; h.metros += 1e6; h.penales += 7; } for (const q of m.bodies) { const h = m.planilla[q.p.id]; assert.equal(rows.get(q.p.id) ?? h, h, 'el mismo renglón de punta a punta'); rows.set(q.p.id, h); } });
        assert.deepEqual([b.score, b.scores, b.stats, b.minute], [a.score, a.scores, a.stats, a.minute]);
        assert.deepEqual(play(mk()).planilla, a.planilla, 'misma semilla, misma planilla');
    }
});
