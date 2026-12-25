import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAWN } from '../data/ground.ts';
import { clubTactics, findClub, makeSquad, ovr, STARTERS, teamLevel, type Player } from '../data/model.ts';
import { PAST } from '../data/past.ts';
import { squadOf } from '../data/squads.ts';
import { buildDays } from '../season/works.ts';
import { advance, autoLineup, draftBlock, draftPick, groundOf, ME, migrateCareer, newCareer, nextMatch, nextSeason, others, purse, rosterOf, rounds, setDraft, simulateMine, teamFor, upgrade, upgradeCost, type Career } from '../season/club.ts';
import { advise, boost, DRAFT_ROUNDS, draftOver, draftTurns, left, onClock, openDraft, runDraft } from '../season/draft.ts';
import { complete, countIn, fullName, HOME_ZONE, lacking, LEAST, lineUp, NEED, pickBlock, poolOf, rivalsIn, SIZE, wildcards, wildUsed, ZONES, zoneById, type Cand } from '../season/plantel.ts';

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
test('el juego completa el plantel: cuarenta, por puesto, sin pasarse de comodines y siempre igual', () => {
    for (const z of ZONES) {
        const l = complete(9, z.id, [], rivalsIn('sra')); assert.equal(l.length, SIZE, z.id); for (const [pos, n] of NEED) assert.ok(countIn(l, pos) >= n, `${z.id} ${pos}`); assert.equal(lacking(l), 0);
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
test('el mínimo son seis pilares, tres hookers y dos por cada otro lugar, y siempre queda lugar para lo que falta', () => {
    assert.deepEqual(Object.fromEntries(NEED), { PI: 6, HO: 3, SL: 4, TL: 6, MS: 2, AP: 2, CE: 4, WI: 4, FB: 2 }); assert.equal(LEAST, 33); assert.equal(SIZE, 40);
    // Aunque se elija siempre al mejor de la lista, sin mirar el puesto, el plantel termina completo.
    const l: Cand[] = []; for (const q of poolOf('ar-bsas', rivalsIn('sra'))) { if (!pickBlock(l, q, 'ar-bsas')) l.push(q); assert.ok(lacking(l) <= SIZE - l.length); }
    assert.equal(l.length, SIZE); assert.equal(lacking(l), 0); assert.equal(pickBlock(l, poolOf('ar-noa')[0], 'ar-bsas'), 'El plantel ya está completo');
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
const real = (league: string, id: string, extra: object = {}) => newCareer({ sport: 'rugby', gender: 'm', seed: 5, league, from: id, club: findClub('rugby', id)!, ...extra });
test('en la primera división el pasto está siempre en los dos niveles más altos, el propio y el de los rivales', () => {
    for (const c of [mine(), real('sra', 'club-dogos-xv'), real('super-rugby', 'club-blues')]) {
        assert.ok(groundOf(c).turf! >= LAWN); for (const id of c.divs[c.div]) if (id !== ME) assert.ok((teamFor(c, id).ground?.turf ?? 0) >= LAWN, id);
        // Una carrera de antes, con el pasto pelado, también se arregla.
        const old = migrateCareer({ ...c, works: { ...c.works, cesped: 0 } })!; assert.ok(groundOf(old).turf! >= LAWN);
    }
});
test('con lo que trae una franquicia nueva no se agranda el estadio, y agrandarlo lleva fechas', () => {
    const c = mine(), lv = c.fac.estadio; assert.ok(lv >= 1 && lv <= 3); assert.equal(upgrade(c, 'estadio'), c); assert.ok(upgradeCost(lv, c, 'estadio') > c.credits * 1.5 && upgradeCost(lv, c, 'estadio') >= purse(c) * 8);
    let q = upgrade({ ...c, credits: 90000 }, 'estadio'); assert.equal(q.fac.estadio, lv); assert.equal(upgrade(q, 'estadio'), q); for (let i = 0; i < buildDays('estadio', lv); i++) { assert.equal(q.fac.estadio, lv); q = q.closed ? nextSeason(q) : day(q); } assert.equal(q.fac.estadio, lv + 1);
});
test('los torneos de los demás no tienen campeón hasta que termina el año, tampoco en una liga sin playoffs', () => {
    let c = season(real('urc', 'club-sharks', { cut: 0 })); c = nextSeason(c); let seen = 0;
    while (!c.closed) { for (const o of others(c)) if (!o.past) { seen++; assert.ok(!o.champion, `fecha ${c.day}: ${o.name}`); } c = day(c); }
    assert.ok(seen > 0); assert.ok(others(c).some((o) => o.champion));
});
