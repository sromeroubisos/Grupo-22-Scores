import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SKILL_KEYS } from '../data/model.ts';
import { clubsOf } from '../data/regions.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { addReg, advance, autoLineup, canReg, closedYear, divisionName, isReg, leagueName, leagueOf, levelOf, ME, migrateCareer, myGroup, newCareer, nextMatch, nextSeason, others, purse, pyramid, seatsAsked, setZona, simulateMine, spared, standings, titleBracket, trophies, type Career } from '../season/club.ts';
import { GRUPOS, groupsOf, LOW_CUT, PER, qualifiers, TOP_CUT, ZONAS, zonaOf } from '../season/grupos.ts';
import { table } from '../season/league.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const club = (zona = 0, seed = 5, dev?: { clubs: string[]; here: boolean }): Career => JSON.parse(JSON.stringify(newCareer({ sport: 'rugby', gender: 'm', seed, zona, ...(dev ? { dev } : {}), club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } })));
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 70) c = day(c); assert.ok(c.closed); return c; };
/** El mismo club, con todos los jugadores en ese nivel. */
const at = (c: Career, v: number): Career => ({ ...c, squad: c.squad.map((p) => ({ ...p, sk: Object.fromEntries(SKILL_KEYS.map((k) => [k, v])) as typeof p.sk })) });
/** Un club que ya bajó a la División 7. */
const fallen = (zona: number, seed: number): Career => { const c = nextSeason(season(at(club(zona, seed), 12))); assert.equal(c.div, 6); return c; };
/** Una partida como las de antes: cinco divisiones de diez, salteadas, y el club en la que se diga. */
const older = (div: number, seed = 5, dev?: { clubs: string[]; here: boolean }): Career => {
    const c = club(0, seed, dev), l = clubsOf('rugby', 'm', 'ar').map((q) => q.id), nac = [0, 40, 80, 120, 160].map((i) => l.slice(i, i + 10)), own = c.dev === undefined ? [] : [c.divs[c.dev]]; if (!dev?.here) nac[div][9] = ME;
    const o: Career = { ...c, divs: [...nac, ...own], div: dev?.here ? 5 : div, cal: c.cal.filter((d) => d.k !== 'ascenso') }; delete o.reg; delete o.zona; delete o.mun; delete o.mundo; o.cont = []; o.adj = {}; if (own.length) o.dev = 5; return o;
};
/** Cinco divisiones de diez y dos categorías de diez grupos de diez, sin repetidos y cada uno en su región. */
const whole = (c: Career) => {
    assert.equal(c.reg, 5); assert.deepEqual(c.divs.slice(0, 7).map((d) => d.length), [10, 10, 10, 10, 10, 100, 100]);
    assert.equal(new Set(c.divs.flat()).size, c.divs.flat().length); assert.equal(c.divs.flat().filter((id) => id === ME).length, 1); assert.equal(c.divs.findIndex((d) => d.includes(ME)), c.div);
    for (const k of [5, 6]) groupsOf(c.divs[k]).forEach((g, i) => { assert.equal(g.length, PER); for (const id of g) if (zonaOf(id) !== undefined) assert.equal(zonaOf(id), GRUPOS[i].zona, `${id} en ${GRUPOS[i].label}`); });
    assert.equal(leagueOf(c).length, PER); assert.ok(leagueOf(c).includes(ME)); assert.ok(sound(c)); assert.deepEqual(JSON.parse(JSON.stringify(c)), c); assert.equal(migrateCareer(c), c);
    const back = unpackCareer(packCareer(c), 'rugby'); assert.ok(back.ok); assert.deepEqual(back.career, c);
};

test('debajo de la División 5 hay diez grupos de diez por región, y otros diez abajo', () => {
    const l = pyramid('rugby', 'm'); assert.equal(l.length, 7); assert.equal(l.flat().length, 250); assert.equal(GRUPOS.length, 10);
    const lv = (ids: string[]) => ids.reduce((v, id) => v + levelOf(club(), id), 0) / ids.length, means = l.map(lv);
    for (let i = 1; i < means.length; i++) assert.ok(means[i] < means[i - 1], `la ${i + 1} es más floja que la ${i}`);
    // Los tres de Buenos Aires salen parejos.
    const ba = groupsOf(l[5]).slice(0, 3).map(lv); assert.ok(Math.max(...ba) - Math.min(...ba) < 2.5, ba.join(' '));
    assert.equal(ZONAS.reduce((n, z) => n + z.groups.length, 0), 10);
});
test('el club nuevo arranca en la División 6, en el grupo que eligió', () => {
    GRUPOS.forEach((g, i) => { const c = club(i); whole(c); assert.equal(c.div, 5); assert.equal(myGroup(c), i); assert.equal(leagueName(c), `División 6 · ${g.label}`); const l = leagueOf(c).filter((id) => id !== ME).map((id) => levelOf(c, id)), mean = l.reduce((a, b) => a + b) / l.length; assert.ok(Math.abs(levelOf(c, ME) - mean) < 6, `${g.label}: ${levelOf(c, ME)} contra ${mean}`); });
});
test('varias temporadas: los cupos cierran, nadie se repite y el resultado sale de la semilla', () => {
    const run = () => { let c = club(4, 11); for (let y = 0; y < 6; y++) { whole(c); const was = c.divs.map((d) => d.slice()), end = season(c); assert.ok(sound(end)); const next = nextSeason(end); assert.equal(Math.sign(next.div - c.div), end.closed!.move, `año ${y + 1}`); if (isReg(next, next.div)) assert.equal(GRUPOS[myGroup(next)!].zona, GRUPOS[4].zona); assert.notDeepEqual(next.divs, was); c = next; } whole(c); return c; };
    assert.deepEqual(run(), run());
});
test('de abajo sube el que gana el playoff de su grupo', () => {
    let c = at(fallen(6, 3), 85); while (!c.closed && c.cal[c.day]?.k !== 'ascenso') c = day(c);
    const four = standings(c).slice(0, LOW_CUT).map((r) => r.id); assert.equal(four[0], ME); assert.deepEqual(new Set(c.asc!.pairs.flat()), new Set(four));
    assert.equal(nextMatch(c)!.kind, 'ascenso'); assert.match(nextMatch(c)!.label, /Semifinal/); assert.ok(titleBracket(c)!.on);
    c = season(c); assert.equal(c.closed!.asc, 'Campeón'); assert.equal(c.closed!.move, -1); assert.ok(trophies(c).some((t) => t.kind === 'liga')); assert.ok(closedYear(c)!.liga.won);
    const next = nextSeason(c); assert.equal(next.div, 5); assert.equal(leagueName(next), `División 6 · ${GRUPOS[6].label}`); whole(next);
});
test('el que termina primero y pierde el playoff no sube ni figura como campeón', () => {
    let c = at(fallen(3, 8), 85); while (!c.closed && c.cal[c.day]?.k !== 'ascenso') c = day(c);
    const n = nextMatch(c)!, r = { h: n.h, a: n.a, hs: n.h === ME ? 3 : 30, as: n.h === ME ? 30 : 3, w: n.h === ME ? 1 as const : 0 as const }; c = advance(c, { ...simulateMine(c).played, result: { ...simulateMine(c).played.result, ...r } });
    assert.equal(c.asc!.out, 'Semifinal'); assert.equal(nextMatch(c), null); c = season(c);
    assert.equal(c.closed!.pos, 1); assert.equal(c.closed!.move, 0); assert.ok(!trophies(c).some((t) => t.kind === 'liga')); assert.equal(nextSeason(c).div, 6);
});
test('en la División 6 juegan dieciséis y suben los dos finalistas', () => {
    let c = at(club(1, 21), 92);
    while (!c.closed && c.cal[c.day]?.k !== 'ascenso') c = day(c);
    const inn = c.asc!.pairs.flat(); assert.equal(inn.length, TOP_CUT); assert.equal(new Set(inn).size, TOP_CUT); assert.ok(inn.includes(ME));
    // Los primeros de los diez grupos, y nadie se cruza con uno de su grupo en la primera ronda.
    const group = (id: string) => Math.floor(c.divs[5].indexOf(id) / PER), rest = others(c), first = GRUPOS.map((_, g) => (g === myGroup(c) ? standings(c) : rest.find((t) => t.id === `division-5-${g}`)!.rows)[0].id);
    assert.ok(first.every((id) => inn.includes(id))); for (const [h, a] of c.asc!.pairs) assert.notEqual(group(h), group(a));
    c = season(c); assert.equal(c.asc!.ko.length, 4); const f = c.asc!.ko.at(-1)![0], next = nextSeason(c);
    assert.ok([f.h, f.a].every((id) => next.divs[4].includes(id))); assert.equal(c.closed!.move, [f.h, f.a].includes(ME) ? -1 : 0);
    // Las tablas de los otros grupos no cambian después de armado el playoff.
    assert.deepEqual(GRUPOS.map((_, g) => (g === myGroup(c) ? standings(c) : others(c).find((t) => t.id === `division-5-${g}`)!.rows)[0].id), first); whole(next);
});
test('desde las nacionales el playoff de la 6 se ve terminado y los que bajan van a su región', () => {
    let c = club(0, 33); for (let y = 0; y < 9 && c.div > 4; y++) c = nextSeason(season(at(c, 95))); assert.equal(c.div, 4); c = season(at(c, 20)); assert.equal(c.closed!.move, 1);
    const asc = others(c).find((t) => t.id === 'ascenso')!, f = asc.ko!.at(-1)![0]; assert.equal(asc.ids.length, TOP_CUT);
    const next = nextSeason(c); assert.equal(next.div, 5); assert.equal(GRUPOS[myGroup(next)!].zona, 0); assert.ok([f.h, f.a].every((id) => next.divs[4].includes(id))); whole(next);
});
test('el último del grupo baja y el que termina antes se queda', () => {
    const c = season(at(club(9, 14), 15)); assert.equal(c.closed!.pos, 10); assert.equal(c.closed!.move, 1); const next = nextSeason(c); assert.equal(next.div, 6); assert.equal(myGroup(next), 9); whole(next);
    for (let seed = 1; seed <= 3; seed++) { const q = season(club(9, seed)); if (q.closed!.pos < 10) assert.ok(q.closed!.move <= 0, `${q.closed!.pos}.º`); }
});
test('los mejores segundos: se eligen por la tabla y completan dieciséis', () => {
    const tables = GRUPOS.map((_, g) => table('rugby', Array.from({ length: 4 }, (_, i) => `g${g}-${i}`), [{ h: `g${g}-0`, a: `g${g}-2`, hs: 40, as: 3 }, { h: `g${g}-1`, a: `g${g}-3`, hs: 10 + g, as: 3 }] as never)), l = qualifiers(tables);
    assert.equal(l.length, TOP_CUT); assert.deepEqual(new Set(l.slice(0, 10).map((id) => id.split('-')[1])), new Set(['0'])); assert.deepEqual(new Set(l.slice(10).map((id) => id.split('-')[0])), new Set(['g9', 'g8', 'g7', 'g6', 'g5', 'g4']));
});
test('con división de Desarrollo, queda debajo de las regionales y cambia dos con el grupo propio', () => {
    let c = club(5, 6, { clubs: [], here: true }); assert.equal(c.dev, 7); assert.equal(c.div, 7); assert.equal(c.divs[7].length, 10); assert.ok(!isReg(c, 7));
    c = season(at(c, 90)); assert.equal(c.closed!.move, -1); const next = nextSeason(c); assert.equal(next.div, 6); assert.equal(myGroup(next), 5); assert.equal(next.divs[7].length, 10); assert.equal(next.divs[6].length, 100); assert.equal(new Set(next.divs.flat()).size, 260); assert.ok(sound(next));
    let q = club(5, 6, { clubs: [], here: false }); assert.equal(q.div, 5); q = nextSeason(season(at(q, 10))); assert.equal(q.div, 6); q = nextSeason(season(at(q, 10))); assert.equal(q.div, 7); assert.equal(q.divs[7].length, 10); assert.equal(new Set(q.divs.flat()).size, 260); q = nextSeason(season(q)); assert.ok(sound(q));
});
test('una partida que ya venía suma las divisiones de abajo sin moverse', () => {
    for (const [div, played] of [[4, 8], [4, 0], [2, 5], [0, 12]] as const) {
        let o = older(div); for (let i = 0; i < played; i++) o = day(o); assert.ok(canReg(o));
        const c = migrateCareer(o)!; assert.equal(c.div, div); assert.equal(divisionName(c.div, c), divisionName(div, o)); assert.deepEqual(c.divs.slice(0, 5), o.divs); whole(c);
        for (const k of ['results', 'cal', 'day', 'squad', 'credits', 'rng', 'cup', 'local', 'season'] as const) assert.deepEqual(c[k], o[k], k);
        assert.deepEqual(standings(c), standings(o)); assert.equal(purse(c), purse(o)); assert.equal(seatsAsked(c), seatsAsked(o)); assert.ok(c.news.some((q) => /^Tu liga ahora tiene más categorías/.test(q)));
        // Lo de abajo es más flojo que la División 5, y las cuatro de arriba muestran las mismas tablas.
        const mean = (l: string[]) => l.reduce((v, id) => v + levelOf(c, id), 0) / l.length, five = mean(c.divs[4].filter((id) => id !== ME)); assert.ok(mean(c.divs[5]) < five && mean(c.divs[6]) < mean(c.divs[5]), `${five} ${mean(c.divs[5])} ${mean(c.divs[6])}`);
        const was = others(o); for (const t of others(c)) if (t.group === 'tuya' && t.tier < 5) assert.deepEqual(t.rows, was.find((q) => q.id === t.id)!.rows);
        let q = c; for (let y = 0; y < 3; y++) { q = nextSeason(season(q)); whole(q); assert.equal(q.regIn, undefined); }
    }
});
test('si se sumaron con la temporada empezada, ese año el club no baja; al siguiente, sí', () => {
    let c = migrateCareer(day(at(older(4), 5)))!; assert.ok(spared(c)); c = season(at(c, 5)); assert.equal(c.closed!.pos, 10); assert.equal(c.closed!.move, 0);
    const next = nextSeason(c); assert.equal(next.div, 4); assert.ok(!spared(next)); whole(next); assert.equal(next.divs[4].filter((id) => c.divs[4].includes(id)).length, 6);
    const picked = setZona(next, 7), end = season(at(picked, 5)); assert.equal(end.closed!.move, 1); const down = nextSeason(end); assert.equal(down.div, 5); assert.equal(myGroup(down), 7); whole(down); assert.equal(setZona(down, 1), down);
});
test('una temporada vieja ya terminada las suma al empezar la próxima', () => {
    const end = season(older(4)), same = migrateCareer(end)!; assert.equal(same.reg, undefined); const next = nextSeason(same); assert.equal(next.div, 4 + end.closed!.move); assert.ok(next.news.some((q) => /^Desde esta temporada hay más categorías/.test(q))); whole(next);
});
test('con división de Desarrollo de antes, sigue siendo la última y la historia no cambia de nombre', () => {
    let o = older(4, 6, { clubs: [], here: true }); assert.equal(o.divs.length, 6); assert.equal(o.div, 5); const name = divisionName(5, o); o = day(o);
    const c = migrateCareer({ ...o, history: [{ n: 0, div: 5, pos: 4, cup: 'No jugó', move: 0 }] })!; assert.equal(c.dev, 7); assert.equal(c.div, 7); assert.equal(divisionName(c.history[0].div, c), name); assert.ok(!spared(c)); assert.deepEqual(c.divs[7], o.divs[5]); assert.ok(sound(c));
    const next = nextSeason(season(c)); assert.ok(sound(next)); assert.equal(new Set(next.divs.flat()).size, 260);
});
test('las partidas guardadas de verdad pasan sin perder nada', () => {
    const dir = new URL('./fixtures/', import.meta.url);
    for (const f of readdirSync(dir).filter((q) => q.endsWith('.json'))) {
        const raw = JSON.parse(readFileSync(new URL(f, dir), 'utf8')), c = migrateCareer(raw)!; assert.ok(c, f); assert.ok(sound(c), f); assert.equal(c.div, raw.div); const again = migrateCareer(c)!; assert.deepEqual([again.divs, again.reg, again.news], [c.divs, c.reg, c.news]);
        const arg = raw.sport === 'rugby' && raw.gender === 'm'; const next = nextSeason(season(c)); assert.equal(next.reg, arg ? 5 : undefined, f); assert.ok(sound(next)); if (arg) whole(next);
        assert.equal(addReg(next), next);
    }
});
test('las otras ligas muestran los grupos, sin contar el propio', () => {
    const c = fallen(2, 7), l = others(c).filter((t) => t.group === 'tuya'); assert.equal(l.filter((t) => t.tier >= 0 && t.tier < 5).length, 5); assert.equal(l.filter((t) => t.tier < 0).length, 1, 'la Liga Mundial'); assert.equal(l.filter((t) => t.tier === 5).length, 10); assert.equal(l.filter((t) => t.tier === 6).length, 9); assert.equal(new Set(l.map((t) => t.id)).size, l.length);
    assert.ok(!l.some((t) => t.ids.includes(ME))); assert.ok(l.every((t) => t.rows.length === 10))
});
