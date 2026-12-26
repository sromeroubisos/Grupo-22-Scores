/* El año completo: avisos, campeones, temporadas anteriores, cuadro del playoff, orden de clasificación y ritmo de los otros torneos. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, type Sport } from '../data/model.ts';
import { advance, ahead, cheer, clubOf, closedYear, extraName, finalOrder, hasPlayoffs, heard, leagueName, ME, newCareer, nextMatch, nextSeason, others, reopenTurn, seeTurn, simulateMine, standings, titleBracket, titleCut, turnOf, type Career, sraLeft } from '../season/club.ts';
import { bracketOf, emptyBracket } from '../season/bracket.ts';
import { KEEP_YEARS, soundCups, soundYear } from '../season/memory.ts';
import { cupGame, cupWin, nations, newCup, playCup } from '../season/cups.ts';
import { leagueBracket, newLeague, nextGame, playGame } from '../season/custom.ts';
import { winnerOf } from '../season/league.ts';
import { titlePrizes } from '../season/zones.ts';

const real = (league: string, seed = 4, sport: Sport = 'rugby') => { const l = LEAGUES[sport].find((q) => q.id === league)!, id = l.clubs[1]; return newCareer({ sport, gender: l.gender, club: findClub(sport, id)!, from: id, league, seed }); };
const mine = (seed = 5, sport: Sport = 'rugby') => newCareer({ sport, gender: 'm', seed, club: { ...findClub(sport, LEAGUES[sport].find((l) => l.gender === 'm')!.clubs[0])!, id: ME, name: 'Los Teros', group: 'propio' } });
const step = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const finish = (c: Career, see?: (c: Career) => void): Career => { for (let i = 0; i < 300 && !c.closed; i++) { c = step(c); if (!c.closed) see?.(c); } assert.ok(c.closed); return c; };
const json = <T,>(q: T): T => JSON.parse(JSON.stringify(q));
const old = (c: Career): Career => { const o = json(c); for (const k of ['done', 'tell', 'seen', 'mundo'] as const) delete o[k]; for (const h of [...o.history, ...(o.closed ? [o.closed] : [])]) { delete h.rec; delete h.place; } return o; };

for (const [name, open] of [['top14', () => real('top14')], ['Córdoba', () => real('ar-centro-top10')], ['Mi Club', () => mine()], ['hockey', () => real(LEAGUES.hockey[0].id, 4, 'hockey')]] as const) test(`el cambio de temporada se avisa y queda anotado: ${name}`, () => {
    let c = finish(open());
    assert.equal(turnOf(json(c)), 'fin', 'recargar no lo saltea'); assert.equal(turnOf(seeTurn(c)), null); assert.equal(turnOf(reopenTurn(seeTurn(c))), 'fin');
    const y = closedYear(c)!, order = finalOrder(c), next = ahead(c)!; assert.ok(y.liga.w[1]); 
    // En una categoría regional el campeón sale del playoff por el ascenso y no de tu grupo.
    if (c.closed!.asc === undefined) { assert.equal(y.liga.w[0], order[0]); assert.equal(!!y.liga.won, order[0] === ME); } else assert.equal(!!y.liga.won, c.closed!.asc === 'Campeón');
    assert.ok(y.otros.length); assert.ok(soundYear(json(y)) && soundCups(y.copas));
    while (c.party.length) c = cheer(c);
    c = nextSeason(c); assert.equal(leagueName(c), next.div); assert.equal(c.champs ? extraName(c) : undefined, next.cup);
    assert.equal(turnOf(json(c)), 'inicio'); assert.equal(turnOf(seeTurn(c)), null); const rec = c.history[0].rec!, extra = rec.otros.slice(0, rec.otros.length - y.otros.length); assert.deepEqual({ ...rec, otros: rec.otros.slice(extra.length) }, y);
    // La Libertadores y la Sudamericana que el club no jugó se definen al abrir el año que sigue: no se repiten con las que sí jugó.
    assert.ok(extra.every(([t, w]) => /^(Libertadores|Sudamericana)$/.test(t) && w && !y.copas.some((q) => q.t === t))); assert.equal(c.tell, undefined);
});
test('una partida de antes sigue abriendo, sin inventar campeones de años que no anotó', () => {
    let c = old(nextSeason(finish(mine()))); assert.equal(c.history[0].rec, undefined); assert.equal(turnOf(c), 'inicio');
    assert.ok(others(c).some((t) => t.group === 'mundo')); c = finish(c); assert.ok(closedYear(old(c))!.liga.w[1]); assert.ok(nextSeason(old(c)).open);
});
test('otro campeón deja un aviso que se cierra; el propio va con su pantalla', () => {
    let n = 0; finish(mine(), (c) => { if (!c.tell?.length) return; n++; assert.ok(c.tell.every((q) => q.w[0] !== ME)); assert.equal(heard(c).tell, undefined); }); assert.ok(n > 0);
});
test('el detalle se guarda hasta KEEP_YEARS temporadas', () => {
    const c = finish(mine()), row = { ...c.closed!, rec: closedYear(c)! }, n = nextSeason({ ...c, history: Array.from({ length: KEEP_YEARS + 5 }, (_, i) => ({ ...row, n: i + 1 })) });
    assert.equal(n.history.length, KEEP_YEARS + 6); assert.ok(n.history.filter((q) => q.rec).length <= KEEP_YEARS); assert.ok(n.history.at(-1)!.rec);
});
test('el cuadro: con la tabla de hoy antes, y lo que se jugó después', () => {
    let c = real('ar-centro-top10'); assert.equal(titleBracket(c)!.stages[0].games[0].h, null); const m = mine(), zonal = titleBracket(m)!; assert.equal(titleBracket({ ...m, div: m.reg! - 1 }), null);
    assert.deepEqual(zonal.stages.map((q) => q.games.length), [8, 4, 2, 1]); assert.deepEqual(zonal.stages[0].games[0].from, ['1.º clasificado', '16.º clasificado']); assert.equal(zonal.stages[1].games[0].from[0], 'Ganador de octavos 1'); assert.equal(zonal.stages[2].games[0].from[0], 'Ganador de cuartos 1');
    c = step(step(c)); const cut = titleCut(c), b = titleBracket(c)!, ids = b.stages[0].games.flatMap((g) => [g.h, g.a]).sort(); assert.equal(b.on, false); assert.deepEqual(ids, standings(c).slice(0, cut).map((r) => r.id).sort());
    let seen = 0; c = finish(c, (q) => { const t = titleBracket(q)!; if (!t.on) return; seen++; const next = t.stages.flatMap((s) => s.games).filter((g) => !g.r && g.h && g.a).map((g) => [g.h, g.a].sort().join()); for (const p of q.cup.pairs) assert.ok(next.includes([...p].sort().join())); });
    const end = titleBracket(c)!; assert.ok(seen > 0); assert.equal(winnerOf(end.stages.at(-1)!.games[0].r!), finalOrder(c)[0]); assert.ok(end.stages.every((q) => q.games.every((g) => g.r)));
    assert.deepEqual(bracketOf(['1', '2', '3', '4', '5', '6']).map((q) => q.games.length), [2, 2, 1]); assert.equal(emptyBracket(4)[0].games[0].from[0], '1.º de la tabla');
});
test('clasifica primero el campeón, después el finalista y el resto por la tabla', () => {
    let other = 0;
    for (let seed = 1; seed < 9; seed++) { const c = finish(real('ar-centro-top10', seed)), rows = standings(c).map((r) => r.id), f = c.cup.ko!.at(-1)![0], w = winnerOf(f), o = finalOrder(c); assert.ok(hasPlayoffs(c)); assert.equal(o[0], w); assert.equal(o[1], f.h === w ? f.a : f.h); assert.deepEqual(o.slice(2), rows.filter((id) => id !== o[0] && id !== o[1])); assert.equal(new Set(o).size, rows.length); if (w !== rows[0]) other++; }
    assert.ok(other > 0, 'alguna vez el puntero no fue campeón');
    assert.deepEqual(titlePrizes(4, (p) => (p === 1 ? 'Libertadores' : p < 4 ? 'Sudamericana' : null)), ['Campeón: Libertadores', 'Finalista y 3.º: Sudamericana']); assert.deepEqual(titlePrizes(4, () => 'X'), ['X']);
});
for (const [name, open] of [['top14', () => real('top14')], ['Córdoba', () => real('ar-centro-top10')], ['Mi Club', () => mine()], ['hockey', () => real(LEAGUES.hockey[0].id, 4, 'hockey')]] as const) test(`los otros torneos van a la par: ${name}`, () => {
    let last = 0; const c = finish(open(), (q) => { const l = others(q); const over = name === 'Córdoba' && !sraLeft(q), zonal = q.reg !== undefined && q.div >= q.reg && !q.cal.slice(q.day).some((d) => d.k === 'liga');
        // Los otros grupos de tu categoría terminan con el tuyo: después se juega el playoff por el ascenso.
        assert.deepEqual(l.filter((t) => t.champion && !(zonal && t.id.startsWith(`division-${q.div}-`))).map((t) => t.id), over ? ['sra'] : [], `fecha ${q.day}`); const now = l.reduce((v, t) => v + t.results.length + t.ko.flat().length, 0); assert.ok(now >= last); last = now; });
    assert.ok(others(c).every((t) => t.champion));
});
test('Mi Club mira ligas continentales, con ascensos, y no las nacionales', () => {
    let c = mine(); const far = others(c).filter((t) => t.group === 'mundo'), here = new Set([...c.divs.flat(), ...c.cont]);
    assert.ok(far.length > 5 && far.every((t) => t.region && t.region !== 'ar' && /^Liga de /.test(t.name))); assert.ok(!others(c).some((t) => t.group === 'pais'));
    const ids = far.flatMap((t) => t.ids); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every((id) => !here.has(id) && clubOf(c, id).name));
    c = finish(c); const end = others(c), top = end.find((t) => t.id === 'mundo-eu-0') ?? end.find((t) => t.group === 'mundo' && t.tier === 0 && t.down)!, second = end.find((t) => t.id === top.id.replace(/0$/, '1'))!; assert.ok(closedYear(c)!.otros.some(([t]) => t === top.name));
    const n = nextSeason(c), busy = new Set([...n.divs.flat(), ...n.cont]), now = others(json(n)).find((t) => t.id === top.id)!; for (const r of second.rows.slice(0, 2)) if (!busy.has(r.id)) assert.ok(now.ids.includes(r.id)); for (const r of top.rows.slice(-2)) assert.ok(!now.ids.includes(r.id));
});
test('la selección y la liga propia también festejan, una sola vez', () => {
    const me = nations('rugby', 'm')[0]; let won = 0; // La mejor del mundo: gana seguido, y acá se prueba el festejo.
    for (let seed = 1; seed < 40 && !won; seed++) { let c = newCup({ mode: 'torneo', sport: 'rugby', gender: 'm', me, comp: 'r-mundial', difficulty: 'normal', seconds: 240, seed }); while (cupGame(c)) { assert.equal(cupWin(c), null); c = playCup(c); } const w = cupWin(c); assert.equal(!!w, c.champion === c.me); if (w) { won++; assert.ok(w.rival && w.score); assert.equal(cupWin({ ...c, cheered: w.key }), null); } }
    assert.ok(won);
    let l = newLeague({ id: 'x', name: 'Liga', sport: 'rugby', gender: 'm', teams: LEAGUES.rugby[0].clubs.slice(0, 6), humans: [], legs: 1, playoff: 4, difficulty: 'normal', seconds: 240 }, 3); while (nextGame(l)) { l = playGame(l, []); for (const [i, k] of l.ko.entries()) assert.deepEqual(leagueBracket(l)[i].games.map((g) => [g.h, g.a]), k.pairs); } assert.equal(winnerOf(leagueBracket(l).at(-1)!.games[0].r!), l.champion);
});
