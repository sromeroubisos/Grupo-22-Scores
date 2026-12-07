/**
 * GALES: la API publica de la WRU (`api.wru.wales`), la misma que usa
 * wru.wales para su pagina de resultados. JSON sin clave ni robots.txt.
 *
 * Medido el 2026-12-07: `competition-fixtures` pagina de a 20 con `page=N`
 * (`pageNumber` no hace nada) y `hasMore`; `upcoming=false` trae los jugados
 * del mas nuevo al mas viejo. La hora es la de Londres. Trae marcador, tries y
 * escudo; la tabla oficial sale de `competition-group-league-tables`.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, intOf, seasonStartYear, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

const API = 'https://api.wru.wales/v2/fixtures-results';
const SOURCE = 'wru';

export const WALES_GROUPS = [
    { slug: 'super-rygbi-cymru', groupId: 770 },
    { slug: 'admiral-national-league', groupId: 763 },
] as const;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | null => (v && typeof v === 'object' ? (v as Obj) : null);

function logoUrl(value: unknown): string {
    const url = String(value ?? '').trim();
    return url ? encodeURI(url) : '';
}

/** "2026-12-05 18:00:00" (Londres) → ms UTC. */
export function walesKickoffMs(value: unknown): number | null {
    const m = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return null;
    return zonedToUtcMs(+m[1], +m[2], +m[3], +m[4], +m[5], 'Europe/London');
}

export function parseWalesFixtures(json: unknown, league: WrLeagueDef, nowMs: number): { matches: OfficialMatch[]; hasMore: boolean; oldestMs: number | null } {
    const root = obj(json);
    const crudos = Array.isArray(root?.fixtures) ? (root!.fixtures as unknown[]) : [];
    const matches: OfficialMatch[] = [];
    let oldestMs: number | null = null;
    for (const crudo of crudos) {
        const f = obj(crudo);
        if (!f) continue;
        const kickoff = walesKickoffMs(f.date);
        if (kickoff === null) continue;
        if (oldestMs === null || kickoff < oldestMs) oldestMs = kickoff;
        const local = obj(f.homeTeam);
        const visita = obj(f.awayTeam);
        const estado = String(f.status ?? '').toUpperCase();
        const forced = /POSTPON/.test(estado) ? 'postponed' as const
            : /CANCEL|ABANDON|VOID/.test(estado) ? 'cancelled' as const
            : undefined;
        const jugado = estado === 'PLAYED' || estado === 'RESULT';
        const m = buildMatch(
            league, SOURCE, String(f.fixtureId ?? ''), kickoff,
            { name: String(local?.organisationName ?? '').trim(), logo: logoUrl(local?.organisationLogoUrl), score: jugado ? intOf(local?.score) : null },
            { name: String(visita?.organisationName ?? '').trim(), logo: logoUrl(visita?.organisationLogoUrl), score: jugado ? intOf(visita?.score) : null },
            null, nowMs, forced
        );
        if (m && f.fixtureId != null) matches.push(m);
    }
    return { matches, hasMore: root?.hasMore === true, oldestMs };
}

export function parseWalesTable(json: unknown): OfficialTableRow[] {
    const grupos = Array.isArray(json) ? json : [];
    const primero = obj(grupos[0]);
    const filas = Array.isArray(primero?.standings) ? (primero!.standings as unknown[]) : [];
    const n = (v: unknown) => intOf(v) ?? 0;
    return filas.map(obj).filter((f): f is Obj => !!f && !!f.teamName).map((f, i) => ({
        position: intOf(f.position) ?? i + 1,
        name: String(f.teamName).trim(),
        logo: logoUrl(f.organisationLogoUrl),
        played: n(f.played),
        won: n(f.wins),
        drawn: n(f.draws),
        lost: n(f.losses),
        pointsFor: n(f.pointsFor),
        pointsAgainst: n(f.pointsAgainst),
        tryBonus: n(f.tryBonusPoints) + n(f.winningBonusPoints),
        losingBonus: n(f.losingBonusPoints),
        points: n(f.totalPoints),
    }));
}

export async function fetchWales(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const result: OfficialLeagueResult = { matches: [], tables: {} };
    for (const grupo of WALES_GROUPS) {
        const league = wrLeagueBySlug(grupo.slug)!;
        const inicio = Date.UTC(seasonStartYear(nowMs, league.seasonStartMonth), league.seasonStartMonth - 1, 1);
        for (const upcoming of [false, true]) {
            for (let page = 1; page <= 10; page++) {
                const json = JSON.parse(await get(`${API}/competition-fixtures?competitionGroupId=${grupo.groupId}&upcoming=${upcoming}&page=${page}`));
                const parte = parseWalesFixtures(json, league, nowMs);
                result.matches.push(...parte.matches);
                if (!parte.hasMore || parte.matches.length === 0) break;
                if (!upcoming && parte.oldestMs !== null && parte.oldestMs < inicio) break;
            }
        }
        const tabla = parseWalesTable(JSON.parse(await get(`${API}/competition-group-league-tables?competitionGroupId=${grupo.groupId}`)));
        if (tabla.length > 0) result.tables[grupo.slug] = tabla;
    }
    return result;
}
