// Plegar el partido que viene por dos fuentes, SIN plegar la ida y la vuelta.
//
// El caso real: Argentina-Australia del 29/8/2026 aparecía dos veces en la portada,
// una por rugbyarchive y otra por el proveedor vivo, con tres horas de diferencia.
//
// Y el caso que NO hay que romper: rugbyarchive carga ida y vuelta con la MISMA
// fecha cuando el original no la precisa (Bayonne-Biarritz 1975 está dos veces, 6-3
// y 17-6, y son dos partidos). Un plegado por "mismo día + mismo par" a secas se
// come uno de los dos. Por eso la regla exige UNA FILA DE CADA FUENTE.

import test from 'node:test';
import assert from 'node:assert/strict';

import { dedupeCrossSourceMatches, hasStaleRowsNeedingRepair, buildFeedMatchIdentity, dropSupersededMatches, dropFlashScoreCopiaDeTorneoPropio, dropFlashScoreProgramadosVencidos } from './matchFeedDedupe.ts';

const partido = (id: string, dateTime: string, home: string, away: string) => ({
    id, dateTime, homeTeam: { name: home }, awayTeam: { name: away },
});

test('el mismo partido en las dos fuentes queda una vez, y gana el proveedor vivo', () => {
    const feed = [
        partido('ra-761228', '2026-08-29T12:00:00+00:00', 'Argentina', 'Australia'),
        partido('trgyZr5s', '2026-08-29T19:00:00+00:00', 'Argentina', 'Australia'),
    ];

    const plegado = dedupeCrossSourceMatches(feed);
    assert.equal(plegado.length, 1);
    // La del vivo trae la hora real (19:00) y el id navegable.
    assert.equal(plegado[0].id, 'trgyZr5s');
});

test('gana el vivo aunque el del archivo venga primero o segundo', () => {
    const vivo = partido('trgyZr5s', '2026-08-29T19:00:00+00:00', 'Argentina', 'Australia');
    const archivo = partido('ra-761228', '2026-08-29T12:00:00+00:00', 'Argentina', 'Australia');

    assert.equal(dedupeCrossSourceMatches([archivo, vivo])[0].id, 'trgyZr5s');
    assert.equal(dedupeCrossSourceMatches([vivo, archivo])[0].id, 'trgyZr5s');
});

test('cada fuente decide quién es local, y sigue siendo el mismo partido', () => {
    const plegado = dedupeCrossSourceMatches([
        partido('ra-761228', '2026-08-29T12:00:00+00:00', 'Australia', 'Argentina'),
        partido('trgyZr5s', '2026-08-29T19:00:00+00:00', 'Argentina', 'Australia'),
    ]);
    assert.equal(plegado.length, 1);
    assert.equal(plegado[0].id, 'trgyZr5s');
});

test('LA IDA Y LA VUELTA DEL ARCHIVO SOBREVIVEN LAS DOS', () => {
    // Dos filas de rugbyarchive, mismo día, mismo par: la fuente no precisó la
    // fecha. Son dos partidos reales y no se tocan.
    const plegado = dedupeCrossSourceMatches([
        partido('ra-100001', '1975-03-16T12:00:00+00:00', 'Bayonne', 'Biarritz'),
        partido('ra-100002', '1975-03-16T12:00:00+00:00', 'Bayonne', 'Biarritz'),
    ]);
    assert.equal(plegado.length, 2);
});

test('dos filas del proveedor vivo tampoco se pliegan', () => {
    const plegado = dedupeCrossSourceMatches([
        partido('aaaaaaaa', '2026-08-29T12:00:00+00:00', 'Wigan', 'Leeds'),
        partido('bbbbbbbb', '2026-08-29T19:00:00+00:00', 'Wigan', 'Leeds'),
    ]);
    assert.equal(plegado.length, 2);
});

test('partidos distintos no se tocan', () => {
    const feed = [
        partido('ra-761228', '2026-08-29T12:00:00+00:00', 'Argentina', 'Australia'),
        partido('trgyZr5s', '2026-08-30T19:00:00+00:00', 'Argentina', 'Australia'), // otro día
        partido('Aa25v5sK', '2026-08-29T14:05:00+00:00', 'South Africa', 'New Zealand'),
    ];
    assert.equal(dedupeCrossSourceMatches(feed).length, 3);
});

test('una fila sin fecha o sin nombres pasa de largo, no se descarta', () => {
    assert.equal(buildFeedMatchIdentity({ id: 'x', dateTime: 'no-es-fecha' }), null);
    assert.equal(buildFeedMatchIdentity({ id: 'x', dateTime: '2026-08-29T12:00:00Z' }), null);

    const feed = [
        { id: 'sinfecha', dateTime: 'nada', homeTeam: { name: 'A' }, awayTeam: { name: 'B' } },
        partido('ra-1', '2026-08-29T12:00:00+00:00', 'Argentina', 'Australia'),
    ];
    assert.equal(dedupeCrossSourceMatches(feed).length, 2);
});

test('el NPC de FlashScore convive con el feed hasta que RugbyPass trae el suyo', () => {
    const flashscore = {
        id: 'trgyZr5s',
        dateTime: '2026-09-06T02:05:00.000Z',
        homeTeam: { name: 'North Harbour' },
        awayTeam: { name: 'Northland' },
        tournamentId: 'jZAJkgK7',
        tournament: { id: 'jZAJkgK7', name: 'New Zealand: Bunnings NPC', country: 'Internacional' },
    };

    // Sin filas de RugbyPass, la de FlashScore TIENE que sobrevivir.
    assert.deepEqual(dedupeCrossSourceMatches([flashscore]).map((m) => m.id), ['trgyZr5s']);

    // Con la de RugbyPass presente, se queda solo esa.
    const rugbypass = {
        id: 'rp-950809',
        dateTime: '2026-09-06T02:05:00.000Z',
        homeTeam: { name: 'North Harbour' },
        awayTeam: { name: 'Northland' },
        tournamentId: 'rp-comp-208',
        tournament: { id: 'rp-comp-208', name: 'Hilux NPC', country: 'Nueva Zelanda' },
    };
    assert.deepEqual(
        dedupeCrossSourceMatches([flashscore, rugbypass]).map((m) => m.id),
        ['rp-950809']
    );
});

const AHORA = new Date('2026-09-05T22:00:00Z').getTime();

test('una fila vencida sin resultado pide reparar el dia', () => {
    const rows = [{
        id: 'fs-1', status: 'scheduled', date_time: '2026-09-05T12:00:00Z',
        home_team: { name: 'Argentina' }, away_team: { name: 'Australia' },
        tournament_name: 'Puma Trophy', country_name: 'International',
    }];
    assert.equal(hasStaleRowsNeedingRepair(rows, AHORA), true);
});

test('pero NO si otra fuente ya trae ese mismo partido cerrado', () => {
    // El caso real del 2026-09-05: una sola fila vieja de FlashScore tiraba
    // abajo los 12 partidos de RugbyPass del dia, teniendo RugbyPass el
    // resultado (28-28) en la misma caché.
    const rows = [
        {
            id: 'fs-1', status: 'scheduled', date_time: '2026-09-05T12:00:00Z',
            home_team: { name: 'Argentina' }, away_team: { name: 'Australia' },
            tournament_name: 'Puma Trophy', country_name: 'International',
        },
        {
            id: 'rp-951234', status: 'final', date_time: '2026-09-05T21:00:00Z',
            home_team: { name: 'Argentina' }, away_team: { name: 'Australia' },
            tournament_id: 'rp-comp-3', tournament_name: 'Internationals', country_name: 'Internacional',
        },
    ];
    assert.equal(hasStaleRowsNeedingRepair(rows, AHORA), false);
});

test('tampoco si su torneo ya lo reemplaza RugbyPass', () => {
    const rows = [
        {
            id: 'fs-npc', status: 'scheduled', date_time: '2026-09-05T02:00:00Z',
            home_team: { name: 'Bay of Plenty' }, away_team: { name: 'Manawatu' },
            tournament_name: 'New Zealand: Bunnings NPC', country_name: 'International',
        },
        {
            id: 'rp-950001', status: 'final', date_time: '2026-09-05T02:05:00Z',
            home_team: { name: 'Bay of Plenty' }, away_team: { name: 'Manawatu' },
            tournament_id: 'rp-comp-208', tournament_name: 'Hilux NPC', country_name: 'Nueva Zelanda',
        },
    ];
    assert.equal(hasStaleRowsNeedingRepair(rows, AHORA), false);
});

test('un partido de hace un rato todavia no esta vencido', () => {
    const rows = [{
        id: 'fs-2', status: 'live', date_time: '2026-09-05T21:00:00Z',
        home_team: { name: 'A' }, away_team: { name: 'B' },
    }];
    assert.equal(hasStaleRowsNeedingRepair(rows, AHORA), false);
});

test('CUATRO fuentes el mismo dia: sobrevive una sola del partido de XV', () => {
    // El caso real del 2026-09-05. El Seven universitario Argentina-Australia es
    // OTRO partido, pero comparte identidad (mismo dia, mismos rivales) y con el
    // pliegue viejo dejaba colarse la fila de FlashScore del test match.
    const equipos = { homeTeam: { name: 'Argentina' }, awayTeam: { name: 'Australia' } };
    const filas = [
        { id: 'fisu-match-m-PO03-000300', dateTime: '2026-09-05T07:30:00.000Z', ...equipos },
        { id: 'ra-761229', dateTime: '2026-09-05T12:00:00+00:00', ...equipos },
        { id: '8xgaTvZI', dateTime: '2026-09-05T21:00:00+00:00', ...equipos },
        { id: 'rp-949624', dateTime: '2026-09-05T21:00:00+00:00', ...equipos },
    ];
    assert.deepEqual(dedupeCrossSourceMatches(filas).map((m) => m.id), ['rp-949624']);
    // Y en cualquier orden de llegada.
    assert.deepEqual(
        dedupeCrossSourceMatches([filas[3], filas[0], filas[2], filas[1]]).map((m) => m.id),
        ['rp-949624']
    );
});

test('sin RugbyPass, dos filas del mismo rango siguen sobreviviendo', () => {
    // La regla que protege la ida y vuelta del archivo con la misma fecha.
    const equipos = { homeTeam: { name: 'A' }, awayTeam: { name: 'B' } };
    const filas = [
        { id: 'ra-1', dateTime: '2026-09-05T12:00:00Z', ...equipos },
        { id: 'ra-2', dateTime: '2026-09-05T12:00:00Z', ...equipos },
    ];
    assert.deepEqual(dedupeCrossSourceMatches(filas).map((m) => m.id), ['ra-1', 'ra-2']);
});

// ── El Top 14 de la URBA: el propio gana, FlashScore no lo duplica ──────────
// Caso real 2026-10-29: Newman-Alumni salia dos veces en la portada.

const UUID_TOP14 = '07e867ec-e32e-42ee-9487-c4092fce1948';
const propioTop14 = {
    ...partido(UUID_TOP14, '2026-10-30T23:10:00+00:00', 'Club Newman', 'Asoc. Alumni'),
    tournamentName: 'Top 14 de la URBA',
};
const fsTop14Ar = {
    ...partido('rwhkrXnA', '2026-10-30T23:10:00+00:00', 'Newman', 'Alumni'),
    tournamentId: 'fs-d8xaqyyq',
    tournamentName: 'ARGENTINA: Top 14',
    countryName: 'Argentina',
};
const fsTop14Fr = {
    ...partido('frAbc123', '2026-10-31T20:00:00+00:00', 'Toulouse', 'Racing 92'),
    tournamentId: 'fs-fascyqn7',
    tournamentName: 'FRANCE: Top 14',
    countryName: 'France',
};

test('el Top 14 de FlashScore se apaga cuando vino el torneo propio', () => {
    const salida = dedupeCrossSourceMatches([fsTop14Ar, propioTop14]);
    assert.deepEqual(salida.map((m) => m.id), [UUID_TOP14]);
});

test('sin el torneo propio en la tanda, el de FlashScore sigue (no se apaga a ciegas)', () => {
    const salida = dedupeCrossSourceMatches([fsTop14Ar]);
    assert.equal(salida.length, 1);
});

test('el Top 14 frances no se toca', () => {
    const salida = dedupeCrossSourceMatches([fsTop14Fr, fsTop14Ar, propioTop14]);
    assert.deepEqual(salida.map((m) => m.id).sort(), ['frAbc123', UUID_TOP14].sort());
});

test('anda con el torneo anidado del enriquecido', () => {
    const enriquecido = (m: typeof fsTop14Ar) => ({
        id: m.id, dateTime: m.dateTime, homeTeam: m.homeTeam, awayTeam: m.awayTeam,
        tournament: { id: m.tournamentId, name: m.tournamentName, country: m.countryName },
    });
    const propioEnr = {
        id: UUID_TOP14, dateTime: propioTop14.dateTime, homeTeam: propioTop14.homeTeam,
        awayTeam: propioTop14.awayTeam, tournament: { id: 'd29703d0', name: 'Top 14 de la URBA' },
    };
    const salida = dedupeCrossSourceMatches([enriquecido(fsTop14Ar), propioEnr]);
    assert.deepEqual(salida.map((m) => m.id), [UUID_TOP14]);
});

test('una fila de archivo con el dia corrido no sobrevive a la fuente viva (Irlanda-Argentina)', () => {
    const feed = [
        partido('ra-760979', '2026-11-07T12:00:00+00:00', 'Ireland', 'Argentina'),
        partido('EB0Dad3U', '2026-11-06T20:10:00+00:00', 'Ireland', 'Argentina'),
        partido('rp-291598', '2026-11-06T20:10:00+00:00', 'Ireland', 'Argentina'),
    ];
    const plegado = dedupeCrossSourceMatches(feed);
    assert.deepEqual(plegado.map((m) => m.id), ['rp-291598']);
});

test('sin fuente viva cerca, la fila de archivo se queda', () => {
    const feed = [
        partido('ra-1', '1975-03-01T12:00:00+00:00', 'Bayonne', 'Biarritz'),
        partido('live', '2026-11-06T20:10:00+00:00', 'Bayonne', 'Biarritz'),
    ];
    assert.equal(dedupeCrossSourceMatches(feed).length, 2);
});

test('el filtro sobre filas crudas descarta el archivo corrido de dia', async () => {
    const { dropShadowedArchiveCacheRows } = await import('./matchFeedDedupe.ts');
    const fila = (id: string, date_time: string) => ({
        id, date_time, home_team: { name: 'Ireland' }, away_team: { name: 'Argentina' },
    });
    const filas = [fila('ra-760979', '2026-11-07T12:00:00+00:00'), fila('rp-291598', '2026-11-06T20:10:00+00:00')];
    assert.deepEqual(dropShadowedArchiveCacheRows(filas).map((r) => r.id), ['rp-291598']);
});

test('World Rugby apaga la copia de FlashScore solo los dias que trae la liga', () => {
    const wr = { id: 'wr-match-a', tournamentId: 'wr-liga-english-championship', dateTime: '2026-11-28T13:30:00Z', homeTeam: { name: 'Ealing' }, awayTeam: { name: 'Coventry' } };
    const fsMismoDia = { id: 'fs000001', tournamentName: 'ENGLAND: Championship', dateTime: '2026-11-28T13:30:00Z', homeTeam: { name: 'Ealing' }, awayTeam: { name: 'Coventry' } };
    const fsAtrasado = { id: 'fs000002', tournamentName: 'ENGLAND: Championship', dateTime: '2026-12-05T13:30:00Z', homeTeam: { name: 'Bedford' }, awayTeam: { name: 'Cornish Pirates' } };
    const ids = dropSupersededMatches([wr, fsMismoDia, fsAtrasado]).map((m) => m.id);
    assert.deepEqual(ids, ['wr-match-a', 'fs000002']);
});

test('una liga con fuente oficial apaga su copia de FlashScore aunque ese dia no traiga nada', () => {
    // Bundesliga 28/11: la federacion reprogramo tres partidos que FlashScore dejo en su fecha vieja.
    const fsReprogramado = { id: 'fs000003', tournamentName: 'GERMANY: 1. Bundesliga', dateTime: '2026-11-28T13:00:00Z', homeTeam: { name: 'Heidelberger RK' }, awayTeam: { name: 'SC Neuenheim' } };
    const fsWr = { id: 'fs000004', tournamentName: 'ENGLAND: Championship', dateTime: '2026-11-28T13:00:00Z', homeTeam: { name: 'Ealing' }, awayTeam: { name: 'Bedford' } };
    assert.deepEqual(dropSupersededMatches([fsReprogramado, fsWr]).map((m) => m.id), ['fs000004']);
});

test('un torneo propio apaga la copia de FlashScore del mismo nombre y pais', () => {
    const propio = { id: 'f1c68f56-1111-4222-8333-944445555666', dateTime: '2026-12-06T12:00:00Z', homeTeam: { name: 'Sao Miguel' }, awayTeam: { name: 'Santarem' }, tournament: { id: '523c9aa9-cf5b-4c67-a9e2-fbdf206af681', name: 'Super XV', country: 'Portugal' } };
    const copia = { id: 'CfFfRoi5', dateTime: '2026-12-06T12:00:00Z', homeTeam: { name: 'Sao Miguel' }, awayTeam: { name: 'Santarem' }, tournament: { id: 'fs-vlqjkl5s', name: 'PORTUGAL: Super XV', country: 'Portugal' } };
    const espana = { id: 'Ab12Cd34', dateTime: '2026-12-06T12:00:00Z', homeTeam: { name: 'X' }, awayTeam: { name: 'Y' }, tournament: { id: 'fs-x', name: 'SPAIN: Division de Honor' } };
    const otraLiga = { id: 'Zz12Cd34', dateTime: '2026-12-06T12:00:00Z', homeTeam: { name: 'A' }, awayTeam: { name: 'B' }, tournament: { id: 'fs-y', name: 'ITALY: Serie A Elite' } };
    const propioEs = { id: 'a1c68f56-1111-4222-8333-944445555666', dateTime: '2026-12-06T12:00:00Z', homeTeam: { name: 'C' }, awayTeam: { name: 'D' }, tournament: { id: 'bbcf3820-0d8c-4e50-a79d-229065dba262', name: 'División de Honor', country: 'España' } };
    const ids = dropFlashScoreCopiaDeTorneoPropio([propio, copia, espana, otraLiga, propioEs]).map((m) => m.id);
    assert.deepEqual(ids, [propio.id, 'Zz12Cd34', propioEs.id]);
    // Sin el propio en la tanda, FlashScore queda.
    assert.equal(dropFlashScoreCopiaDeTorneoPropio([copia]).length, 1);
});

test('FlashScore programado 36 h despues de la hora, o final sin marcador, se cae; lo demas no', () => {
    const now = Date.parse('2026-12-08T12:00:00Z');
    const vencido = { id: 'dpjpG0R6', status: 'scheduled', dateTime: '2026-11-27T20:30:00Z' };
    const hoy = { id: '0nYxTkye', status: 'scheduled', dateTime: '2026-12-08T13:15:00Z' };
    const final = { id: 'xhDtfyR8', status: 'final', dateTime: '2026-11-27T20:30:00Z', score: { home: 14, away: 19 } };
    const finalSinMarcador = { id: 'I1DgDF5b', status: 'final', dateTime: '2026-11-14T11:40:00Z', score: { home: null, away: null } };
    const propio = { id: 'f1c68f56-1111-4222-8333-944445555666', status: 'scheduled', dateTime: '2026-11-27T20:30:00Z' };
    const ids = dropFlashScoreProgramadosVencidos([vencido, hoy, final, finalSinMarcador, propio], now).map((m) => m.id);
    assert.deepEqual(ids, ['0nYxTkye', 'xhDtfyR8', propio.id]);
});

test('Rugby Europe: el torneo propio apaga la copia de FlashScore aunque el nombre venga recortado', () => {
    const uuid = (n: number) => `${n}1c68f56-1111-4222-8333-944445555666`;
    const propio = (n: number, name: string) => ({ id: uuid(n), dateTime: '2026-12-05T14:00:00Z', homeTeam: { name: 'A' }, awayTeam: { name: 'B' }, tournament: { id: `${n}4602a06-6e4f-4fd3-9636-d9b429d569f7`, name, country: 'Internacional' } });
    const copia = (id: string, name: string) => ({ id, dateTime: '2026-12-05T12:30:00Z', homeTeam: { name: 'A' }, awayTeam: { name: 'B' }, tournament: { id: 'fs-zkrqxqxn', name } });
    const ids = dropFlashScoreCopiaDeTorneoPropio([
        propio(1, 'Rugby Europe Super Cup'), propio(2, "Rugby Europe Men's Trophy"),
        copia('G6fqUlBU', 'EUROPE: Europe Super Cup'), copia('Tr0phy12', 'EUROPE: Rugby Europe Trophy'),
        copia('Chmp1234', 'EUROPE: European Rugby Champions Cup'), copia('Conf1234', 'EUROPE: Rugby Europe Conference'),
    ]).map((m) => m.id);
    // La Conference no tiene torneo propio en la tanda; la Champions Cup no es de Rugby Europe.
    assert.deepEqual(ids, [uuid(1), uuid(2), 'Chmp1234', 'Conf1234']);
});
