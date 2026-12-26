/* Las copas de clubes: el cuadro completo en el modo Copas y la escalera de la carrera hasta el Mundial de Clubes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emblemOf } from '../data/emblems.ts';
import { leagueById, LEAGUES, partOf, PARTS, systemOf, tops } from '../data/leagues.ts';
import { CLUBS, findClub } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { advance, extraName, levelOf, ME, newCareer, nextMatch, nextSeason, others, rivalLevel, simulateMine, trophies, type Career } from '../season/club.ts';
import { CLUB_CUPS, clubCup, cupAfter, cupFor, cupRivals } from '../season/clubcups.ts';
import { advanceCup, cupGame, cupRounds, finish, newCup, order, playCup, type Cup } from '../season/cups.ts';

const base = { mode: 'relampago' as const, difficulty: 'normal' as const, seconds: 240 };
const end = (c: Cup) => { for (let n = 0; cupGame(c) && n < 60; n++) { const g = cupGame(c)!; assert.ok(g.h === c.me || g.a === c.me); c = playCup(c); } assert.ok(c.champion); return c; };
const start = (league: string, seed = 5) => { const l = leagueById('rugby', league)!, id = l.clubs[0]; return newCareer({ sport: 'rugby', gender: l.gender, club: { ...findClub('rugby', id)! }, from: id, league, seed }); };
/** Juega la temporada ganando (o perdiendo) lo que diga `win` para cada partido. */
function season(c: Career, win: (kind: string, name: string) => boolean): Career {
    for (let n = 0; !c.closed && n < 200; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const { played, rng } = simulateMine(c), mine = (m.h === ME) === win(m.kind, extraName(c));
        played.result = { h: m.h, a: m.a, hs: mine ? 40 : 3, as: mine ? 3 : 40, ht: mine ? 5 : 0, at: mine ? 0 : 5, ...(m.knockout ? { w: mine ? 0 as const : 1 as const } : {}) };
        c = advance({ ...c, rng }, played);
    }
    assert.ok(c.closed); return c;
}

test('cada copa tiene sus clubes, sin repetir, y se juega entera', () => {
    const size: Record<string, number> = { 'c-libertadores': 32, 'c-sudamericana': 32, 'c-mundo': 32, 'c-euro-cl': 32, 'c-euro-el': 32, 'c-euro-co': 32, 'c-champions': 24, 'c-challenge': 18, 'c-supercopa': 7, 'c-super-rugby': 11, 'c-currie': 8, 'c-sra': 7, 'c-europa': 16, 'c-america': 16, 'c-sudamericano': 8, 'c-nacional': 8, 'c-tdi-a': 16, 'c-tdi-b': 16, 'c-norte-grande': 8, 'c-cordillerano': 7, 'c-rey': 20, 'c-prem-cup': 10, 'c-italia': 12, 'c-gales': 16, 'c-escocia': 16, 'c-portugal': 16, 'cf-mundo': 16, 'cf-europa': 8, 'cf-nacional': 8, 'ch-nacional-f': 16, 'ch-nacional-m': 16 };
    assert.deepEqual(CLUB_CUPS.map((k) => k.id).sort(), Object.keys(size).sort());
    for (const k of CLUB_CUPS) {
        assert.equal(k.teams.length, size[k.id], k.id); assert.equal(new Set(k.teams).size, k.teams.length, k.id);
        for (const id of k.teams) assert.equal(findClub(k.sport, id)?.gender, k.gender, `${k.id} ${id}`);
        for (const me of [k.teams[0], k.teams[k.teams.length - 1]]) {
            const c = newCup({ ...base, comp: k.id, sport: k.sport, gender: k.gender, me: findClub(k.sport, me)!, seed: 9 });
            assert.equal(c.title, k.name); for (const r of cupRounds(c)) assert.equal(new Set(r.flat()).size, r.flat().length);
            const e = end(c); assert.ok(finish(e)); assert.equal(order(e).length, k.teams.length); assert.deepEqual(JSON.parse(JSON.stringify(e)), e);
            const again = advanceCup(e); if (e.cupos) assert.ok(['c-libertadores', 'c-sudamericana'].includes(again.comp)); else assert.equal(again.comp, k.id); assert.equal(again.history.length, 1); assert.ok(cupGame(again));
        }
    }
});
test('el que no está clasificado entra en lugar del más flojo, y también un club propio', () => {
    const k = clubCup('c-mundo')!, lima = findClub('rugby', 'pe-lima')!;
    for (const me of [lima, { ...lima, id: 'propio-x', group: 'propio' as const }]) {
        const c = newCup({ ...base, comp: k.id, sport: 'rugby', gender: 'm', me, seed: 2 }), ids = c.groups.flat();
        assert.equal(ids.length, 32); assert.ok(ids.includes(me.id)); assert.equal(k.teams.filter((id) => !ids.includes(id)).length, 1); end(c);
    }
});
test('cada liga sabe a qué copa lleva y siempre hay rivales', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const l of LEAGUES[sport].filter((q) => !q.up)) for (const [pos, won] of [[1, true], [1, false], [2, false], [3, false], [9, false]] as const) {
        for (let name = cupFor(sport, l.id, pos, won); name; name = cupAfter(sport, l.gender, name)) {
            const { ids, n } = cupRivals(sport, l.gender, l.id, name), use = ids.filter((id) => findClub(sport, id));
            assert.ok(use.length >= n && new Set(use).size === use.length, `${l.id} ${name}`); assert.ok(!use.some((id) => l.clubs.includes(id)), `${l.id} ${name}`);
        }
    }
});
test('de campeón de Perú a la Sudamericana y la Libertadores, con todo en la vitrina', () => {
    let c = nextSeason(season(start('pe-liga', 1), () => true));
    assert.equal(c.champs!.name, 'Sudamericana'); assert.equal(c.champs!.rivals.length, 3);
    // Los rivales quedan a tiro: ni un paseo ni una pared.
    const top = rivalLevel(c); c.champs!.rivals.forEach((id, i) => { const v = levelOf(c, id) - top; assert.ok(v >= -14 && v <= 24, `${id} ${i} ${v}`); });
    c = season(c, () => true); assert.equal(c.closed!.extra, 'Sudamericana'); assert.equal(c.closed!.champs, 'Campeón');
    // El campeón de la Sudamericana va a la Libertadores del año siguiente, y ahí termina: no hay Mundial de Clubes.
    c = nextSeason(c); assert.equal(c.champs!.name, 'Libertadores'); c = season(c, () => true);
    assert.equal(c.closed!.extra, 'Libertadores'); assert.equal(c.closed!.champs, 'Campeón'); assert.equal(c.closed!.cups, undefined);
    const t = trophies(c).map((q) => q.label); assert.equal(t.filter((q) => q === 'Mundial de Clubes').length, 0); assert.ok(t.indexOf('Sudamericana') >= 0 && t.indexOf('Sudamericana') < t.indexOf('Libertadores'));
    const n = nextSeason(c); assert.deepEqual(trophies(n).map((q) => q.label), t);
});
test('el Interior sube los tres escalones y el que pierde la primera no sigue', () => {
    const c = nextSeason(season(start('ar-centro-top10'), () => true)), all = season(c, () => true), cut = season(c, (k, name) => k !== 'campeones' || name === 'Torneo del Interior A');
    assert.deepEqual([...all.closed!.cups!, all.closed!.extra], ['Torneo del Interior A', 'Nacional de Clubes', 'Libertadores']);
    assert.deepEqual(cut.closed!.cups, ['Torneo del Interior A']); assert.equal(cut.closed!.extra, 'Libertadores'); assert.equal(cut.closed!.champs, 'Cuartos de final');
});
test('la partida guardada a mitad de una copa sigue igual, y una de antes también', () => {
    let c = nextSeason(season(start('ar-centro-top10'), () => true)); assert.equal(c.champs!.name, 'Torneo del Interior A');
    while (!c.champs!.before) { const m = nextMatch(c); if (!m) { c = advance(c, null); continue; } const q = simulateMine(c), h = m.h === ME; q.played.result = { ...q.played.result, hs: h ? 40 : 3, as: h ? 3 : 40, ...(m.knockout ? { w: h ? 0 as const : 1 as const } : {}) }; c = advance({ ...c, rng: q.rng }, q.played); }
    const back = unpackCareer(packCareer(c)); assert.ok(back && typeof back === 'object');
    assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
    const old = JSON.parse(JSON.stringify(c)) as Career; delete old.champs!.lv; delete old.champs!.before; delete old.champs!.skip; assert.ok(season(old, () => true).closed);
});
test('ganar la Challenge lleva a la Champions, y el puesto nueve a la Challenge', () => {
    assert.equal(cupFor('rugby', 'top14', 9, false), 'Challenge Cup'); assert.equal(cupFor('rugby', 'top14', 12, false, 'Challenge Cup'), 'Champions Cup'); assert.equal(cupFor('rugby', 'top14', 3, false), 'Champions Cup');
});
test('las ligas de afuera: cada zona en su región, con su emblema, y la gente es del país', () => {
    const seen = new Map<string, string>();
    for (const g of ['m', 'f'] as const) for (const l of tops('rugby', g)) {
        assert.ok(PARTS.includes(partOf(l.zone))); if (/^a[rf]-/.test(l.id)) assert.equal(partOf(l.zone), 'Argentina', l.id); else assert.notEqual(partOf(l.zone), 'Argentina', l.id);
        const e = emblemOf({ sport: 'rugby', name: l.name, zone: l.zone }), key = `${e.shape}${e.mark}${e.colors.join()}`; assert.ok(!seen.has(key) || seen.get(key) === l.zone, `${l.zone} y ${seen.get(key)}`); seen.set(key, l.zone);
        const level = (q: { clubs: string[] }) => q.clubs.reduce((v, id) => v + findClub('rugby', id)!.level, 0) / q.clubs.length;
        for (const d of systemOf('rugby', l.id)) if (d.up && !/^a[rf]-/.test(d.id)) assert.ok(level(d) < level(leagueById('rugby', d.up)!), d.id);
    }
    for (const [id, land] of [['fr-nacional', 'FRA'], ['es-dh', 'ESP'], ['ef-dhb', 'ESP'], ['fen-challenger', 'ENG'], ['ge-liga-gran10', 'GEO'], ['mx-liga', 'MEX'], ['au-liga-escudo', 'AUS'], ['nl-primera', 'NED']]) for (const c of leagueById('rugby', id)!.clubs) assert.equal(countryOf(c, 'club'), land, c);
    assert.ok(CLUBS.rugby.length > 1150);
});
test('mientras jugás, el resto del mundo también, y sin demora', () => {
    const c = start('pe-liga'), t = performance.now(), l = others(c); assert.ok(l.length >= 40 && l.some((q) => q.id === 'top14')); assert.ok(performance.now() - t < 1500);
});
