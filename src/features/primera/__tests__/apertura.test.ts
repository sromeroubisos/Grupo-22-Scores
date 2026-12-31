import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { armarBase, claseDe, contar, leerBase } from '../data/base.ts';
import { applyDivisions, LEAGUES, leagueById, partOf, tops, type OwnDivision } from '../data/leagues.ts';
import { applyEdits, findClub, type Club } from '../data/model.ts';
import { formatos, sueltos, traerTodo } from '../data/partes.ts';
import { elsewhere } from '../season/around.ts';
import { advance, aperturaDe, finalOrder, newCareer, nextMatch, nextSeason, others, rounds, siEsAhora, simulateMine, standings, titleBracket, torneoHoy, torneoRows, type Career } from '../season/club.ts';
import { juntar, repartir } from '../season/mi-liga.ts';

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
test('desde otra división, la de arriba también juega sus dos torneos', () => {
    applyDivisions('rugby', PIRAMIDE); let c = nueva(D[30], 'mia-t-1'), ape = false, medio = false;
    for (let i = 0; i < 90 && !c.closed; i++) { c = paso(c); const q = others(c, false, (t) => t.id === 'mia-t-0')[0]; if (q?.ape) ape = true; if (q?.ape && !q.champion) medio = true; }
    assert.ok(c.closed); assert.ok(ape && medio, 'el Apertura no se define antes que el Clausura'); const q = others(c, true, (t) => t.id === 'mia-t-0')[0]; assert.ok(q.champion && q.ape && q.rows.every((r) => r.pj === 30));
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
