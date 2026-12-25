/* El joystick: cada botón hace una sola cosa por momento, y cada patada tiene el suyo. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { haceEn, MANDO, marcaDe, nombreDe, rotulo, situacionDe, type Pie } from '../match/mando.ts';
import { createMatch } from '../match/run.ts';

const l = CLUBS.rugby.filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam('rugby', c));
type X = { buttons: string[]; poss: number; aim: number };

test('todo lo que se puede hacer en un partido tiene su botón', () => {
    const seen = new Set<string>(), bad = new Set<string>();
    for (let seed = 1; seed < 9; seed++) {
        const m = createMatch('rugby', l[0], l[1], { seed, seconds: 240, difficulty: 'normal', human: 0 }), inp = emptyInput(), x = m as unknown as X;
        for (let n = 0; n < 60 * 500 && !m.over; n++) {
            if (m.phase === 'half') m.resume();
            const en = situacionDe('rugby', { phase: m.phase, labels: x.buttons, mine: x.poss === 0, choices: !!m.choices }); seen.add(en);
            const has = Object.values(MANDO[en]).map((q) => q![0]);
            x.buttons.forEach((q, i) => { const k = (['a', 'b', 'c', 'x2'] as const)[i]; if (q && q !== 'Pase' && !/^Finta/.test(q) && !has.includes(k)) bad.add(`${en} (${m.phase}): ${q}`); });
            for (const c of m.choices ?? []) if (!has.includes(c.key === 'd' ? 'x2' : c.key as 'a')) bad.add(`${en}: ${c.label}`);
            if (m.choices && n % 40 === 0) m.choose(m.choices[(n / 40 + seed) % m.choices.length | 0].id);
            const b = n % 60 < 25; inp.mx = m.att(0) * 0.8; feed(inp.a, n % 50 < 4); feed(inp.b, b); m.step(inp);
        }
    }
    assert.deepEqual([...bad], []); for (const q of ['ataque', 'defensa', 'ruck', 'salida', 'uno', 'patear']) assert.ok(seen.has(q), `no apareció ${q}`);
});

/** Corre con la pelota y patea apretando `held` segundos. Devuelve cuánto subió y a cuántos metros cayó o picó. */
function patea(pie: Pie, held: number) {
    for (let seed = 1; seed < 30; seed++) {
        const m = createMatch('rugby', l[0], l[1], { seed, seconds: 240, difficulty: 'normal', human: 0 }), inp = emptyInput(), x = m as unknown as X, at = m.att(0);
        for (let n = 0; n < 60 * 60; n++) {
            if (m.choices) m.choose(m.choices[0].id);
            const c = m.bodies[m.ball.holder];
            if (m.phase === 'play' && x.poss === 0 && c && c.i === m.ctl && c.lock <= 0 && c.x * at < 0) {
                inp.pie = pie; inp.mx = at * 0.5; const from = c.x; let ok = true;
                for (let t = 0; t < held && ok; t += 1 / 60) { feed(inp.b, true); m.step(inp); ok = m.phase === 'play' && m.ball.holder === c.i; }
                if (!ok) break;
                feed(inp.b, false); m.step(inp); if (m.ball.holder >= 0) break;
                let top = 0, t = 0; do { m.step(emptyInput()); top = Math.max(top, m.ball.y); t += 1 / 60; } while (m.ball.holder < 0 && m.ball.y > 0.3 && t < 6 && m.phase === 'play');
                return { top, far: (m.ball.x - from) * at, t };
            }
            feed(inp.b, n % 60 < 30 && m.phase !== 'play'); inp.pie = undefined; m.step(inp);
        }
    }
    throw new Error(`no se pudo patear: ${pie}`);
}
test('el rastrón nunca se levanta, la patada sube aunque sea un toque y el globo es alto y corto', () => {
    const r = patea('rastron', 0.7), toque = patea('aire', 0.1), aire = patea('aire', 0.7), globo = patea('globo', 0.7);
    assert.ok(r.top < 1.5, `rastrón ${r.top}`); assert.ok(toque.top > 1, `toque ${toque.top}`);
    assert.ok(globo.top > aire.top * 1.3, `alto: ${globo.top} y ${aire.top}`); assert.ok(globo.far < aire.far * 0.85, `corto: ${globo.far} y ${aire.far}`);
});
test('el botón del drop levanta la pelota del ruck si no hay drop', () => {
    assert.deepEqual(haceEn('ruck', 1, false), ['c']); assert.deepEqual(haceEn('salida', 1, true), ['x2']); assert.deepEqual(haceEn('ataque', 1, false), ['x2']);
});
test('los nombres de los botones son los del joystick enchufado', () => {
    assert.equal(marcaDe('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), 'ps'); assert.equal(marcaDe('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)'), 'xbox');
    assert.equal(nombreDe('ataque', 'b', 'xbox', 'rastron'), 'Y'); assert.equal(nombreDe('ataque', 'b', 'ps', 'aire'), '✕'); assert.equal(nombreDe('defensa', 'a', 'ps'), 'L2'); assert.equal(nombreDe('pesca', 'b', 'xbox'), 'R3'); assert.equal(nombreDe('uno', 'b', 'xbox'), '');
    assert.equal(rotulo('Mantené LB o RB', 'ps'), 'Mantené L1 o R1'); assert.equal(rotulo('RS al costado', 'ps'), 'RS al costado'); assert.equal(rotulo('X', 'ps'), '□');
});
