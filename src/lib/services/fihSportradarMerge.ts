/**
 * La Pro League en vivo: el fixture de Altius corregido por Sportradar.
 *
 * Medido el 8/12/2026, primer día de la temporada 2026-27 (Córdoba):
 *
 *  · Altius publica las 72 filas con `data-timezone="Europe/Madrid"` —el huso
 *    de la competencia, no el de la sede—. Francia-Gran Bretaña figuraba a las
 *    18:00 UTC y se jugó a las 22:00 UTC (19:00 en Córdoba).
 *  · Dos horas después del final, Altius seguía diciendo "Upcoming" y sin
 *    marcador, con la tabla en cero. Sportradar ya tenía el 2-3 CONFIRMED, la
 *    planilla, las estadísticas y la tabla actualizada: es el sistema que carga
 *    la mesa en la Pro League.
 *  · Las dos fuentes no coinciden ni en el ORDEN de los partidos de una sede
 *    (Altius: ARG-GBR el 9; Sportradar: ARG-FRA el 9).
 *
 * Así que en la Pro League manda Sportradar en hora, estado, marcador, local y
 * sede. De Altius queda el esqueleto: el id del partido —que es la URL de la
 * app y la llave del historial entre selecciones— y su número.
 *
 * EL CRUCE es por par de equipos y número de enfrentamiento: el primer
 * Argentina-Gran Bretaña de Altius es el primero de Sportradar, el segundo es
 * el segundo. No usa la fecha, que es justo lo que no coincide. En la Pro
 * League cada par se cruza exactamente dos veces por temporada, así que el
 * orden alcanza y sobra.
 *
 * Módulo puro: entra dato, sale dato. Imports de valor relativos y con
 * extensión porque `node --test` corre sin el resolver de alias de Next.
 */

import type { MatchStatus } from '@/types/match';
import type { FihSportradarFixture } from './fihMatchDataParser.ts';
import { fihTeamNameFromCode, type FihMatchRow } from './fihHockeyParser.ts';

/** Estados de Sportradar que dicen "terminó". CONFIRMED es la planilla firmada. */
const SR_FINAL = new Set(['CONFIRMED', 'FINISHED', 'ENDED', 'COMPLETE', 'COMPLETED', 'UNCONFIRMED', 'FINAL']);
const SR_SCHEDULED = new Set(['', 'SCHEDULED', 'NOT_STARTED', 'TBC', 'PENDING', 'UPCOMING', 'DELAYED']);
const SR_POSTPONED = new Set(['POSTPONED', 'SUSPENDED', 'INTERRUPTED']);
const SR_CANCELLED = new Set(['CANCELLED', 'CANCELED', 'ABANDONED']);

/**
 * El estado de un partido según Sportradar. Lo que no es programado, final,
 * suspendido ni cancelado es un partido en juego: así un código nuevo que no
 * conocemos ("IN_PROGRESS", "BREAK", "SHOOTOUT"…) se muestra en vivo en vez
 * de quedar como "por jugar" con la pelota rodando.
 */
export function fihSportradarState(status: string): MatchStatus {
    const token = status.trim().toUpperCase();
    if (SR_FINAL.has(token)) return 'final';
    if (SR_SCHEDULED.has(token)) return 'scheduled';
    if (SR_POSTPONED.has(token)) return 'postponed';
    if (SR_CANCELLED.has(token)) return 'cancelled';
    return 'live';
}

/** El par sin orden: el local de una fuente puede ser el visitante de la otra. */
function pairKey(homeCode: string | null | undefined, awayCode: string | null | undefined): string | null {
    const home = (homeCode || '').trim().toUpperCase();
    const away = (awayCode || '').trim().toUpperCase();
    if (!home || !away) return null;
    return [home, away].sort().join('-');
}

function byKickoff<T>(startsAt: (item: T) => string | null, tiebreak: (item: T) => number) {
    return (left: T, right: T) => {
        const a = startsAt(left) || '';
        const b = startsAt(right) || '';
        if (a !== b) return a < b ? -1 : 1;
        return tiebreak(left) - tiebreak(right);
    };
}

function groupByPair<T>(items: T[], key: (item: T) => string | null): Map<string, T[]> {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        const pair = key(item);
        if (!pair) continue;
        const list = groups.get(pair) ?? [];
        list.push(item);
        groups.set(pair, list);
    }
    return groups;
}

/** La fila de Altius con lo que sabe Sportradar encima. */
function overlay(row: FihMatchRow, fixture: FihSportradarFixture): FihMatchRow {
    const state = fihSportradarState(fixture.status);
    // El local es el de Sportradar: es el que va a firmar la planilla y el que
    // ordena el marcador. Si Altius los tenía al revés, se dan vuelta los dos.
    const homeCode = fixture.homeCode || row.homeCode;
    const awayCode = fixture.awayCode || row.awayCode;
    const swapped = homeCode !== row.homeCode;
    const played = state === 'live' || state === 'final';

    return {
        ...row,
        startsAtIso: fixture.startsAtIso || row.startsAtIso,
        homeCode,
        awayCode,
        homeName: homeCode ? fihTeamNameFromCode(homeCode) || homeCode : (swapped ? row.awayName : row.homeName),
        awayName: awayCode ? fihTeamNameFromCode(awayCode) || awayCode : (swapped ? row.homeName : row.awayName),
        homeGoals: played ? fixture.homeScore ?? 0 : null,
        awayGoals: played ? fixture.awayScore ?? 0 : null,
        shootout: played ? fixture.shootout : null,
        scoreline: played ? `${fixture.homeScore ?? 0} - ${fixture.awayScore ?? 0}` : '-',
        // El texto es el que lee el reloj del partido en juego (`fihLiveLabel`).
        status: fixture.statusLabel || fixture.status || row.status,
        state,
        venue: fixture.venue || row.venue,
        srFixtureId: fixture.fixtureId,
    };
}

/**
 * El fixture de Altius con hora, estado, marcador y sede de Sportradar.
 *
 * Una fila de Altius que no encuentra pareja se queda como está (mejor un
 * partido con la hora de Altius que un partido menos). Un partido de
 * Sportradar sin fila en Altius no entra: sin id de Altius no hay URL estable
 * para él, y se cuenta en `unmatched` para que se vea en el log.
 */
export function mergeFihWithSportradar(
    rows: FihMatchRow[],
    fixtures: FihSportradarFixture[],
): { rows: FihMatchRow[]; unmatched: FihSportradarFixture[] } {
    if (fixtures.length === 0) return { rows, unmatched: [] };

    const fixturesByPair = groupByPair(fixtures, (fixture) => pairKey(fixture.homeCode, fixture.awayCode));
    const rowsByPair = groupByPair(rows, (row) => pairKey(row.homeCode, row.awayCode));

    const merged = new Map<FihMatchRow, FihMatchRow>();
    const unmatched: FihSportradarFixture[] = [];

    for (const [pair, pairFixtures] of fixturesByPair) {
        const orderedFixtures = [...pairFixtures].sort(byKickoff((f) => f.startsAtIso, () => 0));
        const orderedRows = [...(rowsByPair.get(pair) ?? [])].sort(byKickoff((r) => r.startsAtIso, (r) => r.number ?? 0));

        orderedFixtures.forEach((fixture, index) => {
            const row = orderedRows[index];
            if (row) merged.set(row, overlay(row, fixture));
            else unmatched.push(fixture);
        });
    }

    return {
        rows: rows.map((row) => merged.get(row) ?? row),
        unmatched,
    };
}
