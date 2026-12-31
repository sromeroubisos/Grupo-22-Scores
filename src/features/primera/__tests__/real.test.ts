import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES, systemOf, tops } from '../data/leagues.ts';
import { findClub, ovr, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, divisionName, hasPlayoffs, leagueOf, ME, migrateCareer, moves, newCareer, rivalLevel, nextMatch, nextSeason, openPack, packBlock, keepCards, rounds, sellPack, shopOf, shownIn, simulateMine, standings, teamFor, trophies, type Career } from '../season/club.ts';
import { bandOf, packRange, type Pack } from '../season/packs.ts';

const SPORTS: Sport[] = ['rugby', 'hockey'];
const start = (sport: Sport, league: string, i = 0, seed = 5, short = false) => { const l = LEAGUES[sport].find((q) => q.id === league)!, club = findClub(sport, l.clubs[i])!; return newCareer({ sport, gender: l.gender, club, from: club.id, league, short, seed }); };
/** Juega la temporada. `win`: gana todo; si no, por nivel. */
function season(c: Career, win?: boolean): Career {
    for (let n = 0; !c.closed && n < 200; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const { played, rng } = simulateMine(c), home = m.h === ME;
        if (win !== undefined) { const mine = home === win; played.result = { h: m.h, a: m.a, hs: mine ? 40 : 3, as: mine ? 3 : 40, ht: mine ? 5 : 0, at: mine ? 0 : 5, ...(m.knockout ? { w: mine ? 0 as const : 1 as const } : {}) }; }
        c = advance({ ...c, rng }, played);
    }
    assert.ok(c.closed); return c;
}

test('las ligas reales están enteras: clubes del catálogo, sin repetir y con a dónde ascender', () => {
    for (const s of SPORTS) {
        const seen = new Set<string>();
        for (const l of LEAGUES[s]) {
            assert.ok(l.clubs.length >= 4, l.id); assert.ok(!l.up || LEAGUES[s].some((q) => q.id === l.up), l.id);
            for (const id of l.clubs) { assert.equal(findClub(s, id)?.gender, l.gender, id); assert.ok(!seen.has(id), id); seen.add(id); }
        }
        for (const g of ['f', 'm'] as const) assert.ok(tops(s, g).length > 0);
    }
    assert.deepEqual(systemOf('rugby', 'ar-urba-desarrollo').map((l) => l.id), ['ar-urba-top14', 'ar-urba-primera-a', 'ar-urba-primera-b', 'ar-urba-primera-c', 'ar-urba-segunda', 'ar-urba-tercera', 'ar-urba-desarrollo', 'ar-urba-formativo', 'ar-urba-formativo-primera']);
});

test('se puede arrancar y cerrar una temporada en cualquier liga real', () => {
    for (const s of SPORTS) for (const l of LEAGUES[s]) {
        const c = start(s, l.id, l.clubs.length - 1), ids = c.divs.flat();
        if (!c.real!.noa) { assert.equal(divisionName(c.div, c), l.name); assert.equal(leagueOf(c).length, l.clubs.length); } // el NOA arranca por los torneos de clasificación assert.equal(c.cont.length, 0); assert.equal(c.ut, null); assert.ok(sound(c), l.id);
        const e = nextSeason(season(c)), now = e.divs.flat();
        assert.deepEqual(now.slice().sort(), ids.slice().sort(), l.id); assert.ok(leagueOf(e).includes(ME)); assert.ok(sound(e), l.id); assert.ok(e.divs.every((d) => d.length >= 3 || (e.real!.noa && !d.length)), l.id);
        // Las de arriba no cambian de tamaño.
        assert.equal(e.divs[0].length, c.divs[0].length, l.id);
    }
});

test('el que gana todo sube escalón por escalón hasta el Top 14, y abajo se desciende', () => {
    let c = start('rugby', 'ar-urba-segunda', 3); const at = [divisionName(c.div, c)];
    for (let i = 0; i < 4; i++) { c = season(c, true); assert.equal(c.closed!.pos, 1); assert.equal(c.closed!.move, -1); c = nextSeason(c); at.push(divisionName(c.div, c)); }
    assert.deepEqual(at, ['Segunda', 'Primera C', 'Primera B', 'Primera A', 'Top 14']); assert.equal(trophies(c).length, 4);
    assert.equal(moves(c).up, 0); assert.equal(moves(c).down, 2); assert.ok(hasPlayoffs(c));
    c = season(c, true); assert.equal(c.closed!.cup, 'Campeón'); assert.equal(trophies(c).filter((t) => t.label === 'Top 14').length, 1); assert.equal(c.closed!.move, 0);
    // Campeón del Top 14: juega el Nacional de Clubes contra uno del interior.
    c = nextSeason(c); assert.equal(c.champs?.name, 'Nacional de Clubes'); assert.equal(c.champs!.rivals.length, 1);
    c = season(c, false); assert.equal(c.closed!.move, 1); assert.equal(c.closed!.cup, 'No jugó'); assert.equal(c.closed!.champs, 'Cuartos de final'); assert.equal(c.closed!.extra, 'Libertadores');
    c = nextSeason(c); assert.equal(divisionName(c.div, c), 'Primera A');
});

test('los que cuelgan de varias ligas: el campeón propio siempre sube y el que baja vuelve a su unión', () => {
    let c = start('rugby', 'ar-patagonia-santacruz', 2); c = nextSeason(season(c, true)); assert.equal(divisionName(c.div, c), 'Regional Patagónico'); assert.equal(leagueOf(c).length, 8);
    c = nextSeason(season(c, false)); assert.equal(divisionName(c.div, c), 'Torneo Santacruceño');
});

test('el Interior clasifica a su torneo y el hockey a la Liga Nacional', () => {
    let c = nextSeason(season(start('rugby', 'ar-centro-top10'), true)); assert.equal(c.champs?.name, 'Torneo del Interior A'); assert.equal(c.champs!.rivals.length, 3);
    c = season(c, true); assert.equal(c.closed!.champs, 'Campeón'); assert.ok(trophies(c).some((t) => t.label === 'Torneo del Interior A'));
    const h = nextSeason(season(start('hockey', 'met-d'), true)); assert.equal(h.champs?.name, 'Liga Nacional de Clubes'); assert.ok(h.champs!.rivals.every((id) => !h.divs.flat().includes(id)));
});

test('la liga corta es a una rueda, con fechas libres en las de número impar', () => {
    assert.equal(rounds(start('rugby', 'ar-urba-top14')).length, 26); assert.equal(rounds(start('rugby', 'ar-urba-top14', 0, 5, true)).length, 13);
    const c = start('rugby', 'ar-urba-tercera'), free = rounds(c).filter((r) => !r.flat().includes(ME)).length; assert.equal(free, 2); assert.equal(standings(season(c))[0].pj, 20);
    assert.equal(rounds(start('hockey', 'mis-d')).length, 12);
});

test('un club de afuera tiene gente de su país y es la misma que en los demás modos', () => {
    const c = start('rugby', 'top14'); assert.equal(c.real!.land, 'FRA'); assert.ok(c.squad.filter((p) => p.from === 'FRA').length >= 16);
    assert.ok(c.market.every((p) => p.from === 'FRA'));
    assert.equal(start('rugby', 'top14', 0, 9).squad[0].last, c.squad[0].last);
});

test('los jugadores se desarrollan: los pibes crecen con los años', () => {
    let c = start('rugby', 'ar-urba-primera-b', 4, 11); const kids = c.squad.filter((p) => p.age <= 21).map((p) => [p.id, ovr(p)] as const); assert.ok(kids.length);
    for (let i = 0; i < 3; i++) c = nextSeason(season(c));
    const all = [...c.squad, ...c.ex.map((q) => q.p)], grown = kids.map(([id, v]) => { const p = all.find((q) => q.id === id); return p ? ovr(p) - v : null; }).filter((v) => v !== null);
    // De a poco: menos de un punto por año, pero siempre para arriba.
    const media = grown.reduce((a, b) => a + b, 0) / grown.length; assert.ok(media >= 1 && media <= 5, String(grown));
});

test('la misma semilla da la misma carrera, y la copia de seguridad la trae igual', () => {
    const go = () => nextSeason(season(start('hockey', 'cba-b-d', 1, 7))); assert.deepEqual(go(), go());
    const c = go(), r = unpackCareer(packCareer(c), 'hockey'); assert.ok(r.ok && JSON.stringify(r.career) === JSON.stringify(c));
});

test('una partida de la versión 4 sigue con sus divisiones', () => {
    const { real, ut, ...old } = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 3 }); assert.equal(real, null); assert.ok(ut);
    const c = migrateCareer({ ...old, v: 4 } as Career)!; assert.equal(c.real, null); assert.ok(c.ut); assert.ok(sound(c)); assert.equal(divisionName(0, c), 'Primera División');
});

test('sobres: cinco jugadores de clubes reales en el rango prometido, se elige uno y no se repite la suerte', () => {
    for (const s of SPORTS) {
        let c = newCareer({ sport: s, gender: 'f', club: { ...findClub(s, LEAGUES[s].find((l) => l.gender === 'f')!.clubs[0])!, name: 'Mío' }, seed: 3 });
        // El primero viene de regalo.
        const id = (Object.keys(c.ut!.own) as Pack[]).find((k) => c.ut!.own[k])!, see = shownIn(c); assert.equal(id, s === 'rugby' ? bandOf(see(rivalLevel(c)), true) : 'bronce');
        assert.equal(packBlock(c, id), null); const n = c.squad.length, r = packRange(id, shopOf(c));
        c = openPack(c, id); const l = c.ut!.open!.cards; assert.equal(l.length, 5); assert.equal(c.ut!.own[id], 0); assert.ok(packBlock(c, id));
        for (const p of l) { assert.ok(see(ovr(p)) >= r.from - 1 && see(ovr(p)) <= r.to + 1, `${see(ovr(p))}`); assert.ok(findClub(s, p.club!)); assert.ok(p.pot >= ovr(p) - 1); }
        assert.equal(openPack(c, id), c); c = keepCards(c); assert.equal(c.squad.length, n + 5); assert.equal(c.ut!.open, null); assert.equal(c.ut!.album.length, new Set(l.map((p) => p.club)).size); assert.ok(sound(c));
        c = { ...c, credits: 99999 }; for (let i = 0; i < 9; i++) { c = { ...c, credits: 99999 }; c = openPack(c, 'oro'); assert.ok(c.ut!.open, `${i}`); c = sellPack(c); } c = { ...c, credits: 99999 }; assert.equal(packBlock(c, 'oro'), null, 'no hay tope de compra');
        assert.ok(teamFor(c, ME).players.length >= n);
    }
    // Tres titulares del mismo club no rinden más: en Mi Club no hay química.
    const c = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', 'ar-hindu-club')!, seed: 1 }), sum = (k: typeof c) => JSON.stringify(teamFor(k, ME).players.map((p) => p.sk));
    assert.equal(sum({ ...c, squad: c.squad.map((p) => ({ ...p, club: 'x' })) }), sum({ ...c, squad: c.squad.map((p, i) => ({ ...p, club: `x${i}` })) }));
});
