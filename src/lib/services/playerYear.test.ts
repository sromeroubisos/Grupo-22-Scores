import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PlayerProfileMatch } from './localPlayerProfile.ts';
import { buildPlayerYear, rivalCount, scoreOf, yearHeadline } from './playerYear.ts';
import { emptyMatchStats } from './playerProfileAggregate.ts';

function match(id: string, date: string, extra: Partial<PlayerProfileMatch> = {}): PlayerProfileMatch {
    return {
        id,
        date,
        status: 'final',
        venue: null,
        tournamentId: 't1',
        tournamentName: 'Torneo',
        home: { id: 'propio', name: 'Propio', shortName: null, score: 20 },
        away: { id: `rival-${id}`, name: 'Rival', shortName: null, score: 10 },
        side: 'home',
        role: 'starter',
        number: 10,
        isCaptain: false,
        result: 'win',
        points: 0,
        events: [],
        stats: emptyMatchStats(),
        subbedOn: null,
        subbedOff: null,
        minutes: null,
        ...extra,
    };
}

test('toma el último año jugado y ordena del primero al último', () => {
    const year = buildPlayerYear([
        match('c', '2026-09-01'),
        match('a', '2025-05-01'),
        match('b', '2026-03-01'),
    ]);
    assert.equal(year?.year, '2026');
    assert.deepEqual(year?.matches.map((m) => m.id), ['b', 'c']);
});

test('lo que no se jugó no cuenta, ni siquiera para elegir el año', () => {
    const year = buildPlayerYear([
        match('a', '2026-05-01'),
        match('b', '2027-03-01', { status: 'scheduled' }),
        match('c', '2026-06-01', { status: 'suspended' }),
    ]);
    assert.equal(year?.year, '2026');
    assert.deepEqual(year?.matches.map((m) => m.id), ['a']);
    assert.equal(buildPlayerYear([match('d', '2027-03-01', { status: 'scheduled' })]), null);
});

test('los torneos van por cantidad de partidos', () => {
    const year = buildPlayerYear([
        match('a', '2026-03-01', { tournamentId: 't2', tournamentName: 'Seven' }),
        match('b', '2026-04-01'),
        match('c', '2026-05-01'),
    ]);
    assert.deepEqual(year?.competitions.map((c) => [c.name, c.matches.length]), [['Torneo', 2], ['Seven', 1]]);
});

test('el marcador va con el propio primero', () => {
    assert.equal(scoreOf(match('a', '2026-03-01', { side: 'away' })), '10-20');
    assert.equal(scoreOf(match('b', '2026-03-01', { side: null })), null);
});

test('la frase del año: tries, después puntos, después partidos', () => {
    const conTry = { stats: { ...emptyMatchStats(), tries: 2 }, points: 10 };
    assert.equal(
        yearHeadline([match('a', '2026-03-01', conTry), match('b', '2026-04-01', conTry), match('c', '2026-05-01')]),
        '4 tries ante 2 rivales.',
    );
    assert.equal(yearHeadline([match('a', '2026-03-01', { points: 3 })]), '3 puntos en 1 partido.');
    assert.equal(yearHeadline([match('a', '2026-03-01')]), '1 partido, 1 ganado.');
    assert.equal(yearHeadline([match('a', '2026-03-01', { result: 'loss' })]), '1 partido en el año.');
    assert.equal(rivalCount([match('a', '2026-03-01'), match('a', '2026-04-01')]), 1);
});
