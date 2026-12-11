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
import { findFfrPhasePath, findFfrPools, parseFfrMatches, parseFfrTable } from './france.ts';
import { parseFfr13Matches, parseFfr13Table, prettyFfr13Name } from './franceXiii.ts';
import { findEkstraligaUrl, parsePolandMatches, parsePolandTable, shortPolishName } from './poland.ts';
import { slugOf } from './common.ts';
import { asiaLegOf, asiaRoundLabel, asiaSlugOf, asiaTzOffset, findMacoocooIds, parseAsiaMatches, type MacoocooMatch } from './asiaRugby.ts';
import { africaLegOf, findNextPage, parseAfricaSevens } from './rugbyAfrica.ts';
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

// --------------------------------------------------------------------------
// Francia (FFR), Francia XIII (FFR XIII) y Polonia (PZR) — fragmentos medidos el 2026-12-07
// --------------------------------------------------------------------------

const tarjetaFfr = (id: string, fecha: string, hora: string, local: string, visita: string, marcador: string, estado: string) =>
    `<li><div class="score-card score-card--blue score-card--termine  "><a class="score-card__link " href="/nationales/nationale/match/${id}">` +
    `<div class="score-card__info"><span class="score-card__date__info-date !font-bold">Journée 13</span><div class="divider"></div>` +
    `<span class="score-card__date__info-date">${fecha}</span><div class="divider"></div><span class="score-card__date__info-time">${hora}</span></div>` +
    `<div class="score-card__teams  mt-5 "><div class="team"><div><div class="team-layout--vertical"><div class="team__badge"><img alt="x" loading="lazy" srcSet="a 1x" src="/_next/image?url=https%3A%2F%2Fapi-web.monclubhouse.ffr.fr%2Fassets%2Fabc&amp;w=64&amp;q=75"/></div><span class="team__team-name  \n            team__team-name--winner">${local}</span></div></div></div>` +
    `<div class="score-card__score__center text-center">${marcador}<div class="badge"><span class="badge__text badge__text--next-match">${estado}</span></div></div>` +
    `<div class="team"><div><div class="team-layout--vertical"><div class="team__badge"><img alt="y" src="/_next/image?url=https%3A%2F%2Fapi-web.monclubhouse.ffr.fr%2Fassets%2Fdef&amp;w=64&amp;q=75"/></div><span class="team__team-name">${visita}</span></div></div></div></div></a></div></li>`;

test('FFR: tarjetas, poules y tabla con los tantos contados de los partidos', () => {
    const marcador = '<div class="score-card__score  score-card__score--white-text"><span class="score-card__score--winner">47</span><span class="separator mx-1">-</span><span class="score-card__score--loser">0</span></div>';
    const html = tarjetaFfr('1581595', '21/08/2026', '19:30', 'Stade Montois', 'CS Vienne Rugby', marcador, 'Terminé')
        + tarjetaFfr('1581675', '09/12/2026', '20:00', 'Rouen Normandie Rugby', 'CS Vienne Rugby', '', '')
        + tarjetaFfr('1581676', '06/12/2026', '15:00', 'SC Albi', 'Stade Montois', '', 'Reporté');
    const partidos = parseFfrMatches(html, liga('nationale-francia'), AHORA);
    assert.equal(partidos.length, 3);
    assert.equal(partidos[0].id, 'liga-ffr-1581595');
    assert.equal(partidos[0].kickoffIso, '2026-08-21T17:30:00.000Z');
    assert.equal(partidos[0].status, 'final');
    assert.equal(partidos[0].home.score, 47);
    assert.equal(partidos[0].away.score, 0);
    // El host de los escudos de la FFR cierra todo en su robots.txt: no se enlaza.
    // Solo el escudo local.
    assert.equal(partidos[0].home.logo, '/clubs/stade-montois.png');
    assert.equal(partidos[1].home.logo, '/clubs/rouen.png');
    assert.equal(partidos[2].home.logo, '/clubs/albi.png');
    assert.equal(partidos[0].roundLabel, 'Fecha 13');
    assert.equal(partidos[1].status, 'scheduled');
    assert.equal(partidos[2].status, 'postponed');

    const tabla = '<tbody class="phase-ranking__body"><tr class="phase-ranking__row"><td class="sticky">1</td><td class="phase-ranking__cell phase-ranking__cell--team visible"><a href="/clubs/stade-montois/competitions/nationale/qualification-50109">Stade Montois</a></td>'
        + '<td data-column="pointTerrain" class="c">54</td><td data-column="joues" class="c">13</td><td data-column="goalAverage" class="c">212</td><td data-column="gagnes" class="c">11</td><td data-column="nuls" class="c">1</td><td data-column="perdus" class="c">1</td><td data-column="bonusOffensif" class="c">5</td><td data-column="bonusDefensif" class="c">1</td><td data-column="tendances" class="c"></td></tr></tbody>';
    const filas = parseFfrTable(tabla, partidos, 'Poule 1');
    assert.deepEqual(
        { ...filas[0], logo: undefined },
        { position: 1, name: 'Stade Montois', logo: undefined, played: 13, won: 11, drawn: 1, lost: 1, pointsFor: 47, pointsAgainst: 0, tryBonus: 5, losingBonus: 1, points: 54, group: 'Poule 1' }
    );

    assert.equal(findFfrPhasePath('<meta id="__next-page-redirect" http-equiv="refresh" content="0;url=/nationales/nationale-2/qualification-50110/72955/calendrier-resultats"/>', 'nationale-2'), '/nationales/nationale-2/qualification-50110/72955');
    const json = String.raw`"Poules\":[{\"id\":72955,\"url_monclubhouse\":\"/nationales/nationale-2/qualification-50110/72955\"},{\"id\":72956,\"url_monclubhouse\":\"/nationales/nationale-2/qualification-50110/72956\"}]`;
    assert.deepEqual(findFfrPools(json, '/nationales/nationale-2/qualification-50110/72955'), [
        '/nationales/nationale-2/qualification-50110/72955',
        '/nationales/nationale-2/qualification-50110/72956',
    ]);
    assert.deepEqual(findFfrPools('', '/nationales/nationale/qualification-50109'), ['/nationales/nationale/qualification-50109']);
});

test('FFR XIII: el JSON embebido, la reprogramacion y la tabla con el nombre del club', () => {
    const partido = (id: number, fecha: string, report: string | null, local: string, visita: string, rl: number | null, rv: number | null, equipoLocal: string) => ({
        id, dt_rencontre: fecha, time_rencontre: '15:00', dt_report: report, lb_club_domicile: local, lb_club_visiteur: visita,
        club_domicile_photo: 'logo x.png', club_visiteur_photo: null, resultat_domicile: rl, resultat_visiteur: rv, num_journee: '1',
        equipe_domicile: { lb_equipe: equipoLocal, structure: { adresse_email_structure: 'no-se-lee@example.org' } },
        equipe_visiteur: { lb_equipe: visita },
    });
    const datos = { 5190: [partido(12626, '2026-10-24', null, 'XIII LIMOUXIN', 'VILLENEUVE XIII RL', 48, 22, 'GRIZZLIES - XIII LIMOUXIN'),
        partido(12700, '2026-12-05', '2026-12-13', 'LE XIII BAROUDEUR DE PIA', 'ST ESTEVE XIII CATALAN', null, null, 'LE XIII BAROUDEUR DE PIA')] };
    const html = `<title>Championnat Super XIII - FFR XIII</title><script>var jsonContent = ${JSON.stringify(datos)};var otro = {"a":"}"};</script>`
        + '<table class="ranking"><tr class="header-rank"><td class="rank"></td></tr><tr class="rank-line"> <td class="rank">2</td> <td class="teams-logos"> <img data-oi="https://licences.ffr13.fr/uploads/logo x.png"/> </td> <td class="team"> GRIZZLIES - XIII LIMOUXIN </td> <td class="points">15</td> <td class="played">5</td> <td class="win">5</td> <td class="draw">0</td> <td class="lost">0</td> <td class="pp">218</td> <td class="pc">56</td> <td class="diff">162</td> <td class="bonus">0</td> <td class="pen">0</td> <td class="forfait">0</td> </tr></table>';
    const { matches, names } = parseFfr13Matches(html, liga('super-xiii-francia'), AHORA);
    assert.equal(matches.length, 2);
    assert.equal(matches[0].id, 'liga-ffr13-12626');
    assert.equal(matches[0].home.name, 'XIII Limouxin');
    // Escudo local (con variantes); el visitante, sin local, va con el de la fuente o vacio.
    assert.equal(matches[0].home.logo, '/clubs/liga-team-ffr13-xiii-limouxin.png');
    assert.equal(matches[1].home.logo, '/clubs/liga-team-ffr13-le-xiii-baroudeur-de-pia.png');
    assert.equal(matches[0].status, 'final');
    assert.equal(matches[0].kickoffIso, '2026-10-24T13:00:00.000Z');
    // Reprogramado: va la fecha nueva.
    assert.equal(matches[1].kickoffIso.slice(0, 10), '2026-12-13');
    assert.equal(matches[1].status, 'scheduled');
    assert.equal(JSON.stringify(matches).includes('example.org'), false);
    const tabla = parseFfr13Table(html, names);
    assert.equal(tabla[0].name, 'XIII Limouxin');
    assert.equal(tabla[0].points, 15);
    assert.equal(tabla[0].pointsFor, 218);
    assert.equal(tabla[0].logo, '/clubs/liga-team-ffr13-xiii-limouxin.png');
    assert.equal(prettyFfr13Name('LE XIII BAROUDEUR DE PIA'), 'Le XIII Baroudeur de Pia');
    assert.equal(prettyFfr13Name('ST ESTEVE XIII CATALAN'), 'St Esteve XIII Catalan');
});

test('PZR: fechas en romanos, nombre sin sponsor y tabla con tantos "a-b"', () => {
    const html = '<div class="calendar"><div class="one-round"><h4 class="title">Kolejka IX</h4><div class="d-flex"><div class="one-match"><span class="date-xs">13:00 # 22/08/2026</span><div class="d-flex"><span class="home">ORLEN Orkan Sochaczew</span><div class="score-box"><span class="d-flex score">124</span><span class="d-flex score">28</span></div><span class="away">WizjaMed Grot Budowlani Łódź</span><span class="date">13:00 # 22/08/2026</span></div></div>'
        + '<div class="one-match"><span class="date-xs">13:00 # 12/12/2026</span><div class="d-flex"><span class="home">RC Orkan Sochaczew</span><div class="score-box"><span class="d-flex score"></span><span class="d-flex score"></span></div><span class="away">Budmex Rugby Białystok</span></div></div></div></div></div>';
    const partidos = parsePolandMatches(html, liga('ekstraliga-polonia'), AHORA);
    assert.equal(partidos.length, 2);
    assert.equal(partidos[0].roundLabel, 'Fecha 9');
    assert.equal(partidos[0].kickoffIso, '2026-08-22T11:00:00.000Z');
    assert.equal(partidos[0].home.name, 'Orkan Sochaczew');
    assert.equal(partidos[0].away.id, 'liga-team-pzr-budowlani-lodz');
    assert.equal(partidos[0].status, 'final');
    // El mismo club con otro sponsor es el mismo equipo.
    assert.equal(partidos[1].home.id, partidos[0].home.id);
    assert.equal(partidos[1].status, 'scheduled');
    // Escudo local, del club o de Commons (la PZR no publica escudos).
    assert.equal(partidos[1].away.logo, '/clubs/liga-team-pzr-rugby-bialystok.png');
    assert.equal(partidos[0].away.logo, '');

    const tabla = parsePolandTable('<table class="w-100"><thead><tr><th>Drużyna</th><th>Pkt b.</th></tr></thead><tbody><tr> <td class="text-center">1</td> <td class="d-flex"> <span class="make-short-name xl"> WizjaMed Grot Budowlani Łódź </span> </td> <td>9</td><td>9</td><td>0</td><td>0</td><td>469-136</td><td>5</td><td>41</td> </tr></tbody></table>');
    assert.deepEqual(tabla[0], { position: 1, name: 'Budowlani Łódź', logo: '', played: 9, won: 9, lost: 0, drawn: 0, pointsFor: 469, pointsAgainst: 136, tryBonus: 5, losingBonus: null, points: 41 });
    assert.equal(shortPolishName('Life Style Catering RC Arka Gdynia'), 'Arka Gdynia');
    assert.equal(slugOf('Budowlani Łódź'), 'budowlani-lodz');
    assert.equal(findEkstraligaUrl('<a href="https://polskie.rugby/sezon/27/ekstraliga-rugby-20242025">x</a><a href="https://polskie.rugby/sezon/39/ekstraliga-rugby-20262027">Ekstraliga</a>'), 'https://polskie.rugby/sezon/39/ekstraliga-rugby-20262027');
});

test('Francia y Polonia apagan su copia de FlashScore', () => {
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'FRANCE: Nationale' })?.slug, 'nationale-francia');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'FRANCE: Elite 1' })?.slug, 'super-xiii-francia');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'FRANCE: Elite 1 Women' })?.slug, 'elite-1-femenina-francia');
    assert.equal(flashScoreCopyOf({ id: 'abc12345', tournamentName: 'POLAND: Ekstraliga' })?.slug, 'ekstraliga-polonia');
});

const macoocoo = (over: Partial<MacoocooMatch>): MacoocooMatch => ({
    id: 101033, tournamentId: 2597, parentTournamentId: 2596, date: '2026-08-29', time: '08:00', tzOffset: '+08:00',
    type: 'Pool', stage: 'Pool A', matchDescription: null,
    subTournament: "Asia Rugby Emirates Men's Sevens Series - China 7s", parentTournament: '2026 Asia Rugby Emirates Sevens Series',
    sportName: 'Rugby Sevens', score1: '35', score2: '14', teams: [{ name: 'Hong Kong China' }, { name: 'KSA' }],
    ...over,
});

test('Asia Rugby: cada subtorneo de macoocoo a su competicion, y el XV no', () => {
    assert.equal(asiaSlugOf(macoocoo({})), 'asia-sevens-series-masculino');
    assert.equal(asiaSlugOf(macoocoo({ subTournament: "Asia Rugby Emirates Women's Sevens Series - Sri Lanka 7s" })), 'asia-sevens-series-femenino');
    assert.equal(asiaSlugOf(macoocoo({ parentTournament: 'Asia Rugby Emirates U18 Sevens 2026', subTournament: 'Asia Rugby Emirates U18 Girls Sevens 2026' })), 'asia-sevens-m18-femenino');
    assert.equal(asiaSlugOf(macoocoo({ parentTournament: 'Asia Rugby Emirates U20s Sevens 2026', subTournament: 'Asia Rugby Emirates U20s Mens Sevens 2026' })), 'asia-sevens-m20-masculino');
    assert.equal(asiaSlugOf(macoocoo({ parentTournament: 'Asia Rugby Emirates Sevens Trophy 2026', subTournament: "Asia Rugby Emirates Sevens Trophy 2026 (West & Central) Women's" })), 'asia-sevens-trophy-femenino');
    assert.equal(asiaSlugOf(macoocoo({ sportName: 'Rugby Union', subTournament: "Asia Rugby Emirates Men's Championship" })), null);
    assert.deepEqual(findMacoocooIds('<iframe src="https://www.macoocoo.com/index.php?r=rest/tournament/match&amp;tournament=2607&amp;size=p"></iframe> tournament=2607 tournament=2613'), [2607, 2613]);
});

test('Asia Rugby: el cruce en castellano y la sede adelante', () => {
    assert.equal(asiaRoundLabel('Final', 'ARMCH : C.F'), 'Final');
    assert.equal(asiaRoundLabel('Final', 'ARMCH : 3/4.F'), 'Tercer puesto');
    assert.equal(asiaRoundLabel('Final', 'XX : 3PO.F'), 'Tercer puesto');
    assert.equal(asiaRoundLabel('Semi Final', 'ARMCH : 5/6.SF.2'), 'Semifinal por el 5.º puesto');
    assert.equal(asiaRoundLabel('Final', 'XX : 7PO.F'), 'Por el 7.º puesto');
    assert.equal(asiaRoundLabel('Quarter Final', 'ARMCH : C.QF.3'), 'Cuartos de final');
    assert.equal(asiaRoundLabel('Ranking 9-12', null), 'Clasificación 9-12');
    assert.equal(asiaRoundLabel('Group B', null), 'Zona B');
    assert.equal(asiaLegOf("Asia Rugby Emirates Men's Sevens Series - China 7s"), 'China 7s');
    assert.equal(asiaLegOf("Asia Rugby Emirates Sevens Trophy 2026 (South, South-East & East) Men's"), 'Sur, Sudeste y Este');
    assert.equal(asiaLegOf('Asia Rugby Emirates U18 Boys Sevens 2026'), null);
});

test('Asia Rugby: hora con su huso, bandera local y sin marcador queda programado', () => {
    const [jugado, pendiente] = parseAsiaMatches([
        macoocoo({}),
        macoocoo({ id: 2, date: '2026-12-09', score1: '', score2: '', teams: [{ name: 'Japan' }, { name: 'Korea' }] }),
    ], AHORA);
    assert.equal(jugado.tournamentId, 'wr-liga-asia-sevens-series-masculino');
    assert.equal(jugado.kickoffIso, '2026-08-29T00:00:00.000Z');
    assert.equal(jugado.roundLabel, 'China 7s · Zona A');
    assert.equal(jugado.away.name, 'Saudi Arabia');
    assert.equal(jugado.away.logo, '/logos/selecciones/saudi-arabia.png');
    assert.deepEqual([jugado.status, jugado.home.score, jugado.away.score], ['final', 35, 14]);
    assert.deepEqual([pendiente.status, pendiente.home.score, pendiente.away.name], ['scheduled', null, 'South Korea']);
    // Un cruce sin equipos todavia (el ganador de una semi) no se muestra.
    assert.equal(parseAsiaMatches([macoocoo({ teams: [{ name: '' }, { name: 'Japan' }] })], AHORA).length, 0);
});

const filaAfrica = (season: string, fecha: string, local: string, a: string, b: string, visita: string, slug: string) =>
    `<div data-season="${season}" role="listitem" class="score-cms-item w-dyn-item"><div class="match"><div id="w-1" class="match-date"><div class="text-size-small">${fecha}</div></div>` +
    `<div class="match-scores"><div class="match-teams"><div class="match-team-name">${local}</div><img src="x.svg" class="team-logo"/></div>` +
    `<div id="w-2" class="score-line"><div>${a}</div><div>-</div><div>${b}</div></div><div class="match-teams"><img src="y.svg" class="team-logo"/><div class="match-team-name">${visita}</div>` +
    `<div class="code-embed w-embed w-script"><script>const x = '<div class="match-team-name">Trampa</div>';</script></div></div></div>` +
    `<a href="/matches/${slug}" class="in-line-button-2 w-inline-block"><div>Match Details</div></a></div></div>`;

test('Rugby Africa: el seven masculino, la sede del slug y las ultimas tres temporadas', () => {
    const html = '<div id="results-list">' +
        filaAfrica('2026', '04 Oct 2026', 'Kenya', '15', '12', 'Madagascar', 'mens-sevens-2026-mauritius-sevens-kenya-madagascar-2026-10-04') +
        filaAfrica('2026', '27 Sep 2026', 'La Réunion (France)', '7', '19', 'Ivory Coast', 'mens-sevens-2026-svns-3-qualifier-la-reunion-france-ivory-coast-2026-09-27') +
        filaAfrica('2018', '10 Oct 2018', 'Kenya', '40', '0', 'Ghana', 'mens-sevens-2018-kenya-ghana') +
        '</div><a href="?5848c477_page=2" aria-label="Next Page" class="w-pagination-next next">Next</a>';
    const partidos = parseAfricaSevens(html, AHORA);
    assert.equal(partidos.length, 2);
    const [final, otro] = partidos;
    assert.equal(final.tournamentId, 'wr-liga-africa-mens-sevens');
    assert.deepEqual([final.home.name, final.home.score, final.away.score, final.status], ['Kenya', 15, 12, 'final']);
    assert.equal(final.roundLabel, 'Mauritius Sevens');
    assert.equal(final.kickoffIso, '2026-10-04T09:00:00.000Z');
    assert.equal(otro.home.name, 'Réunion');
    assert.equal(otro.home.logo, '/logos/selecciones/reunion.png');
    assert.equal(otro.away.logo, '/logos/selecciones/cote-d-ivoire.png');
    assert.equal(otro.roundLabel, 'SVNS 3 Qualifier');
    assert.equal(findNextPage(html), '?5848c477_page=2');
    assert.equal(africaLegOf('mens-sevens-2024-mauritius-week-2-game-13-zambia-algeria', 'Zambia', 'Algeria'), 'Mauritius Week 2');
    assert.equal(africaLegOf('mens-sevens-2025-kenya-zimbabwe-2025-06-22', 'Kenya', 'Zimbabwe'), null);
});

test('Asia Rugby: la Division 1 y el M19 del XV salen de macoocoo, con la hora de su sede', () => {
    const d1 = macoocoo({ sportName: 'Rugby Union', parentTournament: null as unknown as string, subTournament: "Asia Rugby Emirates Men's Division 1 2026" });
    const u19 = macoocoo({ sportName: 'Rugby Union', parentTournament: null as unknown as string, subTournament: "Asia Rugby Emirates Men's U19 Championship 2026" });
    assert.equal(asiaSlugOf(d1), 'asia-rugby-division-1');
    assert.equal(asiaSlugOf(u19), 'asia-rugby-u19');
    assert.equal(asiaRoundLabel('Final', 'AREMD1 : PO34.F'), 'Tercer puesto');
    assert.equal(asiaRoundLabel('Final', 'AREMD1 : C.F'), 'Final');
    assert.equal(asiaTzOffset('+5:30'), '+05:30');
    assert.equal(asiaTzOffset(''), '+08:00');

    // El partido de Colombo: 16:00 de Sri Lanka son las 10:30 UTC, y "Sri Lanka U19" es Sri Lanka.
    const [m] = parseAsiaMatches([{ ...u19, id: 104488, date: '2026-12-11', time: '16:00', tzOffset: '+5:30',
        score1: '24', score2: '10', teams: [{ name: 'Sri Lanka U19' }, { name: 'Hong Kong U19' }] }], Date.parse('2026-12-12T00:00:00Z'));
    assert.equal(m.tournamentId, 'wr-liga-asia-rugby-u19');
    assert.equal(m.kickoffIso, '2026-12-11T10:30:00.000Z');
    assert.equal(m.home.name, 'Sri Lanka');
    assert.equal(m.away.name, 'Hong Kong China');
    assert.equal(m.status, 'final');
});
