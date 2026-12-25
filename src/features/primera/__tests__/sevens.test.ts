import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, teamLevel } from '../data/model.ts';
import { advance, amateurs, autoLineup, closedYear, ME, newCareer, nextMatch, nextSeason, simulateMine, trophies, type Career } from '../season/club.ts';
import { clubIn, leagueTeam, nextGame, playGame, type League } from '../season/custom.ts';
import { homeZone, invited, openRepublica, openSeven, REPUBLICA, SEVENS, sevenNow, sevensFor, sevensOn, setSeven, YOU } from '../season/sevens.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const }, prefs = { difficulty: 'normal' as const, seconds: 180 };
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 80) c = day(c); assert.ok(c.closed); return c; };
const real = (id: string, league: string, seed = 5) => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed });
const mine = (seed = 5) => newCareer({ sport: 'rugby', gender: 'm', seed, club: { id: ME, name: 'Los Teros', short: 'TER', kit, level: 40, gender: 'm', group: 'propio' } } as Parameters<typeof newCareer>[0]);
/** Juega el torneo entero; `win`: el propio gana todo. */
const play = (c: Career, win = false): Career => { let l: League = c.sev!.l; for (let i = 0; i < 200 && nextGame(l); i++) { const g = nextGame(l)!, me = l.humans[0], own = g.h === me || g.a === me; l = playGame(l, [], win && own ? { h: g.h, a: g.a, hs: g.h === me ? 21 : 5, as: g.h === me ? 5 : 21, ht: g.h === me ? 3 : 1, at: g.h === me ? 1 : 3 } as never : undefined); c = setSeven(c, l); l = c.sev!.l; } return c; };

test('sevens: se abren al terminar la temporada de un club argentino, con el de su región adelante', () => {
    const c = mine(); assert.equal(sevensOn(c), false); assert.equal(openSeven(c, 'ar-noa', prefs), c);
    const e = season(c); assert.ok(sevensOn(e)); assert.equal(sevensFor(e).length, 8);
    const u = season(real('ar-huirapuca', 'ar-noa-a')); assert.ok(amateurs(u)); assert.equal(homeZone(u), 'ar-noa'); assert.equal(sevensFor(u)[0].name, 'Seven de Tafí del Valle');
    assert.equal(homeZone(season(real('ar-casi', 'ar-urba-top14'))), 'ar-bsas');
    for (const t of SEVENS) for (const id of t.unions) assert.ok(findClub('rugby', id), id);
});

test('sevens: doce clubes parejos en cuatro zonas, todos distintos, y el plantel propio en la escala que se ve', () => {
    for (const base of [season(mine()), season(real('ar-casi', 'ar-urba-top14'))]) for (const t of SEVENS) {
        const c = openSeven(base, t.zone, prefs), l = c.sev!.l; assert.equal(new Set(l.teams).size, 12, t.zone); assert.ok(l.teams.includes(YOU));
        assert.deepEqual(l.shape!.zones!.map((z) => z.ids.length), [3, 3, 3, 3]); assert.ok(!l.teams.some((id) => clubIn(l, id, [])!.name === c.you.name && id !== YOU));
        const me = l.shape!.lv![YOU], rest = l.teams.filter((id) => id !== YOU).map((id) => l.shape!.lv![id]), mean = rest.reduce((a, b) => a + b, 0) / 11;
        // Un club de Buenos Aires de visita en una región más floja es favorito; en la suya, es parejo.
        assert.ok(Math.abs(mean - me) < (base.real && t.zone !== 'ar-bsas' ? 18 : 12), `${t.zone}: ${me} contra ${mean.toFixed(1)}`);
        const m = leagueTeam(l, YOU, []); assert.equal(m.players.length, 12); assert.ok(Math.abs(teamLevel('rugby', m.players.slice(0, 7), 'seven') - me) < 14, `${teamLevel('rugby', m.players.slice(0, 7), 'seven')} ${me}`);
        for (const id of l.teams) assert.equal(leagueTeam(l, id, []).players.length, 12, id);
        assert.deepEqual(openSeven(base, t.zone, prefs), c); assert.equal(openSeven(c, 'ar-cuyo', prefs), c);
    }
});

test('sevens: ganarlo paga, queda en la vitrina y entre los campeones del año, y abre el Seven de la República', () => {
    const e = season(real('ar-huirapuca', 'ar-noa-a')), had = trophies(e).length, c = play(openSeven(e, 'ar-noa', prefs), true);
    assert.equal(c.sev!.l.champion, YOU); assert.ok(c.credits > e.credits); assert.equal(trophies(c).length, had + 1); assert.equal(trophies(c).at(-1)!.label, 'Seven de Tafí del Valle');
    assert.ok(closedYear(c)!.copas.some((q) => q.t === 'Seven de Tafí del Valle' && q.won && q.w[0] === ME));
    // Se cobra una sola vez.
    assert.equal(setSeven(c, c.sev!.l).credits, c.credits);
    assert.ok(invited(c)); assert.equal(openRepublica(c, 'vint-cordoba', prefs), c);
    const r = openRepublica(c, 'vint-salta', prefs), l = r.sev!.l; assert.equal(l.name, REPUBLICA); assert.deepEqual(l.humans, ['vint-salta']); assert.equal(l.teams.length, 16); assert.equal(l.shape!.old, undefined);
    assert.equal(leagueTeam(l, 'vint-salta', []).players.length, 12); assert.ok(r.sev!.called!.length <= 5);
    const z = play(r, true); assert.equal(z.sev!.l.champion, 'vint-salta'); assert.equal(trophies(z).at(-1)!.label, `${REPUBLICA} con Salta`); assert.equal(invited(z), false);
    const n = nextSeason(z); assert.equal(n.sev, undefined); assert.equal(sevenNow(n), null); assert.equal(trophies(n).length, had + 2); assert.ok(n.history.at(-1)!.rec!.copas.some((q) => q.t === REPUBLICA));
    assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('sevens: jugarlo o no jugarlo no cambia la temporada que sigue, y perder no rompe nada', () => {
    const e = season(mine(9)), a = nextSeason(e); let c = play(openSeven(e, 'ar-cuyo', prefs)); assert.ok(c.sev!.l.champion); assert.ok(c.sev!.paid);
    if (invited(c)) c = play(openRepublica(c, 'vint-cuyo', prefs));
    const b = nextSeason(c); assert.deepEqual(b.divs, a.divs); assert.equal(b.rng, a.rng); assert.deepEqual(b.squad.map((p) => p.last), a.squad.map((p) => p.last));
    // Un torneo a medias se cierra solo con la temporada.
    assert.equal(nextSeason(openSeven(e, 'ar-nea', prefs)).sev, undefined);
});
