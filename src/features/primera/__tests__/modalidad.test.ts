import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, MODALIDADES, rearrange, slotsOf, toMatchTeam } from '../data/model.ts';
import { LEAGUES } from '../data/leagues.ts';
import { CON_MODALIDAD, modalidadDe } from '../data/modalidad.ts';
import { emptyInput } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { advance, newCareer, nextMatch, once, onPitch, setModalidad, type Career } from '../season/club.ts';

const LIGA = 'af-urba-top9', club = findClub('rugby', LEAGUES.rugby.find((l) => l.id === LIGA)!.clubs[2])!;
const nueva = (modalidad?: string): Career => newCareer({ sport: 'rugby', gender: 'f', seed: 5, club, from: club.id, league: LIGA, modalidad });
test('cada modalidad pone en la cancha a los que corresponde, sin repetir', () => {
    for (const q of MODALIDADES) {
        const c = nueva(q.id), n = nextMatch(c)!, { home, away } = onPitch(c, n.h, n.a);
        assert.equal(once(c), q.n);
        for (const t of [home, away]) { assert.equal(slotsOf('rugby', t.tactics.formation).length, q.n); assert.equal(new Set(t.players.map((p) => p.id)).size, t.players.length); assert.ok(t.players.length >= q.n); }
    }
});
test('un partido de cada una termina, y dos veces igual', () => {
    const corre = (f: string) => {
        const [a, b] = [0, 1].map((i) => { const t = toMatchTeam('rugby', findClub('rugby', LEAGUES.rugby.find((l) => l.id === LIGA)!.clubs[i])!); return { ...t, tactics: { ...t.tactics, formation: f }, players: rearrange('rugby', t.players, f) }; });
        const m = new RugbyMatch(a, b, { seed: 3, seconds: 120, difficulty: 'normal', human: -1 } as never), inp = emptyInput();
        for (let k = 0; k < 60 * 600 && !m.over; k++) { m.step(inp); if (m.phase === 'half') m.resume(); for (const q of m.bodies) assert.ok(Number.isFinite(q.x + q.z)); }
        assert.ok(m.over, f); return m.score.join('-');
    };
    for (const q of MODALIDADES) assert.equal(corre(q.id), corre(q.id));
});
test('se cambia en cualquier momento y el año se juega entero', () => {
    let c = nueva(); assert.equal(c.tactics.formation, modalidadDe(LIGA));
    for (const f of ['seven', 'ten', 'doce', 'xv']) { c = setModalidad(c, f); assert.equal(once(c), MODALIDADES.find((q) => q.id === f)!.n); c = advance(c, null); }
    c = setModalidad(c, 'ten'); for (let i = 0; i < 80 && !c.closed; i++) { const q = advance(c, null); if (q === c) break; c = q; }
    assert.equal(c.tactics.formation, 'ten'); assert.ok(c.results.length > 0);
});
test('las ligas con modalidad existen', () => { for (const id of CON_MODALIDAD) assert.ok(LEAGUES.rugby.some((l) => l.id === id), id); });
