/* Los gestos de a uno se pueden completar haciendo lo que piden, y cuando no salen se dice por qué. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, feed, type Match } from '../match/core.ts';
import { FALLOS, GESTOS, Practica, VECES, type GestoId } from '../match/gestos.ts';
import { createMatch } from '../match/run.ts';

const nation = (sport: Sport, id: string) => toMatchTeam(sport, CLUBS[sport].find((c) => c.id === id)!);
const open = (sport: Sport, seed: number, human: 0 | 1 = 0) => createMatch(sport, nation(sport, sport === 'rugby' ? 'nat-arg' : 'nd-arg'), nation(sport, sport === 'rugby' ? 'nat-uru' : 'nd-uru'), { seed, seconds: 600, difficulty: 'facil', human, practice: 'cancha' });
type Ver = Match & { ruck?: { open: number; shut: number } | null; pass: unknown };
/** Hace el gesto como lo explica el texto. `mal` lo hace a destiempo. */
function hacer(sport: Sport, id: GestoId, seed: number, mal = false, human: 0 | 1 = 0, tope = 120) {
    const m = open(sport, seed, human) as Ver, p = new Practica(m, id), i = emptyInput(), at = m.att(human), fallos: string[] = []; let t = 0, held = 0;
    for (let n = 0; n < 60 * tope && !p.listo; n++) {
        const u = m.bodies[Math.max(0, m.ctl)], c = m.bodies[m.ball.holder], on = new Set<string>(), d = m.bodies.filter((b) => b.team !== human && b.lock <= 0 && (b.x - u.x) * at > -0.5).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0], gap = d ? Math.hypot(d.x - u.x, d.z - u.z) : 99;
        t = p.last ? 0 : t + 1; i.mx = i.mz = 0; i.sprint = false; i.pass = false; i.side = 0; i.far = false;
        const press = (k: string, ticks: number, from = 30) => { if (t > from && t <= from + ticks) on.add(k); };
        if (!p.last) {
            if (sport === 'rugby' && (id === 'pase' || id === 'largo')) { if (t === 40) { i.pass = true; i.side = 1; i.far = id === 'largo' && !mal; } }
            else if (id === 'pase') { i.mz = 1; press('a', 5); } else if (id === 'alto') { i.mx = at; press('a', mal ? 12 : 45); }
            else if (id === 'finta' || id === 'choque') { i.mx = at; i.sprint = true; if (mal ? t > 5 : gap < 3) { if (held++ < 4) on.add(id === 'choque' ? 'e' : 'c'); i.mz = id === 'finta' ? 0.7 : 0; } else held = 0; }
            else if (id === 'rastron') press('b', mal ? 40 : 4); else if (id === 'aire') { press('b', mal ? 4 : 40); }
            else if (id === 'tackle') { if (c && !mal) { const l = Math.hypot(c.x - u.x, c.z - u.z) || 1; i.mx = (c.x + c.vx * 0.3 - u.x) / l; i.mz = (c.z + c.vz * 0.3 - u.z) / l; if (l < 2.2 && t % 20 < 4) on.add('b'); } }
            else if (id === 'pesca') { const r = m.ruck; if (r && (mal ? t > 5 && t % 10 < 4 : m.pt > r.open + 0.06 && m.pt < r.shut)) on.add('b'); }
            else { i.mx = at; if (u.x * at > 34) press(id === 'tiro' ? 'b' : 'd', 28, (held ||= t)); else held = 0; }
        } else held = 0;
        for (const k of ['a', 'b', 'c', 'd', 'e'] as const) if (i[k]) feed(i[k]!, on.has(k));
        m.sfx.length = 0; m.step(i); const r = p.step(); if (r && r !== 'bien') fallos.push(r);
    }
    return { p, fallos };
}
for (const sport of ['rugby', 'hockey'] as Sport[]) for (const g of GESTOS[sport]) test(`${sport}: ${g.title} sale haciendo lo que dice`, () => {
    for (const human of [0, 1] as const) for (const s of [1, 2, 3, 4]) { const r = hacer(sport, g.id, s, false, human); assert.equal(r.p.hechas, VECES, `semilla ${s}, lado ${human}: ${r.p.hechas} y ${r.fallos.join(' ')}`); assert.ok(r.fallos.length < 14, r.fallos.join(' ')); }
});
test('cuando no sale, dice qué faltó', () => {
    const dice = (id: GestoId, sport: Sport = 'rugby') => new Set([1, 2, 3, 4].flatMap((s) => hacer(sport, id, s, true, 0, 25).fallos));
    assert.ok(dice('rastron').has('subio')); assert.ok(dice('aire').has('bajo')); assert.ok(dice('tackle').has('escapo')); assert.ok(dice('pesca').has('temprano')); assert.ok(dice('largo').has('corto')); assert.ok(dice('finta').has('lejos')); assert.ok(dice('alto', 'hockey').has('corto'));
    for (const v of Object.values(FALLOS)) assert.ok(v.length < 50 && !v.includes('!'));
});
