/* Los campeonatos que arma el usuario y figuran en el Modo carrera. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { CLUBS, findClub } from '../data/model.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { applyCampeonatos, campeonatosDe, mioNow, miosOn, openMio, propiosDe, sealMios, setMio, YO } from '../season/campeonatos.ts';
import { advance, ME, newCareer, type Career } from '../season/club.ts';
import { copasDe, lugares } from '../season/copas.ts';
import { newLeague, nextGame, playAll, playGame, type League } from '../season/custom.ts';
import { delAnio, historial, palmaresDe, pasarDeAnio } from '../season/palmares.ts';

const HINDU = 'ar-hindu-club', prefs = { difficulty: 'normal' as const, seconds: 240 };
const carrera = () => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', HINDU)!, from: HINDU, league: 'ar-urba-top14', pago: 'pro', seed: 4 });
const cerrar = (c: Career) => { for (let i = 0; i < 90 && !c.closed; i++) c = advance(c, null); assert.ok(c.closed); return c; };
const sels = CLUBS.rugby.filter((q) => q.group === 'sel' && q.gender === 'm').sort((a, b) => b.level - a.level).slice(0, 8).map((q) => q.id);
const pros = CLUBS.rugby.filter((q) => q.group === 'pro' && q.gender === 'm').sort((a, b) => a.id.localeCompare(b.id)).slice(0, 7).map((q) => q.id);
const liga = (o: Partial<League> = {}) => newLeague({ id: 'liga-x', name: 'Copa del Sol', sport: 'rugby', gender: 'm', teams: sels, humans: [], legs: 1, playoff: 4, carrera: true, ...prefs, ...o }, 3);
afterEach(() => applyCampeonatos('rugby', []));

test('uno de selecciones se simula cada temporada, aparece en Torneos y queda en los campeones', () => {
    applyCampeonatos('rugby', [liga(), liga({ id: 'liga-no', name: 'Otra', carrera: undefined }), liga({ id: 'liga-f', name: 'De ellas', gender: 'f' })]);
    let c = carrera(); assert.deepEqual(campeonatosDe(c).map((l) => l.name), ['Copa del Sol']); assert.equal(miosOn(c).length, 0);
    const before = propiosDe(c)[0]; assert.equal(before.champion, null);
    for (let i = 0; i < 8; i++) c = advance(c, null);
    const half = propiosDe(c)[0]; assert.ok(half.results.length > 0 && !half.champion); assert.equal(half.results.length, half.rounds.slice(0, half.now).flat().length); c = cerrar(c);
    const end = propiosDe(c)[0]; assert.ok(sels.includes(end.champion!)); assert.deepEqual(end.results.slice(0, half.results.length), half.results);
    const at = lugares('rugby', 'm', c.season, [...copasDe({ sport: 'rugby', gender: 'm', season: 1, seed: 1, done: 1, level: () => 60 }), ...propiosDe(c)]).find((q) => q.id === 'propios')!; assert.equal(at.name, 'Tus campeonatos'); assert.equal(at.parts[0].l.length, 1);
    c = cerrar(pasarDeAnio(sealMios(c))); const p = palmaresDe(c)['copa-liga-x']; assert.deepEqual(historial(p).map((q) => q.n), [2, 1]); assert.equal(historial(p)[1].w, end.champion);
    assert.ok(delAnio(c, palmaresDe(c), 2).mundo.some((g) => g.name === 'Tus campeonatos' && g.l.length === 1));
});
test('si está el club que se dirige, se juega al cerrar el año y suma el título', () => {
    applyCampeonatos('rugby', [liga({ teams: [HINDU, ...pros], copa: { metal: 'oro', draw: 'nivel' } })]);
    let c = carrera(); assert.equal(propiosDe(c)[0].now, 0); assert.ok(propiosDe(c)[0].ids.includes(ME)); assert.equal(openMio(c, 'liga-x', prefs), c);
    c = cerrar(c); assert.equal(miosOn(c).length, 1); c = openMio(c, 'liga-x', prefs); let l = mioNow(c, 'liga-x')!.l; assert.deepEqual(l.humans, [YO]);
    const credits = c.credits; while (nextGame(l)) { const g = nextGame(l)!, mine = g.h === YO || g.a === YO; l = playGame(l, [], mine ? { h: g.h, a: g.a, hs: g.h === YO ? 40 : 0, as: g.a === YO ? 40 : 0, ht: g.h === YO ? 6 : 0, at: g.a === YO ? 6 : 0 } : undefined); c = setMio(c, 'liga-x', l); }
    assert.equal(l.champion, YO); assert.equal(c.credits, credits); assert.ok(c.closed!.cups?.includes('Copa del Sol')); assert.equal(propiosDe(c)[0].champion, ME);
    assert.equal(historial(palmaresDe(c)['copa-liga-x'])[0].w, ME); assert.ok(!JSON.stringify(palmaresDe(c)).includes(YO));
    assert.equal(c.closed!.rec!.copas.filter((q) => q.t === 'Copa del Sol').length, 1); assert.deepEqual(sealMios(c), c);
    const back = unpackCareer(packCareer(c)); assert.ok(back); const n = pasarDeAnio(c); assert.equal(n.mios, undefined); assert.equal(historial(n.palm!['copa-liga-x'])[0].w, ME);
});
test('sin jugarlo se simula, y borrar la liga no rompe la carrera ni la historia', () => {
    applyCampeonatos('rugby', [liga({ teams: [HINDU, ...pros], legs: 0, playoff: 0 })]); let c = cerrar(carrera()); c = pasarDeAnio(sealMios(c));
    const w = historial(c.palm!['copa-liga-x'])[0].w; assert.ok(w === ME || pros.includes(w)); applyCampeonatos('rugby', []);
    assert.equal(propiosDe(c).length, 0); assert.equal(historial(palmaresDe(cerrar(c))['copa-liga-x'])[0].w, w);
    // Con un equipo que ya no existe no se juega.
    applyCampeonatos('rugby', [liga({ teams: [...sels.slice(0, 3), 'borrado'] })]); assert.equal(campeonatosDe(c).length, 0);
});
test('jugar todo de una da lo mismo que partido por partido, y rápido', () => {
    const a = liga({ humans: [] }); let b = a; while (nextGame(b)) b = playGame(b, []); assert.deepEqual(playAll(a, []), b); assert.equal(a.results.length, 0);
    const big = CLUBS.rugby.filter((q) => q.group === 'sel' && q.gender === 'm').slice(0, 32).map((q) => q.id), t = performance.now(); assert.ok(playAll(liga({ teams: big, legs: 3, playoff: 8 }), []).champion); assert.ok(performance.now() - t < 4000);
});
