import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clubTactics, findClub, makeSquad, ovr, STARTERS, teamLevel, type Player } from '../data/model.ts';
import { PAST } from '../data/past.ts';
import { squadOf } from '../data/squads.ts';
import { advance, autoLineup, draftBlock, draftPick, ME, newCareer, nextMatch, nextSeason, rosterOf, rounds, setDraft, simulateMine, type Career } from '../season/club.ts';
import { advise, boost, DRAFT_ROUNDS, draftOver, draftTurns, left, onClock, openDraft, runDraft } from '../season/draft.ts';
import { complete, countIn, fullName, HOME_ZONE, lineUp, NEED, pickBlock, poolOf, rivalsIn, SIZE, wildcards, wildUsed, ZONES, zoneById, type Cand } from '../season/plantel.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 60) c = day(c); assert.ok(c.closed); return c; };
const mine = (o: { squad?: Player[]; draft?: boolean; seed?: number } = {}) => newCareer({ sport: 'rugby', gender: 'm', seed: o.seed ?? 5, league: 'sra', land: 'ARG', ...(o.draft ? { draft: true } : {}), club: { id: ME, name: 'Halcones', short: 'HAL', kit, level: 50, gender: 'm', group: 'propio', ...(o.squad ? { squad: o.squad } : {}) } });

test('cada región tiene gente de sobra, sin los que ya juegan en una franquicia', () => {
    const rivals = rivalsIn('sra'), busy = new Set(rivals.flatMap((id) => Object.values(squadOf(id) ?? {}).flat().map(fullName)));
    for (const z of ZONES) {
        const l = poolOf(z.id, rivals); assert.ok(l.length >= SIZE, `${z.id}: ${l.length}`); assert.equal(new Set(l.map((q) => fullName(q.p))).size, l.length);
        for (const q of l) assert.ok(!busy.has(fullName(q.p)), fullName(q.p));
    }
});
test('los comodines son uno de cada cuatro en las regiones grandes y más en las chicas', () => {
    assert.equal(Math.round((wildcards('ar-bsas') / SIZE) * 4), 1);
    for (const z of ZONES) assert.ok(wildcards(z.id) <= SIZE * 0.4 + 1 && wildcards(z.id) >= Math.floor(SIZE * 0.25), z.id);
    assert.ok(wildcards('par') > wildcards('ar-bsas'));
});
test('el juego completa el plantel: treinta, por puesto, sin pasarse de comodines y siempre igual', () => {
    for (const z of ZONES) {
        const l = complete(9, z.id, [], rivalsIn('sra')); assert.equal(l.length, SIZE, z.id); for (const [pos, n] of NEED) assert.equal(countIn(l, pos), n, `${z.id} ${pos}`);
        assert.ok(wildUsed(l, z.id) <= wildcards(z.id), z.id); assert.equal(new Set(l.map((q) => fullName(q.p))).size, SIZE);
        assert.deepEqual(complete(9, z.id, [], rivalsIn('sra')).map((q) => q.p.id), l.map((q) => q.p.id));
        const line = lineUp(l); assert.equal(line.length, SIZE);
    }
});
test('lo que elegiste se respeta y el resto se completa alrededor', () => {
    const pool = poolOf('ar-cordoba', rivalsIn('sra')), had: Cand[] = []; for (const q of pool) if (had.length < 6 && !pickBlock(had, q, 'ar-cordoba')) had.push(q);
    const l = complete(3, 'ar-cordoba', had, rivalsIn('sra')); assert.deepEqual(l.slice(0, 6), had);
    assert.equal(pickBlock(had, had[0], 'ar-cordoba'), 'Ya hay uno con ese nombre');
    const far = poolOf('ar-bsas'), wild: Cand[] = []; for (const q of far) if (!pickBlock(wild, q, 'ar-cordoba')) wild.push(q);
    assert.equal(wild.length, wildcards('ar-cordoba')); assert.equal(pickBlock(wild, far.find((q) => countIn(wild, q.p.pos) < NEED.find(([p]) => p === q.p.pos)![1] && !wild.includes(q))!, 'ar-cordoba'), 'Ya usaste todos los comodines');
});
test('la franquicia juega con el plantel elegido', () => {
    const l = lineUp(complete(4, 'ar-cuyo', [], rivalsIn('sra'))), c = mine({ squad: l });
    assert.deepEqual(new Set(c.squad.map((p) => p.last)), new Set(l.map((p) => p.last))); assert.ok(c.squad.length >= STARTERS.rugby);
});
test('los históricos con región juegan con gente de los clubes de su región y con su nivel', () => {
    for (const [id, zone] of Object.entries(HOME_ZONE)) {
        const c = findClub('rugby', id)!, known = squadOf(id); assert.ok(known, id); assert.ok(PAST.sra[id], id);
        const names = new Set(Object.values(known!).flat().map(fullName)), land = zoneById(zone)!.land, home = new Set(poolOf(zone).map((q) => fullName(q.p)));
        assert.ok([...names].filter((q) => home.has(q)).length >= names.size * 0.9, `${id}: ${[...names].filter((q) => home.has(q)).length} de ${names.size}`); assert.equal(c.land ?? land, land);
        const f = clubTactics('rugby', c).formation, squad = makeSquad('rugby', id, c.level, 'm', f, 0, land); assert.ok(Math.abs(teamLevel('rugby', squad, f) - c.level) <= 3, `${id}: ${teamLevel('rugby', squad, f)} y es ${c.level}`);
        assert.ok(squad.slice(0, 15).filter((p) => names.has(fullName(p))).length >= 13, id);
    }
});
test('nadie juega en dos equipos históricos a la vez', () => { const l = Object.keys(HOME_ZONE).flatMap((id) => Object.values(squadOf(id)!).flat().map(fullName)); assert.equal(new Set(l).size, l.length); });
test('el plantel que se suma a un torneo viaja en la carrera sin perder a nadie', () => {
    const l = lineUp(complete(4, 'uru', [], rivalsIn('sra'))), r = rosterOf('rugby', l, 'xv'); assert.equal(r.l.length, l.length); assert.ok(r.lv > 30 && r.lv < 90);
});
test('el draft: elige primero el último, son tres vueltas y nadie sale dos veces', () => {
    const table = rivalsIn('sra'), N = table.length, d = openDraft(77, 'sra', 1, table, new Set()); assert.equal(onClock(d), table[N - 1]); assert.equal(draftTurns(d), N * DRAFT_ROUNDS);
    assert.equal(new Set(d.pool.map((q) => fullName(q.p))).size, d.pool.length); assert.ok(d.pool.every((q) => q.p.age <= 24));
    const e = runDraft(d, 'nadie', 3); assert.ok(draftOver(e)); assert.equal(e.pool.filter((q) => q.by).length, draftTurns(d)); assert.equal(left(e).length, 8); assert.deepEqual(e, runDraft(d, 'nadie', 3));
    assert.ok(boost(e, table[N - 1]) > 0); assert.ok(advise(d, []));
    // El que ya salió no vuelve a presentarse.
    const gone = new Set(e.pool.map((q) => fullName(q.p))); assert.ok(openDraft(78, 'sra', 2, table, gone).pool.every((q) => !gone.has(fullName(q.p))));
});
test('el draft en una carrera: elegís en tu turno y el elegido se queda en el plantel', () => {
    let c = season(mine({ draft: true })); assert.ok(c.draft?.now); assert.equal(onClock(c.draft!.now!), ME);
    const n = c.squad.length, p = left(c.draft!.now!)[0].p; if (draftBlock(c)) return;
    c = draftPick(c, p.id); assert.equal(c.squad.length, n + 1); assert.ok(c.squad.some((q) => fullName(q) === fullName(p) && ovr(q) === ovr(p)));
    c = draftPick(c, null); assert.ok(!onClock(c.draft!.now!) || onClock(c.draft!.now!) === ME); c = nextSeason(c); assert.equal(c.season, 2); assert.ok(!c.draft!.now);
    const off = season(setDraft(c, false)); assert.ok(!off.draft?.now);
});
test('el calendario cambia de un año al otro y de una partida a otra', () => {
    const first = (c: Career) => JSON.stringify(rounds(c).slice(0, 3)); let c = mine({ seed: 1 }); const a = first(c); assert.notEqual(a, first(mine({ seed: 2 }))); assert.equal(a, first(mine({ seed: 1 })));
    const all = new Set([a]); for (let i = 0; i < 3; i++) { c = nextSeason(season(c)); all.add(first(c)); } assert.ok(all.size >= 3);
});
