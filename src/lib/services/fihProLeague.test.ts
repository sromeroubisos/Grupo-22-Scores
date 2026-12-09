import test from 'node:test';
import assert from 'node:assert/strict';

import {
    FIH_COMPETITIONS,
    FIH_COMPETITION_KEYS,
    FIH_LEAGUE_STAGE_NAME,
    fihCompetitionKeysOfGender,
    fihCompetitionOfTournamentId,
    fihStandingDraws,
    parseFihMatchesHtml,
    parseFihMatchId,
    parseFihPoolsHtml,
    parseFihPlayerRef,
    parseFihTeamRef,
    parseFihTournamentId,
    toFihMatchId,
    toFihPlayerRef,
    toFihTeamRef,
} from './fihHockeyParser.ts';
import { hockeyMatchIdentity } from './hockeyProviderMerge.ts';
import type { Match } from '@/types/match';

/**
 * La Pro League sale del MISMO Altius que el Mundial (`/competitions/1953` y
 * `/1954`). Lo que cambia es la forma del torneo: una sola tabla de todos
 * contra todos, que Altius marca con el token `RR` —en el detalle del partido
 * (`ARG v GBR (RR)`) y en el título de la tabla (`<h4>RR</h4>`)—.
 * El HTML está calcado del que servía Altius el 8/12/2026.
 */

const MATCHES_HTML = `
<table class="table table-condensed table-hover">
  <thead>
    <tr>
      <th>Match #</th><th>Date/Time</th><th>Details</th><th>Scoreline</th>
      <th>Status</th><th>Venue</th><th colspan="1">Reports</th><th colspan="1">Actions</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="text-center">3</td>
      <td>
        <span data-datetimelocal__notimechange="2026-12-09 17:30:00" data-timezone="America/Argentina/Cordoba">
          09 Dec 2026  17:30
        </span>
      </td>
      <td><a href="https://fih.altiusrt.com/matches/23245">ARG v GBR (RR)</a></td>
      <td style="white-space:nowrap;">2 - 2 (3 - 2 SO)</td>
      <td>Official</td>
      <td>EM - Pitch 1 - Estadio Municipal de Hockey, Cordoba (ARG)</td>
      <td></td><td></td>
    </tr>
  </tbody>
</table>
`;

const POOLS_HTML = `
<h4>RR</h4>
<div class="table-responsive">
  <table class="table table-condensed table-hover">
    <caption>Points awarded for Wins: 3, Draws: 1, Losses: 0</caption>
    <thead>
      <tr>
        <th>Rank</th><th>Team</th><th>Played</th><th>Wins</th><th>Draws</th>
        <th>Losses</th><th>Goals For</th><th>Goals Against</th>
        <th>Goal Difference</th><th>Points</th>
      </tr>
    </thead>
    <tr>
      <td>1</td>
      <td><a href="https://fih.altiusrt.com/teams/8905">Great Britain</a></td>
      <td class="text-right">1</td><td class="text-right">0</td><td class="text-right">1</td>
      <td class="text-right">0</td><td class="text-right">2</td><td class="text-right">2</td>
      <td class="text-right">0</td><td class="text-right">2</td>
    </tr>
  </table>
</div>
`;

test('la Pro League son dos competencias más, con su rama declarada', () => {
    assert.deepEqual(FIH_COMPETITION_KEYS, ['m', 'w', 'plm', 'plw']);
    assert.equal(FIH_COMPETITIONS.plm.altiusId, 1953);
    assert.equal(FIH_COMPETITIONS.plw.altiusId, 1954);
    assert.equal(FIH_COMPETITIONS.plm.gender, 'm');
    assert.equal(FIH_COMPETITIONS.plw.gender, 'w');
    assert.equal(FIH_COMPETITIONS.plw.genderLabel, 'Femenino');
    assert.equal(FIH_COMPETITIONS.plw.kind, 'pro-league');
    // El Mundial no cambió: sus ids ya están publicados.
    assert.equal(FIH_COMPETITIONS.w.tournamentId, 'fih-wc-1867');
    assert.equal(FIH_COMPETITIONS.w.gender, 'w');
});

test('cada rama junta el Mundial y la Pro League', () => {
    assert.deepEqual(fihCompetitionKeysOfGender('w'), ['w', 'plw']);
    assert.deepEqual(fihCompetitionKeysOfGender('m'), ['m', 'plm']);
});

test('los ids de partido y de torneo de la Pro League van y vuelven', () => {
    const id = toFihMatchId('plw', '23245');
    assert.equal(id, 'fih-match-plw-23245');
    assert.deepEqual(parseFihMatchId(id), { key: 'plw', altiusId: '23245' });
    // Los del Mundial siguen leyéndose igual.
    assert.deepEqual(parseFihMatchId('fih-match-w-22431'), { key: 'w', altiusId: '22431' });
    assert.equal(parseFihMatchId('fih-match-pl-23245'), null);

    assert.equal(parseFihTournamentId('fih-wc-1953'), 'plm');
    assert.equal(parseFihTournamentId('fih-wc-1954'), 'plw');
    assert.equal(fihCompetitionOfTournamentId('fih-wc-1954')?.key, 'plw');
    assert.equal(fihCompetitionOfTournamentId('fih-wc-9999'), null);
});

test('las fichas de la Pro League cuelgan de su competencia', () => {
    const team = toFihTeamRef('plw', 'arg');
    assert.equal(team, 'fih-wc-1954-ARG');
    assert.deepEqual(parseFihTeamRef(team), { key: 'plw', code: 'ARG' });

    const player = toFihPlayerRef('plm', 'GBR', '4410');
    assert.equal(player, 'fih-wc-1953-GBR-4410');
    assert.deepEqual(parseFihPlayerRef(player), { key: 'plm', code: 'GBR', personId: '4410' });
});

test('el partido de la fase regular: RR no es un grupo ni un cruce', () => {
    const [row] = parseFihMatchesHtml(MATCHES_HTML);
    assert.equal(row.stageName, FIH_LEAGUE_STAGE_NAME);
    assert.equal(row.pool, null);
    assert.equal(row.homeName, 'Argentina');
    assert.equal(row.awayName, 'Gran Bretaña');
    assert.equal(row.state, 'final');
    // Empate en los 60' y shoot-out: en la Pro League se define siempre.
    assert.equal(row.homeGoals, 2);
    assert.equal(row.awayGoals, 2);
    assert.deepEqual(row.shootout, { home: 3, away: 2 });
    // 17:30 en Córdoba (UTC-3) son las 20:30 UTC.
    assert.equal(row.startsAtIso, '2026-12-09T20:30:00.000Z');
});

test('la tabla única se llama Posiciones y trae los puntos de Altius', () => {
    const [pool] = parseFihPoolsHtml(POOLS_HTML);
    assert.equal(pool.name, 'Posiciones');
    assert.equal(pool.rows[0].team, 'Gran Bretaña');
    assert.equal(pool.rows[0].code, 'GBR');
    // Los puntos son los de la FIH (bonus del shoot-out incluido): no se recalculan.
    assert.equal(pool.rows[0].points, 2);
});

test('un partido de la Pro League femenina no se confunde con el masculino al cruzar con FlashScore', () => {
    const base = {
        scheduledAt: new Date('2026-12-09T20:30:00.000Z'),
        homeTeamName: 'Argentina',
        awayTeamName: 'Gran Bretaña',
    };
    const fih = { ...base, tournamentId: 'fih-wc-1954', leagueName: 'Pro League Femenina 2026-27' } as unknown as Match;
    const flashScoreW = { ...base, tournamentId: 'fs-x', homeTeamName: 'Argentina W', awayTeamName: 'Great Britain W', leagueName: 'Pro League Women' } as unknown as Match;
    const flashScoreM = { ...base, tournamentId: 'fs-y', homeTeamName: 'Argentina', awayTeamName: 'Great Britain', leagueName: 'Pro League' } as unknown as Match;

    assert.equal(hockeyMatchIdentity(fih), hockeyMatchIdentity(flashScoreW));
    assert.notEqual(hockeyMatchIdentity(fih), hockeyMatchIdentity(flashScoreM));
});

test('con partidos jugados Altius suma SO Win / SO Loss: G+E+P vuelve a dar los jugados', () => {
    // Fila real de Países Bajos femenino, Pro League 2024-25 (/competitions/1695/pools).
    const html = `
<h4>RR</h4>
<table class="table">
  <thead><tr>
    <th>Rank</th><th>Team</th><th>Played</th><th>Wins</th><th>SO Win</th><th>Draws</th>
    <th>SO Loss</th><th>Losses</th><th>Goals For</th><th>Goals Against</th>
    <th>Goal Difference</th><th>Points</th>
  </tr></thead>
  <tr>
    <td>1</td><td><a href="#">Netherlands</a></td>
    <td>16</td><td>13</td><td>1</td><td>0</td><td>1</td><td>1</td>
    <td>45</td><td>14</td><td>31</td><td>42</td>
  </tr>
</table>`;
    const [row] = parseFihPoolsHtml(html).flatMap((pool) => pool.rows);
    assert.equal(row.shootoutWins, 1);
    assert.equal(row.shootoutLosses, 1);
    assert.equal(fihStandingDraws(row), 2);
    assert.equal((row.wins ?? 0) + (fihStandingDraws(row) ?? 0) + (row.losses ?? 0), row.played);
    // 13×3 + 1×2 + 1×1 = 42: los puntos de la FIH ya cuentan el shoot-out.
    assert.equal(row.points, 42);
});

test('el Mundial no tiene columnas de shoot-out: quedan null, no 0', () => {
    const [row] = parseFihPoolsHtml(POOLS_HTML).flatMap((pool) => pool.rows);
    assert.equal(row.shootoutWins, null);
    assert.equal(row.shootoutLosses, null);
    assert.equal(fihStandingDraws(row), 1);
});
