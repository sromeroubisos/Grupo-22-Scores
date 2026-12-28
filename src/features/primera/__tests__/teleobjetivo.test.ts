import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, type Side } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { Grua } from '../render/encuadre.ts';
import { moved, Scene, snap, type CamAsk, type Frame } from '../render/scene.ts';

function lens(sport: Sport, width: number, height: number) {
    const s = Object.create(Scene.prototype) as Record<string, unknown>;
    Object.assign(s, { canvas: { width, height }, sport, first: true, eye: [0, 12, 40], look: [0, 0, 0], fov: 0.5, face: [0, -1], last: '', air: 0, flying: false });
    return (f: Frame, cam: CamAsk, time: number) => (s as unknown as { camera(f: Frame, c: CamAsk, dt: number, t: number, r: boolean): { VP: Float32Array; ey: number[] } }).camera(f, cam, 1 / 60, time, false);
}
const seen = (VP: ArrayLike<number>, x: number, y: number, z: number) => { const q = [0, 1, 3].map((r) => VP[r] * x + VP[r + 4] * y + VP[r + 8] * z + VP[r + 12]); return q[2] > 0 && Math.abs(q[0] / q[2]) < 1 && Math.abs(q[1] / q[2]) < 1; };

test('la cámara con peso llega sin pasarse y va igual a 30 que a 120 cuadros por segundo', () => {
    const va = (hz: number) => { const g = new Grua(), e = [0, 0, 0], l = [0, 0, 0]; let fov = 0.3, max = 0; for (let k = 0; k < hz; k++) { fov = g.paso(e, l, fov, [10, 0, 0], [10, 0, 0], 0.4, 1 / hz, 3.4); max = Math.max(max, e[0]); } return [e[0], l[0], fov, max]; };
    const a = va(30), b = va(120); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6)); assert.ok(a[3] <= 10 && a[0] > 8 && a[2] <= 0.4);
});
for (const sport of ['rugby', 'hockey'] as const) test(`con el teleobjetivo se puede jugar: ${sport}`, () => {
    const [A, B] = CLUBS[sport].filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam(sport, c));
    for (const [name, w, h] of [['celular', 780, 360], ['chico', 667, 320], ['compu', 1280, 720]] as const) {
        let n = 0, ball = 0, near = 0, mates = 0, me = 0, jerk = 0;
        for (let seed = 1; seed < 5; seed++) {
            const m = createMatch(sport, A, B, { seed, seconds: 120, difficulty: 'normal', human: 0 }) as ReturnType<typeof createMatch> & { poss: Side }, i = emptyInput(), eye = lens(sport, w, h); let was: Frame | null = null, p: number[][] = [];
            for (let k = 0; k < 6000 && !m.over; k++) {
                if (m.phase === 'half') m.resume(); i.x = m.poss === 0 ? 0.8 : 0; i.z = Math.sin(k / 70 + seed); i.a.hit = i.a.up = k % 90 === 0; m.step(i); const f = snap(m); if (was && moved(was, f)) p = []; was = f;
                const { VP, ey } = eye(f, { mode: m.cam, at: m.camAt, shake: 0, id: 'tele', zoom: 1, attack: m.att(0), tight: false, me: m.ctl, defend: m.poss !== 0 }, k / 60); if (m.cam !== 'tv' || m.phase !== 'play') { p = []; continue; }
                p.push(ey); if (p.length > 60) { const [a, b, c] = p.slice(-3); jerk = Math.max(jerk, Math.hypot(...a.map((v, j) => c[j] - 2 * b[j] + v)) * 3600); }
                n++; if (seen(VP, f.ball.x, f.ball.y, f.ball.z)) ball++; const u = f.views.find((v) => v.i === m.ctl); if (!u || seen(VP, u.x, 1, u.z)) me++;
                for (const v of f.views) if (Math.hypot(v.x - f.ball.x, v.z - f.ball.z) < 14) { mates++; if (seen(VP, v.x, 1, v.z)) near++; }
            }
        }
        const say = `${name}: ${n} cuadros, pelota ${(ball / n).toFixed(3)}, cerca ${(near / mates).toFixed(3)}, el tuyo ${(me / n).toFixed(3)}, tirón ${jerk.toFixed(0)} m/s²`; console.log(say);
        assert.ok(n > 1500 && ball / n > 0.995 && near / mates > 0.98 && me / n > 0.95 && jerk < 1500, say);
    }
});
