import test from 'node:test';
import assert from 'node:assert/strict';

import { fihSportradarState, mergeFihWithSportradar } from './fihSportradarMerge.ts';
import {
    parseSportradarFixtures,
    parseSportradarLeaders,
    parseSportradarMatchDetail,
    parseSportradarStandings,
    type FihSportradarFixture,
} from './fihMatchDataParser.ts';
import type { FihMatchRow } from './fihHockeyParser.ts';

/**
 * Los casos son los del 8/12/2026, primer día de la Pro League 2026-27 en
 * Córdoba, medidos contra las dos fuentes (ver la cabecera de
 * `fihSportradarMerge.ts`).
 */

function altiusRow(number: number, altiusId: string, home: string, away: string, startsAtIso: string): FihMatchRow {
    return {
        number,
        startsAtIso,
        dateTimeRaw: '',
        homeCode: home,
        awayCode: away,
        homeName: home,
        awayName: away,
        pool: null,
        stageName: 'Fase regular',
        homeGoals: null,
        awayGoals: null,
        shootout: null,
        scoreline: '-',
        status: 'Upcoming',
        state: 'scheduled',
        venue: 'EM - Pitch 1 - Estadio Municipal de Hockey, Cordoba (ARG)',
        altiusId,
        url: null,
    };
}

function srFixture(fixtureId: string, home: string, away: string, startsAtIso: string, extra: Partial<FihSportradarFixture> = {}): FihSportradarFixture {
    return {
        fixtureId,
        startsAtIso,
        pool: 'RR',
        homeCode: home,
        awayCode: away,
        status: 'SCHEDULED',
        statusLabel: 'Scheduled',
        homeScore: null,
        awayScore: null,
        shootout: null,
        venue: 'Estadio Soledad García, Córdoba (ARG)',
        ...extra,
    };
}

// Altius: hora "19:00 Europe/Madrid" (= 18:00 UTC) y el orden ARG-GBR, ARG-FRA.
const ALTIUS = [
    altiusRow(1, '23275', 'FRA', 'GBR', '2026-12-08T18:00:00.000Z'),
    altiusRow(3, '23280', 'ARG', 'GBR', '2026-12-09T18:00:00.000Z'),
    altiusRow(2, '23282', 'ARG', 'FRA', '2026-12-10T18:00:00.000Z'),
    altiusRow(4, '23285', 'GBR', 'FRA', '2026-12-11T18:00:00.000Z'),
    altiusRow(5, '23286', 'ARG', 'GBR', '2026-12-12T18:00:00.000Z'),
    altiusRow(6, '23288', 'ARG', 'FRA', '2026-12-13T18:00:00.000Z'),
];

// Sportradar: 22:00 UTC, el primero ya firmado, y ARG-FRA antes que ARG-GBR.
const SPORTRADAR = [
    srFixture('sr-1', 'FRA', 'GBR', '2026-12-08T22:00:00Z', {
        status: 'CONFIRMED', statusLabel: 'Final', homeScore: 2, awayScore: 3,
    }),
    srFixture('sr-2', 'ARG', 'FRA', '2026-12-09T22:00:00Z'),
    srFixture('sr-3', 'ARG', 'GBR', '2026-12-10T22:00:00Z'),
    srFixture('sr-4', 'GBR', 'FRA', '2026-12-11T22:00:00Z'),
    srFixture('sr-5', 'ARG', 'FRA', '2026-12-12T22:00:00Z'),
    srFixture('sr-6', 'ARG', 'GBR', '2026-12-13T22:00:00Z'),
];

test('el resultado que Altius no cargó llega de Sportradar', () => {
    const { rows } = mergeFihWithSportradar(ALTIUS, SPORTRADAR);
    const opener = rows.find((row) => row.altiusId === '23275')!;
    assert.equal(opener.state, 'final');
    assert.equal(opener.homeGoals, 2);
    assert.equal(opener.awayGoals, 3);
    assert.equal(opener.scoreline, '2 - 3');
    assert.equal(opener.srFixtureId, 'sr-1');
});

test('la hora es la de Sportradar, no la de Altius con el huso de la competencia', () => {
    const { rows } = mergeFihWithSportradar(ALTIUS, SPORTRADAR);
    assert.equal(rows.find((row) => row.altiusId === '23275')!.startsAtIso, '2026-12-08T22:00:00Z');
    assert.equal(rows.find((row) => row.altiusId === '23275')!.venue, 'Estadio Soledad García, Córdoba (ARG)');
});

test('el cruce es por par y número de enfrentamiento, no por fecha', () => {
    const { rows, unmatched } = mergeFihWithSportradar(ALTIUS, SPORTRADAR);
    assert.equal(unmatched.length, 0);
    // El primer ARG-GBR de Altius (el 9) es el primero de Sportradar (el 10).
    const firstArgGbr = rows.find((row) => row.altiusId === '23280')!;
    assert.equal(firstArgGbr.srFixtureId, 'sr-3');
    assert.equal(firstArgGbr.startsAtIso, '2026-12-10T22:00:00Z');
    const secondArgFra = rows.find((row) => row.altiusId === '23288')!;
    assert.equal(secondArgFra.srFixtureId, 'sr-5');
    // El id de Altius —la URL del partido en la app— no cambia nunca.
    assert.deepEqual(rows.map((row) => row.altiusId), ALTIUS.map((row) => row.altiusId));
});

test('si Sportradar pone al revés local y visitante, el marcador se da vuelta con ellos', () => {
    const { rows } = mergeFihWithSportradar(
        [altiusRow(1, '1', 'FRA', 'GBR', '2026-12-08T18:00:00.000Z')],
        [srFixture('x', 'GBR', 'FRA', '2026-12-08T22:00:00Z', { status: 'CONFIRMED', homeScore: 3, awayScore: 2 })],
    );
    assert.equal(rows[0].homeCode, 'GBR');
    assert.equal(rows[0].homeName, 'Gran Bretaña');
    assert.equal(rows[0].homeGoals, 3);
    assert.equal(rows[0].awayName, 'Francia');
});

test('un partido de Sportradar sin fila en Altius se reporta, no se inventa', () => {
    const { rows, unmatched } = mergeFihWithSportradar(
        ALTIUS.slice(0, 1),
        [...SPORTRADAR.slice(0, 1), srFixture('extra', 'NED', 'BEL', '2026-12-14T13:30:00Z')],
    );
    assert.equal(rows.length, 1);
    assert.deepEqual(unmatched.map((fixture) => fixture.fixtureId), ['extra']);
});

test('sin grilla de Sportradar queda Altius tal cual', () => {
    assert.deepEqual(mergeFihWithSportradar(ALTIUS, []).rows, ALTIUS);
});

test('el estado de Sportradar: lo desconocido después del inicio es partido en juego', () => {
    assert.equal(fihSportradarState('CONFIRMED'), 'final');
    assert.equal(fihSportradarState('SCHEDULED'), 'scheduled');
    assert.equal(fihSportradarState('POSTPONED'), 'postponed');
    assert.equal(fihSportradarState('CANCELLED'), 'cancelled');
    assert.equal(fihSportradarState('IN_PROGRESS'), 'live');
    assert.equal(fihSportradarState('BREAK'), 'live');
});

test('un partido en juego muestra el marcador parcial y el reloj de Sportradar', () => {
    const { rows } = mergeFihWithSportradar(
        [altiusRow(2, '23282', 'ARG', 'FRA', '2026-12-10T18:00:00.000Z')],
        [srFixture('y', 'ARG', 'FRA', '2026-12-09T22:00:00Z', { status: 'IN_PROGRESS', statusLabel: 'Q2', homeScore: 1, awayScore: null })],
    );
    assert.equal(rows[0].state, 'live');
    assert.equal(rows[0].status, 'Q2');
    assert.equal(rows[0].homeGoals, 1);
    assert.equal(rows[0].awayGoals, 0, 'un lado sin goles todavía es 0, no "sin dato"');
});

// --------------------------------------------------------------------------
// Los parsers de Sportradar, con la forma real de su JSON
// --------------------------------------------------------------------------

test('la grilla trae marcador, estado legible y sede', () => {
    const [fixture] = parseSportradarFixtures({
        data: {
            fixtures: [{
                fixtureId: 'cd2b1e77-c16a-11f1-8783-2543c83945fd',
                startTimeUTC: '2026-12-08T22:00:00',
                pool: 'RR',
                status: { label: 'Final', value: 'CONFIRMED' },
                venue: 'Estadio Soledad García, Córdoba (ARG)',
                competitors: [
                    { code: 'FRA', isHome: true, score: '2', secondaryScore: null },
                    { code: 'GBR', isHome: false, score: '3', secondaryScore: null },
                ],
            }],
        },
    });
    assert.equal(fixture.startsAtIso, '2026-12-08T22:00:00Z');
    assert.equal(fixture.status, 'CONFIRMED');
    assert.equal(fixture.statusLabel, 'Final');
    assert.equal(fixture.homeScore, 2);
    assert.equal(fixture.awayScore, 3);
    assert.equal(fixture.shootout, null);
    assert.equal(fixture.venue, 'Estadio Soledad García, Córdoba (ARG)');
});

test('antes de empezar el score vacío es null, no 0', () => {
    const [fixture] = parseSportradarFixtures({
        data: { fixtures: [{ fixtureId: 'a', status: { value: 'SCHEDULED' }, competitors: [{ code: 'ARG', isHome: true, score: '' }, { code: 'FRA', score: '' }] }] },
    });
    assert.equal(fixture.homeScore, null);
    assert.equal(fixture.awayScore, null);
});

test('la tabla de Sportradar', () => {
    const [group] = parseSportradarStandings({
        data: {
            standings: [{
                label: 'RR',
                rows: [{
                    position: 1,
                    team: { name: 'Great Britain' },
                    results: { played: 1, wins: 1, draws: 0, losses: 0, scoredFor: 3, scoredAgainst: 2, pointDifference: 1, standingPoints: 3 },
                }],
            }],
        },
    });
    assert.equal(group.name, 'RR');
    assert.deepEqual(group.rows[0], {
        position: 1, teamName: 'Great Britain', played: 1, wins: 1, draws: 0, losses: 0,
        goalsFor: 3, goalsAgainst: 2, goalDifference: 1, points: 3,
    });
});

test('los líderes de la temporada, por estadística', () => {
    const boards = parseSportradarLeaders({
        data: {
            statistics: [{
                header: { code: 'Goals Scored', key: 'goalsScored', name: 'GS' },
                data: [{
                    entity: { name: 'GBR' },
                    person: { name: 'S. Thomas', personId: '0c4fafce', imageURL: 'https://img/x.png' },
                    value: 1,
                }],
            }],
        },
    });
    assert.equal(boards[0].key, 'goalsScored');
    assert.deepEqual(boards[0].rows[0], { personId: '0c4fafce', name: 'S. Thomas', teamCode: 'GBR', imageUrl: 'https://img/x.png', value: 1 });
});

test('el detalle de la Pro League trae cuartos y cronología en periodData como lista', () => {
    // Recorte real de FRA 2-3 GBR (8/12): sin `matchEvents` en el banner.
    const FRA = '812d4c23-4727-11ef-b4ce-ffae7c73f6b4';
    const GBR = '8159cdde-4727-11ef-a0ba-ffae7c73f6b4';
    const quarter = (periodId: number, score: [number, number], events: unknown[]) => ({
        periodId,
        started: true,
        ended: true,
        durationMinutes: 15,
        elapsedMinutesBeforePeriod: (periodId - 1) * 15,
        labels: { shortLabel: `Q${periodId}` },
        teamScore: { [FRA]: score[0], [GBR]: score[1] },
        bannerMatchEvents: events,
    });
    const payload = {
        data: {
            banner: { fixture: { competitors: [
                { entityId: FRA, isHome: true, name: 'France' },
                { entityId: GBR, isHome: false, name: 'Great Britain' },
            ] } },
            periodData: [
                quarter(1, [2, 0], [
                    { eventId: 'g1', eventType: 'goal', clock: 'PT12M34S', entityId: FRA, name: 'CLÉMENT Timothée', bib: '28', scores: { [FRA]: 1, [GBR]: 0 } },
                    { eventId: 'pc1', eventType: 'penaltyCorner', clock: 'PT3M6S', entityId: FRA, scores: { [FRA]: 1, [GBR]: 0 } },
                ]),
                quarter(2, [0, 0], []),
                quarter(3, [0, 2], []),
                quarter(4, [0, 1], [
                    { eventId: 'y1', eventType: 'yellowCard', clock: 'PT3M17S', entityId: GBR, scores: { [FRA]: 2, [GBR]: 3 } },
                ]),
            ],
        },
    };

    const detail = parseSportradarMatchDetail(payload);
    assert.deepEqual(
        detail.periods.map((row) => [row.period, row.home, row.away]),
        [['Q1', 2, 0], ['Q2', 0, 0], ['Q3', 0, 2], ['Q4', 0, 1]],
    );
    const goal = detail.events.find((event) => event.id === 'g1');
    assert.equal(goal?.team, 'home');
    assert.equal(goal?.minute, 2); // reloj regresivo: 15:00 - 12:34
    assert.equal(goal?.player, 'CLÉMENT Timothée');
    const card = detail.events.find((event) => event.id === 'y1');
    assert.equal(card?.team, 'away');
    assert.equal(card?.minute, 57);
});
