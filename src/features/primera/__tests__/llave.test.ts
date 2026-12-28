import test from 'node:test';
import assert from 'node:assert/strict';
import { findClub, type Sport } from '../data/model.ts';
import { LEAGUES } from '../data/leagues.ts';
import { sound } from '../season/backup.ts';
import { marcha } from '../season/bracket.ts';
import { advance, canChoose, clubOf, decide, extraBracket, extraName, levelOf, ME, newCareer, nextMatch, nextSeason, rivalLevel, simulateMine, type Career } from '../season/club.ts';
import { sumarBlock, sumarse } from '../season/acercan.ts';
import { ovr } from '../data/model.ts';
import { winnerOf } from '../season/league.ts';

const start = (sport: Sport, league: string, path?: 'europa', at = 1): Career => { const l = LEAGUES[sport].find((q) => q.id === league)!, id = l.clubs[at]; return newCareer({ sport, gender: l.gender ?? 'm', club: findClub(sport, id)!, from: id, league, seed: 3, ...(path ? { path } : {}) }); };
/** Un año entero: gana todo, menos los partidos de copa desde el número `hasta`. */
function year(c: Career, hasta: number, ver?: (c: Career) => void): Career {
    let k = 0;
    for (let i = 0; i < 250 && !c.closed; i++) {
        ver?.(c); if (c.ask) c = decide(c, canChoose(c, 1) ? 1 : 0);
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const q = simulateMine(c), win = m.kind !== 'campeones' || k++ < hasta, h = (m.h === ME) === win;
        q.played.result = { ...q.played.result, hs: h ? 40 : 3, as: h ? 3 : 40, ...(m.knockout ? { w: h ? 0 as const : 1 as const } : {}) }; c = advance({ ...c, rng: q.rng }, q.played);
    }
    assert.ok(c.closed); return c;
}
const CASOS: [Sport, string, 'europa'?][] = [['rugby', 'ar-centro-top10'], ['rugby', 'uy-primera'], ['rugby', 'top14'], ['rugby', 'nl-ereklasse', 'europa'], ['hockey', 'met-d']];

for (const [sport, league, path] of CASOS) test(`${league}: el cuadro de la copa cierra con el rival de cada ronda y con el campeón`, () => {
    const base = year(start(sport, league, path), 99);
    for (const hasta of [0, 2, 99]) {
        const c = nextSeason(base); assert.ok(c.champs); assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
        const end = year(c, hasta, (q) => {
            const m = nextMatch(q); if (m?.kind !== 'campeones' || !m.knockout || m.label.includes('Fase previa')) return;
            const st = extraBracket(q); st.forEach((s, i) => assert.equal(s.games.length, 2 ** (st.length - 1 - i)));
            // El partido que viene es el primero sin resultado, y las rondas de más adelante no se cuentan.
            const at = st.findIndex((s) => !s.games[0].r); assert.deepEqual([st[at].games[0].h, st[at].games[0].a], [ME, m.rival]); assert.ok(st.slice(at + 1).every((s) => s.games.every((g) => !g.h && !g.a && !g.r)));
            const all = st[0].games.flatMap((g) => [g.h, g.a]).filter(Boolean); assert.equal(new Set(all).size, all.length);
        });
        const st = extraBracket(end), f = st.at(-1)!.games[0].r; assert.ok(f, `${league} ${hasta}`); if (end.champs!.previa && hasta === 0) continue;
        assert.equal(clubOf(end, winnerOf(f)).name, end.done!.find((q) => q.t === extraName(end))!.w[1]);
        for (let i = 1; i < st.length; i++) assert.deepEqual(st[i].games.flatMap((g) => [g.h, g.a]), st[i - 1].games.map((g) => (g.r ? winnerOf(g.r) : g.h ?? g.a)));
        assert.ok(sound(JSON.parse(JSON.stringify(end))));
    }
});
test('los rivales de la copa juegan con su nivel, no con el del club', () => {
    // El mismo sorteo, con un plantel mucho más flojo: a los rivales no les cambia nada.
    const c = nextSeason(year(start('rugby', 'ar-centro-top10'), 99)), flojo = JSON.parse(JSON.stringify(c)) as Career; for (const p of flojo.squad) for (const k of Object.keys(p.sk) as (keyof typeof p.sk)[]) p.sk[k] = Math.max(12, p.sk[k] - 30);
    assert.ok(levelOf(flojo, ME) < levelOf(c, ME) - 15); for (const id of c.champs!.rivals) assert.equal(levelOf(flojo, id), levelOf(c, id));
    // Una partida de antes, con el ajuste viejo anotado, juega contra los de verdad.
    const viejo = JSON.parse(JSON.stringify(c)) as Career; (viejo.champs as unknown as { lv: Record<string, number> }).lv = Object.fromEntries(c.champs!.rivals.map((id) => [id, -30])); delete viejo.champs!.ramas;
    for (const id of c.champs!.rivals) assert.equal(levelOf(viejo, id), levelOf(c, id)); assert.equal(extraBracket(viejo).length, 3); assert.ok(year(viejo, 1).closed);
});
test('una copa a un partido se ve como cuadro, con lo que falta en blanco', () => {
    const st = marcha([], [['a', 'b'], ['c', 'd']], ['e', 'f']); assert.deepEqual(st.map((s) => s.games.length), [2, 2, 1]); assert.equal(st[2].name, 'Final'); assert.equal(st[1].games[0].h, null);
    const r = { h: 'a', a: 'b', hs: 10, as: 3, ht: 1, at: 0 }; assert.equal(marcha([[r]], [], ['a']).length, 1);
});
test('los que se acercan llegan a la altura del club, no de la liga', () => {
    let c = start('rugby', 'ar-centro-top10', undefined, 8); const antes = levelOf(c, ME); assert.ok(rivalLevel(c) - antes > 12);
    for (const p of c.market) assert.ok(ovr(p) <= antes + 7, `${ovr(p)} para un club de ${antes}`);
    const mejor = c.market.slice().sort((a, b) => ovr(b) - ovr(a)).find((p) => !sumarBlock(c, p.id))!; c = sumarse(c, mejor.id); assert.ok(levelOf(c, ME) - antes < 2);
});
