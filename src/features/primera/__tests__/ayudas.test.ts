/* Las explicaciones de los botones cubren lo que de verdad pasa en un partido. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { AYUDAS, INTRO, situacion } from '../../../app/juegos/minijuegos/primera/ayudas.ts';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { createMatch } from '../match/run.ts';

for (const sport of ['rugby', 'hockey'] as Sport[]) test(`${sport}: cada situación del partido tiene su explicación`, () => {
    const ids = AYUDAS[sport].map((a) => a.id), seen = new Set<string>();
    for (const id of INTRO[sport]) assert.ok(ids.includes(id), id);
    for (const a of AYUDAS[sport]) assert.doesNotMatch(JSON.stringify(a), /[!¡]/);
    const l = CLUBS[sport].filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam(sport, c));
    // Este jugador no pasa nunca: en hockey pisa el área en dos de cada cinco partidos. Con siete justos, la suerte sola alcanzaba para que no llegara.
    const want = ['ataque', 'defensa', ...(sport === 'rugby' ? ['scrum', 'salida'] : ['area'])];
    for (let seed = 1; seed < 8 || (seed < 30 && !want.every((id) => seen.has(id))); seed++) {
        const m = createMatch(sport, l[0], l[1], { seed, seconds: 240, difficulty: 'normal', human: 0 }), inp = emptyInput(), x = m as unknown as { buttons: string[]; poss: number };
        for (let n = 0; n < 60 * 500 && !m.over; n++) {
            if (m.phase === 'half') m.resume();
            const id = situacion(sport, { phase: m.phase, labels: x.buttons, mine: x.poss === 0, choices: !!m.choices, own: m.ball.holder >= 0 && m.ball.holder === m.ctl }); if (id) seen.add(id);
            if (m.choices && n % 40 === 0) m.choose(m.choices[(n / 40 + seed) % m.choices.length | 0].id);
            const b = n % 60 < 25; inp.mx = m.att(0) * 0.8; inp.b = { down: b, hit: n % 60 === 0, up: n % 60 === 25, held: b ? (n % 60) / 60 : 0 };
            m.step(inp);
        }
    }
    for (const id of seen) assert.ok(ids.includes(id), id);
    for (const id of want) assert.ok(seen.has(id), `no apareció ${id}`);
});
