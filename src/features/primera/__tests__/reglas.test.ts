import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, type Body, type Side } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';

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
test('hockey: el saque del medio va alternado, y el último cuarto lo saca la que sacó el primero', () => {
    const m = hockey(3), h = m as unknown as H, l: Side[] = [], first = (m as unknown as { firstPush: Side }).firstPush, was = h.kickOff.bind(m);
    h.kickOff = (t) => { if (m.phase === 'break' || m.phase === 'half') l.push(t); was(t); };
    const inp = emptyInput(); for (let k = 0; k < 1e6 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(inp); }
    const o = first === 0 ? 1 : 0; assert.deepEqual(l, [o, o, first]);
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
