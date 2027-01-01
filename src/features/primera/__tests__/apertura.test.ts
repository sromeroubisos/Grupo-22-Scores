import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, claseDe, contar, leerBase } from '../data/base.ts';
import { applyDivisions, LEAGUES, leagueById, partOf, tops, type OwnDivision } from '../data/leagues.ts';
import { applyEdits, findClub, type Club } from '../data/model.ts';
import { formatos, sueltos, traerTodo } from '../data/partes.ts';
import { elsewhere } from '../season/around.ts';
import { filas, rondas, soundFoto } from '../season/fotos.ts';
import { sound } from '../season/backup.ts';
import { table, winnerOf } from '../season/league.ts';
import { bonusDe, editTour, torneoVer, advance, aperturaDe, finalOrder, hayRanking, ligaMia, newCareer, nextMatch, nextSeason, others, partidosLiga, rankingDe, rounds, siEsAhora, simulateMine, standings, titleBracket, torneoHoy, torneoRows, type Career } from '../season/club.ts';
import { juntar, repartir } from '../season/mi-liga.ts';
import { rankingClubes } from '../season/ranking.ts';

afterEach(() => applyDivisions('rugby', []));
const POOL = juntar('rugby', tops('rugby', 'm').filter((q) => partOf(q.zone) === 'Argentina').map((q) => q.id)), D = repartir(POOL.slice(0, 66), 3).flat();
const div = (id: string, up: string | null, clubs: string[], more: Partial<OwnDivision> = {}): OwnDivision => ({ id: `mia-t-${id}`, name: `Prueba, ${id}`, zone: 'Argentina', gender: 'm', up: up && `mia-t-${up}`, swap: up ? 2 : 0, down: null, clubs, ...more });
/** Treinta arriba, con Apertura y Clausura, y dos ramas abajo. */
const PIRAMIDE = [div('0', null, D.slice(0, 30), { fmt: { laps: 1, mas: 1, cut: 16, dos: true } }), div('1', '0', D.slice(30, 48)), div('2', '1', D.slice(48, 57)), div('3', '1', D.slice(57, 66))];
const nueva = (club: string, league: string, seed = 7): Career => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', club)!, from: club, league, seed, short: false, draft: false } as Parameters<typeof newCareer>[0]);
const paso = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };

test('treinta clubes juegan Apertura y Clausura, con dos campeones y una tabla anual', () => {
    applyDivisions('rugby', PIRAMIDE); let c = nueva(D[0], 'mia-t-0'); const R = rounds(c).length, h = aperturaDe(c);
    assert.equal(R, 30); assert.equal(h, 15); assert.equal(torneoHoy(c), 'Apertura'); assert.deepEqual(c.cal.map((d) => d.k).join(' ').match(/copa/g)?.length, 8);
    assert.match(nextMatch(c)!.label, /^Apertura: fecha 1 de 15/); let visto = false;
    for (let i = 0; i < 140 && !c.closed; i++) {
        c = paso(c);
        if (c.ape && !visto) { visto = true; assert.equal(c.ape.ko.length, 4, 'octavos, cuartos, semifinal y final'); assert.equal(c.ape.ko[0].length, 8); assert.equal(torneoHoy(c), 'Clausura'); assert.ok(torneoRows(c).every((r) => r.pj === 0), 'el Clausura no arranca en cero'); assert.ok(standings(c).every((r) => r.pj === h)); if (nextMatch(c)) assert.match(nextMatch(c)!.label, /^Clausura: fecha 1 de 15/); }
    }
    assert.ok(visto && c.closed); assert.ok(standings(c).every((r) => r.pj === 30)); assert.equal(c.cup.ko!.length, 4); assert.ok(titleBracket(c)!.on);
    const champs = [c.ape!.champion]; assert.ok(finalOrder(c).slice(0, 2).includes(champs[0])); const abajo = standings(c).slice(-2).map((r) => r.id);
    c = nextSeason(c); assert.equal(c.ape, undefined); assert.ok(abajo.every((id) => c.divs[1].includes(id)), 'no bajan los últimos de la anual'); assert.deepEqual(c.divs.map((d) => d.length), [30, 18, 9, 9]);
});
test('en las estadísticas los playoffs van con su torneo, y solo se separan el Apertura y el Clausura', () => {
    applyDivisions('rugby', PIRAMIDE); let c = nueva(D[0], 'mia-t-0'); const n = (q?: 'Apertura' | 'Clausura') => partidosLiga(c, q).length; let enApertura = false;
    for (let i = 0; i < 140 && !c.closed; i++) {
        c = paso(c); assert.equal(n(), n('Apertura') + n('Clausura'), 'se pierde o se repite un partido');
        if (!c.ape && c.cup.ko?.length) { enApertura = true; assert.equal(n('Clausura'), 0); assert.equal(n('Apertura'), c.results.length + c.cup.ko.flat().length); }
    }
    // Quince fechas de quince partidos y un cuadro de dieciséis, dos veces.
    assert.ok(enApertura); assert.equal(n('Apertura'), 15 * 15 + 15); assert.equal(n('Clausura'), 15 * 15 + 15);
    const final = c.ape!.ko.at(-1)![0]; assert.ok(partidosLiga(c, 'Apertura').includes(final)); assert.ok(!partidosLiga(c, 'Clausura').includes(final));
});
test('en el Top 14 la fase regular y los playoffs son un solo torneo', () => {
    applyDivisions('rugby', []); let c = nueva(leagueById('rugby', 'top14')!.clubs[0], 'top14'); assert.equal(aperturaDe(c), 0);
    for (let i = 0; i < 90 && !c.closed; i++) c = paso(c);
    const ko = c.cup.ko!.flat(), l = partidosLiga(c); assert.ok(ko.length >= 5 && ko.every((r) => l.includes(r)), 'faltan los playoffs'); assert.ok(c.results.every((r) => l.includes(r))); assert.equal(new Set(l).size, l.length);
});
test('con una liga armada a mano también hay rankings, y el mundo se sigue moviendo', () => {
    applyDivisions('rugby', PIRAMIDE); let c = nueva(D[0], 'mia-t-0'); assert.ok(hayRanking(c) && !ligaMia(c)); const antes = rankingDe(c); assert.ok(antes.length > 20 && !antes.some((q) => q.id.startsWith('mia-')));
    // El club propio se mide con la misma vara que sus rivales: queda entre ellos, no al fondo del mundo.
    const l = rankingClubes(c), yo = l.find((q) => q.id === 'yo')!, rivales = l.filter((q) => c.divs[0].includes(q.id) && q.id !== 'yo'); assert.ok(yo.liga); assert.ok(rivales.some((q) => q.pos > yo.pos) || yo.pos - Math.max(...rivales.map((q) => q.pos)) < 200, `quedó ${yo.pos}`);
    for (let i = 0; i < 140 && !c.closed; i++) c = paso(c); c = nextSeason(c); assert.ok(rankingDe(c).some((q) => q.pts !== antes.find((x) => x.id === q.id)!.pts), 'el ranking quedó congelado'); assert.ok(!c.news.some((q) => /^Tu liga (subió|bajó)/.test(q)));
});
test('desde otra división, la de arriba también juega sus dos torneos', () => {
    applyDivisions('rugby', PIRAMIDE); let c = nueva(D[30], 'mia-t-1'), ape = false, medio = false;
    for (let i = 0; i < 90 && !c.closed; i++) { c = paso(c); const q = others(c, false, (t) => t.id === 'mia-t-0')[0]; if (q?.ape) ape = true; if (q?.ape && !q.champion) medio = true; }
    assert.ok(c.closed); assert.ok(ape && medio, 'el Apertura no se define antes que el Clausura'); const q = others(c, true, (t) => t.id === 'mia-t-0')[0]; assert.ok(q.champion && q.ape && q.rows.every((r) => r.pj === 30)); assert.equal(q.corte, 15 * 15, 'los del Apertura no se pueden separar');
});
test('el Apertura se puede mirar después de terminado, y cada temporada guarda sus tablas y sus cuadros', () => {
    applyDivisions('rugby', PIRAMIDE); let c = nueva(D[0], 'mia-t-0'), ape: string[] = [], campeon = ''; const ids = (l: { id: string }[]) => l.map((r) => r.id);
    assert.equal(torneoVer(c), 'Apertura'); assert.ok(torneoRows(c, 'Clausura').every((r) => !r.pj)); assert.equal(titleBracket(c, 'Clausura')!.on, false);
    for (let i = 0; i < 140 && !c.closed; i++) {
        if (!c.ape) ape = ids(torneoRows(c)); c = paso(c);
        if (c.ape && !campeon) { campeon = c.ape.champion; assert.equal(torneoVer(c), 'Apertura', 'recién terminado, se ve cómo quedó'); }
        if (c.ape) { assert.deepEqual(ids(torneoRows(c, 'Apertura')), ape); const b = titleBracket(c, 'Apertura')!; assert.ok(b.on && b.stages.length === 4 && b.stages.every((q) => q.games.every((g) => g.r))); assert.equal(winnerOf(b.stages[3].games[0].r!), campeon); }
    }
    assert.equal(torneoVer(c), 'Clausura'); const anual = standings(c), cla = torneoRows(c), ko = c.cup.ko!; c = nextSeason(c); const q = c.history[0].foto!;
    assert.deepEqual(q.p.map((p) => p.n), ['Apertura', 'Clausura', 'Anual']); assert.deepEqual(ids(filas(q, q.p[0])), ape); assert.deepEqual(ids(filas(q, q.p[1])), ids(cla)); assert.deepEqual(filas(q, q.p[2]).map((r) => [r.id, r.pj, r.pts, r.pf]), anual.map((r) => [r.id, r.pj, r.pts, r.pf]));
    assert.equal(winnerOf(rondas(q, q.p[0])[3].games[0].r!), campeon); assert.equal(winnerOf(rondas(q, q.p[1])[3].games[0].r!), winnerOf(ko[3][0]));
    assert.ok(JSON.stringify(q).length < 5000, `${JSON.stringify(q).length}`); assert.ok(soundFoto(q)); assert.ok(!soundFoto({ ...q, ids: [] })); assert.ok(sound(c));
});
test('el punto bonus se elige: por cuatro tries o por ganar con tres más', () => {
    const r = (ht: number, at: number, hs: number, as: number) => ({ h: 'a', a: 'b', hs, as, ht, at }), de = (x: ReturnType<typeof r>, tres: boolean) => { const t = table('rugby', ['a', 'b'], [x], false, tres); return ['a', 'b'].map((id) => t.find((q) => q.id === id)!.bonus); };
    assert.deepEqual(de(r(5, 4, 40, 30), false), [1, 1]); assert.deepEqual(de(r(5, 4, 40, 30), true), [0, 0]); assert.deepEqual(de(r(3, 0, 25, 0), false), [0, 0]); assert.deepEqual(de(r(3, 0, 25, 0), true), [1, 0]);
    const con = (bonus?: 'tres') => { applyDivisions('rugby', [{ ...PIRAMIDE[0], fmt: { ...PIRAMIDE[0].fmt, ...(bonus ? { bonus } : {}) } }, ...PIRAMIDE.slice(1)]); let c = nueva(D[0], 'mia-t-0'); for (let i = 0; i < 6; i++) c = paso(c); return c; };
    const a = con(), b = con('tres'); assert.equal(bonusDe(a), 'cuatro'); assert.equal(bonusDe(b), 'tres'); assert.deepEqual(standings(b), table('rugby', b.divs[0], b.results, false, true)); assert.notDeepEqual(standings(a), standings(b));
    // Cambiarlo con la liga empezada no la reinicia: se cuentan de nuevo los puntos.
    const e = { league: 'mia-t-0', fmt: { bonus: 'tres' }, add: [], out: [] } as unknown as Parameters<typeof siEsAhora>[1]; assert.equal(siEsAhora(a, e), 'sigue'); const o = editTour(a, e, true); assert.deepEqual(o.results, a.results); assert.equal(bonusDe(o), 'tres');
    let d = nueva(D[30], 'mia-t-1'); for (let i = 0; i < 6; i++) d = paso(d); const q = others(d, false, (t) => t.id === 'mia-t-0')[0]; assert.deepEqual(q.rows, table('rugby', q.ids, q.results, false, true));
    const l = formatos([{ ...PIRAMIDE[0], fmt: { ...PIRAMIDE[0].fmt, bonus: 'tres' } }, ...PIRAMIDE.slice(1)]); assert.equal(l.length, 1);
    const w = leerBase(armarBase('rugby', 'Con bonus', { edits: [], teams: [], divisions: [{ ...PIRAMIDE[0], fmt: { ...PIRAMIDE[0].fmt, bonus: 'tres' } }, ...PIRAMIDE.slice(1)] })); assert.ok(w.ok && w.base.divisions[0].fmt!.bonus === 'tres');
});
test('sin Apertura y Clausura, todo sigue como antes, y pasar de uno a dos con la liga empezada la empieza otra vez', () => {
    const l = PIRAMIDE.map((d) => ({ ...d })); l[0] = { ...l[0], clubs: D.slice(0, 14), fmt: { laps: 1, cut: 4 } }; applyDivisions('rugby', l); let c = nueva(D[0], 'mia-t-0'); assert.equal(aperturaDe(c), 0); assert.equal(torneoHoy(c), null); assert.deepEqual(torneoRows(c), standings(c));
    c = paso(c); assert.equal(siEsAhora(c, { league: 'mia-t-0', fmt: { dos: true }, add: [], out: [] } as unknown as Parameters<typeof siEsAhora>[1]), 'empieza');
});
test('un formato viaja entero, no trae cambios de los clubes y no toca las ligas del juego', () => {
    const antes = JSON.stringify(LEAGUES.rugby), mio = { edits: [{ ...findClub('rugby', D[0])!, name: 'Otro nombre' }], teams: [], divisions: PIRAMIDE }; assert.equal(formatos(PIRAMIDE).length, 1);
    const l = sueltos('rugby', mio, []).filter((x) => x.clase === 'formato' || x.clase === 'division'); assert.deepEqual(l.map((x) => x.clase), ['formato'], 'las divisiones de un formato no van sueltas'); assert.deepEqual(l[0].pieza.edits, []);
    const r = leerBase(armarBase('rugby', 'Prueba', l[0].pieza)); assert.ok(r.ok); if (!r.ok) return; assert.equal(claseDe(r.base), 'formato'); assert.deepEqual(r.base.divisions.map((d) => d.up), [null, 'mia-t-0', 'mia-t-1', 'mia-t-1']); assert.equal(r.base.divisions[0].fmt!.dos, true); assert.equal(r.base.divisions[0].fmt!.cut, 16); assert.equal(contar(r.base, 'rugby').equipos, 66);
    const q = traerTodo({ edits: [], teams: [], divisions: [] }, r.base); applyDivisions('rugby', q.divisions); assert.equal(q.divisions.length, 4); assert.ok(leagueById('rugby', 'mia-t-0'));
    assert.ok(!elsewhere('rugby', 'm', []).some((x) => JSON.stringify(x).includes('mia-t-')), 'el formato se mete en las otras carreras'); applyDivisions('rugby', []); assert.equal(JSON.stringify(LEAGUES.rugby), antes);
});
test('al Super Rugby Américas entran varias franquicias propias y el torneo cierra', () => {
    const mia = (n: number): Club => ({ ...findClub('rugby', 'nat-arg')!, id: `propio-fr${n}`, name: `Franquicia ${n}`, short: `F${n}`, level: 68, group: 'propio', squad: undefined }); applyEdits('rugby', [], [mia(1), mia(2)]);
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { ...mia(3), id: 'yo' }, league: 'sra', land: 'ARG', mas: ['propio-fr1', 'propio-fr2', 'propio-fr1', 'no-existe'], seed: 3, short: false, draft: false } as Parameters<typeof newCareer>[0]);
    assert.equal(c.divs[0].length, leagueById('rugby', 'sra')!.clubs.length + 3); for (let i = 0; i < 90 && !c.closed; i++) c = paso(c); assert.ok(c.closed); assert.ok(standings(c).some((r) => r.id === 'propio-fr1' && r.pj > 0)); applyEdits('rugby', [], []);
});
