import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyEdits, CLUBS, editToWorld, faceOff, findClub, makeSquad, nameOf, ovr, rawLevel, rawTeam, STARTERS, teamLevel, toMatchTeam, type Club } from '../data/model.ts';
import { isAmateur, LOCAL_TOP, shownLocal, toLocal, toWorld } from '../data/scale.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { amateurs, advance, clubOf, facing, LEAD, handicapped, hasPar, leagueOf, levelOf, ME, migrateCareer, newCareer, nextMatch, nextSeason, onPitch, parBlock, setPar, shownIn, simulateMine, teamFor, train, trainStep, type Career } from '../season/club.ts';
import { evenRival, listed, regionOf, type Region } from '../data/regions.ts';
import { systemOf } from '../data/leagues.ts';

const at = (id: string) => findClub('rugby', id)!, KIT = { a: '#112233', b: '#ffffff', shorts: '#000000', pattern: 'bastones' as const };
/** Una partida de antes de que las regiones quedaran a la par: ahí el handicap sigue como estaba. */
const mine = (region?: Region, seed = 7): Career => newCareer({ old: true, sport: 'rugby', gender: 'm', difficulty: 'normal', seconds: 240, seed, region, club: { id: 'nuevo', name: 'Los Teros', short: 'TER', kit: KIT, level: 40, gender: 'm', group: 'propio' } } as Parameters<typeof newCareer>[0]);
const real = (from: string, league: string) => newCareer({ sport: 'rugby', gender: 'm', difficulty: 'normal', seconds: 240, from, league, club: at(from), seed: 5 } as Parameters<typeof newCareer>[0]);
const day = (c: Career) => { const n = nextMatch(c); if (!n) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const season = (c: Career) => { for (let i = 0; i < 90 && !c.closed; i++) c = day(c); assert.ok(c.closed); return c; };
const first = (id: string, last: string) => toMatchTeam('rugby', at(id)).players.find((p) => p.last.includes(last));

test('Bávaro en Hindú queda lejos de Pollard y por debajo de cualquier titular de los Pumas', () => {
    const b = first('ar-hindu-club', 'Bávaro') ?? first('ar-hindu-club', 'Bavaro'); assert.ok(b, 'no está Bávaro'); assert.ok(ovr(b) >= 55 && ovr(b) <= 66, `${nameOf(b)} ${ovr(b)}`);
    const pumas = CLUBS.rugby.find((c) => c.name === 'Argentina' && c.gender === 'm' && c.group === 'sel')!, least = Math.min(...toMatchTeam('rugby', pumas).players.slice(0, STARTERS.rugby).map(ovr));
    assert.ok(least > ovr(b) + 15, `${least}`);
    const p = CLUBS.rugby.filter((c) => !isAmateur('rugby', c.id) && c.gender === 'm').flatMap((c) => (c.group === 'pro' ? toMatchTeam('rugby', c).players : [])).find((q) => q.last === 'Pollard'); assert.ok(p && ovr(p) > ovr(b) + 20);
});
test('ningún club amateur de América llega al peor del Super Rugby Américas, ni sus jugadores a un titular de los Pumas', () => {
    const am = CLUBS.rugby.filter((c) => isAmateur('rugby', c.id) && c.gender === 'm'), pro = ['Pampas', 'Dogos', 'Tarucas', 'Selknam', 'Peñarol', 'Cobras', 'Yacaré'].map((n) => CLUBS.rugby.find((c) => c.group === 'pro' && c.name.includes(n))).filter((c): c is Club => !!c);
    assert.ok(am.length > 300 && pro.length >= 5, `${am.length} ${pro.length}`);
    const top = Math.max(...am.map((c) => c.level)), low = Math.min(...pro.map((c) => c.level)); assert.ok(top < low, `${top} ${low}`);
    const pumas = toMatchTeam('rugby', CLUBS.rugby.find((c) => c.name === 'Argentina' && c.gender === 'm' && c.group === 'sel')!).players.slice(0, 15), least = Math.min(...pumas.map(ovr));
    for (const c of am) { const best = Math.max(...toMatchTeam('rugby', c).players.map(ovr)); assert.ok(best < least, `${c.name}: ${best} contra ${least}`); }
});
test('las dos escalas van y vuelven, y lo que no es amateur no se toca', () => {
    for (const v of [38, 52.5, 67, 89]) assert.ok(Math.abs(toLocal(toWorld(v)) - v) < 1e-9);
    assert.equal(shownLocal(89), 66); assert.equal(shownLocal(38), 20); assert.equal(shownLocal(LOCAL_TOP), 98);
    for (const c of CLUBS.rugby) if (!isAmateur('rugby', c.id)) assert.equal(c.level, rawLevel('rugby', c.id), c.id);
    for (const c of CLUBS.hockey) assert.equal(c.level, rawLevel('hockey', c.id), c.id);
});
test('un jugador vale lo mismo en un partido rápido que en su carrera', () => {
    for (const id of ['ar-hindu-club', 'ar-casi', 'ar-tucuman-rugby-club']) {
        const a = toMatchTeam('rugby', at(id)).players, b = rawTeam('rugby', at(id)).players; assert.deepEqual(a.map(nameOf), b.map(nameOf));
        a.forEach((p, i) => assert.equal(ovr(p), shownLocal(ovr(b[i])), nameOf(p)));
        assert.ok(Math.abs(teamLevel('rugby', a, toMatchTeam('rugby', at(id)).tactics.formation) - at(id).level) <= 2, id);
    }
});
test('entre dos amateurs se juega en la escala local; si uno no lo es, en la mundial', () => {
    const h = toMatchTeam('rugby', at('ar-hindu-club')), c = toMatchTeam('rugby', at('ar-casi')), t = toMatchTeam('rugby', at('club-stade-toulousain'));
    const a = faceOff('rugby', h, c), b = faceOff('rugby', h, t); assert.equal(a.local, true); assert.equal(b.local, false); assert.equal(b.home, h);
    const form = h.tactics.formation; assert.ok(Math.abs(teamLevel('rugby', a.home.players, form) - rawLevel('rugby', 'ar-hindu-club')!) <= 2.5);
});
test('la escala de cada nivel: Newman y Tala arriba, el Super Rugby Américas por encima y Europa hasta 90', () => {
    const l = CLUBS.rugby.filter((c) => c.gender === 'm' && c.id.startsWith('ar-')).sort((a, b) => b.level - a.level); assert.deepEqual(l.slice(0, 2).map((c) => c.id).sort(), ['ar-club-newman', 'ar-tala-rugby-club']); assert.equal(l[0].level, 66); assert.equal(l[1].level, 66); assert.ok(l[2].level < 66);
    const sra = systemOf('rugby', 'sra')[0].clubs.map((id) => at(id).level), top14 = systemOf('rugby', 'top14')[0].clubs.map((id) => at(id).level);
    assert.ok(Math.min(...sra) > 66 && Math.max(...sra) <= 75, sra.join()); assert.ok(Math.min(...top14) >= 70 && Math.max(...top14) <= 92, top14.join());
});
test('el handicap es de Mi Club, en rugby y en cualquier región, y viene puesto', () => {
    for (const r of [undefined, 'sa', 'eu'] as const) { assert.equal(handicapped(mine(r)), true); assert.equal(hasPar(mine(r)), true); } assert.equal(amateurs(mine()), true); assert.equal(amateurs(mine('eu')), false);
    const n = real('ar-tucuman-rugby-club', 'ar-noa-a'); assert.equal(amateurs(n), true); assert.equal(handicapped(n), false); assert.equal(hasPar(n), false); assert.equal(setPar(n, true), n);
    const h = newCareer({ sport: 'hockey', gender: 'f', difficulty: 'normal', seconds: 240, seed: 3, club: { id: 'nuevo', name: 'Las Teros', short: 'TER', kit: KIT, level: 40, gender: 'f', group: 'propio' } } as Parameters<typeof newCareer>[0]); assert.equal(amateurs(h), false); assert.equal(hasPar(h), false);
});
/** Un club con un equipo `by` puntos mejor. */
const strong = (c: Career, by: number): Career => ({ ...c, squad: c.squad.map((p) => ({ ...p, sk: Object.fromEntries(Object.entries(p.sk).map(([k, v]) => [k, v + by])) as typeof p.sk })) });
test('el que es peor te juega más cerca, nunca a más de LEAD; el que es mejor y los de afuera, con lo suyo', () => {
    for (const r of [undefined, 'eu'] as const) for (const by of [0, 8, 20, 40]) {
        const c = strong(mine(r), by), me = levelOf(c, ME), l = leagueOf(c).filter((id) => id !== ME);
        for (const id of l) { const v = levelOf(c, id), f = facing(c, id); assert.ok(f >= v, id); if (v >= me) assert.equal(f, v); else assert.ok(f < me && me - f <= LEAD + 1e-9 && f >= (v + me) / 2 - 1e-9, id); }
        // El orden de la división se respeta: el mejor sigue siendo el más difícil.
        const best = l.slice().sort((a, b) => levelOf(c, b) - levelOf(c, a)); for (let i = 1; i < best.length; i++) assert.ok(facing(c, best[i - 1]) >= facing(c, best[i]));
        const out = c.divs[0][0]; assert.equal(facing(c, out), levelOf(c, out)); assert.equal(facing(c, ME), me);
        const off = setPar({ ...c, history: [{ n: 0, div: 0, pos: 3, cup: 'No jugó', move: 1 }] } as Career, true); for (const id of l) assert.equal(facing(off, id), levelOf(off, id));
    }
});
test('el que entra a la cancha es el nivelado, y las fichas de los clubes no cambian', () => {
    const c = strong(mine(), 18), n = nextMatch(c)!, rival = n.h === ME ? n.a : n.h, p = onPitch(c, n.h, n.a), team = n.h === ME ? p.away : p.home, form = team.tactics.formation;
    assert.ok(Math.abs(teamLevel('rugby', team.players, form) - facing(c, rival)) < 2.5, `${teamLevel('rugby', team.players, form)} ${facing(c, rival)}`); assert.ok(Math.abs(teamLevel('rugby', teamFor(c, rival).players, form) - levelOf(c, rival)) < 2.5);
    assert.deepEqual(team.players.map(nameOf), teamFor(c, rival).players.map(nameOf));
});
test('una figura del mundo entra a la cancha entera: nadie se recorta, y se lee con su valoración', () => {
    for (const by of [30, 45, 60]) {
        const c = strong(mine(), by), n = nextMatch(c)!, p = onPitch(c, n.h, n.a), was = teamFor(c, ME), mineIn = n.h === ME ? p.home : p.away, his = n.h === ME ? p.away : p.home, rival = n.h === ME ? n.a : n.h;
        assert.ok(Math.max(...was.players.flatMap((q) => Object.values(q.sk))) > 99 || by === 30); assert.ok([...mineIn.players, ...his.players].every((q) => Object.values(q.sk).every((v) => v >= 1 && v <= 99)));
        mineIn.players.forEach((q, i) => assert.ok(Math.abs(p.see(ovr(q)) - shownIn(c)(ovr(was.players[i]))) <= 1, `${nameOf(q)} ${p.see(ovr(q))} ${shownIn(c)(ovr(was.players[i]))}`));
        assert.ok(Math.abs(p.see(teamLevel('rugby', his.players, his.tactics.formation)) - shownIn(c)(facing(c, rival))) <= 3);
    }
});
test('con handicap cuesta más ganar con un equipo superior, y se sigue ganando más de la mitad', () => {
    const wins = (c: Career) => { let w = 0; for (let i = 0; i < 60; i++) { const m = nextMatch(c)!, r = simulateMine({ ...c, rng: 1 + i * 7919 }).played.result; if (m.h === ME ? r.hs > r.as : r.as > r.hs) w++; } return w / 60; };
    // Con varios clubes nuevos: en la primera fecha a uno le toca el mejor del grupo de visitante y a otro el peor en su cancha.
    let a = 0, b = 0; for (let seed = 1; seed <= 12; seed++) { const c = strong(mine(undefined, seed), 14), off = setPar({ ...c, history: [{ n: 0, div: 0, pos: 3, cup: 'No jugó', move: 1 }] } as Career, true); a += wins(c) / 12; b += wins(off) / 12; }
    assert.ok(a > 0.52 && b > a + 0.08, `${a} ${b}`);
});
test('se puede sacar recién al llegar a Primera, y se vuelve a poner sin que cambie nada', () => {
    const c = mine(); assert.ok(c.div > 0); assert.match(parBlock(c)!, /Primera/); assert.equal(setPar(c, true), c);
    const up = { ...c, div: 0 }; assert.equal(parBlock(up), null); const off = setPar(up, true); assert.equal(off.par, true); assert.equal(handicapped(off), false);
    for (const id of up.divs.flat()) assert.equal(levelOf(off, id), levelOf(up, id), id);
    assert.deepEqual(setPar(off, false), up);
    // El que ya estuvo en Primera y bajó también puede.
    assert.equal(parBlock({ ...c, history: [{ n: 1, div: 0, pos: 12, cup: 'No jugó', move: 1 }] }), null);
});
test('al llegar a Primera por primera vez avisa que se puede sacar', () => {
    const c = season(mine()), up = (div: number, extra: Partial<Career> = {}) => { const from = c.div, d = c.divs.map((l) => l.slice()), i = d[div].findIndex((q) => q !== ME); const swap = d[div][i]; d[div][i] = ME; d[from][d[from].indexOf(ME)] = swap; return { ...c, ...extra, divs: d, div }; };
    const one = up(1), order = (q: Career): Career => ({ ...q, closed: { ...q.closed!, div: 1, pos: 1, move: -1 }, results: q.divs[1].filter((x) => x !== ME).map((a) => ({ h: ME, a, hs: 60, as: 0, ht: 8, at: 0 })) });
    const n = nextSeason(order(one)); assert.equal(n.div, 0); assert.ok(n.news.some((q) => /sacar el handicap/.test(q)), n.news.join(' | '));
    const again = nextSeason(order({ ...one, history: [{ n: 0, div: 0, pos: 14, cup: 'No jugó', move: 1 }] })); assert.ok(!again.news.some((q) => /sacar el handicap/.test(q)));
});
test('un toque de entrenamiento sube un punto de los que se ven', () => {
    let c = { ...mine(), points: 900 }; const see = shownIn(c), id = c.squad[0].id; c = { ...c, squad: c.squad.map((p) => (p.id === id ? { ...p, pot: 99 } : p)) };
    for (let i = 0; i < 6; i++) { const p = c.squad[0], t = trainStep(c, p, 'fue'); assert.ok(t.ok); const n = train(c, id, 'fue'); assert.equal(see(n.squad[0].sk.fue), see(p.sk.fue) + 1); assert.equal(n.points, c.points - t.cost); c = n; }
    assert.equal(train({ ...c, points: 0 }, id, 'fue').points, 0);
});
test('la copia de seguridad guarda si se sacó el handicap, y las viejas siguen sirviendo', () => {
    const c = setPar({ ...mine(), div: 0 }, true); assert.equal(c.par, true); const u = unpackCareer(packCareer(mine()), 'rugby'); assert.ok(u.ok); assert.equal(u.career.par, undefined);
    assert.equal(sound({ ...mine(), par: true }), true); assert.equal(sound({ ...mine(), par: 'si' } as unknown as Career), false);
});
test('los retoques guardados en la escala vieja se pasan una vez a la mundial', () => {
    const h = at('ar-hindu-club'), raw = rawLevel('rugby', 'ar-hindu-club')!, old: Club = { ...h, level: raw, squad: rawTeam('rugby', h).players }, now = editToWorld('rugby', old);
    assert.equal(now.level, h.level); assert.deepEqual(now.squad!.map(ovr), toMatchTeam('rugby', h).players.map(ovr));
    const t = at('club-stade-toulousain'), e = { ...t, squad: toMatchTeam('rugby', t).players }; assert.equal(editToWorld('rugby', e), e);
});
test('un club amateur retocado arranca su carrera con los cambios, en la misma valoración que se ve', () => {
    const id = 'ar-tucuman-rugby-club', c = at(id), form = toMatchTeam('rugby', c).tactics.formation;
    for (const level of [53, 84]) try {
        applyEdits('rugby', [{ ...c, level, squad: makeSquad('rugby', 'x', level, 'm', form) }]);
        const q = newCareer({ sport: 'rugby', gender: 'm', difficulty: 'normal', seconds: 240, from: id, league: 'ar-noa-a', club: at(id), seed: 5 } as Parameters<typeof newCareer>[0]);
        assert.ok(Math.abs(shownIn(q)(levelOf(q, ME)) - level) <= 2, `${shownIn(q)(levelOf(q, ME))}`); assert.ok(sound(q));
    } finally { applyEdits('rugby', []); }
});
test('los rivales de Mi Club se ven con la valoración del catálogo', () => {
    const c = mine(); for (const id of c.divs.flat().filter((q) => q !== ME && !c.adj[q]).slice(0, 40)) assert.ok(Math.abs(shownIn(c)(levelOf(c, id)) - clubOf(c, id).level) <= 1, id);
    assert.ok(teamFor(c, c.divs[0][0]).players.length >= 15);
});
test('en Sudamérica las franquicias ya no juegan contra los clubes, y una partida vieja se arregla sola', () => {
    const c = mine('sa'), pro = CLUBS.rugby.filter((q) => q.group === 'pro' && q.gender === 'm' && regionOf(q.id) === 'sa').map((q) => q.id); assert.ok(pro.length >= 2, pro.join());
    assert.ok(!c.divs.flat().some((id) => pro.includes(id)));
    const out = c.divs[0][0], old: Career = { ...c, divs: c.divs.map((d) => d.map((q) => (q === out ? pro[0] : q))) }, n = migrateCareer(structuredClone(old))!;
    assert.ok(!n.divs.flat().some((id) => pro.includes(id))); assert.equal(n.divs.flat().length, new Set(n.divs.flat()).size);
    const into = n.divs[0].find((q) => !old.divs[0].includes(q))!; assert.ok(isAmateur('rugby', into)); assert.ok(Math.abs(levelOf(n, into) - levelOf(old, pro[0])) < 1e-9);
    assert.ok(n.news.some((q) => /franquicias/.test(q))); assert.equal(migrateCareer(n), n);
});
test('en las listas los argentinos van primero, y el rival parejo de un club es de su región', () => {
    const l = CLUBS.rugby.filter((c) => c.group === 'club' && c.gender === 'm').sort(listed('rugby')), cut = l.findIndex((c) => regionOf(c.id) !== 'ar'); assert.ok(cut > 100);
    assert.ok(l.slice(cut).every((c) => regionOf(c.id) !== 'ar')); for (let i = 1; i < l.length; i++) if (i !== cut) assert.ok(l[i - 1].level >= l[i].level, l[i].name);
    assert.equal(regionOf(evenRival('rugby', at('ar-hindu-club')).id), 'ar'); assert.equal(evenRival('rugby', at('club-stade-toulousain')).group, 'pro');
});
