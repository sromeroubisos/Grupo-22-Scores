import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, type Body, type Side } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { batches, type Dress, type View } from '../render/figure.ts';
import { Crew, humanFiles, parseHuman } from '../render/human.ts';

const DT = 1 / 60;
const team = (id: string, sport: Sport = 'rugby'): MatchTeam => {
    const tactics = defaultTactics(sport);
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, 70, 'm', tactics.formation), tactics, stadium: 1 };
};
const game = (seed: number) => new RugbyMatch(team('A'), team('B'), { seed, seconds: 360, difficulty: 'normal', human: -1 });
const med = (l: number[]) => l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)];

test('en el scrum trabado se hace fuerza y la pelota sale por los pies del ocho', () => {
    for (const side of [0, 1] as Side[]) {
        const m = game(5 + side), i = emptyInput(); (m as unknown as { setScrum(t: Side, x: number, z: number): void }).setScrum(side, 5, 4);
        const pack = m.bodies.filter((b) => b.num < 8), xs = pack.map(() => [] as number[]); let from = NaN, to = NaN, jump = 0, was = m.ball.x;
        for (let k = 0; k < 60 * 6 && m.phase === 'scrum'; k++) {
            m.step(i); if (m.phase !== 'scrum') break;
            if (m.pt > 0.7) { if (Number.isNaN(from)) from = m.ball.x; else jump = Math.max(jump, Math.abs(m.ball.x - was)); to = m.ball.x; pack.forEach((b, n) => xs[n].push(b.x)); }
            was = m.ball.x;
        }
        // Hacia el lado del equipo que la metió, rodando.
        const back = (from - to) * m.att(side);
        assert.ok(back > 1, `la pelota viaja ${back.toFixed(2)} m`); assert.ok(jump < 0.1, `salta ${jump.toFixed(2)} m`);
        for (const l of xs) assert.ok(Math.max(...l) - Math.min(...l) > 0.1, 'uno quedó clavado como en una foto');
    }
});

test('dos compañeros sueltos no corren uno adentro del otro', () => {
    let over = 0, all = 0;
    for (const seed of [1000, 1001]) {
        const m = game(seed), i = emptyInput();
        for (let k = 0; k < 60 * 240 && !m.over; k++) {
            if (m.phase === 'half') m.resume(); m.step(i); if (m.phase !== 'play') continue;
            const free = m.bodies.filter((b) => b.anim === 'move' && b.lock <= 0 && b.out <= 0);
            for (const b of free) { all++; if (free.some((q) => q !== b && q.team === b.team && Math.hypot(q.x - b.x, q.z - b.z) < 0.75)) over++; }
        }
    }
    assert.ok(all > 50000 && over / all < 0.028, `encimados ${((over / all) * 100).toFixed(1)} % del tiempo`);
});

test('lejos de la pelota se corrige de a poco y cerca se reacciona con todo', () => {
    const m = game(3), b = m.bodies[12], g = m as unknown as { seek(b: Body, f: number): void; enterPlay(): void }; g.enterPlay();
    const pull = (far: number) => { b.x = 0; b.z = 0; b.vx = 4; b.vz = 0; b.tx = 20; b.tz = 1.5; m.ball.x = far; m.ball.z = 0; m.ball.holder = -1; g.seek(b, 0.6); return Math.hypot(b.vx - 4, b.vz) / DT; };
    const near = pull(2), away = pull(30);
    assert.ok(away < near * 0.75, `cerca ${near.toFixed(1)} m/s², lejos ${away.toFixed(1)}`);
});

test('el hockey se mueve como siempre: los cambios de ritmo son del rugby', () => {
    const m = new HockeyMatch(team('A', 'hockey'), team('B', 'hockey'), { seed: 1, seconds: 60, difficulty: 'normal', human: -1 }), g = m as unknown as { calm(b: Body): number; elbow(a: Body, b: Body): number };
    for (const b of m.bodies) { assert.equal(g.calm(b), 0); assert.equal(g.elbow(b, m.bodies[(b.i + 1) % m.bodies.length]), 0); }
});

test('de costado o girando en el lugar, el pie apoyado queda clavado', () => {
    const f = readFileSync(new URL(`../../../../public${humanFiles('m', 0).bodies[0]}`, import.meta.url)), { meta } = parseHuman(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer);
    const dress = { a: [1, 1, 1], b: [0, 0, 0], shorts: [0, 0, 0], sock: [0, 0, 0], mat: 0, collar: [0, 0, 0], cuff: [0, 0, 0], side: null, c: [0, 0, 0], d: [0, 0, 0] } as unknown as Dress;
    const toe = (c: Crew, j: number) => { const r = meta.bones[j], o = j * 12; return [0, 1, 2].map((a) => c.data[o + a * 4] * r[0] + c.data[o + a * 4 + 1] * r[1] + c.data[o + a * 4 + 2] * r[2] + c.data[o + a * 4 + 3]); };
    for (const [name, sp, side, spin] of [['de costado', 2.5, Math.PI / 2, 0], ['girando', 0, 0, 1.2]] as const) {
        const c = new Crew(meta), out = batches(), feet: number[][][] = [], turns = (sp * Math.PI * 2) / Math.min(4.2, Math.max(1.5, 1.3 + sp * 0.42));
        for (let k = 0; k < 240; k++) {
            const t = k * DT; c.begin(t);
            c.add(out, { i: 9, team: 0, slot: 9, x: sp * t, z: 0, dir: side + spin * t, vx: sp, vz: 0, anim: 'move', at: t, phase: turns * t, lift: 0, side: 1, fue: 0.6, out: 0, look: { skin: '#c68b5f', hair: '#222222', style: 0 }, gk: false } as View, 'rugby', dress, false, false, null);
            feet.push([toe(c, 17), toe(c, 21)]);
        }
        const floor = Math.min(...feet.flat().map((p) => p[1])), slip: number[] = [];
        for (let k = 60; k < 240; k++) { const s = [0, 1].filter((n) => feet[k][n][1] < floor + 0.03 && feet[k - 1][n][1] < floor + 0.03).map((n) => Math.hypot(feet[k][n][0] - feet[k - 1][n][0], feet[k][n][2] - feet[k - 1][n][2]) / DT); if (s.length) slip.push(Math.min(...s)); }
        assert.ok(slip.length > 60 && med(slip) < 0.35, `${name}: patina ${med(slip)?.toFixed(2)} m/s (${slip.length})`);
    }
});
