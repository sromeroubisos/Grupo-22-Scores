import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { applyDivisions, leagueById, partOf, tops, type OwnDivision } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { advance, ME, newCareer, nextMatch, nextSeason, rankingDe, simulateMine, type Career } from '../season/club.ts';
import { juntar } from '../season/mi-liga.ts';
import { nombreLiga, rankingLigas } from '../season/ranking.ts';
import { rankingCopas } from '../season/ranking-copas.ts';

afterEach(() => applyDivisions('rugby', []));
const nueva = (club: string, league: string): Career => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', club)!, from: club, league, seed: 7, short: false, draft: false } as Parameters<typeof newCareer>[0]);
const paso = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const armada = (id: string, name: string, clubs: string[], more: Partial<OwnDivision> = {}): OwnDivision => ({ id: `mia-r-${id}`, name, zone: 'Argentina', gender: 'm', up: null, swap: 0, down: null, clubs, ...more });
const enOrden = (c: Career) => { const l = rankingLigas(c); assert.deepEqual(l.map((q) => q.pos), l.map((_, i) => i + 1)); assert.ok(l.every((q, i) => !i || l[i - 1].pts >= q.pts)); assert.equal(new Set(l.map((q) => q.id)).size, l.length); return l; };

test('sin nada armado el ranking de ligas es el de siempre, con la propia marcada', () => {
    const c = nueva(leagueById('rugby', 'top14')!.clubs[0], 'top14'), l = enOrden(c); assert.deepEqual(l.map((q) => q.id), rankingDe(c).map((q) => q.id)); assert.deepEqual(l.filter((q) => q.mia).map((q) => q.id), ['top14']);
});
test('un formato armado con los clubes de una liga ocupa su lugar en el ranking, con su nombre', () => {
    const clubs = leagueById('rugby', 'top14')!.clubs.slice(); applyDivisions('rugby', [armada('a', 'Liga del Sol', clubs, { fmt: { laps: 1, dos: true } })]);
    const c = nueva(clubs[0], 'mia-r-a'), l = enOrden(c), yo = l.find((q) => q.mia)!; assert.equal(yo.name, 'Liga del Sol'); assert.ok(!l.some((q) => q.id === 'top14'), 'los mismos clubes cuentan dos veces');
    assert.equal(yo.pts, rankingDe(c).find((q) => q.id === 'top14')!.pts); assert.ok(yo.pro && yo.mes > 0); assert.equal(nombreLiga(c, ME, 'top14'), 'Liga del Sol');
});
test('una liga que mezcla clubes de muchas entra igual, y el que está abajo ve marcada la de arriba', () => {
    const pool = juntar('rugby', tops('rugby', 'm').filter((q) => partOf(q.zone) === 'Argentina').map((q) => q.id)), lista = [armada('0', 'Nacional', pool.slice(0, 30)), armada('1', 'Nacional B', pool.slice(30, 48), { up: 'mia-r-0', swap: 2 })];
    applyDivisions('rugby', lista); for (const [club, id] of [[pool[0], 'mia-r-0'], [pool[30], 'mia-r-1']]) { const l = enOrden(nueva(club, id)); assert.deepEqual(l.filter((q) => q.mia).map((q) => q.name), ['Nacional']); assert.ok(l.find((q) => q.mia)!.pts > 20); }
});
test('cambiarle el formato o el nombre a una liga del catálogo no la saca del ranking', () => {
    const q = leagueById('rugby', 'top14')!; applyDivisions('rugby', [{ id: q.id, name: 'Torneo Nuevo', zone: q.zone, gender: 'm', up: null, swap: 0, down: null, clubs: q.clubs.slice(), fmt: { laps: 1, cut: 8 } }]);
    const l = enOrden(nueva(q.clubs[0], 'top14')); assert.equal(l.find((x) => x.mia)?.name, 'Torneo Nuevo');
});
test('el ranking de copas suma las creadas a mano y dice quién ganó la última', () => {
    const clubs = leagueById('rugby', 'top14')!.clubs.slice(); applyDivisions('rugby', [armada('a', 'Liga del Sol', clubs, { cup: { name: 'Copa del Sol', with: [] } })]);
    let c = nueva(clubs[0], 'mia-r-a'); const l = rankingCopas(c), mia = l.find((q) => q.name === 'Copa del Sol')!; assert.ok(mia?.mia, 'falta la copa propia'); assert.equal(mia.campeon, null);
    for (const sel of [true, false]) { const k = l.filter((q) => q.sel === sel); assert.ok(k.length > 3); assert.deepEqual(k.map((q) => q.pos), k.map((_, i) => i + 1)); assert.ok(k.every((q, i) => q.pts > 0 && (!i || k[i - 1].pts >= q.pts))); } assert.equal(new Set(l.map((q) => q.name)).size, l.length);
    for (let i = 0; i < 140 && !c.closed; i++) c = paso(c); assert.ok(c.closed); c = nextSeason(c); const despues = rankingCopas(c); assert.ok(despues.find((q) => q.name === 'Copa del Sol')?.campeon, 'no dice quién la ganó');
});
test('una liga armada a mano cambia de nivel con sus clubes, año a año, y siempre da lo mismo', () => {
    const fr = leagueById('rugby', 'top14')!.clubs.slice(), otra = juntar('rugby', tops('rugby', 'm').filter((q) => partOf(q.zone) === 'Argentina').map((q) => q.id)).slice(0, 14);
    for (const clubs of [fr, otra]) {
        applyDivisions('rugby', [armada('a', 'Liga del Sol', clubs)]); const corre = () => { let c = nueva(clubs[0], 'mia-r-a'); const v: number[] = []; for (let y = 0; y < 3; y++) { v.push(enOrden(c).find((q) => q.mia)!.pts); for (let i = 0; i < 140 && !c.closed; i++) c = paso(c); c = nextSeason(c); } v.push(enOrden(c).find((q) => q.mia)!.pts); return { v, c }; };
        const { v, c } = corre(); assert.ok(new Set(v).size > 2, `no se movió: ${v}`); assert.ok(v.every((x, i) => !i || Math.abs(x - v[i - 1]) <= 2.3), `salta de golpe: ${v}`); assert.deepEqual(corre().v, v);
        const d = c.rk!.d['mia-r-a']; assert.ok(d >= -6 && d <= 12); assert.ok(c.rk!.p['mia-r-a'] > 0); assert.deepEqual(JSON.parse(JSON.stringify(c.rk)), c.rk);
        // Si los clubes valen más, la liga vale más.
        const sube = structuredClone(c); sube.rk!.d['mia-r-a'] = Math.min(12, d + 3); assert.ok(rankingLigas(sube).find((q) => q.mia)!.pts > rankingLigas(c).find((q) => q.mia)!.pts);
    }
});
test('si entran clubes más flojos, la liga armada baja', () => {
    const fr = leagueById('rugby', 'top14')!.clubs, flojos = leagueById('rugby', 'ar-urba-top14')!.clubs; const de = (clubs: string[]) => { applyDivisions('rugby', [armada('a', 'Liga del Sol', clubs)]); return enOrden(nueva(clubs[0], 'mia-r-a')).find((q) => q.mia)!.pts; };
    assert.ok(de([...fr.slice(0, 9), ...flojos.slice(0, 5)]) < de(fr.slice()) - 1);
});
