/**
 * ALEMANIA: rugbydeutschland.org, la web de la federacion (plataforma Clubee,
 * HTML renderizado en el servidor; robots.txt solo cierra bots de SEO).
 *
 * Medido el 2026-12-07: la pagina de la 1. Bundesliga sin temporada en la URL
 * abre la temporada en curso con los 90 partidos (18 fechas, "Spieltag N"),
 * cada uno con fecha, hora (vacia si no esta fijada), escudo y marcador. Las
 * clases llevan un prefijo generado (`-AWcOq_date`): se leen por el sufijo.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, intOf, parseClock, syntheticId, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch,
} from './common.ts';

export const GERMANY_URL = 'https://www.rugbydeutschland.org/1-bundesliga-384878v4';
const SOURCE = 'drv';
const SLUG = 'bundesliga-alemania';

/** "Berliner RC 1 (Senioren M)" → "Berliner RC". */
export function cleanGermanTeam(value: string): string {
    return decodeHtml(value).replace(/\s*\((Senioren|Damen|Herren)[^)]*\)\s*$/i, '').replace(/\s+\d+$/, '').trim();
}

export function parseGermanyMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    // Fechas ("Spieltag 3") y filas, en orden de aparicion.
    const marcas = [...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>|<li><div class="[^"]*_row">/g)];
    let ronda: string | null = null;
    for (let i = 0; i < marcas.length; i++) {
        const marca = marcas[i];
        if (marca[1] !== undefined) {
            const titulo = decodeHtml(marca[1]).trim();
            const n = titulo.match(/^Spieltag\s+(\d+)/i);
            ronda = n ? `Fecha ${n[1]}` : titulo || null;
            continue;
        }
        const fin = marcas[i + 1]?.index ?? html.length;
        const fila = html.slice(marca.index!, fin);
        const fecha = fila.match(/_date">(\d{2})\.(\d{2})\.(\d{4})</);
        if (!fecha) continue;
        const hora = parseClock(fila.match(/_time">([^<]*)</)?.[1]) ?? [15, 0];
        const nombres = [...fila.matchAll(/class="[^"]*_name[^"]*">([^<]*)</g)].map((m) => cleanGermanTeam(m[1]));
        const escudos = [...fila.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => decodeHtml(m[1]));
        if (nombres.length < 2) continue;
        const marcador = fila.match(/_score">([\s\S]*?)<\/span><\/div>/)?.[1] ?? '';
        const goles = [...marcador.matchAll(/>(\d+)</g)].map((m) => intOf(m[1]));
        const kickoff = zonedToUtcMs(+fecha[3], +fecha[2], +fecha[1], hora[0], hora[1], 'Europe/Berlin');
        const m = buildMatch(
            league, SOURCE, syntheticId(`${fecha[3]}${fecha[2]}${fecha[1]}`, nombres[0], nombres[1]), kickoff,
            { name: nombres[0], logo: escudos[0], score: goles.length === 2 ? goles[0] : null },
            { name: nombres[1], logo: escudos[1], score: goles.length === 2 ? goles[1] : null },
            ronda, nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export async function fetchGermany(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const html = await get(GERMANY_URL);
    if (!/<title>[^<]*Bundesliga/i.test(html)) {
        throw new Error('la pagina no es la de la 1. Bundesliga');
    }
    return { matches: parseGermanyMatches(html, wrLeagueBySlug(SLUG)!, nowMs), tables: {} };
}
