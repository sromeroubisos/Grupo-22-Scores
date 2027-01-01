/* El ranking de ligas: cómo arranca, cómo cambia, y lo que mueve en la carrera. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, ovr } from '../data/model.ts';
import { advance, buy, esLibre, salePrice, ligaMia, ME, newCareer, nextMatch, nextSeason, price, purse, rankingDe, simulateMine, tratoDe, vieneDe, wages, type Career } from '../season/club.ts';
import { eyeBlock, eyeId, fichar, follow, tantear, unfollow } from '../season/ojeo.ts';
import { conocido, estimado, FAMOSO, valeDe } from '../season/velo.ts';
import { rankingClubes, rankingJugadores, recomendados } from '../season/ranking.ts';
import { enRanking, MEJORA, otroAnio, ranking, soundRk, type Rk } from '../season/ligas.ts';

const nueva = (id: string, pago?: 'am' | 'pro', seed = 4) => { const l = LEAGUES.rugby.find((q) => q.id === id)!, club = l.clubs[1]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', club)!, from: club, league: l.id, seed, ...(pago ? { pago } : {}) }); };
const dia = (c: Career) => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const anio = (c: Career) => { while (!c.closed) c = dia(c); return nextSeason(c); };
const pos = (l: { id: string; pos: number }[], id: string) => l.find((q) => q.id === id)!.pos;

test('arranca con el Top 14 de Francia primero y las grandes en su orden', () => {
    const l = ranking('rugby', 'm', undefined, 23).map((q) => q.id);
    assert.deepEqual(l.slice(0, 11), ['top14', 'prem', 'prod2', 'urc', 'super-rugby', 'jpn-d1', 'nz-npc', 'en-challenger-union', 'currie-premier', 'sra', 'us-mlr']);
    assert.equal(new Set(l).size, l.length);
});
test('una liga mejor paga mejor, y la amateur no paga', () => {
    const l = ranking('rugby', 'm', undefined, 23), de = (id: string) => l.find((q) => q.id === id)!.sueldo;
    assert.ok(de('top14') > de('sra') && de('sra') > de('us-mlr') && de('us-mlr') > 0); assert.equal(de('ar-urba-top14'), 0);
});
test('en treinta años cambia de a poco: las amateurs mejoran, las grandes siguen arriba y nadie pasa a una peor', () => {
    let k: Rk | undefined; const antes = ranking('rugby', 'm', undefined, 23);
    for (let i = 0; i < 30; i++) { const was = k; k = otroAnio('rugby', 'm', k, `t${i}`, null, [], 23); for (const id of Object.keys(k.d)) assert.ok(Math.abs(k.d[id] - (was?.d[id] ?? 0)) < 3.5 && k.d[id] <= MEJORA); const r = ranking('rugby', 'm', was, 23); for (const s of k.l) assert.ok(pos(r, s.a) < pos(r, s.de)); assert.ok(soundRk(JSON.parse(JSON.stringify(k)))); }
    const fin = ranking('rugby', 'm', k, 23), am = antes.filter((q) => !q.pro), suben = am.filter((q) => fin.find((x) => x.id === q.id)!.pts > q.pts).length;
    assert.ok(suben > am.length * 0.9, `${suben} de ${am.length}`); assert.ok(fin.slice(0, 6).every((q) => pos(antes, q.id) <= 6)); assert.ok(pos(fin, 'top14') <= 3);
});
test('la misma semilla da el mismo mundo', () => assert.deepEqual(otroAnio('rugby', 'f', undefined, 'z', null, [], 23), otroAnio('rugby', 'f', undefined, 'z', null, [], 23)));
test('en una liga profesional: el mercado trae gente de otras ligas y prospectos con más techo', () => {
    let c = nueva('top14'); for (let i = 0; i < 4; i++) c = dia(c);
    assert.equal(ligaMia(c)!.id, 'top14'); assert.ok(c.market.every((p) => esLibre(c, p.id) || vieneDe(c, p.id)));
    const jovenes = c.market.filter((p) => p.age <= 21 && p.pot >= ovr(p) + 5 && vieneDe(c, p.id)?.id !== 'top14'); assert.ok(jovenes.length >= 1);
    assert.ok(c.market.some((p) => tratoDe(c, p).pide !== price(p)));
    assert.ok(purse(nueva('top14')) > purse(nueva('sra'))); assert.ok(wages(c) <= purse(c));
});
test('en un club amateur, con los años alguno pasa al profesionalismo y el club cobra por haberlo formado', () => {
    let c = nueva('ar-urba-top14'), fueron = 0;
    for (let i = 0; i < 6; i++) { c = anio(c); if (c.cierre?.pro?.length) { fueron++; assert.ok(c.news.some((t) => t.includes('por haberlo formado'))); assert.equal(c.cierre.pro.length, 1); } assert.ok(c.rk && soundRk(c.rk)); assert.ok(c.squad.length >= 23); }
    assert.ok(fueron >= 1); assert.equal(rankingDe(c).length, enRanking('rugby', 'm').length);
});
test('un club de una liga profesional puesto como amateur también ve salir a los suyos', () => {
    let fueron = 0; for (const seed of [4, 9]) { let c = nueva('es-dh', 'am', seed); for (let i = 0; i < 4; i++) { c = anio(c); fueron += c.cierre?.pro?.length ?? 0; } }
    assert.ok(fueron >= 1);
});
test('una partida de antes, sin ranking, sigue y lo arma al cerrar el año', () => {
    let c = nueva('ar-urba-primera-a'); delete c.rk; delete c.vienen; const was = purse(c); assert.ok(rankingDe(c).length > 100); c = anio(JSON.parse(JSON.stringify(c)) as Career); assert.ok(c.rk); assert.ok(purse(c) >= was * 0.6);
});
test('el ranking de clubes: los mejores del mundo arriba, el propio adentro una sola vez, y el año siguiente dice quién subió', () => {
    let c = nueva('ar-urba-top14'); const l = rankingClubes(c); assert.ok(l.length > 3000); assert.equal(new Set(l.map((q) => q.id)).size, l.length); assert.ok(!l.some((q) => q.id === c.from));
    assert.ok(l.slice(0, 20).every((q) => ['top14', 'prem', 'urc', 'super-rugby', 'jpn-d1', 'prod2'].includes(q.liga)), l.slice(0, 20).map((q) => q.liga).join()); assert.ok(l.find((q) => q.id === ME)!.pos > 200);
    c = anio(c); assert.ok(c.rkc && c.rkc[ME] > 0); const n = rankingClubes(c); assert.ok(n.some((q) => q.sube !== 0) && n.some((q) => q.titulos > 0)); assert.ok(JSON.stringify(c.rkc).length < 12000);
});
test('el ranking de jugadores: pesa la valoración, pero también la liga y el club, y nadie sale dos veces', () => {
    const c = nueva('sra'), l = rankingJugadores(c); assert.ok(l[0].v >= 90 && l.length > 1000); for (let i = 1; i < l.length; i++) assert.ok(l[i].pts <= l[i - 1].pts);
    assert.equal(l.filter((q) => q.club === ME).length, c.squad.length); const k = l.map(({ p }) => `${p.first}|${p.last}|${p.pos}|${p.age}`); assert.equal(new Set(k).size, k.length);
});
test('los recomendados mejoran el plantel o tienen futuro, querrían venir y se pueden ojear', () => {
    for (const id of ['top14', 'sra', 'us-mlr']) {
        const c = nueva(id), l = recomendados(c); assert.ok(l.length >= 4, `${id}: ${l.length}`); const conClub = l.flatMap((q) => (q.club ? [{ ...q, club: q.club }] : [])); assert.equal(new Set(conClub.map((q) => q.club)).size, conClub.length);
        for (const q of conClub) { assert.ok(q.mejora >= 1 || q.joven); assert.ok(!eyeBlock(c, q.club)); const n = follow(c, q.club, q.p); assert.equal(n.eyes!.length, 1); assert.ok(!recomendados(n).some((x) => x.p.id === q.p.id && x.club === q.club)); }
    }
    assert.equal(recomendados(nueva('es-dh', 'am')).length, 0);
});
test('al que tiene club se lo negocia con su club: no se puede fichar hasta que contesten', () => {
    const c = nueva('sra'), q = recomendados(c).find((x) => x.club && x.alcanza)!, id = eyeId(q.club!, q.p); assert.equal(fichar(c, id), c);
    let n = tantear(follow(c, q.club!, q.p), id); assert.equal(fichar(n, id), n); for (let i = 0; i < 3 && n.eyes?.[0]?.w; i++) n = dia(n); assert.ok(n.eyes![0].ask || n.eyes![0].no);
});
test('el agente libre firma directo por una prima, y venderlo no da ganancia', () => {
    const c = nueva('sra'), l = c.market.filter((p) => esLibre(c, p.id)); assert.equal(l.length, 2);
    for (const p of l) { const pide = tratoDe(c, p).pide; assert.ok(pide < price(p) * 0.5 && pide >= salePrice(p), `${pide} ${salePrice(p)}`); assert.equal(vieneDe(c, p.id), null); if (pide <= c.credits) { const n = buy(c, p.id); assert.ok(n.squad.some((q) => q.id === p.id)); } }
});
test('el ojeo descubre: de los famosos se sabe todo, del resto hay una estimación hasta que llega el informe', () => {
    const c = nueva('sra'), todos = rankingJugadores(c).filter((q) => q.club !== ME), fama = todos.find((q) => q.v >= FAMOSO)!, otro = todos.find((q) => q.v < 80 && !conocido(c, q.club, q.p))!; assert.ok(conocido(c, fama.club, fama.p));
    const [lo, hi] = estimado(c, otro.club, otro.p); assert.ok(lo <= ovr(otro.p) && hi >= ovr(otro.p) && hi - lo === 8); assert.match(valeDe(c, otro.club, otro.p, Math.round), /^\d+-\d+$/);
    let n = follow(c, otro.club, otro.p); assert.equal(n.eyes![0].d, 2); for (let i = 0; i < 2; i++) n = dia(n); assert.ok(conocido(n, otro.club, otro.p)); assert.ok(n.news.some((t) => t.startsWith('Llegó el informe de ')));
    n = unfollow(n, n.eyes![0].id); assert.ok(conocido(n, otro.club, otro.p)); assert.ok(conocido({ ...n, staff: { ...n.staff, ojeador: 3 } }, otro.club, otro.p));
});
test('en un club amateur no se ojea, así que no se esconde nada', () => { const c = nueva('ar-urba-top14', 'am'), q = rankingJugadores(c).find((x) => x.club !== ME && x.v < 60)!; assert.ok(conocido(c, q.club, q.p)); });
