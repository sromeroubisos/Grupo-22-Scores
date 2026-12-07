/**
 * CHEQUIA: la Extraliga, desde rugbyunion.cz, la web de la Union Checa
 * (robots.txt permite todo menos los PDF).
 *
 * Medido el 2026-12-07: "Soutěže" lista las competencias del ano con su
 * `competitionId` (102 la Extraliga 2026; cambia cada ano, se busca por nombre).
 * La pestana de resultados trae cada partido con fecha ("6.6.2026"), fase,
 * escudos y marcador "19:12" ("-:-" si no hay). No publica la hora: va el
 * mediodia de Praga. La temporada es el ano calendario.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch,
} from './common.ts';

const BASE = 'https://www.rugbyunion.cz';
const SOURCE = 'cz';
const SLUG = 'extraliga-chequia';

export function findExtraligaId(html: string): string | null {
    for (const m of html.matchAll(/href="\/souteze\?tab=results&(?:amp;)?competitionId=(\d+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        if (/^extraliga xv\s*-\s*mu/i.test(textOf(m[2]))) return m[1];
    }
    return null;
}

function rotuloDeFase(fase: string): string | null {
    const f = fase.match(/\(([^)]+)\)/)?.[1]?.trim() ?? '';
    if (/play-?off/i.test(f)) return 'Play-off';
    if (/bar[aá][žz]/i.test(f)) return 'Promoción';
    if (/z[aá]kladn/i.test(f)) return 'Fase regular';
    return f || null;
}

export function parseCzechMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    for (const b of html.split(/<a href="\/souteze\?gameId=/).slice(1)) {
        const id = b.match(/^(\d+)/)?.[1];
        const grises = [...b.matchAll(/class="is--gray-text">([^<]*)</g)].map((m) => decodeHtml(m[1]).trim());
        const fecha = grises[0]?.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
        const nombres = [...b.matchAll(/<div class="zapas__tym-w[^"]*">[\s\S]*?<div>([^<]*)<\/div>/g)].map((m) => decodeHtml(m[1]).trim());
        const escudos = [...b.matchAll(/<img src="([^"]+)"[^>]*class="tymy__logo/g)].map((m) => m[1]);
        const marcador = textOf(b.match(/class="zapas__score-text">([\s\S]*?)<\/div>/)?.[1] ?? '').match(/^(\d+)\s*:\s*(\d+)$/);
        if (!id || !fecha || nombres.length < 2) continue;
        const kickoff = zonedToUtcMs(+fecha[3], +fecha[2], +fecha[1], 12, 0, 'Europe/Prague');
        const m = buildMatch(
            league, SOURCE, id, kickoff,
            { name: nombres[0], logo: escudos[0], score: marcador ? +marcador[1] : null },
            { name: nombres[1], logo: escudos[1], score: marcador ? +marcador[2] : null },
            rotuloDeFase(grises[1] ?? ''), nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export async function fetchCzech(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const id = findExtraligaId(await get(`${BASE}/souteze`));
    if (!id) throw new Error('no se encontro la Extraliga en Soutěže');
    return { matches: parseCzechMatches(await get(`${BASE}/souteze?tab=results&competitionId=${id}`), wrLeagueBySlug(SLUG)!, nowMs), tables: {} };
}
