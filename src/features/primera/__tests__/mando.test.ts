/* El joystick: cada botón hace una sola cosa por momento, y cada patada tiene el suyo. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { haceEn, MANDO, marcaDe, nombreDe, rotulo, situacionDe, type Pie } from '../match/mando.ts';
import { armar, conocido, modelo, ordenar, reposo, suelto, tocado, type Crudo, type Fuente } from '../match/mapas.ts';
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
/** Deja al que la lleva corriendo contra una sola marca de frente, hace la jugada y cuenta cuántas veces pasa. */
function encuentro(que: '' | 'finta' | 'choque' | 'mano' | 'amague', o: { v?: number; two?: boolean; again?: boolean } = {}) {
    let past = 0, kept = 0, n = 0;
    for (let seed = 1; seed <= 150; seed++) {
        const m = createMatch('rugby', l[0], l[1], { seed, seconds: 240, difficulty: 'normal', human: 0 }), inp = emptyInput(), x = m as unknown as X & { safe: number; evadeCd: number; sold: number; burst: number }, at = m.att(0);
        let c = m.bodies[0], ok = false;
        for (let k = 0; k < 60 * 25 && !ok; k++) { if (m.choices) m.choose(m.choices[0].id); c = m.bodies[m.ball.holder]; ok = m.phase === 'play' && x.poss === 0 && !!c && c.i === m.ctl && c.lock <= 0; if (!ok) { feed(inp.b, k % 60 < 30 && m.phase !== 'play'); m.step(inp); } }
        if (!ok) continue;
        const v = o.v ?? 6, ds = m.bodies.filter((b) => b.team === 1 && b.num > 7);
        for (const b of m.bodies) if (b.team === 1) { b.x = -at * 45; b.z = 30; b.vx = b.vz = 0; b.cd = 9; }
        c.x = 0; c.z = 0; c.vx = at * v; c.vz = 0; c.dir = at > 0 ? 0 : Math.PI; m.ball.x = c.x; m.ball.z = c.z; x.safe = 0; x.burst = 0; x.evadeCd = 0; x.sold = o.again ? 5 : 0;
        const pal = m.bodies.find((b) => b.team === 0 && b.num === 11 && b !== c) ?? m.bodies.find((b) => b.team === 0 && b !== c)!; pal.x = -at * 2.5; pal.z = 7; pal.lock = 0;
        (o.two ? ds.slice(0, 2) : ds.slice(0, 1)).forEach((d, i) => { d.x = at * 3.2; d.z = i * 1.2; d.vx = -at * 3; d.vz = 0; d.cd = 0; d.lock = 0; d.dir = at > 0 ? Math.PI : 0; });
        inp.mx = at * (v / 7); inp.mz = 0; inp.sprint = v > 5; feed(inp.b, false); feed(inp.a, false); inp.amague = que === 'amague' ? 1 : undefined; if (que === 'amague') m.step(inp); inp.amague = undefined;
        kept += Number(m.ball.holder === c.i); n++;
        let hit = false;
        for (let k = 0; k < 80 && m.phase === 'play' && m.ball.holder === c.i && c.anim !== 'fall'; k++) {
            const near = Math.min(...ds.slice(0, 2).map((d) => Math.hypot(d.x - c.x, d.z - c.z))) < 1.7, go = near && !hit && que !== 'amague' && que !== ''; if (go) hit = true;
            feed(inp.c, go && que === 'finta'); inp.paso = go && que === 'finta' ? 1 : 0; feed(inp.e!, go && (que === 'choque' || que === 'mano')); inp.mano = que === 'mano'; m.step(inp);
        }
        past += Number(m.phase === 'play' && m.ball.holder === c.i && c.anim !== 'fall');
    }
    return { past: past / n, kept: kept / n, n };
}
test('el amague de pase no suelta la pelota, le gana tiempo a la marca y repetido rinde menos', () => {
    const nada = encuentro(''), uno = encuentro('amague'), otro = encuentro('amague', { again: true });
    assert.ok(uno.n > 70, `jugadas: ${uno.n}`); assert.equal(uno.kept, 1);
    assert.ok(uno.past > nada.past + 0.08 && uno.past < 0.85, `amague ${uno.past}, sin nada ${nada.past}`); assert.ok(otro.past < uno.past, `repetido ${otro.past}`);
});
test('el hand-off sirve sin carrera, contra uno solo y no más que el choque lanzado', () => {
    const lento = encuentro('mano', { v: 2.5 }), nada = encuentro('', { v: 2.5 }), dos = encuentro('mano', { two: true }), mano = encuentro('mano'), choque = encuentro('choque');
    assert.ok(lento.past > nada.past + 0.06, `parado ${lento.past}, sin nada ${nada.past}`); assert.ok(dos.past < mano.past, `contra dos ${dos.past}`); assert.ok(mano.past < choque.past + 0.08, `mano ${mano.past}, choque ${choque.past}`);
});
test('los nombres de los botones son los del joystick enchufado', () => {
    assert.equal(marcaDe('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), 'ps'); assert.equal(marcaDe('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)'), 'xbox');
    assert.equal(nombreDe('ataque', 'b', 'xbox', 'rastron'), 'Y'); assert.equal(nombreDe('ataque', 'b', 'ps', 'aire'), '✕'); assert.equal(nombreDe('defensa', 'a', 'ps'), 'L2'); assert.equal(nombreDe('pesca', 'b', 'xbox'), 'R3'); assert.equal(nombreDe('uno', 'b', 'xbox'), '');
    assert.equal(rotulo('Mantené LB o RB', 'ps'), 'Mantené L1 o R1'); assert.equal(rotulo('RS al costado', 'ps'), 'RS al costado'); assert.equal(rotulo('X', 'ps'), '□');
});

const pad = (id: string, nb: number, axes: number[], on: number[] = [], mapping = ''): Crudo => ({ id, mapping, axes, buttons: Array.from({ length: nb }, (_, i) => ({ pressed: on.includes(i), value: on.includes(i) ? 1 : 0 })) });
const aprieta = (g: Crudo) => { const o = ordenar(g, conocido(g)!); return o.buttons.flatMap((b, i) => (b.pressed ? [i] : [])); };
const ds4 = (on: number[], cruz = 1.28) => pad('054c-09cc-Wireless Controller', 14, [0, 0, 0, -1, -1, 0, 0, 0, 0, cruz], on);

test('los de Sony que el navegador no ordena quedan en el orden estándar', () => {
    assert.deepEqual([[1], [2], [0], [3], [4], [5], [6], [7], [8], [9]].map((q) => aprieta(ds4(q))[0]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepEqual([-1, -0.714, -0.428, -0.143, 0.143, 0.428, 0.714, 1].map((v) => aprieta(ds4([], v))), [[12], [12, 15], [15], [13, 15], [13], [13, 14], [14], [12, 14]]);
    assert.deepEqual(aprieta(ds4([])), [], 'suelto no aprieta nada');
    const stick = ds4([]); (stick.axes as number[]).splice(2, 4, 0.5, -1, -1, -0.8); assert.deepEqual(ordenar(stick, conocido(stick)!).axes, [0, 0, 0.5, -0.8]);
    const ds3 = (on: number[]) => pad('054c-0268-PLAYSTATION(R)3 Controller', 19, [0, 0, 0, 0, 0, 0], on);
    assert.deepEqual([14, 13, 15, 12, 10, 11, 8, 9, 0, 3, 4, 6, 7, 5].map((n) => aprieta(ds3([n]))[0]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15]);
    assert.equal(conocido(pad('Generic USB Joystick (Vendor: 0079 Product: 0006)', 12, [0, 0, 0, 0])), null);
});
test('cada modelo se llama por su nombre y muestra sus botones', () => {
    const std = (v: string, p: string, n = 'Wireless Controller') => `${n} (STANDARD GAMEPAD Vendor: ${v} Product: ${p})`;
    assert.deepEqual([std('054c', '0ce6'), std('054c', '09cc'), std('054c', '0268'), '54c-268-PLAYSTATION(R)3 Controller', 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', std('045e', '0b12', 'Xbox Wireless Controller')].map((q) => [marcaDe(q), modelo(q)]),
        [['ps5', 'DualSense'], ['ps', 'DualShock 4'], ['ps3', 'DualShock 3'], ['ps3', 'DualShock 3'], ['xbox', 'Xbox'], ['xbox', 'Xbox']]);
    assert.equal(nombreDe('ataque', 'b', 'ps5', 'aire'), '✕'); assert.equal(rotulo('Select', 'ps3'), 'Select'); assert.equal(rotulo('Select', 'ps5'), 'Create');
});
test('uno desconocido se configura tocando y queda en el orden estándar', () => {
    const id = 'USB Joystick (Vendor: 0079 Product: 0006)', quieto = [0, 0, -1, 0, 0], r = reposo(pad(id, 10, quieto)), usados: Fuente[] = [];
    const toca = (stick: boolean, on: number[], i = -1, v = 0) => { const a = [...quieto]; if (i >= 0) a[i] = v; const f = tocado(pad(id, 10, a, on), r, stick, usados)!; assert.ok(f); usados.push(f); return f; };
    const sticks = [toca(true, [], 0, 1), toca(true, [], 1, -1), toca(true, [], 3, 1), toca(true, [], 4, 1)], abajo = toca(false, [2]), gatillo = toca(false, [], 2, 1);
    assert.equal(tocado(pad(id, 10, quieto), r, false, usados), null); assert.equal(tocado(pad(id, 10, quieto, [2]), r, false, usados), null, 'el mismo botón no sirve dos veces');
    const l = armar(pad(id, 10, quieto), r, sticks, { 0: abajo, 7: gatillo }), o = ordenar(pad(id, 10, [0.5, -1, 1, 0, -0.4], [2]), JSON.parse(JSON.stringify(l)));
    assert.deepEqual(o.axes, [0.5, 1, 0, -0.4]); assert.deepEqual(o.buttons.flatMap((b, i) => (b.pressed ? [i] : [])), [0, 7]);
    assert.ok(suelto(pad(id, 10, quieto), r) && !suelto(pad(id, 10, quieto, [1]), r));
});
