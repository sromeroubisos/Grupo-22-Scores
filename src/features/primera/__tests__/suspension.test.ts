import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, STARTERS, toMatchTeam, type Sport } from '../data/model.ts';
import { DT, emptyInput } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { advance, autoLineup, ME, newCareer, nextMatch, nextSeason, swap, type Career } from '../season/club.ts';

const start = (sport: Sport): Career => { let c = newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed: 5, club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' }, level: 50, gender: 'm', group: 'propio' } }); while (!nextMatch(c)) c = advance(c, null); return { ...c, offers: [], ask: null, bid: null }; };
const play = (c: Career, bans: Record<string, number>, injured: string[] = []) => {
    const n = nextMatch(c)!; assert.ok(n);
    return advance(c, { result: { h: n.h, a: n.a, hs: 1, as: 0, ht: 0, at: 0 } as never, ids: c.squad.slice(0, STARTERS[c.sport]).map((p) => p.id), goals: {}, injured, bans });
};

for (const sport of ['rugby', 'hockey'] as const) test(`${sport}: la roja deja afuera las fechas justas y después vuelve`, () => {
    let c = start(sport); const id = c.squad[2].id, who = () => c.squad.find((p) => p.id === id)!;
    c = play(c, { [id]: 2 });
    assert.equal(who().inj, 2); assert.equal(who().ban, true);
    assert.ok(c.news.some((q) => q.includes('2 fechas de suspensión')));
    const at = c.squad.findIndex((p) => p.id === id); assert.ok(at >= STARTERS[sport], 'el suspendido no queda de titular');
    assert.equal(swap(c, 0, at), c, 'no se lo puede poner');
    assert.ok(autoLineup(c).squad.slice(0, STARTERS[sport]).every((p) => p.id !== id));
    c = advance(c, null); assert.equal(who().inj, 1); assert.equal(who().ban, true);
    c = advance(c, null); assert.equal(who().inj, 0); assert.equal(who().ban, undefined);
});

test('una lesión más larga que la sanción manda, y el año nuevo borra todo', () => {
    let c = start('rugby'); const [a, b] = c.squad.map((p) => p.id);
    c = play(c, { [a]: 1, [b]: 3 }, [a]);
    const p = c.squad.find((q) => q.id === a)!; assert.ok(p.inj >= 1); if (p.inj > 1) assert.equal(p.ban, undefined);
    while (!c.closed) c = advance({ ...c, ask: null, bid: null, offers: [] }, null);
    c = nextSeason(c); assert.ok(c.squad.every((q) => !q.inj && !q.ban));
});

test('en el partido, la segunda amarilla suspende una fecha y el golpe directo, tres', () => {
    const [h, a] = CLUBS.rugby.filter((q) => q.group === 'sel').slice(0, 2).map((q) => toMatchTeam('rugby', q)), m = new RugbyMatch(h, a, { human: 0, difficulty: 'normal', seconds: 360, seed: 3 } as never);
    const card = (i: number, straight: boolean) => (m as unknown as { card(g: unknown, t: number, s: boolean): void }).card(m.bodies[i], 1, straight), id = (i: number) => m.bodies[i].p.id;
    card(3, false); assert.equal(m.cards.get(id(3)), 'amarilla'); assert.equal(m.bans.size, 0);
    card(3, false); assert.equal(m.cards.get(id(3)), 'roja'); assert.equal(m.bans.get(id(3)), 1);
    card(4, true); assert.equal(m.bans.get(id(4)), 3);
});

test('hockey: la marca del arco sale en el penal y no en el corto', () => {
    const [h, a] = CLUBS.hockey.filter((q) => q.group === 'sel').slice(0, 2).map((q) => toMatchTeam('hockey', q));
    for (const kind of ['stroke', 'pc'] as const) {
        const m = new HockeyMatch(h, a, { human: 0, difficulty: 'normal', seconds: 360, seed: 3 } as never), inp = emptyInput();
        m.step(inp); (m as unknown as { setPiece(k: string, t: number): void }).setPiece(kind, 0);
        const seen: number[] = [];
        for (let n = 0; n < 5 / DT && m.phase === 'set'; n++) { m.step(inp); if (m.target) seen.push(m.target.z); }
        if (kind === 'pc') assert.equal(seen.length, 0);
        else { assert.ok(seen.length > 50); assert.ok(Math.max(...seen) > 1 && Math.min(...seen) < -1, 'recorre el arco entero'); }
    }
});
