import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leagueById, LEAGUES } from '../data/leagues.ts';
import { awayWord, findClub, juegaDe, slotsOf, STARTERS } from '../data/model.ts';
import { squadOf } from '../data/squads.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, clubOf, dayTeam, editTour, facing, lent, levelOf, ME, minSquad, newCareer, nextMatch, nextSeason, onPitch, others, simulateMine, sraLeft, teamFor, type Career } from '../season/club.ts';
import { franchiseOf, SRA, sraRounds } from '../season/super-rugby.ts';

const leagueOfClub = (id: string) => LEAGUES.rugby.find((l) => l.clubs.includes(id))!.id;
const start = (id: string, seed = 5): Career => newCareer({ sport: 'rugby', gender: findClub('rugby', id)!.gender, club: { ...findClub('rugby', id)! }, from: id, league: leagueOfClub(id), seed });
const day = (c: Career) => { const m = nextMatch(c), s = m && (m.h === ME || m.a === ME) ? simulateMine(c) : null; return advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); };
const gone = (c: Career) => c.squad.filter((p) => p.sel === SRA);
const ready = (c: Career) => c.squad.slice(0, STARTERS.rugby).every((p) => !p.inj);
/** Los clubes con gente en las franquicias. */
const WITH = LEAGUES.rugby.filter((l) => /^(ar|uy|cl|br|py)-/.test(l.id) && l.gender === 'm').flatMap((l) => l.clubs).filter((id) => Object.entries(squadOf(id) ?? {}).some(([pos, l]) => (l ?? []).some((p) => franchiseOf({ ...p, pos: pos as never, aka: undefined, leg: undefined } as never))));

test('se reconoce a la gente por nombre y puesto: un tocayo no se va', () => {
    assert.ok(WITH.length > 40, `${WITH.length} clubes`);
    const f = (first: string, last: string, pos: string) => franchiseOf({ first, last, pos: pos as never, aka: undefined, leg: undefined });
    assert.equal(f('J', 'Dimínguez', 'PI'), null); assert.ok(f('J', 'Dimínguez', 'SL')); assert.equal(f('J', 'Nadie', 'PI'), null);
});
test('mientras se juega el Super Rugby Américas no están en su club, y vuelven todos juntos', () => {
    let c = start('ar-tala-rugby-club'); const n = gone(c).length, names = gone(c).map((p) => p.id).sort();
    assert.ok(n >= 5, `${n} afuera`); assert.ok(c.squad.every((p) => !franchiseOf(p) || p.sel === SRA)); assert.ok(gone(c).every((p) => p.inj === sraLeft(c) && awayWord(p) === 'Super Rugby'));
    assert.ok(c.news.some((q) => /^Están en el Super Rugby Américas hasta la fecha \d+: /.test(q))); assert.ok(ready(c)); assert.ok(sound(c));
    const total = c.cal.filter((d) => d.k === 'liga').length; let played = 0, weak = levelOf(c, ME);
    while (sraLeft(c)) {
        assert.deepEqual(gone(c).map((p) => p.id).sort(), names); assert.ok(ready(c)); assert.ok(gone(c).every((p) => p.pj === 0)); assert.ok(!teamFor(c, ME).players.slice(0, 15).some((p) => franchiseOf(p)));
        assert.equal(others(c, false, (t) => t.id === 'sra')[0].champion ?? null, null); const copy = unpackCareer(packCareer(c), 'rugby'); assert.ok(copy.ok); assert.deepEqual(copy.career, JSON.parse(JSON.stringify(c)));
        if (c.cal[c.day].k === 'liga') played++; weak = levelOf(c, ME); c = day(c);
    }
    assert.equal(played, Math.ceil(total / 2), 'la primera mitad del torneo'); assert.equal(gone(c).length, 0); assert.ok(c.news.some((q) => q.startsWith('Terminó el Super Rugby Américas. Ya están disponibles: ')));
    assert.ok(levelOf(c, ME) > weak, `${weak} a ${levelOf(c, ME)}`); assert.ok(c.squad.slice(0, 15).filter((p) => names.includes(p.id)).length >= 3, 'vuelven al equipo');
    assert.ok(others(c, false, (t) => t.id === 'sra')[0].champion, 'el torneo ya tiene campeón');
    while (!c.closed) { c = day(c); assert.equal(gone(c).length, 0); } const next = nextSeason(c); assert.ok(gone(next).length > 0, 'el año que viene se van de nuevo'); assert.deepEqual(nextSeason(c), next);
});
test('dura la primera mitad del regional en su formato de siempre; las fechas que se agregan se juegan con todos', () => {
    // El Super Rugby Américas de hoy: catorce fechas y tres de playoffs, que son de seis.
    assert.equal(sraRounds(17, 26, 26), 13); assert.equal(sraRounds(17, 18, 18), 9); assert.equal(sraRounds(17, 13, 26), 7, 'la temporada corta'); assert.equal(sraRounds(17, 30, 15), 8, 'se le sumó una rueda'); assert.equal(sraRounds(17, 34, 34), 13, 'nunca más fines de semana de los que tiene');
    assert.equal(sraRounds(30, 26, 26), 26, 'si se duplicara, taparía el año entero');
    const until = (c: Career) => c.cal.slice(0, sraLeft(c)).filter((d) => d.k === 'liga').length, all = (c: Career) => c.cal.filter((d) => d.k === 'liga').length;
    const top = start('ar-club-newman'), short = newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-club-newman')! }, from: 'ar-club-newman', league: 'ar-urba-top14', seed: 5, short: true });
    assert.deepEqual([until(top), all(top)], [13, 26]); assert.deepEqual([until(short), all(short)], [7, 13]);
    // La de Entre Ríos es a una rueda: jugada a dos, vuelven en la misma fecha.
    const id = leagueById('rugby', 'ar-litoral-entre-rios')!.clubs[0], er = (one: boolean) => newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league: 'ar-litoral-entre-rios', seed: 5, short: one });
    assert.deepEqual([until(er(true)), all(er(true))], [8, 15]); const dos = editTour(er(false), { league: 'ar-litoral-entre-rios', fmt: { laps: 2 }, add: [], out: [] }); assert.deepEqual([until(dos), all(dos)], [8, 30]);
    // En el NOA el año son dos torneos: se pierden el primero y para el Regional ya están.
    let c = start('ar-tucuman-lawn-tennis'); assert.ok(c.real!.noa); assert.ok(gone(c).length > 0); assert.equal(until(c), all(c));
    for (let n = 0; c.real!.noa!.stage === 1 && n < 60; n++) c = day(c); assert.equal(c.real!.noa!.stage, 2); assert.equal(gone(c).length, 0);
});
test('a los rivales les pasa lo mismo: esos no entran a la cancha y el equipo baja', () => {
    let c = start('ar-club-newman'); const id = c.divs[c.div].filter((q) => q !== ME).sort((a, b) => lent(c, b).length - lent(c, a).length || a.localeCompare(b))[0], away = lent(c, id).map((p) => `${p.first} ${p.last}`);
    assert.ok(away.length > 1, `${id} ${away.length}`); const today = dayTeam(c, id); assert.equal(today.players.length, teamFor(c, id).players.length); assert.ok(!today.players.some((p) => away.includes(`${p.first} ${p.last}`)));
    assert.ok(!onPitch(c, ME, id).away.players.some((p) => away.includes(`${p.first} ${p.last}`))); assert.ok(facing(c, id) <= levelOf(c, id)); assert.equal(new Set(today.players.map((p) => p.id)).size, today.players.length);
    while (sraLeft(c)) c = day(c); assert.deepEqual(dayTeam(c, id), teamFor(c, id)); assert.equal(facing(c, id), levelOf(c, id));
});
test('no le toca a quien dirige una franquicia, a otras ligas ni al femenino', () => {
    for (const id of ['club-pampas', 'club-saracens', leagueById('rugby', 'af-nea')!.clubs[0]]) { const c = start(findClub('rugby', id) ? id : leagueById('rugby', 'sra')!.clubs[0]); assert.equal(sraLeft(c), 0, id); assert.equal(gone(c).length, 0, id); }
});
for (const part of [0, 1]) test(`ningún club se queda sin equipo ni con gente fuera de sus puestos por eso (${part + 1})`, () => {
    for (const id of WITH.filter((_, i) => i % 2 === part)) {
        const c = start(id), out = gone(c).length, slots = slotsOf('rugby', c.tactics.formation); assert.ok(ready(c), id); assert.ok(sound(c), id);
        assert.ok(c.squad.length - out >= minSquad('rugby'), `${id} ${c.squad.length - out}`);
        slots.forEach((s, i) => { if (!juegaDe(c.squad[i], s.pos)) assert.ok(c.squad.filter((p) => p.pos === s.pos && !p.inj).length < slots.filter((q) => q.pos === s.pos).length, `${id}: ${c.squad[i].pos} de ${s.pos}`); });
        for (const p of slots.map((s) => s.pos)) assert.ok(c.squad.filter((q) => q.pos === p && !q.inj).length >= slots.filter((s) => s.pos === p).length, `${id}: faltan ${p}`);
        assert.ok(clubOf(c, ME).name);
    }
});
