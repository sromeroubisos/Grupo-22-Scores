/**
 * PAISES BAJOS: la Ereklasse, desde AllUnited, el sistema de competicion de
 * Rugby Nederland (rugby.nl enlaza cada poule ahi). robots.txt permite todo con
 * `Crawl-delay: 10`; este conector hace un pedido por hora.
 *
 * Medido el 2026-12-07: la pagina de la poule trae la tabla oficial
 * (`#team-ranking`) y los partidos por dia ("Zaterdag 05 september 2026") con
 * hora, cancha, local, visitante y "58 - 3". El numero de la poule cambia cada
 * temporada (1983 la Ereklasse Heren 2026-27): se busca en el speelschema de
 * rugby.nl. Los equipos llevan el " 1" del primer equipo del club.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, intOf, parseClock, seasonStartYear, syntheticId, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

const SOURCE = 'nl';
const SLUG = 'ereklasse';

const MESES: Record<string, number> = {
    januari: 1, februari: 2, maart: 3, april: 4, mei: 5, juni: 6,
    juli: 7, augustus: 8, september: 9, oktober: 10, november: 11, december: 12,
};

export function speelschemaUrl(startYear: number): string {
    return `https://rugby.nl/competitie/speelschema/seizoen-${startYear}-${startYear + 1}/`;
}

/** La poule de la Ereklasse masculina (primera fase) en el speelschema. */
export function findEreklassePoule(html: string): string | null {
    return html.match(/https:\/\/pr01\.allunited\.nl\/x\/competition\/poule\/RUGBYBOND\/\d{4}-\d{4}\/\d+\/ereklasse-heren-1e-fase/)?.[0] ?? null;
}

const limpiar = (v: string) => v.replace(/\s+1$/, '').trim();

export function parseNetherlandsMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    const resultados = html.split(/<table class="results">/).slice(1).join('');
    let dia: [number, number, number] | null = null;
    for (const tr of resultados.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const celdas = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => textOf(c[1]));
        if (celdas.length === 1) {
            const f = celdas[0].match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i);
            dia = f && MESES[f[2].toLowerCase()] ? [+f[3], MESES[f[2].toLowerCase()], +f[1]] : null;
            continue;
        }
        if (!dia || celdas.length < 5 || celdas[0] === 'Tijd') continue;
        const hora = parseClock(celdas[0]) ?? [14, 30];
        const local = limpiar(celdas[2]);
        const visita = limpiar(celdas[3]);
        const goles = celdas[4].match(/^(\d+)\s*-\s*(\d+)$/);
        const kickoff = zonedToUtcMs(dia[0], dia[1], dia[2], hora[0], hora[1], 'Europe/Amsterdam');
        const clave = `${dia[0]}${String(dia[1]).padStart(2, '0')}${String(dia[2]).padStart(2, '0')}`;
        const m = buildMatch(
            league, SOURCE, syntheticId(clave, local, visita), kickoff,
            { name: local, score: goles ? +goles[1] : null },
            { name: visita, score: goles ? +goles[2] : null },
            null, nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export function parseNetherlandsTable(html: string): OfficialTableRow[] {
    const tabla = html.match(/<table id="team-ranking"[\s\S]*?<\/table>/)?.[0];
    if (!tabla) return [];
    const filas: OfficialTableRow[] = [];
    for (const tr of tabla.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const c = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => textOf(x[1]));
        // # Team GW W V G Pnt GW GT +/-
        if (c.length < 10 || intOf(c[0]) === null) continue;
        const n = (i: number) => intOf(c[i]) ?? 0;
        filas.push({
            position: n(0), name: limpiar(c[1]), logo: '',
            played: n(2), won: n(3), lost: n(4), drawn: n(5), points: n(6),
            pointsFor: n(7), pointsAgainst: n(8), tryBonus: null, losingBonus: null,
        });
    }
    return filas;
}

export async function fetchNetherlands(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const league = wrLeagueBySlug(SLUG)!;
    const poule = findEreklassePoule(await get(speelschemaUrl(seasonStartYear(nowMs, league.seasonStartMonth))));
    if (!poule) throw new Error('no se encontro la poule de la Ereklasse en el speelschema');
    const html = await get(poule);
    const tabla = parseNetherlandsTable(html);
    return { matches: parseNetherlandsMatches(html, league, nowMs), tables: tabla.length ? { [SLUG]: tabla } : {} };
}
