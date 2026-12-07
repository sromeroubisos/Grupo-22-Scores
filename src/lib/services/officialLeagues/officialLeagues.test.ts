import test from 'node:test';
import assert from 'node:assert/strict';

import { flashScoreCopyOf, wrLeagueBySlug, wrLeagueOfEventLabel } from '../worldRugbyLeagues.ts';
import { parseClock, statusOf, zonedToUtcMs } from './common.ts';
import { parseWalesFixtures, parseWalesTable } from './wales.ts';
import { findScotlandPremiershipUrl, parseScotlandMatches, parseScotlandTable } from './scotland.ts';
import { cleanGermanTeam, parseGermanyMatches } from './germany.ts';
import { parseRomaniaMatches } from './romania.ts';
import { findDidi10, parseGeorgiaMatches, transliterateGeorgian } from './georgia.ts';
import { findEreklassePoule, parseNetherlandsMatches, parseNetherlandsTable } from './netherlands.ts';
import { parseBelgianGames, resolveBelgianCode, type BelgianTeam } from './belgium.ts';
import { findExtraligaId, parseCzechMatches } from './czech.ts';
import { findFirCategories, firSeason, firTeam, parseFirMatches, parseFirTable } from './italy.ts';

const AHORA = Date.UTC(2026, 11, 7, 12);
const liga = (slug: string) => wrLeagueBySlug(slug)!;

test('la hora local pasa a UTC con el horario de verano de cada zona', () => {
    assert.equal(new Date(zonedToUtcMs(2026, 12, 5, 18, 0, 'Europe/London')).toISOString(), '2026-12-05T18:00:00.000Z');
    assert.equal(new Date(zonedToUtcMs(2026, 9, 5, 15, 0, 'Europe/Berlin')).toISOString(), '2026-09-05T13:00:00.000Z');
    assert.equal(new Date(zonedToUtcMs(2026, 9, 25, 16, 0, 'Asia/Tbilisi')).toISOString(), '2026-09-25T12:00:00.000Z');
    assert.deepEqual(parseClock('3:00 PM'), [15, 0]);
    assert.deepEqual(parseClock('16.00'), [16, 0]);
    assert.equal(parseClock(''), null);
});

test('sin marcador cuatro dias despues no se muestra; con marcador es final', () => {
    assert.equal(statusOf(AHORA - 5 * 86_400_000, null, null, AHORA), null);
    assert.equal(statusOf(AHORA - 86_400_000, null, null, AHORA), 'scheduled');
    assert.equal(statusOf(AHORA - 86_400_000, 10, 3, AHORA), 'final');
});

test('las ligas oficiales no se confunden con eventos de World Rugby y apagan su copia de FlashScore', () => {
    assert.equal(wrLeagueOfEventLabel('Super Rygbi Cymru 2027'), null);
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'WALES: Premiership' })?.slug, 'admiral-national-league');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'GEORGIA: Didi 10' })?.slug, 'didi-10');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'GERMANY: 1. Bundesliga' })?.slug, 'bundesliga-alemania');
    assert.equal(flashScoreCopyOf({ id: 'liga-wru-1', tournamentName: 'WALES: Premiership' }), null);
});

test('Gales: fixture jugado, postergado y tabla', () => {
    const json = {
        hasMore: true,
        fixtures: [
            { fixtureId: 1, date: '2026-12-05 18:00:00', status: 'PLAYED', homeTeam: { organisationName: 'Cardiff RFC', score: 36, organisationLogoUrl: 'https://x/Cardiff RFC.png' }, awayTeam: { organisationName: 'Newport RFC', score: 35 } },
            { fixtureId: 2, date: '2026-12-06 14:30:00', status: 'POSTPONED', homeTeam: { organisationName: 'A RFC', score: null }, awayTeam: { organisationName: 'B RFC', score: null } },
        ],
    };
    const r = parseWalesFixtures(json, liga('super-rygbi-cymru'), AHORA);
    assert.equal(r.matches.length, 2);
    assert.equal(r.matches[0].id, 'liga-wru-1');
    assert.equal(r.matches[0].status, 'final');
    assert.equal(r.matches[0].home.score, 36);
    // Con escudo local, el local gana al de la fuente.
    assert.equal(r.matches[0].home.logo, '/clubs/liga-team-wru-cardiff-rfc.png');
    assert.equal(r.matches[0].tournamentId, 'wr-liga-super-rygbi-cymru');
    assert.equal(r.matches[1].status, 'postponed');
    const tabla = parseWalesTable([{ standings: [{ position: 1, teamName: 'Cardiff RFC', played: 11, wins: 9, draws: 0, losses: 2, pointsFor: 376, pointsAgainst: 230, tryBonusPoints: 10, losingBonusPoints: 0, winningBonusPoints: 5, totalPoints: 51 }] }]);
    assert.equal(tabla[0].points, 51);
    assert.equal(tabla[0].tryBonus, 15);
});

test('Escocia: indice, tarjetas y tabla', () => {
    assert.equal(
        findScotlandPremiershipUrl(`<a href="https://fixtures.scottishrugby.org/club-rugby/2026-2027/4295" class="link">Arnold Clark Premiership - Stage 2 (Women&#039;s)</a><a href="https://fixtures.scottishrugby.org/club-rugby/2026-2027/4162" class="link"><span>Arnold Clark Premiership (Men&#039;s)</span></a>`),
        'https://fixtures.scottishrugby.org/club-rugby/2026-2027/4162'
    );
    const card = (fecha: string, centro: string) => `<li class="fr-card fr-card--upcoming"><span class="date"><svg></svg>
        ${fecha}</span><span class="team-name S2">GHA RFC</span>${centro}<span class="team-name S2">Watsonian FC</span></li>`;
    const html = card('05 December 2026', '<span class="results S6">31 - 34</span>')
        + card('12 December 2026', '<span class="time S2">2:00 PM</span>')
        + card('28 November 2026', '<span class="results S6">P - P</span>');
    const m = parseScotlandMatches(html, liga('premiership-escocia'), AHORA);
    assert.equal(m.length, 3);
    assert.deepEqual([m[0].status, m[0].home.score, m[0].away.score], ['final', 31, 34]);
    assert.equal(m[1].kickoffIso, '2026-12-12T14:00:00.000Z');
    assert.equal(m[2].status, 'postponed');
    const tabla = parseScotlandTable('<table class="standings-table"><tr><td class="team-column">Ayr RFC</td><td>11</td><td>10</td><td>1</td><td>0</td><td>433</td><td>174</td><td>259</td><td>10</td><td>0</td><td>50</td></tr></table>');
    assert.deepEqual([tabla[0].name, tabla[0].won, tabla[0].lost, tabla[0].points], ['Ayr RFC', 10, 1, 50]);
});

test('Alemania: fila con fecha, ronda, escudo y marcador', () => {
    assert.equal(cleanGermanTeam('Berliner RC 1 (Senioren M)'), 'Berliner RC');
    const html = `<h3 id="x" class="EDH41a_title">Spieltag 1</h3><ul><li><div class="-AWcOq_row"><div class="-AWcOq_when"><span class="-AWcOq_date">05.09.2026</span><span class="-AWcOq_time">15:00</span></div><div class="-AWcOq_team"><span id="a" class="-AWcOq_name">Berliner RC 1 (Senioren M)</span><div><img loading="lazy" src="https://c/berlin.png"/></div></div><div class="-AWcOq_mid"><span class="-AWcOq_score"><span class="-AWcOq_muted">20</span><span class="-AWcOq_separator">:</span><span class="-AWcOq_strong">45</span></span></div><div class="-AWcOq_team"><span id="b" class="-AWcOq_name -AWcOq_strong">Hannover 78 1 (Senioren M)</span></div></div></li>`;
    const [m] = parseGermanyMatches(html, liga('bundesliga-alemania'), AHORA);
    assert.equal(m.roundLabel, 'Fecha 1');
    assert.equal(m.kickoffIso, '2026-09-05T13:00:00.000Z');
    assert.deepEqual([m.home.name, m.home.score, m.away.name, m.away.score], ['Berliner RC', 20, 'Hannover 78', 45]);
    assert.equal(m.home.logo, '/clubs/liga-team-drv-berliner-rc.png');
});

test('Rumania: etapa, hora opcional y numero de partido', () => {
    const html = `<table class="frr"><tr class="etapa"><td><h3 class="titlu_etapa">ETAPA 2</h3></td></tr>
      <tr class="tr_cu_link" data-href="/informatii-meci/?im=10448" ><td class="data_meci">03.04.2026<br />ora 11:00
      </td><td></td><td class="stadion">Florea Dumitrache</td><td class="echipe_meci"><b>CS Dinamo Bucuresti &#8211; CS Universitatea ELBI Cluj</b></a></td><td ><b>66-3</b></td><td class="tv">NU</td></tr></table>`;
    const [m] = parseRomaniaMatches(html, liga('liga-rumania'), AHORA);
    assert.equal(m.id, 'liga-frr-10448');
    assert.equal(m.roundLabel, 'Fecha 2');
    assert.equal(m.kickoffIso, '2026-04-03T08:00:00.000Z');
    assert.deepEqual([m.home.name, m.home.score, m.away.name, m.away.score], ['CS Dinamo Bucuresti', 66, 'CS Universitatea ELBI Cluj', 3]);
});

test('Georgia: nombres transliterados, ano de la temporada y fechas sin jugar', () => {
    assert.equal(transliterateGeorgian('ხვამლი თბილისი'), 'Khvamli Tbilisi');
    const torneo = findDidi10([{ title: { geo: 'x', eng: 'First League' } }, {
        title: { geo: 'კროკობეთ დიდი 10', eng: 'Crocobet Didi 10' }, season: '2026-27',
        rounds: [
            { title: { geo: 'IX ტური' }, matches: [{ id: '9', host: { name: { geo: 'აია', eng: '' } }, guest: { name: { geo: 'ლელო', eng: '' } }, hostScore: 24, guestScore: 38, date: '06/12', time: '16.00' }] },
            { title: { geo: 'X ტური' }, matches: [{ id: '10', host: { name: { geo: 'ბათუმი', eng: '' } }, guest: { name: { geo: 'გორი', eng: '' } }, hostScore: 0, guestScore: 0, date: '05/02', time: '' }] },
            { title: { geo: '1/2 ფინალები' }, matches: [{ id: '11', host: { name: { geo: '#1', eng: '' } }, guest: { name: { geo: '#4', eng: '' } }, hostScore: 0, guestScore: 0, date: '08-09/05', time: '' }] },
        ],
    }])!;
    const m = parseGeorgiaMatches(torneo, liga('didi-10'), AHORA);
    assert.equal(m.length, 2);
    assert.deepEqual([m[0].home.name, m[0].status, m[0].roundLabel, m[0].kickoffIso], ['Aia', 'final', 'Fecha 9', '2026-12-06T12:00:00.000Z']);
    assert.deepEqual([m[1].status, m[1].kickoffIso.slice(0, 10)], ['scheduled', '2027-02-05']);
});

test('Paises Bajos: poule del speelschema, partidos por dia y tabla', () => {
    assert.equal(
        findEreklassePoule('<a href="https://pr01.allunited.nl/x/competition/poule/RUGBYBOND/2026-2027/1992/ereklasse-dames-1e-fase">x</a><a href="https://pr01.allunited.nl/x/competition/poule/RUGBYBOND/2026-2027/1983/ereklasse-heren-1e-fase">y</a>'),
        'https://pr01.allunited.nl/x/competition/poule/RUGBYBOND/2026-2027/1983/ereklasse-heren-1e-fase'
    );
    const html = `<table id="team-ranking"><tr class="header"><td>#</td></tr><tr><td class="center">1</td><td class="center">RC The Dukes 1</td><td>11</td><td>11</td><td>0</td><td>0</td><td>51</td><td>516</td><td>186</td><td>330</td></tr></table>
    <table class="results"><tr><td colspan="4">Zaterdag 05 september 2026</td></tr><tr class="header"><td class="center">Tijd</td><td>Sportpark</td><td>Thuis</td><td>Gasten</td><td>Uitslag</td></tr>
    <tr><td class="grid wide-center">15:00</td><td class="grid">Sportpark Den Wielakker</td><td class="grid">RC The Dukes 1</td><td class="grid">RFC Oisterwijk Oysters 1</td><td class="grid">58 - 3</td></tr></table>`;
    const [m] = parseNetherlandsMatches(html, liga('ereklasse'), AHORA);
    assert.deepEqual([m.home.name, m.home.score, m.away.name, m.away.score, m.kickoffIso], ['RC The Dukes', 58, 'RFC Oisterwijk Oysters', 3, '2026-09-05T13:00:00.000Z']);
    assert.deepEqual(parseNetherlandsTable(html).map((f) => [f.name, f.points, f.pointsFor]), [['RC The Dukes', 51, 516]]);
});

test('Belgica: las abreviaturas de Twizzit vuelven al club', () => {
    const equipos: BelgianTeam[] = [
        { name: 'Rugby Club La Hulpe SEN MEN 1', club: 'Rugby Club La Hulpe', logo: 'l' },
        { name: 'Rugby Ottignies Club SEN MEN 1', club: 'Rugby Ottignies Club', logo: 'o' },
        { name: 'ASUB Rugby Waterloo SEN MEN 1', club: 'ASUB Rugby Waterloo', logo: 'a' },
        { name: 'BUC Rugby Saint-Josse SEN MEN 1', club: 'BUC Rugby Saint-Josse', logo: 'b' },
    ];
    assert.equal(resolveBelgianCode('LAHU SEN MEN 1', equipos)?.club, 'Rugby Club La Hulpe');
    assert.equal(resolveBelgianCode('ROCO SEN MEN 1', equipos)?.club, 'Rugby Ottignies Club');
    assert.equal(resolveBelgianCode('BUCS SEN MEN 1', equipos)?.club, 'BUC Rugby Saint-Josse');
    const bloque = (id: string, clase: string, fecha: string, score: string) => `<a href="/v2/ranking/widget/game?id=${id}&wsid=1" class="game"><div class="${clase}date">${fecha}</div><div class="${clase}time">15:00</div><div class="flex-grow-1 title-wrapper d-flex flex-column">
        <div>LAHU SEN MEN 1 - ASUB SEN MEN 1</div></div><span class="score">${score}</span></a>`;
    const m = parseBelgianGames(bloque('1', '', '15/11', '9-10') + bloque('2', 'clearfix ', '24/01', ''), equipos, liga('d1-belgica'), AHORA);
    assert.deepEqual([m[0].home.name, m[0].home.score, m[0].away.score, m[0].kickoffIso], ['Rugby Club La Hulpe', 9, 10, '2026-11-15T14:00:00.000Z']);
    assert.deepEqual([m[1].status, m[1].kickoffIso.slice(0, 10)], ['scheduled', '2027-01-24']);
});

test('Chequia: la Extraliga por nombre y sus partidos', () => {
    assert.equal(findExtraligaId('<a href="/souteze?tab=results&amp;competitionId=103" class="x"><div>1. liga XV - muži</div></a><a href="/souteze?tab=results&amp;competitionId=102" class="x"><div>Extraliga XV - muži</div></a>'), '102');
    const html = `<a href="/souteze?gameId=2836&amp;tab=results&amp;competitionId=102" class="zapasy__item"><div class="flex-h-c is--16gap"><div class="is--gray-text">6.6.2026</div><div class="is--gray-text">Extraliga XV - muži (Play-off)</div></div>
      <div class="zapas__tym-w"><div>RC Mountfield Říčany</div><img src="https://is/r.jpg" loading="lazy" alt="x" class="tymy__logo is--zapasy"></div>
      <div class="zapas__score-w"><div class="zapas__score-text">19:12</div></div>
      <div class="zapas__tym-w is--2nd"><img src="https://is/t.jpg" loading="lazy" alt="y" class="tymy__logo is--zapasy"><div>RC Tatra Smíchov</div></div></a>`;
    const [m] = parseCzechMatches(html, liga('extraliga-chequia'), AHORA);
    assert.deepEqual([m.id, m.roundLabel, m.home.name, m.home.score, m.away.name, m.away.score, m.away.logo], ['liga-cz-2836', 'Play-off', 'RC Mountfield Říčany', 19, 'RC Tatra Smíchov', 12, '/clubs/liga-team-cz-rc-tatra-smichov.png']);
});

test('un equipo con escudo local sale con /clubs/<id>.png; uno sin, con el de la fuente', async () => {
    const { escudoDe } = await import('./common.ts');
    assert.equal(escudoDe('liga-team-gru-lelo', ''), '/clubs/liga-team-gru-lelo.png');
    assert.equal(escudoDe('liga-team-wru-cardiff-rfc', 'https://public.wru.wales/x.png'), '/clubs/liga-team-wru-cardiff-rfc.png');
    assert.equal(escudoDe('liga-team-xx-nuevo', 'https://fuente/x.png'), 'https://fuente/x.png');
    assert.equal(escudoDe('liga-team-xx-nuevo', undefined), '');
});

test('Italia: la FIR por categoria, el ultimo comunicado manda y la tabla oficial', () => {
    assert.equal(firSeason(AHORA), '20262027');
    assert.equal(firSeason(Date.UTC(2027, 4, 1)), '20262027');
    const cats = findFirCategories({ result: [{ id: 209, nome: 'GUINNESS SEI NAZIONI MASCHILE' }, { id: 155820262027, nome: 'SERIE A "ELITE" MASCHILE' }, { id: 163820262027, nome: 'SERIE A "ELITE" FEMMINILE' }, { id: 145320262027, nome: 'COPPA ITALIA MASCHILE' }] });
    assert.deepEqual([cats.get('serie-a-elite'), cats.get('coppa-italia')], ['155820262027', '145320262027']);
    assert.deepEqual(firTeam('RUGBY ROVIGO DELTA SRL SSD'), { name: 'Rugby Rovigo Delta', logo: '/clubs/wr-team-291.png' });
    assert.equal(firTeam('RUGBY CLUB NUOVO SSD A R.L.').name, 'Rugby Club Nuovo');
    const partita = (data: string, punteggio: string) => ({ data, ora: '15:30', home_nome: 'G.S. FIAMME ORO RUGBY ROMA', guest_nome: 'VALORUGBY EMILIA SSD ARL', punteggio });
    const json = { result: { fasi: [{ fase: 'Regular Season', gironi: [{ girone: 'Girone 1',
        comunicati: [
            { tipi_incontro: [{ giornate: [{ giornata: 'Giornata 05', partite: [partita('05/12/2026', '-:-')] }, { giornata: 'Giornata 06', partite: [partita('12/12/2026', '-:-')] }] }] },
            { comunicato: 'Provvisorio', tipi_incontro: [{ giornate: [{ giornata: 'Giornata 05', partite: [partita('05/12/2026', '24:17')] }] }] },
        ],
        classifica: [{ squadra: 'VALORUGBY EMILIA SSD ARL', punteggio: '22', partite_giocate: '5', partite_vinte: '5', partite_pareggiate: '0', partite_perse: '0', punti_fatti: '160', punti_subiti: '70' }],
    }] }] } };
    const m = parseFirMatches(json, liga('serie-a-elite'), AHORA);
    assert.equal(m.length, 2);
    assert.deepEqual([m[0].roundLabel, m[0].status, m[0].home.name, m[0].home.score, m[0].away.score, m[0].kickoffIso, m[0].home.logo], ['Fecha 5', 'final', 'Fiamme Oro Rugby', 24, 17, '2026-12-05T14:30:00.000Z', '/clubs/wr-team-1395.png']);
    assert.deepEqual([m[1].roundLabel, m[1].status, m[1].home.score], ['Fecha 6', 'scheduled', null]);
    assert.equal(m[0].tournamentId, 'wr-liga-serie-a-elite');
    // El mismo cruce en otra categoria es OTRO partido: no comparte id.
    const otra = parseFirMatches(json, liga('under-18-italia'), AHORA);
    assert.notEqual(otra[0].id, m[0].id);
    assert.ok(m[0].id.startsWith('liga-fir-serie-a-elite-'));
    const [fila] = parseFirTable(json);
    assert.deepEqual([fila.name, fila.points, fila.played, fila.won, fila.pointsFor, fila.pointsAgainst, fila.logo], ['Valorugby Emilia', 22, 5, 5, 160, 70, '/clubs/wr-team-4547.png']);
});

test('Italia: nombres legales limpios y una tabla por grupo', () => {
    assert.equal(firTeam('C.U.S. GENOVA ASD').name, 'CUS Genova');
    assert.equal(firTeam('RUGBY PARMA F.C.1931 SOC.COOP.S.D.').name, 'Rugby Parma FC 1931');
    assert.equal(firTeam('RUGBY JUNIOR BADIA 2.0 SSD ARL').name, 'Rugby Junior Badia 2.0');
    assert.equal(firTeam('POL. S.S. LAZIO RUGBY 1927 AD').name, 'Pol. SS Lazio Rugby 1927');
    // Otro Vicenza: el de Serie B no es el de la Elite.
    assert.deepEqual(firTeam('RUGBY VICENZA ASD'), { name: 'Rugby Vicenza', logo: undefined });
    assert.equal(firTeam(' ').name, '');
    const fila = (squadra: string, punteggio: string) => ({ squadra, punteggio, partite_giocate: '1' });
    const json = { result: { fasi: [
        { fase: 'Fase Regolare', gironi: [
            { girone: 'Girone 1', classifica: [fila('RUGBY COMO ASD', '5'), fila('RUGBY RHO ASD', '0')] },
            { girone: 'Girone 2', classifica: [fila('RUGBY CARPI ASD', '4')] },
        ] },
        { fase: 'Qualificazione Nazionale', gironi: [{ girone: 'Girone a', classifica: [] }] },
    ] } };
    const tabla = parseFirTable(json);
    assert.deepEqual(tabla.map((r) => [r.group, r.position, r.name, r.points]), [
        ['Grupo 1', 1, 'Rugby Como', 5], ['Grupo 1', 2, 'Rugby Rho', 0], ['Grupo 2', 1, 'Rugby Carpi', 4],
    ]);
});
