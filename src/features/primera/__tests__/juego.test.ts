/* Lo que marcó la prueba de juego de hockey. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HockeyMatch } from '../match/hockey.ts';
import { emptyInput, feed } from '../match/core.ts';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
const side = (id: string): MatchTeam => { const tactics = defaultTactics('hockey'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('hockey', id, 70, 'f', tactics.formation), tactics, stadium: 1 }; };
interface In { give(b: unknown): void; setPiece(k: string, t: 0 | 1): void; setStart(t: 0 | 1): void }
const fresh = (seed: number) => new HockeyMatch(side('A'), side('B'), { seed, seconds: 360, difficulty: 'normal', human: 0 });

test('seguir apuntando después del pase no lo pierde', () => {
    let got = 0, tried = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const m = fresh(seed), g = m as unknown as In, i = emptyInput(), at = m.att(0);
        for (let n = 0; n < 200 && m.phase !== 'play'; n++) { i.mx = at; m.step(i); }
        i.mx = 0; for (const b of m.bodies) if (b.team === 1) b.x = at * 44;
        const c = m.bodies.find((b) => b.team === 0 && b.pos === 'VO')!; g.give(c); i.mx = at;
        feed(i.a, true); m.step(i); feed(i.a, false); m.step(i); feed(i.a, false);
        const to = m.ctl; if (to === c.i) continue; tried++;
        for (let n = 0; n < 150 && m.ball.holder < 0; n++) m.step(i);
        if (m.ball.holder === to) got++;
    }
    assert.ok(tried > 20 && got / tried > 0.8, `${got} de ${tried}`);
});
test('en el córner a favor, después del tiro manejás a la que tiró', () => {
    for (let seed = 1; seed <= 20; seed++) {
        const m = fresh(seed), g = m as unknown as In, i = emptyInput(); g.setPiece('pc', 0); const taker = m.ctl; m.step(i); m.choose('arrastrada');
        let n = 0; while (m.phase === 'set' && n++ < 900) { feed(i.b, n % 40 === 0); m.step(i); }
        assert.equal(m.phase, 'play'); assert.equal(m.ctl, taker); assert.equal(m.cam, 'kick');
    }
});
test('defendiendo el córner, leer el cuerpo de la que tira rinde más que no elegir', () => {
    const goals = (read: boolean) => {
        let k = 0;
        for (let seed = 1; seed <= 500; seed++) {
            const m = fresh(seed), g = m as unknown as In, i = emptyInput(); g.setPiece('pc', 1); m.step(i);
            if (read) { const s = (m as unknown as { set: { tell: number; taker: number } }).set, at = m.att(1), tk = m.bodies[s.taker], lean = tk.dir - Math.atan2(-tk.z, at * 45.7 - tk.x); m.choose(Math.abs(lean) < 0.15 ? '1' : lean < 0 ? '0' : '2'); }
            for (let n = 0; n < 420 && m.score[1] === 0 && !(m.phase === 'play' && m.pt > 1.2); n++) m.step(i);
            k += m.score[1];
        }
        return k / 500;
    };
    const no = goals(false), yes = goals(true);
    console.log('gol de córner en contra: sin elegir', no, 'leyendo', yes);
    assert.ok(yes < no - 0.04);
});
test('en la salida nadie arranca adentro del campo rival', () => {
    for (let seed = 1; seed <= 20; seed++) { const m = fresh(seed); for (const b of m.bodies) if (Math.hypot(b.x, b.z) > 1) assert.ok(b.x * m.att(b.team) <= 0.01, `${b.team} ${b.slot}: ${b.x}`); }
});
