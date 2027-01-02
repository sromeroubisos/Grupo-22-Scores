import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, defaultTactics, makeSquad, toSevenTeam, type MatchTeam } from '../data/model.ts';
import type { Crash } from '../match/choque.ts';
import { emptyInput, feed, type Input } from '../match/core.ts';
import { costado, empujar, grupo, leida, libre, mostrada } from '../match/jugadas-forwards.ts';
import { RugbyMatch } from '../match/rugby.ts';

const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#fff', b: '#000', shorts: '#000', pattern: 'liso' }, players: makeSquad('rugby', id, 68, 'm', tactics.formation), tactics, stadium: 1 } as MatchTeam; };
const make = (seed: number): any => new RugbyMatch(team('A'), team('B'), { seed, seconds: 300, difficulty: 'normal', human: 0 });
const quieto = (i: Input) => { for (const k of ['a', 'b', 'c'] as const) feed(i[k], false); i.mx = i.mz = 0; i.side = 0; i.pass = false; i.sprint = false; };
/** Un scrum propio en el medio, con la pelota ya en los pies del ocho. */
function scrum(seed: number) {
    const m = make(seed), i = emptyInput(); m.setScrum(0, 0, 0);
    for (let n = 0; n < 1500 && m.phase !== 'base'; n++) { quieto(i); feed(i.a, !!m.meter && m.meter.v > 0.6 && m.meter.v < 0.9 && Math.floor(m.pt) % 3 > 0); m.step(i); }
    for (let n = 0; n < 20; n++) { quieto(i); m.step(i); }
    return m.phase === 'base' && m.poss === 0 && m.base.kind === 'scrum' ? { m, i } : null;
}
/** Un maul propio después del line, ya caminando. */
function maul(seed: number) {
    const m = make(seed), i = emptyInput(); m.setLine(0, m.att(0) * 10, 1);
    for (let n = 0; n < 1200; n++) {
        quieto(i); if (m.phase === 'line' && m.choices && m.pt > 0.3) m.choose('0');
        if (m.phase === 'base' && m.poss === 0) feed(i.c, n % 6 === 0); if (m.phase === 'maul') feed(i.a, n % 16 < 5);
        if (m.phase === 'maul' && m.poss === 0 && m.pt > 2) return { m, i };
        m.step(i);
    }
    return null;
}
/** El primer ruck propio de un partido que arranca con un scrum, con la pelota ganada y tres forwards para chocar de algún lado. */
function ruck(seed: number) {
    const q = scrum(seed); if (!q) return null; const { m, i } = q;
    for (let n = 0; n < 1500; n++) {
        quieto(i); if (m.phase === 'base' && m.poss === 0 && m.base.kind === 'scrum') { i.side = 1; i.pass = n % 8 === 0; }
        if (m.phase === 'play') { i.mx = m.att(0); i.sprint = true; }
        m.step(i); if (m.poss !== 0 || m.phase === 'dead') return null;
        if (m.phase === 'base' && m.base.kind === 'ruck' && m.pt > 0.1) { const lado = [1, -1].find((s) => m.tres(s)); return lado ? { m, i, lado } : null; }
    }
    return null;
}
const varios = <T>(f: (seed: number) => T | null, n: number) => { const l: T[] = []; for (let s = 1; s < 90 && l.length < n; s++) { const q = f(s); if (q) l.push(q); } assert.ok(l.length === n, `solo ${l.length} situaciones`); return l; };

test('el stick tiene que ir bien de costado', () => {
    assert.equal(costado({ mx: 0, mz: 1 }), 1); assert.equal(costado({ mx: 0.4, mz: -0.8 }), -1);
    for (const [mx, mz] of [[0, 0], [1, 0], [0.7, 0.7], [-0.7, -0.7], [0, 0.3]]) assert.equal(costado({ mx, mz }), 0, `${mx},${mz}`);
});
test('lo que se repite se espera, y se olvida con los tackles', () => {
    let v = {}; assert.equal(leida(v, 'grupo', 5), 0); const l: number[] = [];
    for (let k = 0; k < 5; k++) { v = mostrada(v, 'grupo', 5); l.push(leida(v, 'grupo', 5)); }
    assert.deepEqual(l, [1, 2, 3, 3, 3]); assert.ok(leida(v, 'grupo', 12) < 0.6); assert.equal(leida(v, 'ocho', 5), 0, 'cada jugada por su lado');
    assert.ok(leida(mostrada({}, 'ocho', 0), 'ocho', 10) > leida(mostrada({}, 'grupo', 0), 'grupo', 10), 'un scrum se recuerda más que un ruck');
    assert.ok(libre(1, 0.35, 0) === 1 && libre(1, 0.35, 1) < 1 && libre(1, 0.35, 3) === 0.35);
});
test('empujar suma metros con tope, y poco si lo esperaban', () => {
    const h = { kind: 'atras', mx: -0.4, mz: 0.2, won: 0, from: 0, offload: 0.3, spill: 1 } as unknown as Crash;
    assert.equal(empujar(h, 1, 0, 0), h, 'solo, es el choque de siempre');
    const uno = empujar(h, 1, 1, 0), dos = empujar(h, 1, 2, 0), visto = empujar(h, 1, 2, 3);
    assert.ok(uno.mx > h.mx && dos.mx > uno.mx && dos.spill < uno.spill); assert.equal(visto.mx, h.mx); assert.equal(dos.kind, 'frena');
    assert.equal(empujar({ ...h, mx: 3 }, 1, 2, 0).mx, 3); assert.equal(empujar({ ...h, mx: 2.2 }, 1, 2, 0).mx, 2.4); assert.ok(empujar({ ...h, mx: 0.4 }, -1, 2, 0).mx < 0.4, 'atacando para el otro lado');
});
test('el grupo necesita tres cerca y cancha; la punta es el más fuerte', () => {
    const q = (i: number, x: number, z: number, fue: number) => ({ i, x, z, fue, res: 50 }) as any, l = [q(1, -3, 5, 60), q(2, -4, 7, 90), q(3, -3, 9, 70), q(4, -20, -20, 99)];
    assert.deepEqual(grupo(l, { x: 0, z: 0 }, 1, 1, 35)!.map((b) => b.i), [2, 1, 3]); assert.equal(grupo(l.slice(1), { x: 0, z: 0 }, 1, 1, 35), null); assert.equal(grupo(l, { x: 0, z: 28 }, 1, 1, 35), null);
});

test('sin stick, el ocho sale solo; con el stick de costado va con el nueve abierto y un ala', () => {
    for (const { m, i } of varios(scrum, 4)) {
        quieto(i); i.mx = m.att(0); m.step(i); assert.equal(m.buttons[2], 'Sale el ocho');
        quieto(i); i.mz = 1; m.step(i); assert.equal(m.buttons[2], 'Ocho y nueve');
        quieto(i); i.mz = 1; feed(i.c, true); m.step(i); assert.equal(m.phase, 'play'); const c = m.bodies[m.ball.holder]; assert.equal(c.num, 7); assert.deepEqual(m.prep.con.length, 2);
        for (let n = 0; n < 45 && m.phase === 'play'; n++) { quieto(i); i.mx = m.att(0); i.sprint = true; m.step(i); }
        if (m.phase !== 'play') continue; const nueve = m.at(0, 8); assert.ok(nueve.z - c.z > 0.8 && (c.x - nueve.x) * m.att(0) < 4.5, `el nueve quedó a ${(nueve.z - c.z).toFixed(1)} y ${((c.x - nueve.x) * m.att(0)).toFixed(1)}`);
    }
});
test('el ocho que sale en todos los scrums tiene cada vez menos lugar', () => {
    const l: number[] = [];
    for (const veces of [0, 1, 2, 3]) { const { m, i } = varios(scrum, 1)[0]; m.vistas[0] = veces ? { ocho: { n: veces, al: m.stats[1].a } } : {}; quieto(i); i.mx = m.att(0); feed(i.c, true); m.step(i); l.push(m.safe); }
    assert.ok(l[0] > 0.95 && l[1] < l[0] - 0.3 && l[2] < l[1] && l[3] === l[2], l.join(' '));
});
test('desde el ruck, el grupo de tres se para, la recibe la punta y los otros dos van pegados', () => {
    let pegados = 0; // La mitad queda a menos de tres metros justos: el corte va un poco más allá para no depender de diez centímetros.
    for (const { m, i, lado } of varios(ruck, 20)) {
        quieto(i); i.mz = lado; m.step(i); if (m.phase !== 'base') continue; assert.equal(m.buttons[2], 'Grupo de tres'); quieto(i); i.mz = lado; feed(i.c, true); m.step(i); const punta = m.prep?.quien; assert.ok(punta >= 0 && m.prep.cual === 'grupo');
        for (let n = 0; n < 240 && m.ball.holder !== punta && ['base', 'play'].includes(m.phase); n++) { quieto(i); m.step(i); }
        if (m.ball.holder !== punta) continue; assert.ok(m.bodies[punta].num < 8); const c = m.bodies[punta]; pegados += m.prep.con.filter((k: number) => Math.hypot(m.bodies[k].x - c.x, m.bodies[k].z - c.z) < 3.5).length;
        assert.equal(Math.round(m.vistas[0].grupo.n), 1);
    }
    assert.ok(pegados >= 14, `${pegados} pegados en total`);
});
test('si se pide otra cosa mientras se arma el grupo, vale lo último', () => {
    // Una donde el grupo todavía no está parado: si ya lo está, la pelota sale en el momento y no hay nada que cambiar.
    const { m, i, lado } = varios((s) => { const q = ruck(s); if (!q) return null; quieto(q.i); q.i.mz = q.lado; feed(q.i.c, true); q.m.step(q.i); return q.m.phase === 'base' ? q : null; }, 1)[0]; quieto(i); i.side = lado; i.pass = true; m.step(i);
    for (let n = 0; n < 200 && m.phase === 'base'; n++) { quieto(i); m.step(i); }
    assert.ok(!m.prep?.va); assert.equal(m.vistas[0].grupo, undefined);
});
test('por el costado del maul sale uno con la pelota, y soltar el botón no la patea', () => {
    for (const { m, i } of varios(maul, 4)) {
        const lado = m.maul.z > 0 ? -1 : 1; quieto(i); i.mz = lado; m.step(i); assert.equal(m.buttons[1], 'Por el costado'); const x = m.maul.x;
        quieto(i); i.mz = lado; feed(i.b, true); m.step(i); assert.equal(m.phase, 'play'); const c = m.ball.holder; assert.ok(c >= 0 && m.bodies[c].num < 8);
        for (let n = 0; n < 30 && m.phase === 'play'; n++) { quieto(i); feed(i.b, n < 8); i.mx = m.att(0) * 0.6; i.mz = lado; m.step(i); if (m.phase === 'play') assert.equal(m.ball.holder, c, 'la soltó'); }
        assert.ok(Math.abs(m.bodies[c].x - x) < 8);
    }
});
test('sin stick, o contra la raya, el maul se saca como siempre', () => {
    const a = varios(maul, 1)[0]; quieto(a.i); a.i.mx = a.m.att(0); feed(a.i.b, true); a.m.step(a.i); assert.equal(a.m.phase, 'base');
    const b = varios(maul, 1)[0]; b.m.maul.z = 32; quieto(b.i); b.i.mz = 1; feed(b.i.b, true); b.m.step(b.i); assert.equal(b.m.phase, 'base');
});
test('en el seven no hay grupo, y la misma semilla con los mismos botones da el mismo partido', () => {
    const l = CLUBS.rugby.filter((c) => c.group === 'sel' && c.gender === 'm').slice(0, 2);
    const juega = (seven: boolean, seed = 9) => {
        const m: any = seven ? new RugbyMatch(toSevenTeam(l[0]), toSevenTeam(l[1]), { seed, seconds: 120, difficulty: 'normal', human: 0 }) : make(seed), i = emptyInput(); let h = 0; const vio = new Set<string>();
        for (let n = 0; n < 60 * 150 && !m.over; n++) {
            if (m.phase === 'half') m.resume(); quieto(i); if (m.choices && n % 9 === 0) m.choose(m.choices[0].id);
            if (['restart', 'place', 'touch'].includes(m.phase)) feed(i.b, n % 80 < 34); if (m.phase === 'play') { i.mx = m.att(0); i.sprint = true; }
            if (['ruck', 'base', 'maul'].includes(m.phase)) { i.mz = n % 400 < 200 ? 1 : -1; feed(i.c, n % 12 === 0); }
            m.step(i); if (m.prep) vio.add(m.prep.cual); h = (h * 31 + Math.round(m.ball.x * 1000) * 7 + Math.round(m.ball.z * 1000) + m.rng.state) % 2147483647;
        }
        return { h, vio };
    };
    const a = juega(false), b = juega(false), s = juega(true); assert.equal(a.h, b.h); assert.ok([1, 2, 3, 4].some((q) => juega(false, q).vio.has('grupo')), 'en cuatro partidos nadie armó un grupo'); assert.ok(!s.vio.has('grupo') && !s.vio.has('costado'));
});

test('sacar la pelota del maul con un toque no termina en patada', () => {
    let kicked = 0, out = 0;
    for (let seed = 1; seed <= 12; seed++) {
        const m = new RugbyMatch(team('A'), team('B'), { seed, seconds: 360, difficulty: 'normal', human: 0 }), i = emptyInput(), g = m as unknown as { enterPlay(): void; setMaul(): boolean; toBase(k: string, x: number, z: number, gap: number): void; base: { kind: string } | null };
        g.enterPlay(); m.poss = 0; g.toBase('lineout', 0, 0, 5); m.step(i); if (!g.setMaul()) continue;
        for (let k = 0; k < 60 && m.phase === 'maul'; k++) { feed(i.b, k >= 40 && k < 48); m.step(i); }
        if (m.phase !== 'base') continue; out++;
        for (let k = 0; k < 30; k++) { feed(i.b, k < 6); m.step(i); if (m.kick) { kicked++; break; } }
    }
    assert.ok(out >= 6, `salieron ${out}`); assert.equal(kicked, 0);
});
