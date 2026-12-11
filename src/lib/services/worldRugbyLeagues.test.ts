import test from 'node:test';
import assert from 'node:assert/strict';

import {
    WR_LEAGUES,
    computeWrLeagueTable,
    flashScoreCopyOf,
    parseWrLeagueSchedule,
    parseWrLeagueTournamentId,
    wrLeagueBySlug,
    wrLeagueOfEventLabel,
    wrLeagueRoundLabel,
    wrLeagueSeasonOf,
    wrLeagueZoneLabels,
} from './worldRugbyLeagues.ts';

const elite = wrLeagueBySlug('serie-a-elite')!;

test('el evento se reconoce por el rotulo, de cualquier temporada', () => {
    assert.equal(wrLeagueOfEventLabel('English Championship 2027')?.slug, 'english-championship');
    assert.equal(wrLeagueOfEventLabel('English Championship 2028')?.slug, 'english-championship');
    // La Serie A Elite sale de la FIR: el evento de World Rugby ya no se toma.
    assert.equal(wrLeagueOfEventLabel('Serie A Elite 2027'), null);
    // Rotulos parecidos que NO son la liga.
    assert.equal(wrLeagueOfEventLabel('English Premiership 2027'), null);
    assert.equal(wrLeagueOfEventLabel('Top 14 2027'), null);
});

test('slugs unicos y el id del torneo vuelve a su liga', () => {
    assert.equal(new Set(WR_LEAGUES.map((l) => l.slug)).size, WR_LEAGUES.length);
    assert.equal(parseWrLeagueTournamentId('wr-liga-serie-a-elite')?.name, 'Serie A Elite');
    assert.equal(parseWrLeagueTournamentId('wr-liga-no-existe'), null);
    assert.equal(parseWrLeagueTournamentId('wr-u20-challenger-2026'), null);
});

test('la temporada de una liga del norte cruza el ano', () => {
    assert.equal(wrLeagueSeasonOf(elite, '2026-10-17T15:00:00Z'), '2026-27');
    assert.equal(wrLeagueSeasonOf(elite, '2027-05-30T15:00:00Z'), '2026-27');
    assert.equal(wrLeagueSeasonOf(wrLeagueBySlug('heartland-championship')!, '2026-08-15T03:00:00Z'), '2026');
});

const schedule = {
    matches: [
        {
            matchId: '09416a3a-93cc-4f69-8d3c-c3c56ac7dfd3',
            time: { millis: 1792243800000 },
            teams: [{ id: '1395', name: 'Fiamme Oro Rugby' }, { id: '4547', name: 'Valorugby Emilia' }],
            scores: [10, 7],
            status: 'C',
            venue: { name: 'Stadio Renato Gamboni', city: 'Roma' },
        },
        {
            matchId: '19416a3a-93cc-4f69-8d3c-c3c56ac7dfd3',
            time: { millis: 1892243800000 },
            teams: [{ id: '1', name: 'Petrarca' }, { id: '2', name: 'Rovigo' }],
            scores: [0, 0],
            status: 'U',
        },
        // Cruce sin definir: no es un partido.
        {
            matchId: '29416a3a-93cc-4f69-8d3c-c3c56ac7dfd3',
            time: { millis: 1892243800000 },
            teams: [{ name: 'Winner SF1' }, { name: 'Winner SF2' }],
            status: 'U',
        },
    ],
};

test('el calendario se lee con marcador solo en lo jugado', () => {
    const partidos = parseWrLeagueSchedule(schedule, elite, 1800000000000);
    assert.equal(partidos.length, 2);
    const [jugado, futuro] = partidos;
    assert.equal(jugado.id, 'wr-match-09416a3a-93cc-4f69-8d3c-c3c56ac7dfd3');
    assert.equal(jugado.tournamentId, 'wr-liga-serie-a-elite');
    assert.equal(jugado.status, 'final');
    assert.deepEqual([jugado.home.score, jugado.away.score], [10, 7]);
    assert.equal(jugado.home.id, 'wr-team-1395');
    assert.equal(jugado.venue, 'Stadio Renato Gamboni, Roma');
    assert.equal(futuro.status, 'scheduled');
    assert.equal(futuro.home.score, null);
});

test('la copia de FlashScore se reconoce con el pais adelante', () => {
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'ITALY: Serie A Elite' })?.slug, 'serie-a-elite');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'Serie A Elite', countryName: 'Italy' })?.slug, 'serie-a-elite');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'ENGLAND: Championship Rugby' })?.slug, 'english-championship');
    // Homonimos de otro pais o de otra competicion: no se tocan.
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'WALES: Championship' }), null);
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'ENGLAND: Premiership Rugby' }), null);
    // Una fila de World Rugby nunca es copia de si misma.
    assert.equal(flashScoreCopyOf({ id: 'wr-match-x', tournamentName: 'ITALY: Serie A Elite' }), null);
});

test('la tabla calculada: 4, 2 y el bonus defensivo por 7', () => {
    const m = (h: string, a: string, sh: number, sa: number) => ({
        status: 'final',
        home_team: { id: h, name: h },
        away_team: { id: a, name: a },
        score: { home: sh, away: sa },
    });
    const tabla = computeWrLeagueTable([
        m('A', 'B', 20, 13), // A gana; B pierde por 7 → bonus
        m('B', 'C', 10, 10), // empate
        m('C', 'A', 30, 3), // C gana; A pierde por 27
        { status: 'scheduled', home_team: { id: 'A', name: 'A' }, away_team: { id: 'B', name: 'B' }, score: { home: null, away: null } },
    ]);
    const por = Object.fromEntries(tabla.map((f) => [f.name, f]));
    assert.equal(por.A.points, 4);
    assert.equal(por.B.points, 3);
    assert.equal(por.B.losingBonus, 1);
    assert.equal(por.C.points, 6);
    assert.equal(tabla[0].name, 'C');
    assert.equal(por.A.played, 2);
});

test('zonas de tabla: por grupo, con "el ultimo" medido en cada grupo', () => {
    const liga = {
        slug: 'prueba',
        zones: [
            { name: 'Semifinales', kind: 'primary', from: 1, to: 2 },
            { name: 'Descenso', kind: 'relegation', from: 'last', to: 'last' },
            { name: 'Solo el 1', kind: 'secondary', from: 3, to: 3, groups: ['Grupo 1'] },
        ],
    } as const;
    const etiquetas = wrLeagueZoneLabels(liga, 'wr-liga-prueba', [{ name: 'Grupo 1', size: 6 }, { name: 'Grupo 2', size: 4 }]) as {
        position: number; group_id: string; label: { name: string; color: string };
    }[];
    const de = (g: string) => etiquetas.filter((e) => e.group_id === `wr-liga-prueba:${g}`).map((e) => `${e.position}:${e.label.name}`);
    assert.deepEqual(de('Grupo 1'), ['1:Semifinales', '2:Semifinales', '6:Descenso', '3:Solo el 1']);
    assert.deepEqual(de('Grupo 2'), ['1:Semifinales', '2:Semifinales', '4:Descenso']);
    assert.ok(etiquetas.every((e) => /^#/.test(e.label.color)));
});

test('zonas de tabla: sin reglamento no se pinta nada', () => {
    assert.deepEqual(wrLeagueZoneLabels({ slug: 'x' }, 'wr-liga-x', [{ name: 'X', size: 10 }]), []);
});

test('zonas de tabla: ningun reglamento del registro se sale de su rango', () => {
    for (const liga of WR_LEAGUES) {
        for (const z of liga.zones ?? []) {
            if (typeof z.from === 'number' && typeof z.to === 'number') assert.ok(z.from <= z.to, `${liga.slug}: ${z.name}`);
            assert.ok(z.name.trim().length > 0, liga.slug);
        }
    }
});

test('ficha de partido: los ids de liga de federacion se reconocen, la tabla no', async () => {
    const { isOfficialLeagueMatchId } = await import('./worldRugbyLeagueBundle.ts');
    assert.equal(isOfficialLeagueMatchId('liga-fir-serie-a-elite-regular-season-girone-1-giornata-05-rugby-viadana-valorugby-emilia'), true);
    assert.equal(isOfficialLeagueMatchId('liga-wru-123456'), true);
    assert.equal(isOfficialLeagueMatchId('liga-tabla:wr-liga-serie-a-elite'), false);
    assert.equal(isOfficialLeagueMatchId('wr-match-0d0a8d0e-0000-0000-0000-000000000000'), false);
});

test('Rugby Africa y Asia Rugby: cada evento cae en su torneo, de cualquier ano', () => {
    const casos: [string, string | null][] = [
        ['Rugby Africa Cup 2025', 'rugby-africa-cup'],
        ['UFOAR Rugby Africa Cup Zone B Mens 2026', 'rugby-africa-cup-zona-b'],
        ["Rugby Africa Women's Cup 2025", 'rugby-africa-womens-cup'],
        ["Rugby Africa Women's Cup Performance Division 2026", 'rugby-africa-womens-cup'],
        ['Rugby Africa Womens Cup Division 1 2026', 'rugby-africa-womens-cup-d1'],
        ["Africa Womens 7's 2025", 'africa-womens-sevens'],
        ['U20 Barthes Trophy 2026 ', 'barthes-trophy'],
        ["Asia Rugby Men's Championship 2027", 'asia-rugby-championship'],
        ["Asia Rugby Women's Championship 2026", 'asia-rugby-womens-championship'],
        ["Asia Rugby Men's Championship 2025 Play-Off", 'asia-rugby-championship'],
        // La Division 1 y el M19 salen de macoocoo, no de World Rugby.
        ['Asia Rugby Emirates Mens Division 1 2026', null],
        ["Asia Rugby Men's Division 2 2027", 'asia-rugby-division-2'],
        ['Asia Rugby Emirates Womens Division 1 2027', 'asia-rugby-womens-division-1'],
        ['Asia Rugby Emirates U19 Mens Championship 2027', null],
        // Parecidos que no son.
        ['Asia Rugby Emirates Mens Division 1 2026 Sevens', null],
        ['Rugby Africa Cup Zone C 2026', null],
        ['Asia Rugby Sevens Series 2026', null],
    ];
    for (const [rotulo, slug] of casos) assert.equal(wrLeagueOfEventLabel(rotulo)?.slug ?? null, slug, rotulo);
    assert.equal(wrLeagueBySlug('africa-womens-sevens')?.noTable, true);
});

test('la Division 1 se rotula por fase y arma el cuadro; la liga sin fase no', () => {
    const d1 = wrLeagueBySlug('asia-rugby-division-1')!;
    const partido = (n: number, eventPhase: string | null) => ({
        matchId: `d1000000-0000-4000-8000-00000000000${n}`, time: { millis: 1797051600000 + n }, status: 'U', scores: [0, 0], eventPhase,
        teams: [{ id: String(700 + n), name: `Local ${n}` }, { id: String(800 + n), name: `Visita ${n}` }],
    });
    const rotulos = parseWrLeagueSchedule({
        matches: [partido(1, 'Semi-Finals'), partido(2, '3rd Place Play-Off'), partido(3, 'Final'), partido(4, null), partido(5, 'Round 3')],
    }, d1, 1797000000000).map((m) => m.roundLabel);
    assert.deepEqual(rotulos, ['Semifinal', 'Tercer puesto', 'Final', null, null]);
    assert.equal(wrLeagueRoundLabel('5th Place Play-Off'), 'Por el 5.º puesto');
    assert.equal(wrLeagueRoundLabel('Pool A'), null);
});

test('el equipo con id "0" se resuelve por nombre o sigla, no se funde con los demas', () => {
    const asia = wrLeagueBySlug('asia-rugby-championship')!;
    const partidos = parseWrLeagueSchedule({
        matches: [
            { matchId: 'a0000000-0000-4000-8000-000000000001', time: { millis: 1749900000000 }, status: 'C', scores: [10, 43],
                teams: [{ id: '0', name: 'UAE' }, { id: '0', name: 'Hong Kong China' }] },
            { matchId: 'a0000000-0000-4000-8000-000000000002', time: { millis: 1750500000000 }, status: 'C', scores: [36, 38],
                teams: [{ id: '736', name: 'Korea', abbreviation: 'KOR' }, { id: '3223', name: 'United Arab Emirates', abbreviation: 'UAE' }] },
            { matchId: 'a0000000-0000-4000-8000-000000000003', time: { millis: 1751000000000 }, status: 'C', scores: [78, 7],
                teams: [{ id: '725', name: 'Hong Kong China', abbreviation: 'HKG' }, { id: '766', name: 'Sri Lanka' }] },
        ],
    }, asia, 1760000000000);
    assert.deepEqual(partidos[0].home, { id: 'wr-team-3223', name: 'United Arab Emirates', score: 10 });
    assert.equal(partidos[0].away.id, 'wr-team-725');
    const tabla = computeWrLeagueTable(partidos.map((p) => ({ status: p.status, home_team: p.home, away_team: p.away, score: { home: p.home.score, away: p.away.score } })));
    assert.equal(tabla.length, 4);
});
