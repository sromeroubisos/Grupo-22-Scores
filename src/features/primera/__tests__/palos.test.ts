import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
import { emptyInput, feed, type Difficulty, type Side } from '../match/core.ts';
import { RELOJ, RugbyMatch, type Place } from '../match/rugby.ts';

const team = (id: string, ovr = 70): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, ovr, 'm', tactics.formation), tactics, stadium: 1 }; };
/** Cuánto hay que correr la mira para que el viento la deje en el medio, como lo haría alguien que ya le tomó la mano. */
const against = (p: Place, at: number) => { const D = Math.hypot(50 * at - p.x, p.z), T = Math.max(1.75, 1.15 + (D * 1.5) / 48) / 1.5; return -Math.atan2((p.air[1] * RELOJ.blow * T * T) / 2, D); };
interface Hand { /** Corrige el viento. */ wind: boolean; /** Cuánto se corre el tercer toque, en segundos. */ slip: number; /** Fuerza de más. */ extra?: number }
/** Una patada entera con los tres toques. */
const boot = (seed: number, far: number, side: number, h: Hand, difficulty: Difficulty = 'normal', ovr = 70, air?: [number, number]) => {
    const m = new RugbyMatch(team('A', ovr), team('B'), { seed, seconds: 360, difficulty, human: 0 }), i = emptyInput(), at = m.att(0);
    (m as unknown as { setPlace(k: string, t: Side, x: number, z: number): void }).setPlace('pen', 0, at * (50 - far), side);
    const p = m.placeKick!; if (air) p.air = air; let last = 9;
    for (let k = 0; k < 60 * 40 && p.stage < 3; k++) {
        const a = Math.atan2(-p.z, 50 * at - p.x), want = h.wind ? against(p, at) : 0; let b = false; i.mx = i.mz = 0;
        if (p.stage === 0) { const d = want - p.yaw; if (Math.abs(d) > 0.002) { const q = Math.sign(d) * Math.min(1, 0.15 + Math.abs(d) * 8); i.mx = -Math.sin(a) * q; i.mz = Math.cos(a) * q; } else b = p.t > 0.4; }
        else if (p.stage === 1 && p.pw === undefined) b = m.meter!.v > Math.min(0.98, p.need + 0.03 + (h.extra ?? 0));
        else if (p.stage === 1) { const v = m.meter!.v, sp = last < 9 ? (last - v) * 60 : 1.2; last = v; b = v <= -h.slip * sp; }
        feed(i.b, b); m.step(i);
    }
    return p;
};
const rate = (n: number, f: (k: number) => Place) => { let ok = 0; for (let k = 0; k < n; k++) if (f(k).good) ok++; return ok / n; };

test('apuntando contra el viento y clavando la aguja, entra', () => { assert.ok(rate(24, (k) => boot(k + 1, 22 + k, (k % 7) * 6 - 18, { wind: true, slip: 0 })) >= 0.95); });

test('el viento no se corrige solo: lejos y con viento, apuntar al medio no alcanza', () => {
    for (const w of [-7, 7]) { assert.equal(boot(3, 40, 0, { wind: false, slip: 0 }, 'normal', 70, [0, w]).good, false); assert.equal(boot(3, 40, 0, { wind: true, slip: 0 }, 'normal', 70, [0, w]).good, true); }
    assert.equal(boot(3, 40, 0, { wind: false, slip: 0 }, 'normal', 70, [0, 7]).why, 'Se la llevó el viento');
});

test('el tercer toque a destiempo la abre: antes, a la izquierda; tarde, a la derecha', () => {
    const soon = boot(5, 32, 0, { wind: true, slip: -0.2 }), late = boot(5, 32, 0, { wind: true, slip: 0.15 });
    assert.ok(soon.dev < 0 && late.dev > 0); assert.equal(soon.good, false); assert.equal(late.good, false); assert.equal(soon.why, 'Le pegaste antes de tiempo'); assert.equal(late.why, 'Le pegaste tarde');
});

test('sin la fuerza que pide la distancia, se queda corta', () => { const p = boot(5, 40, 0, { wind: true, slip: 0, extra: -0.2 }); assert.equal(p.good, false); assert.equal(p.why, 'Le faltó fuerza'); });

test('pasarse a la zona roja achica el verde, y el buen pie lo agranda', () => {
    const slip = 0.055, soft = rate(20, (k) => boot(k + 1, 30, 0, { wind: true, slip })), hard = rate(20, (k) => boot(k + 1, 30, 0, { wind: true, slip, extra: 0.6 }));
    assert.ok(hard <= soft, `${soft} contra ${hard}`); assert.ok(boot(2, 30, 0, { wind: true, slip: 0 }, 'normal', 92).half > boot(2, 30, 0, { wind: true, slip: 0 }, 'normal', 45).half);
});

test('cada nivel pide más puntería que el anterior', () => {
    const h = (['facil', 'aficionado', 'casual', 'normal', 'dificil', 'leyenda', 'extremo'] as Difficulty[]).map((d) => boot(4, 30, 5, { wind: true, slip: 0 }, d).half);
    assert.deepEqual([...h].sort((a, b) => b - a), h);
});

test('si no se toca nada, igual termina', () => {
    const m = new RugbyMatch(team('A'), team('B'), { seed: 8, seconds: 360, difficulty: 'normal', human: 0 }), i = emptyInput();
    (m as unknown as { setPlace(k: string, t: Side, x: number, z: number): void }).setPlace('conv', 0, m.att(0) * 20, 12); const p = m.placeKick!;
    for (let k = 0; k < 60 * 40 && p.stage < 3; k++) m.step(i); assert.equal(p.stage, 3); assert.equal(p.good, false);
});
