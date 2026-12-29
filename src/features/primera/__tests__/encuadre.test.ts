import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { emptyInput, type Side } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { framing, type P3, type Spot } from '../render/encuadre.ts';
import { CAMERAS, moved, Scene, snap, type CamAsk, type Frame } from '../render/scene.ts';

/** En qué parte de la pantalla cae un punto: de -1 a 1, y adelante de la cámara. */
function seen(VP: ArrayLike<number>, [x, y, z]: P3) {
    const q = [0, 1, 3].map((r) => VP[r] * x + VP[r + 4] * y + VP[r + 8] * z + VP[r + 12]);
    return { x: q[0] / q[2], y: q[1] / q[2], w: q[2] };
}
/** Una escena sin pantalla: alcanza para mover la cámara. */
function lens(width: number, height: number) {
    const s = Object.create(Scene.prototype) as Record<string, unknown>;
    Object.assign(s, { canvas: { width, height }, sport: 'rugby', first: true, eye: [0, 12, 40], look: [0, 0, 0], fov: 0.5, face: [0, -1], last: '', air: 0, flying: false });
    return (f: Frame, cam: CamAsk, time: number) => (s as unknown as { camera(f: Frame, c: CamAsk, dt: number, t: number, r: boolean): { VP: Float32Array } }).camera(f, cam, 1 / 60, time, false).VP;
}
const [A, B] = CLUBS.rugby.filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam('rugby', c));
const SCREENS: [string, number, number][] = [['celular', 844, 390], ['compu', 1440, 900], ['vertical', 390, 844]];

test('el encuadre mete todos los puntos, y si no entran, el fijo queda igual', () => {
    const eye: P3 = [0, 13.6, 31], look: P3 = [0, 0, -4.5], n = Math.hypot(...look.map((v, i) => v - eye[i])), F = look.map((v, i) => (v - eye[i]) / n) as P3, R: P3 = [1, 0, 0], U: P3 = [0, -F[2], F[1]];
    for (const asp of [2.16, 1.6, 0.46]) for (let a = -60; a <= 60; a += 12) for (let b = -60; b <= 60; b += 12) for (const most of [40, 82]) {
        const spots: Spot[] = [{ at: [a, 0, 10], fixed: true, edge: [0.8, 0.8, 0.7] }, { at: [b, 0, -30], edge: [0.9, 0.9, 0.9] }], by = framing(eye, look, 0.5, asp, spots, most), e = eye.map((v, i) => v + by[i]);
        const out = spots.map(({ at, edge }) => { const d = at.map((v, i) => v - e[i]), dot = (q: P3) => d.reduce((s, v, i) => s + v * q[i], 0), f = dot(F), t = Math.tan(0.25); assert.ok(f > 4.9); return Math.max(Math.abs(dot(R)) / (f * t * asp * edge[0]), dot(U) / (f * t * edge[1]), -dot(U) / (f * t * edge[2])); });
        assert.ok(out[0] <= 1 + 1e-6, `${asp} ${a} ${b}: ${out}`); if (n + 1e-6 < most && Math.abs(a - b) < 24 && asp > 1) assert.ok(out[1] <= 1 + 1e-6, `${asp} ${a} ${b}: ${out}`);
    }
    assert.deepEqual(framing(eye, look, 0.5, 2, [{ at: [0, 0, 0], fixed: true, edge: [0.9, 0.9, 0.9] }], 82).map(Math.abs), [0, 0, 0]);
});
/** Un rato de partido en el que tu equipo patea cada vez que puede: lo que ve la cámara cuadro a cuadro. */
interface Shot { f: Frame; cam: Omit<CamAsk, 'id'>; me: number; fly: boolean; cut: boolean; since: number }
function reel(seed: number): Shot[] {
    const m = new RugbyMatch(A, B, { seed, seconds: 90, difficulty: 'normal', human: 0 }), i = emptyInput(), out: Shot[] = []; let was: Frame | null = null, held = 0, ctl = -1, since = 0;
    for (let k = 0; k < 60 * 55 && !m.over; k++) {
        if (m.phase === 'half') m.resume();
        const mine = m.ball.holder >= 0 && m.bodies[m.ball.holder].team === 0; i.b.hit = i.b.up = i.a.hit = i.a.up = false; i.x = mine ? 0.7 : 0; i.z = Math.sin(k / 90 + seed);
        if (mine && !i.b.down && k % 130 > 60) { i.b.down = i.b.hit = true; held = 30 + ((seed * 7 + k) % 40); i.b.held = 0; } else if (i.b.down) { i.b.held += 1 / 60; if (--held < 0) { i.b.down = false; i.b.up = true; } }
        if (m.choices && k % 40 === 0) i.a.hit = i.a.up = true;
        m.step(i); const f = snap(m), b = m.ball, fly = b.holder < 0 && b.y > 3.5, cut = !!was && moved(was, f); was = f; since = cut || m.ctl !== ctl ? 0 : since + 1; ctl = m.ctl;
        const aim = m.poss === m.human && m.mark && (m.mark as { y?: number }).y === undefined && (m.meter?.kind === 'power' || m.phase === 'restart' || m.phase === 'touch') ? { x: m.mark.x, z: m.mark.z } : null;
        out.push({ f, me: m.ctl, fly, cut, since, cam: { mode: m.cam, at: m.camAt, shake: 0, zoom: 1, attack: m.att(0 as Side), tight: false, me: m.ctl, aim, defend: m.poss !== 0 } });
    }
    return out;
}
/** En la salida la cámara ya está abierta antes de cargar: la marca se ve hasta la fuerza máxima. */
test('en la salida se ve dónde cae, desde que se empieza a cargar hasta el final', () => {
    for (const id of ['tv', 'opuesta', 'esquina', 'detras', 'hombro'] as const) for (const [name, w, h] of SCREENS.slice(0, 2)) {
        const i = emptyInput(), eye = lens(w, h); let n = 0, m = new RugbyMatch(A, B, { seed: 1, seconds: 90, difficulty: 'normal', human: 0 });
        for (let seed = 2; !m.longest; seed++) { m = new RugbyMatch(A, B, { seed, seconds: 90, difficulty: 'normal', human: 0 }); m.step(i); }
        for (let k = 0; k < 170 && m.phase === 'restart'; k++) {
            i.b.hit = k === 110; if (k >= 110) { i.b.down = true; i.b.held += 1 / 60; }
            m.step(i); if (!m.mark) break; const f = snap(m), VP = eye(f, { mode: m.cam, at: m.camAt, shake: 0, id, zoom: 1, attack: m.att(0), tight: false, me: m.ctl, aim: m.longest, defend: false }, k / 60); if (k < 90) continue;
            for (const [what, at] of [['marca', [m.mark.x, 0, m.mark.z]], ['jugador', [m.bodies[m.ctl].x, 1, m.bodies[m.ctl].z]]] as [string, P3][]) { const p = seen(VP, at); assert.ok(p.w > 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1, `${id} ${name}, cuadro ${k}, ${what}: ${p.x.toFixed(2)} ${p.y.toFixed(2)}`); } n++;
        }
        assert.ok(n > 60, `${id}: ${n}`);
    }
});
const REELS = [1, 2, 3].map(reel);
/** Al cambiar de jugador, la cámara tarda un momento en llegar. */
const GRACE = 40;
test('en las patadas, el que manejás está siempre en pantalla: con todas las cámaras, apuntando y en el aire', () => {
    const kicks = REELS.flat().filter((q, i, l) => q.fly && !l[i - 1]?.fly).length; assert.ok(kicks >= 8, `${kicks} patadas`); const bad: string[] = [];
    for (const def of CAMERAS) for (const [name, w, h] of SCREENS) {
        let n = 0, ball = 0, lost = 0, worst = '', late = 0;
        for (const l of REELS) {
            let eye = lens(w, h);
            l.forEach((q, k) => {
                if (q.cut) eye = lens(w, h);
                const VP = eye(q.f, { ...q.cam, id: def.id }, k / 60), me = q.f.views.find((v) => v.i === q.me); if (q.cam.mode !== 'tv' || !me) return;
                const p = seen(VP, [me.x, 1, me.z]), b = seen(VP, [q.f.ball.x, q.f.ball.y, q.f.ball.z]), out = !(p.w > 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1), boot = q.fly || !!q.cam.aim;
                // Si ya estaba afuera cuando salió la patada, o cambió de jugador, tiene un momento para llegar.
                if (!boot || q.since < 2) { late = out ? GRACE : 0; return; } if (late > 0) { late--; return; } n++;
                if (out) { lost++; worst ||= `cuadro ${k}, ${q.since} desde el cambio: ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${q.cam.aim ? 'apuntando' : 'en el aire'}`; }
                if (b.w > 0 && Math.abs(b.x) < 1 && Math.abs(b.y) < 1) ball++;
            });
        }
        if (lost) bad.push(`${def.id} ${name}: ${lost} de ${n}, ${worst}`); if (w > h && ball / n < 0.95) bad.push(`${def.id} ${name}: la pelota se ve ${ball} de ${n}`);
    }
    assert.deepEqual(bad, []);
});
test('con uno solo para manejar, entran él y la pelota: el wing no queda afuera cuando se juega del otro lado', () => {
    const bad: string[] = [];
    for (const slot of [0, 10, 14]) {
        const id = A.players[slot].id, m = new RugbyMatch(A, B, { seed: 11 + slot, seconds: 90, difficulty: 'normal', human: 0, mio: { team: 0, id } }), i = emptyInput(), l: { f: Frame; cam: Omit<CamAsk, 'id'>; since: number }[] = []; let was: Frame | null = null, since = 0;
        for (let k = 0; k < 60 * 80 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(i); const f = snap(m), cut = !!was && moved(was, f), u = m.mio; was = f; since = cut || !u || m.cam !== 'tv' ? 0 : since + 1; l.push({ f, since, cam: { mode: m.cam, at: m.camAt, shake: 0, zoom: 1, attack: m.att(0), tight: false, me: u?.i ?? -1, solo: true, defend: m.poss !== 0 } }); }
        for (const def of CAMERAS.filter((c) => c.id !== 'aerea')) for (const [name, w, h] of SCREENS) {
            const eye = lens(w, h); let n = 0, yo = 0, ball = 0;
            l.forEach((q, k) => { const VP = eye(q.f, { ...q.cam, id: def.id }, k / 60), me = q.f.views.find((v) => v.i === q.cam.me); if (!me || q.since < GRACE) return; n++; const en = ([x, y, z]: P3) => { const p = seen(VP, [x, y, z]); return p.w > 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1; }; if (en([me.x, 1, me.z])) yo++; if (en([q.f.ball.x, q.f.ball.y, q.f.ball.z])) ball++; });
            assert.ok(n > 600, `${n}`); if (yo / n < (w > h ? 0.975 : 0.88)) bad.push(`${slot + 1} ${def.id} ${name}: se lo ve ${(100 * yo / n).toFixed(1)}%`); if (w > h && ball / n < 0.94) bad.push(`${slot + 1} ${def.id} ${name}: la pelota ${(100 * ball / n).toFixed(1)}%`);
        }
    }
    assert.deepEqual(bad, []);
});
