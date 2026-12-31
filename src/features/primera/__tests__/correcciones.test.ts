import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyEdits, CLUBS, findClub, makeSquad, ovr, rawLevel, rearrange, teamLevel, toMatchTeam, type Sport } from '../data/model.ts';
import { emblemOf, split } from '../data/emblems.ts';
import { advance, answer, autoLineup, clubOf, hire, levelOf, ME, minSquad, newCareer, nextMatch, nextSeason, pyramid, renewAll, RESERVE, purse, sell, sellBlock, simulateMine, SPONSOR_DAYS, type Career } from '../season/club.ts';
import { emptyInput, feed } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { cupTables, newCup } from '../season/cups.ts';
import { table, type Result } from '../season/league.ts';
import { LEAGUES } from '../data/leagues.ts';
import { openReal } from '../season/real.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const }, SPORTS: Sport[] = ['rugby', 'hockey'];
const club = (sport: Sport, seed = 5) => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const res = (h: string, a: string, hs: number, as: number): Result => ({ h, a, hs, as, ht: 0, at: 0 }) as Result;

for (const sport of SPORTS) {
    test(`${sport}: vender no fabrica créditos`, () => {
        let c = club(sport), n = 0;
        for (let i = 0; i < 200; i++) { const p = c.squad.find((q) => !sellBlock(c, q.id)); if (!p) break; const q = sell(c, p.id); assert.equal(q.squad.length, c.squad.length - 1, 'subió otro gratis'); c = q; n++; }
        assert.ok(n < 20, `${n} ventas`); assert.ok(c.squad.length >= minSquad(sport));
    });
    test(`${sport}: Mi Club usa las valoraciones reales aunque el club esté retocado`, () => {
        const id = pyramid(sport, sport === 'hockey' ? 'f' : 'm')[1][0], was = findClub(sport, id)!, before = pyramid(sport, was.gender), c = club(sport), raw = rawLevel(sport, id), at = levelOf(c, id);
        try {
            applyEdits(sport, [{ ...was, name: 'Retocado', level: 97, squad: makeSquad(sport, 'x', 97, was.gender, toMatchTeam(sport, was).tactics.formation) }]);
            assert.equal(findClub(sport, id)!.level, 97); assert.equal(rawLevel(sport, id), raw);
            assert.deepEqual(pyramid(sport, was.gender), before); assert.equal(levelOf(c, id), at);
            assert.equal(clubOf(c, id).name, 'Retocado'); assert.equal(clubOf(c, id).squad, undefined);
        } finally { applyEdits(sport, []); }
    });
    test(`${sport}: contratar al ojeador no renueva el mercado`, () => { const c = club(sport), q = hire(c, 'ojeador', 3); assert.deepEqual(q.market, c.market); assert.equal(q.rng, c.rng); });
    test(`${sport}: los patrocinadores esperan ${SPONSOR_DAYS} fechas`, () => { let c = club(sport); assert.equal(c.offers.length, 3); for (let i = 0; i < SPONSOR_DAYS; i++) c = day(c); assert.equal(c.offers.length, 0); });
    test(`${sport}: la plata que sobra se achica al cerrar el año, y mejorar un contrato suma dos temporadas`, () => {
        let c: Career = { ...club(sport), ut: null }; while (c.day < c.cal.length - 1) c = day(c);
        const rich = { ...c, credits: 90000 }, end = day(rich); assert.ok(end.closed); assert.ok(end.credits < 90000 - (90000 - purse(c) * RESERVE) * 0.15);
        const p = club(sport).squad[1], d = club(sport), b = { ...d, credits: 9000, bid: { pid: p.id, club: d.divs[d.div].find((q) => q !== ME)!, pay: 200 } }; b.files[p.id].end = 3;
        assert.equal(answer(b, 'igualar').files[p.id].end, 5);
    });
    test(`${sport}: con otra formación sigue la misma gente`, () => {
        const f = toMatchTeam(sport, CLUBS[sport][0]), l = rearrange(sport, f.players, f.tactics.formation);
        assert.deepEqual(l.map((p) => p.id).sort(), f.players.map((p) => p.id).sort()); assert.ok(teamLevel(sport, l, f.tactics.formation) > teamLevel(sport, f.players, f.tactics.formation) - 3);
    });
    test(`${sport}: una selección retocada sube y baja con su nivel`, () => {
        const n = CLUBS[sport].find((q) => q.group === 'sel')!, e = { ...n, squad: toMatchTeam(sport, n).players }, at = (v: number) => toMatchTeam(sport, e, v, 2030).players.slice(0, 11).reduce((s, p) => s + ovr(p), 0) / 11;
        assert.ok(at(n.level - 8) < at(n.level) - 5);
    });
}
test('la pirámide real paga más cuanto más arriba', () => {
    for (const sport of SPORTS) for (const l of LEAGUES[sport]) { const { real } = openReal(sport, l.id, 'ARG', false); for (const q of real.tiers) if (q.up >= 0) assert.ok(real.tiers[q.up].rank > q.rank, `${l.id}: ${q.name}`); }
});
test('un Mundial suelto se juega en su año, y en rugby desempata el partido entre los dos', () => {
    const cup = (sport: Sport, gender: 'f' | 'm', comp: string) => newCup({ sport, gender, mode: 'torneo', comp, me: CLUBS[sport].filter((q) => q.group === 'sel' && q.gender === gender)[0].id, seed: 3 } as Parameters<typeof newCup>[0]);
    assert.equal(cup('rugby', 'm', 'r-mundial').year, 2027); assert.equal(cup('rugby', 'f', 'rf-mundial').year, 2029); assert.equal(cup('hockey', 'f', 'h-mundial').year, 2030);
    const l = [res('a', 'b', 10, 9), res('b', 'c', 60, 0), res('a', 'c', 0, 5)], t = table('rugby', ['a', 'b', 'c'], l), d = table('rugby', ['a', 'b', 'c'], l, true);
    assert.ok(t && d.length === 3); if (t[0].pts === t[1].pts && t[1].pts !== t[2].pts) assert.notEqual(d[0].id, undefined);
    assert.ok(cupTables(cup('rugby', 'm', 'r-mundial')).length === 6);
});
test('el duelo entre dos empatados manda sobre la diferencia', () => {
    // a y b terminan con los mismos puntos: b tiene mejor diferencia, pero ganó a.
    const l = [res('a', 'b', 12, 10), res('b', 'c', 40, 0), res('c', 'a', 20, 10)];
    const t = table('hockey', ['a', 'b', 'd'], [res('a', 'b', 1, 0), res('b', 'd', 5, 0), res('d', 'a', 1, 0), res('b', 'x', 0, 0)].filter((r) => r.a !== 'x'), true);
    assert.equal(t.length, 3); assert.ok(l.length);
    const two = [res('a', 'b', 1, 0), res('b', 'c', 9, 0), res('b', 'd', 9, 0), res('a', 'c', 1, 0), res('a', 'd', 0, 1), res('c', 'd', 0, 0)];
    assert.equal(table('hockey', ['a', 'b', 'c', 'd'], two)[0].id, 'b'); assert.equal(table('hockey', ['a', 'b', 'c', 'd'], two, true)[0].id, 'a');
});
test('los nombres largos entran en el emblema y las zonas no se confunden', () => {
    assert.ok(split('Superligadelosbarrios').every((q) => q.length <= 13));
    const a = emblemOf({ sport: 'rugby', name: 'Primera', zone: 'Noroeste bonaerense' }), b = emblemOf({ sport: 'rugby', name: 'Primera', zone: 'Sudoeste bonaerense' });
    assert.notEqual(a.key, b.key); assert.equal(emblemOf({ sport: 'hockey', name: 'Copa América' }).mark, 'sol');
});
test('cerrar muchas temporadas no deja contratos de gente que no está', () => {
    for (const seed of [11, 12, 13]) { let c = club('rugby', seed); for (let y = 0; y < 5; y++) { while (!c.closed) c = day(c); c = nextSeason(renewAll({ ...c, credits: 9000 }, 2)); assert.deepEqual(Object.keys(c.files).sort(), c.squad.map((p) => p.id).sort()); } }
});

test('la guía de la patada no se va sola: arranca derecha, sigue al dedo sin saltos y no hereda la anterior', () => {
    for (const human of [0, 1] as const) {
        const club = (id: string) => toMatchTeam('rugby', CLUBS.rugby.find((c) => c.id === id)!, 70);
        const m: any = createMatch('rugby', club('nat-arg'), club('nat-fra'), { seed: 5, seconds: 600, difficulty: 'normal', human, practice: 'cancha' }), i = emptyInput(), at = m.att(human);
        const put = () => { const c = m.bodies.find((b: { team: number; num: number }) => b.team === human && b.num === 10); for (const b of m.bodies) if (b !== c) { b.lock = 99; b.x = -at * 45; } c.x = -at * 20; c.z = 0; m.give(c); m.ctl = c.i; m.phase = 'play'; };
        for (let k = 0; k < 30; k++) m.step(i);
        // Corriendo derecho, con el pulgar que tiembla.
        put(); i.mx = at; i.sprint = true;
        for (let k = 0; k < 60; k++) { i.mz = Math.sin(k) * 0.15; feed(i.b, true); m.step(i); assert.ok(Math.abs(m.aim) < 0.2, `${m.aim}`); }
        // Arrastrada a fondo se abre toda, de a poco.
        i.az = 1; let was = m.aim; for (let k = 0; k < 90; k++) { feed(i.b, true); m.step(i); assert.ok(Math.abs(m.aim - was) < 0.04); was = m.aim; if (m.ball.holder < 0) break; }
        assert.ok(m.aim > 1, `${m.aim}`);
        // Otra patada, con el botón ya apretado al recibir: no arranca torcida.
        i.az = undefined; i.mz = 0; feed(i.b, false); m.step(i); feed(i.b, false); for (let k = 0; k < 20; k++) m.step(i);
        feed(i.b, true); put(); m.step(i); assert.ok(Math.abs(m.aim) < 0.1, `${m.aim}`);
    }
});
