/* Las lecciones del tutorial se pueden completar haciendo lo que piden. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, feed, type Match } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';

type Key = 'a' | 'b' | 'c' | 'pl' | 'pr';
type Lesson = Parameters<RugbyMatch['lesson']>[0];
const nation = (sport: Sport, id: string) => toMatchTeam(sport, CLUBS[sport].find((c) => c.id === id)!);
const open = (sport: Sport, seed: number) => {
    const o = { seed, seconds: 600, difficulty: 'facil' as const, human: 0 as const, practice: 'cancha' as const };
    return sport === 'rugby' ? new RugbyMatch(nation('rugby', 'nat-arg'), nation('rugby', 'nat-uru'), o) : new HockeyMatch(nation('hockey', 'nd-arg'), nation('hockey', 'nd-uru'), o);
};
/** Juega la lección como la explica el tutorial, sirviéndola de nuevo si se corta. Devuelve los segundos, o -1. */
function play(sport: Sport, k: Lesson, seed: number): number {
    const m = open(sport, seed) as RugbyMatch | HockeyMatch, i = emptyInput(), at = m.att(0), poss = () => (m as unknown as { poss: number }).poss;
    m.lesson(k);
    let tackles = m.stats[0].a, start = { ...m.bodies[m.ctl] }, held = 0;
    for (let n = 0; n < 60 * 60; n++) {
        const u = m.bodies[Math.max(0, m.ctl)], c = m.bodies[m.ball.holder] ?? m.ball, keys = new Set<Key>(), hold = (q: Key, ticks: number) => { if (held++ < ticks) keys.add(q); else held = 0; };
        i.mx = at; i.mz = 0; i.sprint = true;
        // El que recién aprende tarda en arrancar.
        if (k === 'tanto' && n < 150) i.mx = 0;
        if (k === 'pase') { i.mx = 0; if (n > 20) hold(sport === 'rugby' ? 'pr' : 'a', 5); if (sport === 'hockey') i.mz = 1; }
        if (k === 'finta' && n > 20) hold('c', 4);
        if (k === 'patada') { i.mx = 0; hold('b', 25); }
        if (k === 'defensa') { const d = Math.hypot(c.x - u.x, c.z - u.z) || 1; i.mx = (c.x - u.x) / d; i.mz = (c.z - u.z) / d; if (d < 2.6) hold('b', 4); }
        if (k === 'tanto' && sport === 'hockey' && u.x * at > 36) hold('b', 22);
        for (const q of ['a', 'b', 'c', 'pl', 'pr'] as Key[]) { const btn = (i as unknown as Record<Key, Parameters<typeof feed>[0] | undefined>)[q]; if (btn) feed(btn, keys.has(q)); }
        m.sfx.length = 0; m.step(i);
        const ok = k === 'finta' ? m.cooling : k === 'patada' ? (sport === 'rugby' ? m.sfx.includes('kick') : i.b.up && m.ball.holder < 0 && poss() === 0) : k === 'correr' ? Math.hypot(u.x - start.x, u.z - start.z) > 8 : k === 'pase' ? m.sfx.includes('pass') && poss() === 0 : k === 'defensa' ? (sport === 'rugby' ? m.stats[0].a > tackles : poss() === 0) : m.score[0] > 0;
        if (ok) return n / 60;
        if (['dead', 'penalty', 'scrum', 'line', 'end'].includes((m as Match).phase) || (k !== 'defensa' && poss() !== 0 && m.ball.holder >= 0)) { m.lesson(k); tackles = m.stats[0].a; start = { ...m.bodies[m.ctl] }; held = 0; }
    }
    return -1;
}
for (const sport of ['rugby', 'hockey'] as Sport[]) test(`${sport}: las seis lecciones salen en menos de un minuto`, () => {
    for (const k of ['correr', 'pase', 'finta', 'patada', 'defensa', 'tanto'] as Lesson[]) {
        const l = [22, 1, 2, 3, 4, 5, 6, 7].map((s) => play(sport, k, s));
        assert.ok(l.every((v) => v >= 0), `${k}: ${l.map((v) => v.toFixed(1)).join(' ')}`);
    }
});
