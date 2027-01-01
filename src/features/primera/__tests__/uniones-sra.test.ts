/* Las uniones argentinas que faltan en el Super Rugby Américas, y los torneos de afuera que se cambian desde una carrera. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyDivisions, leagueById } from '../data/leagues.ts';
import { CLUBS, findClub, ovr } from '../data/model.ts';
import { idDeUnion, uniones } from '../data/uniones.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, canAjeno, clubesAjeno, clubOf, editAjeno, lent, ME, newCareer, nextMatch, nextSeason, others, simulateMine, teamFor, type Career } from '../season/club.ts';
import { armarTorneo, enDivisiones } from '../season/franquicias.ts';
import { clubsOfZone, fullName, SIZE, zoneById, zonasDe } from '../season/plantel.ts';
import { UNIONES_XV, unionesXV, YA_ESTAN } from '../season/uniones-sra.ts';

const L = unionesXV(), SRA = leagueById('rugby', 'sra')!.clubs, antes = JSON.stringify(leagueById('rugby', 'sra'));
const start = (id: string, league: string, seed = 5): Career => newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league, seed });
const dia = (c: Career) => { const r = nextMatch(c) ? simulateMine(c) : null; return advance(r ? { ...c, rng: r.rng } : c, r?.played ?? null); };
const fin = (c: Career) => { for (let i = 0; i < 90 && !c.closed; i++) c = dia(c); assert.ok(c.closed); return c; };
const sra = (c: Career, whole = false) => others(c, whole, (t) => t.id === 'sra')[0];

test('entre las que están y las que faltan son las veinticinco, y las que están juegan de verdad', () => {
    assert.equal(L.length, 19); assert.equal(new Set([...Object.keys(YA_ESTAN), ...UNIONES_XV.map((q) => q.slice(4))]).size, 25);
    for (const u of [...Object.keys(YA_ESTAN), ...UNIONES_XV.map((q) => q.slice(4))]) assert.ok(uniones('rugby').some((c) => c.id === idDeUnion(u)), u);
    for (const id of Object.values(YA_ESTAN)) assert.ok(SRA.includes(id), id);
});
test('cada una tiene plantel completo, con gente de sus clubes, y nadie juega en dos', () => {
    const all = L.flatMap((c) => c.squad!.map(fullName)), fuera = new Set(SRA.flatMap((id) => teamFor(start('ar-casi', 'ar-urba-top14'), id).players.map(fullName)));
    for (const c of L) { assert.equal(c.squad!.length, SIZE, c.name); assert.equal(new Set(c.squad!.map(fullName)).size, SIZE, c.name); assert.ok(c.level >= 58 && c.level <= 72, `${c.name} ${c.level}`); assert.ok(clubsOfZone(zoneById(c.zona!)!).length >= 3, c.name); assert.ok(c.squad!.every((p) => p.age >= 18), c.name); }
    assert.ok(new Set(all).size >= all.length * 0.97, `${new Set(all).size} de ${all.length}`); assert.ok(all.filter((q) => fuera.has(q)).length < 12, `${all.filter((q) => fuera.has(q)).length}`);
    assert.ok(!zonasDe('ARG').some((z) => z.id.startsWith('uxv-')), 'se mezclan con las regiones'); assert.ok(!CLUBS.rugby.some((c) => c.id.startsWith('uxv-'))); assert.equal(JSON.stringify(leagueById('rugby', 'sra')), antes);
});
test('se dirige una en un Super Rugby Américas con todas', () => {
    const d = armarTorneo({ torneo: 'sra', name: 'Con uniones', divs: enDivisiones([...SRA, ...UNIONES_XV], 2), code: 'un', cada: [{ swap: 0, ac: 0 }, { swap: 1, ac: 0 }] }); applyDivisions('rugby', d);
    try { const at = d.find((q) => q.clubs.includes('uxv-cuyo'))!, c = fin(start('uxv-cuyo', at.id)); assert.equal(c.divs.flat().length, 26); assert.ok(sound(c)); assert.ok(c.you.name.includes('Cuyo')); assert.equal(nextSeason(c).season, 2); } finally { applyDivisions('rugby', []); }
});
test('desde la carrera de un club se suman al Super Rugby Américas: juegan y se llevan a los suyos', () => {
    const a = start('ar-marista-rugby-club', 'ar-oeste-oro'), t = sra(a); assert.ok(canAjeno(a, t)); assert.ok(!canAjeno(a, { id: 'ar-oeste-oro', group: 'tuya' })); assert.equal(t.ids.length, 7);
    const c = editAjeno(a, 'sra', [...SRA, 'uxv-cuyo', 'uxv-salta']); assert.equal(sra(c).ids.length, 9); assert.ok(sound(c)); assert.equal(c.real!.ajenosVa, undefined);
    const se = (q: Career) => q.squad.filter((p) => p.sel === 'SRA').length; assert.ok(se(c) >= se(a), `${se(c)} y ${se(a)}`);
    const faltan = (q: Career) => q.divs.flat().filter((id) => id !== ME).reduce((v, id) => v + lent(q, id).length, 0); assert.ok(faltan(c) > faltan(a), `${faltan(c)} y ${faltan(a)}`);
    assert.ok(c.squad.slice(0, 15).every((p) => !p.inj)); assert.equal(clubOf(c, 'uxv-cuyo').name, 'Cuyo'); assert.ok(teamFor(c, 'uxv-salta').players.every((p) => ovr(p) > 40));
    const u = unpackCareer(packCareer(c), 'rugby'); assert.ok(u.ok); assert.deepEqual(u.career, JSON.parse(JSON.stringify(c)));
    const f = fin(c); assert.equal(sra(f, true).rows.length, 9); assert.ok(sra(f, true).champion); assert.equal(sra(nextSeason(f)).ids.length, 9, 'siguen al año siguiente');
    // Con las veintiséis se juega una sola rueda.
    const todas = editAjeno(a, 'sra', [...SRA, ...UNIONES_XV]), q = sra(fin(todas), true); assert.equal(q.ids.length, 26); assert.equal(q.rounds.length, 25); assert.ok(q.champion);
    // Con la lista de siempre, vuelve a ser el de siempre.
    const v = editAjeno(c, 'sra', SRA); assert.equal(v.real!.ajenos, undefined); assert.deepEqual(sra(v).ids, t.ids); assert.equal(se(v), se(a));
});
test('con el año empezado entra en la temporada que viene, y nada de lo jugado cambia', () => {
    let a = start('ar-casi', 'ar-urba-top14'); for (let i = 0; i < 3; i++) a = dia(a); const c = editAjeno(a, 'sra', [...SRA.filter((id) => id !== 'club-yacare-xv'), 'uxv-noreste']);
    assert.deepEqual(sra(c), sra(a)); assert.ok(sound(c)); assert.ok(clubesAjeno(c, 'sra', true).includes('uxv-noreste') && !clubesAjeno(c, 'sra').includes('uxv-noreste')); assert.equal(editAjeno(c, 'sra', SRA).real!.ajenosVa, undefined);
    const n = nextSeason(fin(c)); assert.equal(n.real!.ajenosVa, undefined); assert.ok(sra(n).ids.includes('uxv-noreste') && !sra(n).ids.includes('club-yacare-xv'));
});
test('también se cambia cualquier otro torneo: el que entra a uno deja el suyo', () => {
    const a = start('ar-casi', 'ar-urba-top14'), top = leagueById('rugby', 'top14')!.clubs, club = leagueById('rugby', 'prem')!.clubs[0], c = editAjeno(a, 'top14', [...top.slice(1), club]), t = (id: string) => others(c, false, (q) => q.id === id)[0].ids;
    assert.ok(t('top14').includes(club) && !t('top14').includes(top[0])); assert.ok(!t('prem').includes(club)); const d = editAjeno(c, 'urc', [...leagueById('rugby', 'urc')!.clubs, club]); assert.ok(!clubesAjeno(d, 'top14').includes(club));
    assert.equal(editAjeno(a, 'top14', top.slice(0, 2)), a, 'con dos clubes no hay torneo'); assert.ok(!clubesAjeno(editAjeno(a, 'top14', [...top, a.divs[0].find((id) => id !== ME)!]), 'top14').some((id) => a.divs[0].includes(id)), 'un rival tuyo no se va');
});
