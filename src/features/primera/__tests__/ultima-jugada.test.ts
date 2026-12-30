/* Con la bocina sonada nadie regala la pelota si sumar todavía le sirve: para darlo vuelta, empatarlo o por el bonus. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
import { DT, emptyInput, type Body, type MatchOptions, type Score, type Side } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';

type Inside = Omit<RugbyMatch, 'closing'> & { endPending: boolean; period: number; poss: Side; kick: { team: Side; kind: string; bounced: boolean } | null; enterPlay(): void; setRuck(c: Body): void; att(t: Side): number };
const side = (id: string): MatchTeam => { const tactics = defaultTactics('rugby') as MatchTeam['tactics']; return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 }; };
/** La última jugada, desde un ruck del 0: si la pateó mientras la tenía. `x` es a cuántos metros del medio, para su lado de ataque. */
function ultima(seed: number, score: [number, number], tries: [number, number], x: number, opt: Partial<MatchOptions> = {}) {
    const m = new RugbyMatch(side('A'), side('B'), { seed, seconds: 600, difficulty: 'normal', human: -1, ...opt }) as unknown as Inside, inp = emptyInput();
    m.enterPlay(); m.period = 2; m.clock = 80 * 60; m.endPending = true; m.score = [...score];
    m.scores = ([0, 1] as Side[]).flatMap((team) => Array.from({ length: tries[team] }, () => ({ team, kind: 'Try' }) as Score));
    const c = m.bodies[11], d = m.bodies[15 + 12], at = m.att(0), X = at * x;
    m.bodies.forEach((b, k) => { b.x = b.team === 0 ? X - at * 3 : X + at * 4; b.z = ((k % 15) - 7) * 1.6; }); c.x = X; c.z = 0; d.x = X + at * 0.5; d.z = 0; c.lock = d.lock = 1.6; m.poss = 0; m.setRuck(c);
    let pie = false;
    for (let k = 0; k < 60 / DT && !m.over && m.poss === 0 && m.score[0] === score[0] && m.phase !== 'dead'; k++) { m.step(inp); const q = m.kick; if (q && !q.bounced && q.team === 0 && (q.kind === 'punt' || q.kind === 'touch' || q.kind === 'grubber')) { pie = true; break; } if (m.phase === 'penalty') break; }
    return { pie, sumo: m.score[0] - score[0] };
}
const N = 12, veces = (...q: [[number, number], [number, number], number, Partial<MatchOptions>?]) => { let pie = 0, sumo = 0; for (let n = 0; n < N; n++) { const r = ultima(3 + n * 17, ...q); pie += +r.pie; sumo += +(r.sumo > 0); } return { pie, sumo }; };

test('perdiendo o empatando no la tira afuera, esté donde esté', () => {
    for (const x of [-46, -25, 0, 35]) for (const s of [[10, 14], [10, 12], [10, 10], [10, 30]] as [number, number][]) assert.equal(veces(s, [1, 1], x).pie, 0, `${s} desde ${x}`);
});
test('ganando, juega solo si un try más le da el bonus y perderla no le cuesta el partido', () => {
    assert.equal(veces([25, 10], [3, 1], -10).pie, 0, 'de a quince y con tres tries: va por el cuarto');
    assert.equal(veces([20, 17], [3, 2], 38).pie, 0, 'por tres, pero encima del ingoal');
    for (const [q, por] of [[veces([20, 17], [3, 2], -10), 'por tres y lejos'], [veces([30, 10], [4, 1], 38), 'el bonus ya lo tiene'], [veces([16, 3], [1, 0], 0), 'le faltan tres'], [veces([25, 10], [3, 1], 0, { knockout: true }), 'mata-mata'], [veces([25, 10], [3, 1], 0, { bonus: 'no' }), 'sin bonus en la tabla'], [veces([25, 10], [3, 1], 0, { bonus: 'defensivo' }), 'solo el defensivo']] as const) assert.ok(q.pie > N * 0.8, `${por}: ${q.pie}`);
    assert.equal(veces([25, 10], [3, 1], 0, { bonus: 'tres' }).pie, 0); assert.ok(veces([25, 10], [3, 2], 0, { bonus: 'tres' }).pie > N * 0.8);
});
