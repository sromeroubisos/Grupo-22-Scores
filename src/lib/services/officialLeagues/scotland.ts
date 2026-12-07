/**
 * ESCOCIA: fixtures.scottishrugby.org, la pagina oficial de resultados del
 * rugby de clubes (HTML; robots.txt permite todo).
 *
 * Medido el 2026-12-07: una sola pagina trae las tres pestanas —proximos,
 * resultados y tabla— como tarjetas `fr-card`. El numero de la competencia
 * cambia cada temporada (4162 la Premiership 2026-27), asi que se busca por
 * nombre en el indice `/club-rugby`. Los resultados no traen hora: va la de
 * siempre del rugby de clubes, 15:00 de Londres. "P - P" es postergado.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, intOf, parseClock, syntheticId, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

const BASE = 'https://fixtures.scottishrugby.org';
const SOURCE = 'sru';
const SLUG = 'premiership-escocia';

const MESES: Record<string, number> = {
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

/** La URL de la Premiership masculina en el indice. */
export function findScotlandPremiershipUrl(indexHtml: string): string | null {
    const re = /href="([^"]*\/club-rugby\/\d{4}-\d{4}\/\d+)"[^>]*>([\s\S]*?)<\/a>/g;
    for (const m of indexHtml.matchAll(re)) {
        const texto = textOf(m[2]);
        if (/premiership/i.test(texto) && /\(men'?s\)/i.test(texto) && !/women/i.test(texto)) {
            return m[1].startsWith('http') ? m[1] : `${BASE}${m[1]}`;
        }
    }
    return null;
}

export function parseScotlandMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    const tarjetas = html.split(/<li class="fr-card\b/).slice(1);
    for (const t of tarjetas) {
        const fecha = textOf(t.match(/<span class="date">([\s\S]*?)<\/span>/)?.[1] ?? '').match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
        if (!fecha) continue;
        const mes = MESES[fecha[2].toLowerCase()];
        if (!mes) continue;
        const equipos = [...t.matchAll(/class="team-name[^"]*">([^<]*)</g)].map((m) => decodeHtml(m[1]).trim());
        if (equipos.length < 2) continue;
        const hora = parseClock(t.match(/class="time[^"]*">([^<]*)</)?.[1]) ?? [15, 0];
        const resultado = decodeHtml(t.match(/class="results[^"]*">([^<]*)</)?.[1] ?? '').trim();
        const goles = resultado.match(/^(\d+)\s*-\s*(\d+)$/);
        const postergado = /^P\s*-\s*P$/i.test(resultado);
        const kickoff = zonedToUtcMs(+fecha[3], mes, +fecha[1], hora[0], hora[1], 'Europe/London');
        const dia = `${fecha[3]}-${String(mes).padStart(2, '0')}-${fecha[1].padStart(2, '0')}`;
        const m = buildMatch(
            league, SOURCE, syntheticId(dia, equipos[0], equipos[1]), kickoff,
            { name: equipos[0], score: goles ? +goles[1] : null },
            { name: equipos[1], score: goles ? +goles[2] : null },
            null, nowMs, postergado ? 'postponed' : undefined
        );
        if (m) salida.push(m);
    }
    return salida;
}

export function parseScotlandTable(html: string): OfficialTableRow[] {
    const tabla = html.match(/<table class="standings-table"[\s\S]*?<\/table>/)?.[0];
    if (!tabla) return [];
    const filas: OfficialTableRow[] = [];
    for (const tr of tabla.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const celdas = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => textOf(c[1]));
        // Team, Played, W, L, D, F, A, Diff, TB, LB, Points
        if (celdas.length < 11 || intOf(celdas[1]) === null) continue;
        const n = (i: number) => intOf(celdas[i]) ?? 0;
        filas.push({
            position: filas.length + 1, name: celdas[0], logo: '',
            played: n(1), won: n(2), lost: n(3), drawn: n(4),
            pointsFor: n(5), pointsAgainst: n(6), tryBonus: n(8), losingBonus: n(9), points: n(10),
        });
    }
    return filas;
}

export async function fetchScotland(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const league = wrLeagueBySlug(SLUG)!;
    const url = findScotlandPremiershipUrl(await get(`${BASE}/club-rugby`));
    if (!url) throw new Error('no se encontro la Premiership en el indice de club-rugby');
    const html = await get(url);
    const tabla = parseScotlandTable(html);
    return { matches: parseScotlandMatches(html, league, nowMs), tables: tabla.length ? { [SLUG]: tabla } : {} };
}
