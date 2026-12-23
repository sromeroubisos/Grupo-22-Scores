import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, toMatchTeam, toSevenTeam, type Sport } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { moved, snap, tween, type Frame } from '../render/scene.ts';

const pair = (sport: Sport) => CLUBS[sport].filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam(sport, c));
const make = (sport: Sport, seed: number) => { const [a, b] = pair(sport), o = { seed, seconds: 120, difficulty: 'normal' as const, human: 0 as const }; return sport === 'rugby' ? new RugbyMatch(a, b, o) : new HockeyMatch(a, b, o); };

test('la repetición avanza pareja entre cuadro y cuadro', () => {
    const m = make('rugby', 5), i = emptyInput(), l: Frame[] = [];
    m.human = -1; for (let k = 0; k < 1500; k++) { m.step(i); l.push(snap(m)); }
    let half = 0;
    for (let k = 1; k < l.length; k++) {
        const a = l[k - 1], b = l[k]; if (moved(a, b) || a.ball.holder !== b.ball.holder) continue;
        const d = Math.hypot(b.ball.x - a.ball.x, b.ball.z - a.ball.z); if (d < 0.02 || d >= 3) continue;
        const q = tween(a, b, 0.5).ball; half++;
        assert.ok(Math.abs(Math.hypot(q.x - a.ball.x, q.z - a.ball.z) - d / 2) < 1e-6);
    }
    assert.ok(half > 300, `${half}`);
});
test('el fundido aparece solo cuando se rearma el juego, nunca en plena jugada', () => {
    const m = make('rugby', 8), i = emptyInput(); m.human = -1; let cuts = 0, last = snap(m), from = m.phase;
    for (let k = 0; k < 9000 && !m.over; k++) {
        if (m.phase === 'half') m.resume();
        m.step(i); const f = snap(m);
        if (moved(last, f)) { cuts++; assert.ok(!(from === 'play' && m.phase === 'play'), 'saltó en juego'); }
        last = f; from = m.phase;
    }
    assert.ok(cuts > 2);
});
for (const sport of ['rugby', 'hockey'] as const) test(`simular lo que falta termina el partido desde cualquier momento: ${sport}`, () => {
    for (let s = 0; s < 8; s++) {
        const m = make(sport, 40 + s), i = emptyInput(); for (let k = 0; k < 400 + s * 430 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(i); }
        m.human = -1; let k = 0; for (; k < 90000 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(i); }
        assert.ok(m.over, `quedó en ${m.phase}`);
    }
});
test('en el seven de selecciones no juegan los del quince', () => {
    const arg = CLUBS.rugby.find((c) => c.id === 'nat-arg')!, name = (p: { first: string; last: string }) => `${p.first} ${p.last}`;
    const xv = new Set(toMatchTeam('rugby', arg).players.map(name)), siete = toSevenTeam(arg).players.map(name);
    assert.equal(new Set(siete).size, siete.length); assert.ok(siete.every((n) => !xv.has(n))); assert.ok(!siete.some((n) => /Albornoz/.test(n)));
});
