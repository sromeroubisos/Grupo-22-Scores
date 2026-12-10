import test from 'node:test';
import assert from 'node:assert/strict';

import { buildWrLeagueBrackets } from './worldRugbyLeagueBundle.ts';

const fila = (id: string, local: string, visita: string, fecha: string, ronda: string | null, marcador: [number, number] | null) => ({
    id,
    home_team: { id: `t-${local}`, name: local, logo: '' },
    away_team: { id: `t-${visita}`, name: visita, logo: '' },
    score: marcador ? { home: marcador[0], away: marcador[1] } : { home: null, away: null },
    status: marcador ? 'final' : 'scheduled',
    date_time: fecha,
    round_label: ronda,
});

test('la Division 1 de Asia: semifinales, final y tercer puesto en un cuadro', () => {
    const cuadros = buildWrLeagueBrackets([
        fila('f', 'Malaysia', 'Qatar', '2026-12-12T08:00:00Z', 'Final', null),
        fila('s2', 'Malaysia', 'India', '2026-12-09T08:00:00Z', 'Semifinal', [30, 21]),
        fila('t', 'Kazakhstan', 'India', '2026-12-12T05:00:00Z', 'Tercer puesto', null),
        fila('s1', 'Kazakhstan', 'Qatar', '2026-12-09T05:00:00Z', 'Semifinal', [29, 50]),
    ], 'wr-liga-asia-rugby-division-1');
    assert.equal(cuadros.length, 1);
    const [cuadro] = cuadros;
    assert.deepEqual(cuadro.rounds.map((r) => r.name), ['Semifinales', 'Final', 'Tercer puesto']);
    // Las semis en orden de juego, con el ganador marcado.
    assert.deepEqual(cuadro.rounds[0].matches.map((m) => [m.match_id, m.winner_id]), [['s1', 't-Qatar'], ['s2', 't-Malaysia']]);
    const final = cuadro.rounds[1].matches[0];
    assert.equal(final.status, 'scheduled');
    assert.equal(final.score_home, null);
    assert.equal(final.winner_id, null);
});

test('una liga sin fases no tiene cuadro', () => {
    assert.deepEqual(buildWrLeagueBrackets([
        fila('a', 'Rovigo', 'Petrarca', '2026-10-01T13:00:00Z', null, [20, 10]),
        fila('b', 'Rovigo', 'Viadana', '2026-10-08T13:00:00Z', 'Tercer puesto', null),
    ], 'wr-liga-serie-a-elite'), []);
});
