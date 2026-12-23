import test from 'node:test';
import assert from 'node:assert/strict';
import { leagueById, systemOf, zoneOf } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { FIRST, regional } from '../season/noa.ts';
import { advance, autoLineup, divisionName, ME, newCareer, nextMatch, nextSeason, others, simulateMine, stamina, standings, type Career } from '../season/club.ts';

const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const start = (id: string, league: string, seed = 7) => { const club = findClub('rugby', id)!; return newCareer({ sport: 'rugby', gender: 'm', club, from: club.id, league, seed }); };
const until = (c: Career, end: (c: Career) => boolean) => { for (let i = 0; !end(c) && i < 200; i++) c = day(c); assert.ok(end(c)); return c; };
const all = FIRST.flat();

test('el catálogo del NOA está completo', () => {
    const sys = systemOf('rugby', 'ar-noa-desarrollo');
    assert.deepEqual(sys.map((l) => l.id), ['ar-noa-a', 'ar-noa-b', 'ar-noa-c', 'ar-noa-desarrollo']);
    assert.deepEqual(sys.flatMap((l) => l.clubs).sort(), all.slice().sort());
    assert.equal(new Set(all).size, 32);
    for (const id of all) assert.ok(findClub('rugby', id), id);
    assert.ok(/Tucumán/.test(zoneOf('ar-huirapuca'))); assert.equal(zoneOf('nat-arg'), '');
    assert.ok(leagueById('rugby', 'ar-noa-a')!.clubs.includes('ar-los-tarcos'));
});
test('el Regional siempre tiene diez, ocho y ocho, sin repetidos', () => {
    for (let q = 4; q <= 9; q++) for (let b = 1; b <= 3; b++) {
        const r = regional({ stage: 1, q, b }, FIRST);
        assert.deepEqual(r.map((d) => d.length), [10, 8, 8, 6], `${q} y ${b}`); assert.equal(new Set(r.flat()).size, 32);
    }
});
test('primero el Anual y después el Regional que toca por el puesto', () => {
    let c = start('ar-los-tarcos', 'ar-noa-a');
    assert.equal(divisionName(c.div, c), 'Anual Tucumano');
    let last = 0; c = until(c, (q) => { if (q.real!.noa!.stage === 1) last = standings(q).findIndex((r) => r.id === ME) + 1; return q.real!.noa!.stage === 2; });
    const f = c.real!.noa!.first!; assert.equal(f.pos, last);
    assert.equal(divisionName(c.div, c), f.pos <= 8 ? 'Regional del NOA A' : 'Regional del NOA B');
    assert.equal(c.results.length, 0); assert.ok(c.news.some((q) => q.startsWith('Ahora empieza')));
    const past = others(c).filter((t) => t.group === 'tuya' && t.tier >= 4);
    assert.deepEqual(past.map((t) => t.name), ['Anual Tucumano', 'Liga Norte Grande', 'Desarrollo de Tucumán', 'Clasificatorio de Jujuy y Santiago']);
    assert.ok(past.every((t) => t.champion && t.rows.every((r) => r.pj > 0)));
    // La Liga Norte Grande: siete fechas todos y cinco más los seis primeros.
    assert.deepEqual(past[1].rows.map((r) => r.pj).sort((a, b) => a - b), [7, 7, 12, 12, 12, 12, 12, 12]);
    // Los que entraron al A son los que decía la tabla.
    const A = c.divs[0]; for (const r of past[1].rows.slice(0, 2)) assert.ok(A.includes(r.id));
});
test('en cada torneo del NOA se juegan tres años enteros, y una copia se abre igual', () => {
    for (const [id, league] of [['ar-tucuman-rugby-club', 'ar-noa-a'], ['ar-santiago-rugby-club', 'ar-noa-b'], ['ar-noa-suri', 'ar-noa-c'], ['ar-tuc-cobras', 'ar-noa-desarrollo']]) {
        let c = start(id, league, 11), re = false;
        for (let y = 0; y < 3; y++) {
            c = until(c, (q) => { re ||= nextMatch(q)?.kind === 'reclas'; return !!q.closed; });
            assert.ok(c.closed!.pre, id); assert.equal(c.real!.noa!.re!.results.length, 6);
            const back = unpackCareer(packCareer(c), 'rugby'); assert.ok(back.ok, id);
            c = nextSeason(c);
            assert.equal(c.real!.noa!.stage, 1); assert.deepEqual(c.divs.map((d) => d.length), [0, 0, 0, 0, 9, 8, 12, 3]); assert.equal(new Set(c.divs.flat()).size, 32);
        }
    }
});
test('una partida de antes, con la pirámide vieja, pasa al año en dos etapas', () => {
    const c = until(start('ar-huirapuca', 'ar-noa-a'), (q) => !!q.closed), old = structuredClone(c);
    old.real!.tiers = old.real!.tiers.slice(0, 4); old.divs = old.divs.slice(0, 4); delete old.real!.noa; delete old.closed!.pre;
    const n = nextSeason(old); assert.equal(n.real!.noa!.stage, 1); assert.equal(divisionName(n.div, n), 'Anual Tucumano'); assert.ok(n.divs[4].includes(ME) && !n.divs.flat().includes('ar-huirapuca'));
});
test('el que tiene resistencia aguanta más partidos, y salir antes cansa menos', () => {
    const c = start('ar-los-tarcos', 'ar-noa-a'), p = c.squad[0], with_ = (res: number) => stamina(c, { ...p, min: 0, sk: { ...p.sk, res } });
    assert.ok(with_(50) >= 3 && with_(50) <= 5, String(with_(50))); assert.equal(with_(95), 12); assert.ok(with_(75) > with_(50));
    const r = simulateMine(c), id = c.squad[5].id, run = (k: number) => advance(c, { ...r.played, mins: { ...r.played.mins, [id]: k } }).squad.find((q) => q.id === id)!;
    assert.ok(run(0.5).energy > run(1).energy); assert.equal(run(0.5).min, 0.5);
});
