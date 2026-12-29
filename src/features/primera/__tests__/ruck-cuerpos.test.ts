/* El ruck se entiende mirando los cuerpos: quién pesca, quién llega tarde y para dónde sale la pelota. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { emptyInput, type Body, type Side } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';

const nation = (id: string) => toMatchTeam('rugby', CLUBS.rugby.find((c) => c.id === id)!);
type Dentro = { servirRuck(): void; steal(why: string, by: Body): void; inRuck(t: Side): Body[] };
const abrir = (seed: number) => { const m = new RugbyMatch(nation('nat-arg'), nation('nat-uru'), { seed, seconds: 600, difficulty: 'normal', human: 0, practice: 'cancha' }), g = m as unknown as Dentro; g.servirRuck(); return { m, g }; };

test('el que pesca se vuelca sobre la pelota mientras se la puede robar, y es uno solo', () => {
    let vistos = 0;
    for (let s = 1; s <= 12; s++) {
        const { m, g } = abrir(s), i = emptyInput(), r = m.ruck!;
        while (m.phase === 'ruck') {
            m.step(i); if (m.phase !== 'ruck') break;
            const l = m.bodies.filter((b) => b.anim === 'bind' && b.side); assert.ok(l.length <= 1);
            if (l.length) { vistos++; assert.equal(l[0].team, 0); assert.ok(m.pt > r.open - 0.32 && m.pt < r.shut + 0.02); }
        }
        assert.ok(g);
    }
    assert.ok(vistos > 60, `${vistos}`);
});
test('robada, la pelota cruza sin saltar y los que la ganaron pasan por arriba', () => {
    for (let s = 1; s <= 12; s++) {
        const { m, g } = abrir(s), i = emptyInput(); for (let k = 0; k < 45; k++) m.step(i);
        const by = g.inRuck(0)[0]; if (m.phase !== 'ruck' || !by) continue;
        // Uno de ellos venía corriendo y no llegó.
        const r = m.ruck!, late = m.bodies.find((b) => b.team === 1 && b.lock <= 0 && !r.joined.includes(b.i))!; r.joined.push(late.i); late.x = r.x + 6; late.z = r.z; late.anim = 'move'; let x = m.ball.x;
        g.steal('Eran 3 contra 1', by); assert.equal(m.poss, 0); assert.equal(late.anim, 'sad'); assert.match(m.notice!.sub!, /llegó tarde$/); assert.equal(m.ball.x, x);
        for (let k = 0; k < 14 && m.phase === 'base'; k++) { m.step(i); assert.ok(Math.abs(m.ball.x - x) < 0.15, `${m.ball.x - x}`); x = m.ball.x; }
        const nuestros = m.bodies.filter((b) => b.anim === 'bind' && b.team === 0); assert.ok(nuestros.length && nuestros.every((b) => b.hug > 0));
        for (let k = 0; k < 60; k++) m.step(i); assert.notEqual(late.anim, 'sad');
    }
});
