import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovrAt, type Sport } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { isAmateur } from '../data/scale.ts';
import { VINTAGE } from '../data/vintage.ts';
import { daySize, fate, leagueBracket, leagueRounds, leagueSquad, leagueTables, leagueTeam, lvl, newLeague, setLeagueSquad, nextGame, playGame, problem, sideBrackets, type League } from '../season/custom.ts';
import { winnerOf } from '../season/league.ts';

const open = (id: string, seed = 7): League => { const v = VINTAGE.find((q) => q.id === id)!; return newLeague({ id: `v-${id}`, name: v.name, sport: v.sport, gender: v.gender, teams: v.teams, humans: [], legs: v.legs, playoff: v.playoff, difficulty: 'normal', seconds: 240, shape: v.shape }, seed); };
const whole = (l: League) => { let q = l; for (let i = 0; i < 900 && nextGame(q); i++) q = playGame(q, []); return q; };
const games = (l: League) => { const n = new Map<string, number>(); for (const p of leagueRounds(l).flat()) for (const id of p) n.set(id, (n.get(id) ?? 0) + 1); return n; };

test('vintage: cada torneo existe entero, con sus equipos, su nivel y su campeón', () => {
    assert.equal(new Set(VINTAGE.map((v) => v.id)).size, VINTAGE.length);
    for (const v of VINTAGE) {
        assert.equal(new Set(v.teams).size, v.teams.length, `${v.id}: repetidos`);
        for (const id of v.teams) { const c = findClub(v.sport, id); assert.ok(c, `${v.id}: falta ${id}`); const n = v.shape.lv![id]; assert.ok(n >= 15 && n <= 97, `${v.id}: ${id} ${n}`); }
        for (const id of [v.real.champ, v.real.runner]) if (id) assert.ok(v.teams.includes(id), `${v.id}: ${id}`);
        assert.ok(!/!|Tú|equipo ganador/.test(v.how), v.id);
        assert.equal(v.teams.length > 3 ? problem({ name: v.name, teams: v.teams, legs: v.legs, playoff: v.playoff, shape: v.shape }) : null, null, v.id);
    }
});

test('vintage: todos se juegan de punta a punta y nadie se queda sin destino', () => {
    for (const v of VINTAGE) {
        const l = open(v.id), cut = leagueBracket(l), q = whole(l); assert.ok(q.champion, v.id);
        for (const id of v.teams) assert.ok(fate(q, id), `${v.id}: ${id}`);
        for (const d of leagueRounds(q)) { const on = d.flat(); assert.equal(new Set(on).size, on.length, v.id); }
        // El cuadro que se muestra antes de empezar tiene las mismas rondas que después se juegan.
        assert.deepEqual(cut.map((s) => s.games.length), q.ko.map((k) => k.pairs.length), v.id);
        for (const s of [...leagueBracket(q), ...sideBrackets(q).flatMap((b) => b.stages)]) for (const g of s.games) assert.ok(g.h && g.a && g.r, `${v.id}: ${s.name}`);
        // Nadie juega dos cruces de la misma ronda.
        for (const k of [...q.ko, ...(q.side ?? []).flat()]) assert.equal(new Set(k.pairs.flat()).size, k.pairs.length * 2, v.id);
        assert.deepEqual(JSON.parse(JSON.stringify(q)), q, v.id);
    }
});

test('vintage: cuántos partidos juega cada uno antes de los playoffs', () => {
    const all = (id: string, n: number) => { const l = open(id), g = games(l); for (const t of l.teams) assert.equal(g.get(t), n, `${id}: ${t}`); };
    all('super-1996', 11); all('super-2006', 13); all('super-2011', 16); all('super-2016', 15); all('super-2018', 16); all('super-2020-nz', 8); all('super-2021', 5); all('super-2022', 14);
    all('urba-1981', 22); all('nac-2015', 6); all('hc-2004', 6); all('tri-2006', 6); all('rwc-2003', 4); all('hw-2002', 7); all('arg-1961', 2);
});

test('vintage: los cruces raros son los que fueron', () => {
    // 1981: catorce uniones por subsedes, y Salta espera en semifinales.
    const a = whole(open('arg-1981')); assert.deepEqual(a.ko.map((k) => k.pairs.length), [6, 4, 1, 2, 1]);
    assert.equal(a.ko[3].pairs[0][0], 'vint-salta'); assert.equal(a.ko[1].pairs[2][0], 'vint-entre-rios'); assert.deepEqual(a.ko[3].pairs[1], [winnerOf(a.ko[1].results[2]), winnerOf(a.ko[1].results[3])]);
    // Super 18: cuatro conferencias, ocho a cuartos y cinco de Oceanía como mínimo.
    const T = leagueTables(whole(open('super-2016'))), b = whole(open('super-2016')), inn = b.ko[0].pairs.flat(), oce = T.slice(0, 2).flat().map((r) => r.id);
    assert.equal(inn.length, 8); assert.equal(inn.filter((id) => oce.includes(id)).length, 5); for (const t of T) assert.ok(inn.includes(t[0].id));
    // El primero de Australia 2020 espera en la final.
    const c = whole(open('super-2020-au')); assert.equal(c.ko[1].pairs[0][0], leagueTables(c)[0][0].id);
    // En 2011 el mejor recibe al peor clasificado de los que ganaron el repechaje.
    const d = whole(open('super-2011')), seeds = [...leagueTables(d).map((t) => t[0])]; assert.deepEqual(d.ko.map((k) => k.pairs.length), [2, 2, 1]); assert.ok(seeds.some((r) => r.id === d.ko[1].pairs[0][0]));
    // En los trofeos de seis, tercero y cuarto juegan un partido.
    const e = whole(open('ct-2004')), row = leagueTables(e)[0].map((r) => r.id); assert.deepEqual(e.side!.map((s) => s[0].pairs[0]), [[row[2], row[3]], [row[4], row[5]]]);
});

test('vintage: los puntos y el try valen lo de esa época', () => {
    for (const r of leagueTables(whole(open('rwc-1991'))).flat()) { assert.equal(r.bonus, 0); assert.equal(r.pts, r.g * 3 + r.e * 2 + r.p); }
    for (const r of leagueTables(whole(open('hm-1978'))).flat()) assert.equal(r.pts, r.g * 2 + r.e);
    for (const r of leagueTables(whole(open('super-1993'))).flat()) assert.ok(r.bonus <= r.p, r.id);
    assert.equal(VINTAGE.find((v) => v.id === 'arg-1945')!.shape.tryPts, 3); assert.equal(VINTAGE.find((v) => v.id === 'rwc-1987')!.shape.tryPts, 4);
});

test('vintage: los planteles son del nivel de ese año y de su tierra', () => {
    for (const [id, t] of [['arg-1988', 'vint-tucuman'], ['super-2016', 'club-jaguares'], ['rwc-1987', 'nat-nzl'], ['hw-2002', 'nd-arg'], ['rep-2015', 'vint-salta'], ['nac-1993', 'ar-san-isidro-club']]) {
        const l = open(id), m = leagueTeam(l, t, []), lv = l.shape!.lv![t], mean = m.players.slice(0, l.shape!.seven ? 7 : 15).reduce((v, p) => v + ovrAt(p, p.pos), 0) / (l.shape!.seven ? 7 : 15);
        assert.ok(Math.abs(mean - lv) < 7, `${id} ${t}: ${mean.toFixed(1)} contra ${lv}`); assert.deepEqual(leagueTeam(l, t, []), m);
    }
    assert.equal(countryOf('vint-auckland', 'pro'), 'NZL'); assert.equal(countryOf('club-jaguares', 'pro'), 'ARG'); assert.equal(isAmateur('rugby' as Sport, 'vint-salta'), false);
});

test('vintage: gana seguido el que ganó de verdad, pero no siempre', () => {
    let right = 0, n = 0; for (const v of VINTAGE) for (let s = 1; s < 5; s++) { n++; if (whole(open(v.id, s * 31)).champion === v.real.champ) right++; }
    assert.ok(right / n > 0.22 && right / n < 0.8, `${right} de ${n}`);
});
test('por la permanencia sigue el que pierde, y el que pierde los tres cruces es el único que baja', () => {
    let l = open('int-2015', 3); const v = l; while (nextGame(l)) l = playGame(l, []);
    const side = l.side![0]; assert.deepEqual(side.map((k) => k.pairs.length), [4, 2, 1]); assert.deepEqual(new Set(side[1].pairs.flat()), new Set(side[0].results.map((r) => (winnerOf(r) === r.h ? r.a : r.h))));
    const all = v.teams.map((id) => fate(l, id)); assert.equal(all.filter((q) => q === 'Perdiste la categoría').length, 1); assert.equal(all.filter((q) => q === 'Mantuviste la categoría').length, 7);
});
test('el que queda afuera de la segunda fase se entera ahí, con el puesto de la primera', () => {
    let l = open('int-1998', 3); const v = l; while (!l.second) l = playGame(l, []);
    assert.equal(l.second.flatMap((z) => z.ids).length, 12); const out = v.teams.filter((id) => !l.second!.some((z) => z.ids.includes(id))); for (const id of out) assert.match(fate(l, id)!, /^\d\.º de Zona [AB]\d$/);
    for (const id of l.second.flatMap((z) => z.ids)) assert.equal(fate(l, id), null); assert.match(nextGame(l)!.label, /^Segunda fase · Fecha /);
});

const has = (id: string, t: string, first: string, last: string) => leagueSquad(open(id), t, []).players.find((p) => p.first === first && p.last === last);
test('vintage: juegan los que estaban ese año, en su puesto y con la edad que tenían', () => {
    for (const [id, t, first, last, pos, age] of [['rwc-1995', 'nat-nzl', 'J', 'Lomu', 'WI', 20], ['rwc-1987', 'nat-arg', 'H', 'Porta', 'AP', 36], ['super-2018', 'club-jaguares', 'P', 'Matera', 'TL', 25], ['super-2006', 'club-crusaders', 'D', 'Carter', 'AP', 24], ['hw-2002', 'nd-arg', 'L', 'Aymar', 'VO', 25], ['arg-1988', 'vint-buenos-aires', 'H', 'Porta', 'AP', 37], ['tri-1996', 'nat-nzl', 'C', 'Cullen', 'FB', 20]] as const) {
        const p = has(id, t, first, last); assert.ok(p, `${id} ${t}: falta ${last}`); assert.equal(p.pos, pos, `${id}: ${last} juega de ${p.pos}`); assert.ok(Math.abs(p.age - age) < 2, `${id}: ${last} tiene ${p.age}`);
    }
    // El que no estaba, no está.
    assert.equal(has('rwc-1987', 'nat-nzl', 'J', 'Lomu'), undefined); assert.equal(has('super-1996', 'club-crusaders', 'D', 'Carter'), undefined);
});
test('vintage: ningún equipo tiene a alguien repetido y todos llenan la planilla', () => {
    for (const v of VINTAGE) { const l = open(v.id); for (const id of v.teams) { const all = leagueSquad(l, id, []).players; assert.ok(all.length >= daySize(l), `${v.id} ${id}: ${all.length}`); assert.equal(new Set(all.map((p) => p.id)).size, all.length, `${v.id} ${id}`); for (const p of all) assert.ok(p.age >= 16 && p.age <= 45 && ovrAt(p, p.pos) >= 12, `${v.id} ${id} ${p.last}`); } }
});
test('vintage: el que cambia un jugador lo ve en la cancha, y queda guardado', () => {
    for (const [id, t] of [['super-2018', 'club-jaguares'], ['hw-2002', 'nd-arg'], ['rwc7-2001', 'nat-arg'], ['int-2015', VINTAGE.find((v) => v.id === 'int-2015')!.teams[0]]] as const) {
        const l = open(id), all = leagueSquad(l, t, []).players, day = leagueTeam(l, t, []).players.length, ids = all.map((p) => p.id), last = ids.length - 1; [ids[0], ids[last]] = [ids[last], ids[0]];
        const m = JSON.parse(JSON.stringify(setLeagueSquad(l, t, ids))) as League; assert.equal(leagueTeam(m, t, []).players[0].id, all[last].id, id); assert.equal(leagueTeam(m, t, []).players.length, day);
        assert.deepEqual(new Set(leagueSquad(m, t, []).players.map((p) => p.id)), new Set(ids)); assert.deepEqual(leagueTeam(l, t, []).players.map((p) => p.id), all.slice(0, day).map((p) => p.id), 'el torneo de antes no se toca');
        assert.deepEqual(leagueSquad(setLeagueSquad(m, t, null), t, []).players.map((p) => p.id), all.map((p) => p.id)); assert.ok(nextGame(whole(m)) === null || whole(m).champion);
    }
    // Poner a los peores se nota en los partidos simulados.
    const l = open('super-2018'), t = 'club-jaguares', bad = [...leagueSquad(l, t, []).players].sort((a, b) => ovrAt(a, a.pos) - ovrAt(b, b.pos)).map((p) => p.id); assert.ok(lvl(setLeagueSquad(l, t, bad), t, []) < lvl(l, t, []));
});
