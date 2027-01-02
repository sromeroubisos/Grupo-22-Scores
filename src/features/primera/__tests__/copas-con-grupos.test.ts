/* La Libertadores y la Sudamericana con grupos de ida y vuelta, y las ligas a la par entre países. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { CLUBS, findClub, levelCargado, ovr, rawLevel } from '../data/model.ts';
import { ajuste } from '../data/nivel-mundial.ts';
import { advance, agruparCopa, aLaPar, cupStages, extraName, leagueOf, levelOf, ME, newCareer, nextMatch, nextSeason, simulateMine, yearOf, type Career } from '../season/club.ts';
import { createRng } from '../../career/engine/random.ts';
import { field, openCupos, playCopa } from '../season/cupos.ts';
import { copasDe, lugarDe, lugares, parteDe } from '../season/copas.ts';
import { ranking } from '../season/ligas.ts';

const start = (league: string, seed = 5) => { const id = leagueById('rugby', league)!.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed }); };
function jugar(c: Career, win: (kind: string, name: string) => boolean, hasta = (q: Career) => !!q.closed): Career {
    for (let n = 0; !c.closed && !hasta(c) && n < 240; n++) {
        const m = nextMatch(c); if (!m) { c = advance(c, null); continue; }
        const { played, rng } = simulateMine(c), h = (m.h === ME) === win(m.kind, extraName(c));
        played.result = { h: m.h, a: m.a, hs: h ? 40 : 3, as: h ? 3 : 40, ht: h ? 5 : 0, at: h ? 0 : 5, ...(m.knockout ? { w: h ? 0 as const : 1 as const } : {}) }; c = advance({ ...c, rng }, played);
    }
    return c;
}
/** La segunda temporada de un campeón uruguayo, con la Libertadores por delante. */
const conLibertadores = () => { let c = nextSeason(jugar(start('uy-primera'), () => true)); for (let i = 0; i < 2 && !c.champs; i++) c = nextSeason(jugar(c, () => true)); return c; };

test('tu club juega un grupo de cuatro, ida y vuelta, y después desde octavos', () => {
    const c = conLibertadores(), q = c.champs!; assert.ok(['Libertadores', 'Sudamericana'].includes(q.name!), q.name);
    assert.equal(q.grp!.ids.length, 4); assert.equal(q.laps, 2); assert.equal(q.rivals.length, 10); assert.equal(new Set(q.rivals).size, 7); assert.deepEqual(q.rivals.slice(0, 6).sort(), [...q.grp!.ids, ...q.grp!.ids].filter((id) => id !== ME).sort());
    assert.equal(cupStages(q).filter((r) => r === 'Fase de grupos').length, 6); assert.equal(c.cal.filter((d) => d.k === 'campeones').length, 10);
    const casa: boolean[] = [], fin = jugar(c, () => true, (s) => { const m = nextMatch(s); if (m?.kind === 'campeones' && /Grupo/.test(m.label)) { assert.match(m.label, /de 6$/); casa.push(m.h === ME); } return false; });
    assert.equal(casa.length, 6); assert.equal(casa.filter(Boolean).length, 3, 'tres de local'); assert.equal(fin.champs!.grp!.results.length, 12); assert.equal(fin.closed!.champs, 'Campeón');
    const mal = jugar(c, (k) => k !== 'campeones'); assert.equal(mal.closed!.champs, 'Fase de grupos'); assert.deepEqual(JSON.parse(JSON.stringify(mal)), mal);
});

test('una carrera con la copa de antes: se agrupa si no la empezó, y si no termina como estaba', () => {
    const c = conLibertadores(), { grp: _g, laps: _l, ...q } = c.champs!; void _g; void _l;
    const vieja: Career = { ...c, champs: { ...q, rivals: q.rivals.slice(6, 9) }, cal: c.cal.filter((d) => d.k !== 'campeones' || d.n < 3) }, o = agruparCopa(vieja);
    assert.equal(o.champs!.grp!.ids.length, 4); assert.equal(o.cal.filter((d) => d.k === 'campeones').length, 10); assert.equal(agruparCopa(o), o); assert.equal(jugar(o, () => true).closed!.champs, 'Campeón');
    const ya = jugar(vieja, () => true, (s) => !!s.champs!.log?.length || s.cal.slice(0, s.day).some((d) => d.k === 'campeones')); assert.equal(agruparCopa(ya), ya); assert.equal(jugar(ya, () => true).closed!.champs, 'Campeón');
});

test('las que no jugás tienen el mismo formato', () => {
    const ids = field(openCupos(), 'lib'), p = playCopa(ids, () => 60, createRng(3), undefined, true);
    assert.equal(p.groups.length, 8); assert.equal(p.results.length - p.ko.flat().length, 8 * 12);
});

test('el Top 14 queda arriba de Georgia y de Rumania, y abajo de las franquicias', () => {
    const l = ranking('rugby', 'm', undefined, 23), at = (id: string) => l.findIndex((q) => q.id === id);
    for (const id of ['ge-liga-gran10', 'ro-superliga', 'ru-liga-pro']) assert.ok(at('ar-urba-top14') < at(id), id);
    assert.ok(at('sra') < at('ar-urba-top14')); assert.ok(Math.abs(l[at('ar-urba-top14')].pts - l[at('es-dh')].pts) <= 3);
    const ar = CLUBS.rugby.filter((c) => c.id.startsWith('ar-')).sort((a, b) => levelCargado('rugby', b.id)! - levelCargado('rugby', a.id)!);
    for (let i = 1; i < ar.length; i++) assert.ok(rawLevel('rugby', ar[i - 1].id)! >= rawLevel('rugby', ar[i].id)!, ar[i].id);
    assert.equal(ajuste('ar-x', 55), 0); assert.equal(ajuste('ar-x', 79), 5); assert.equal(ajuste('ar-x', 89), 0); assert.equal(ajuste('af-x', 89), 0);
});

test('en una carrera empezada, el plantel sube lo mismo que sus rivales, una sola vez', () => {
    const c = start('ar-urba-top14'), { nv: _n, ...resto } = c; void _n; const o = aLaPar(resto as Career), rivales = leagueOf(c).filter((id) => id !== ME), sube = rivales.reduce((v, id) => v + ajuste(id, levelCargado('rugby', id)!), 0) / rivales.length;
    assert.ok(Math.abs(levelOf(o, ME) - levelOf(c, ME) - sube) <= 1.2, `${levelOf(o, ME)} ${levelOf(c, ME)} ${sube}`); assert.equal(aLaPar(o), o); assert.equal(aLaPar(c), c); assert.equal(o.squad.length, c.squad.length);
    o.squad.forEach((p, i) => { assert.equal(p.id, c.squad[i].id); assert.ok(ovr(p) >= ovr(c.squad[i])); assert.ok(p.pot >= c.squad[i].pot); });
    const mio = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-casi')! }, from: 'ar-casi', seed: 3 }); assert.equal(aLaPar(mio), mio, 'Mi Club no cambia');
});

test('la copa que juega tu club tiene su lugar entre los torneos, aunque no esté en la lista', () => {
    const c = conLibertadores(), name = extraName(c), list = copasDe(yearOf(c), (q) => q === name); assert.ok(!list.some((t) => t.name === name));
    const en = lugarDe(c.sport, c.gender, name)!, q = lugares(c.sport, c.gender, c.season, list).find((l) => l.id === en)!; assert.equal(en, 'internacional'); assert.ok(q.parts.some((p) => p.title === parteDe(en)));
    for (const n of ['Libertadores', 'Sudamericana', 'Champions Cup', 'Mundial de Clubes']) assert.equal(lugarDe('rugby', 'm', n), 'internacional', n);
    assert.equal(lugarDe('rugby', 'm', 'Nacional de Clubes'), 'ARG'); assert.equal(lugarDe('rugby', 'f', 'Nacional de Clubes'), 'ARG'); assert.equal(lugarDe('rugby', 'm', 'Copa del Barrio'), null);
});
