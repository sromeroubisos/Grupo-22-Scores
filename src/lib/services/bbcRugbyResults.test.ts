import test from 'node:test';
import assert from 'node:assert/strict';

import { completarConBbc, mismoClub, parseBbcResults } from './bbcRugbyResults.ts';
import type { WrLeagueMatch } from './worldRugbyLeagues.ts';

const evento = (home: string, hs: string, away: string, as: string, period = 'FT') => ({
    startDateTime: '2027-01-01T15:00:00.000+00:00',
    status: period === 'FT' ? 'PostEvent' : 'MidEvent',
    period,
    tournament: { urn: 'urn:bbc:sportsdata:rugby-union:tournament:the-english-championship' },
    home: { fullName: home, score: hs },
    away: { fullName: away, score: as },
});

const pagina = (eventos: unknown[]) =>
    `<script>window.__INITIAL_DATA__=${JSON.stringify(JSON.stringify({ data: { grupos: [{ events: eventos }] } }))};</script>`;

const partido: WrLeagueMatch = {
    id: 'wr-match-x',
    tournamentId: 'wr-liga-english-championship',
    tournamentName: 'Championship',
    country: 'Inglaterra',
    kickoffIso: '2027-01-01T15:00:00.000Z',
    status: 'scheduled',
    home: { id: 'wr-team-1', name: 'Hartpury University RFC', score: null },
    away: { id: 'wr-team-2', name: 'Doncaster Knights', score: null },
    venue: null,
    roundLabel: null,
};

test('BBC: solo salen los terminados', () => {
    const r = parseBbcResults(pagina([evento('Hartpury RFC', '12', 'Doncaster', '36'), evento('A', '3', 'B', '0', '2H')]));
    assert.equal(r.length, 1);
    assert.deepEqual([r[0].home, r[0].homeScore, r[0].awayScore, r[0].day], ['Hartpury RFC', 12, 36, '2027-01-01']);
});

test('BBC: una pagina sin datos es un error, no una fecha vacia', () => {
    assert.throws(() => parseBbcResults('<html></html>'));
});

test('BBC: el mismo club con el nombre corto', () => {
    assert.ok(mismoClub('Doncaster Knights', 'Doncaster'));
    assert.ok(mismoClub('Hartpury University RFC', 'Hartpury RFC'));
    assert.ok(!mismoClub('Bristol', 'Bedford Blues'));
    assert.ok(!mismoClub('', 'Bedford Blues'));
});

test('BBC: completa el partido sin cerrar y respeta local y visitante', () => {
    const r = parseBbcResults(pagina([evento('Hartpury RFC', '12', 'Doncaster', '36')]));
    const [m] = completarConBbc([partido], 'the-english-championship', r);
    assert.deepEqual([m.status, m.home.score, m.away.score], ['final', 12, 36]);
    assert.equal(completarConBbc([{ ...partido, home: partido.away, away: partido.home }], 'the-english-championship', r).length, 0);
    assert.equal(completarConBbc([partido], 'otro-torneo', r).length, 0);
});
