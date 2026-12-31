/* Cada liga con su formato de verdad: cuántas fechas, quiénes entran a los playoffs y quién sube, baja o juega por el lugar. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORMATOS } from '../data/formatos.ts';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, type Gender } from '../data/model.ts';
import { cuts } from '../data/past.ts';
import { sound } from '../season/backup.ts';
import { advance, finalOrder, lados, ME, moves, newCareer, nextMatch, nextSeason, rounds, siguenEn, simulateMine, standings, titleBracket, titleCut, type Career } from '../season/club.ts';
import { fechas } from '../season/formato.ts';
import { winnerOf } from '../season/league.ts';
import { leagueZone } from '../season/zones.ts';

const TODAS = [...LEAGUES.rugby, ...LEAGUES.hockey], liga = (id: string) => TODAS.find((l) => l.id === id)!;
const start = (id: string, seed = 5, i = 0) => { const l = liga(id), sport = LEAGUES.rugby.includes(l) ? 'rugby' as const : 'hockey' as const, club = findClub(sport, l.clubs[i])!; return newCareer({ sport, gender: l.gender as Gender, club, from: club.id, league: id, short: false, seed }); };
/** Juega el año. `gana` dice si gana en cada clase de fecha; sin eso, lo que salga. */
function anio(c: Career, gana: Partial<Record<Career['cal'][number]['k'], boolean>> = {}): Career {
    for (let n = 0; !c.closed && n < 200; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const k = c.cal[c.day].k, home = m.h === ME, { played, rng } = simulateMine(c);
        if (gana[k] !== undefined) { const si = home === gana[k]; played.result = { h: m.h, a: m.a, hs: si ? 40 : 3, as: si ? 3 : 40, ht: si ? 5 : 0, at: si ? 0 : 5, ...(m.knockout ? { w: si ? 0 as const : 1 as const } : {}) }; }
        c = advance({ ...c, rng }, played);
    }
    assert.ok(c.closed); return c;
}
const en = (c: Career, id: string) => c.divs[c.real!.tiers.findIndex((t) => t.id === id)], donde = (c: Career) => c.real!.tiers[c.div].id;

test('la tabla de formatos nombra ligas que están, con cortes que entran', () => {
    for (const [id, q] of Object.entries(FORMATOS)) {
        const l = liga(id); assert.ok(l, id); const n = l.clubs.length;
        if (q.cut) assert.ok(cuts(n).includes(q.cut), `${id}: ${q.cut} de ${n}`);
        if (q.ac || q.swap !== undefined || q.sube) assert.ok(l.up, id);
        if (q.ac) assert.equal(TODAS.filter((x) => x.up === l.up).length, 1, `${id} no es la única que asciende ahí`);
        if (q.top) assert.ok(q.top < n && q.top >= (q.cut ?? 1), id);
        if (q.conf) assert.deepEqual(q.conf.of.flat().sort(), l.clubs.slice().sort(), id);
        if (q.cruce) assert.ok(liga(q.cruce.with), id);
    }
});
test('los partidos de más y de menos: todos juegan lo mismo y nadie repite de más', () => {
    for (const [n, laps, mas, juegan] of [[16, 1, 3, 18], [12, 1, 7, 18], [11, 1, 4, 14], [5, 2, 2, 10], [7, 1, 2, 8], [14, 1, -3, 10], [12, 1, -3, 8], [6, 2, 5, 15]]) {
        const ids = Array.from({ length: n }, (_, i) => `c${i}`), l = fechas('rugby', ids, laps, { mas }), pj = new Map(ids.map((id) => [id, 0])), entre = new Map<string, number>();
        for (const d of l) { assert.equal(new Set(d.flat()).size, d.length * 2); for (const p of d) { for (const id of p) pj.set(id, pj.get(id)! + 1); const k = p.slice().sort().join(); entre.set(k, (entre.get(k) ?? 0) + 1); } }
        assert.deepEqual([...new Set(pj.values())], [juegan], `${n} clubes`); assert.ok(Math.max(...entre.values()) <= laps + 1);
    }
});
test('el Top 14: 26 fechas, playoffs de seis, baja el último y el penúltimo juega contra el de abajo, de visitante', () => {
    const c = start('top14'); assert.equal(rounds(c).length, 26); assert.equal(titleCut(c), 6); assert.deepEqual(lados(c), { sube: 0, baja: 1 }); assert.equal(moves(c).down, 2);
    const z = (i: number) => leagueZone({ sport: 'rugby', league: 'top14', n: 14, cut: 6, up: 0, down: 2, po: { sube: 0, baja: 1 } }, i)?.label; assert.equal(z(13), 'Descenso'); assert.equal(z(12), 'Play-out por la permanencia'); assert.match(z(5)!, /Playoffs/);
    const ultimo = anio(c, { liga: false }); assert.equal(ultimo.closed!.move, 1); assert.equal(ultimo.asc!.out, 'No jugó'); assert.equal(donde(nextSeason(ultimo)), 'prod2');
    // Penúltimo: se busca una semilla en la que termine 13.º.
    let vistos = 0; for (let seed = 1; seed <= 40 && vistos < 2; seed++) { const e = anio(start('top14', seed, 13), { ascenso: seed % 2 === 0 }); if (e.closed!.pos !== 13) continue; vistos++; const p = e.asc!.ko[0].find((r) => [r.h, r.a].includes(ME))!; assert.equal(p.a, ME); assert.equal(e.closed!.move, seed % 2 ? 1 : 0); assert.equal(donde(nextSeason(e)), seed % 2 ? 'prod2' : 'top14'); }
    assert.ok(vistos > 0);
});
test('la URBA de Primera A para abajo: el primero es campeón y sube, y del segundo al quinto juegan por el otro lugar', () => {
    const c = start('ar-urba-primera-b'), up = anio(c, { liga: true }); assert.equal(up.closed!.pos, 1); assert.equal(up.closed!.move, -1); assert.equal(up.closed!.cup, 'No jugó'); assert.equal(up.closed!.rec!.liga.won, 1);
    const ko = up.cup.ko!, tabla = standings(up).map((r) => r.id); assert.equal(ko.length, 2); assert.deepEqual(ko[0].flatMap((r) => [r.h, r.a]).sort(), tabla.slice(1, 5).sort());
    const otro = winnerOf(ko[1][0]), e = nextSeason(up); assert.ok(en(e, 'ar-urba-primera-a').includes(ME) && en(e, 'ar-urba-primera-a').includes(otro)); assert.equal(finalOrder(up)[0], ME);
    // El que gana los playoffs sube pero no es el campeón.
    let n = 0; for (let seed = 1; seed <= 30 && !n; seed++) { const q = anio(start('ar-urba-primera-b', seed, 1), { copa: true }); if (q.closed!.pos < 2 || q.closed!.pos > 5) continue; n++; assert.equal(q.closed!.cup, 'Ascenso'); assert.equal(q.closed!.move, -1); assert.ok(!q.party.some((t) => t.kind === 'liga')); assert.equal(donde(nextSeason(q)), 'ar-urba-primera-a'); assert.equal(q.closed!.rec!.liga.won, undefined); }
    assert.ok(n); assert.equal(titleBracket(c)!.stages[0].games.length, 2);
});
test('donde siguen los primeros con los puntos que traen, el que no entra deja de jugar', () => {
    const c = start('ar-nea-a'); assert.equal(siguenEn(c), 8); assert.equal(rounds(c).length, 16);
    const e = anio(c, { liga: false }), t = standings(e); assert.equal(t.at(-1)!.id, ME); assert.equal(t.at(-1)!.pj, 9); assert.deepEqual(t.slice(0, 8).map((r) => r.pj), Array(8).fill(16));
});
test('dos partidos de acceso a la vez: Japón, los dos últimos contra los dos mejores de abajo', () => {
    const c = start('jpn-d2'); assert.deepEqual(lados(c), { sube: 2, baja: 2 }); const e = anio(c, { liga: true, ascenso: true }); assert.equal(e.asc!.ko[0].length, 4); assert.equal(e.closed!.move, -1); const n = nextSeason(e); assert.equal(donde(n), 'jpn-d1'); assert.equal(en(n, 'jpn-d1').length, 12); assert.equal(en(n, 'jpn-d2').length, 8); assert.ok(sound(JSON.parse(JSON.stringify(n))));
    const p = anio(start('jpn-d2'), { liga: true, ascenso: false }); assert.equal(p.closed!.move, 0); assert.equal(donde(nextSeason(p)), 'jpn-d2');
});
test('una carrera de antes toma el formato de verdad al año siguiente, y lo que eligió el usuario queda', () => {
    const vieja = start('top14'), r = vieja.real!; delete r.al; delete r.fmt; for (const t of r.tiers) { delete t.ac; delete t.abajo; }
    assert.equal(titleCut(vieja), 4); const e = nextSeason(anio(vieja, { liga: true })); assert.equal(titleCut(e), 6); assert.deepEqual(lados(e), { sube: 0, baja: 1 }); assert.ok(sound(JSON.parse(JSON.stringify(e))));
    const otra = start('top14'), q = otra.real!; delete q.al; q.fmt = { top14: { cut: 8 } }; assert.equal(titleCut(nextSeason(anio(otra, { liga: true }))), 8);
});
