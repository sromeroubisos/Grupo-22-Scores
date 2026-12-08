/**
 * RUGBY AFRICA: el Africa Men's Sevens desde rugbyafrica.org, la web de la
 * confederacion (Webflow, HTML renderizado en el servidor; robots.txt permite
 * todo). World Rugby no lo publica; el femenino si, y va por World Rugby.
 *
 * Medido el 2026-12-08: `/mens-sevens` lista los partidos de todas las
 * temporadas, del mas nuevo al mas viejo, de a 100 por pagina (la siguiente
 * sale del boton `w-pagination-next`, `?5848c477_page=2`). Cada fila trae
 * `data-season` (antes de la clase de la fila: no se usa), la fecha ("04 Oct 2026", sin hora), los dos equipos, el
 * marcador y el enlace al partido, cuyo slug nombra la sede
 * (`mens-sevens-2026-mauritius-sevens-kenya-madagascar-2026-10-04`).
 *
 * Se leen dos paginas y se guardan las ultimas tres temporadas: lo de antes
 * esta incompleto en la web (12 partidos de 2018) y no suma.
 */

import { wrLeagueBySlug } from '../worldRugbyLeagues.ts';
import { getNationalTeamFlag } from '../../utils/teamLogoOverrides.ts';
import {
    buildMatch, decodeHtml, intOf, slugOf, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch,
} from './common.ts';

const HOST = 'https://rugbyafrica.org';
const SOURCE = 'rugbyafrica';
const SLUG = 'africa-mens-sevens';
const PAGINAS = 2;
const TEMPORADAS = 3;

const MESES: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

/** "La Réunion (France)" es Reunion; el resto, como lo escribe Rugby Africa. */
const NOMBRES: Record<string, string> = { 'la-reunion-france': 'Réunion' };
const nombreDe = (valor: string) => NOMBRES[slugOf(valor)] ?? valor.trim();

/** La siguiente pagina del listado, si la hay. */
export function findNextPage(html: string): string | null {
    const href = html.match(/<a[^>]*href="(\?[^"]*_page=\d+)"[^>]*class="[^"]*w-pagination-next/)?.[1]
        ?? html.match(/<a[^>]*class="[^"]*w-pagination-next[^"]*"[^>]*href="(\?[^"]*_page=\d+)"/)?.[1];
    return href ? decodeHtml(href) : null;
}

/** Como puede aparecer un equipo en el slug: "La Réunion (France)" va como `la-reunion-france` o `reunion`. */
function variantesDe(nombre: string): string[] {
    const sinParentesis = slugOf(nombre.replace(/\([^)]*\)/g, ''));
    return [...new Set([slugOf(nombre), slugOf(nombreDe(nombre)), sinParentesis, sinParentesis.replace(/^la-/, '')])].filter(Boolean);
}

/** La sede, del slug del partido: lo que queda entre la temporada y los equipos. */
export function africaLegOf(slug: string, home: string, away: string): string | null {
    let resto = slug.replace(/^mens-sevens-\d{4}-/, '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
    for (const a of variantesDe(home)) {
        for (const b of variantesDe(away)) {
            const cola = `${a}-${b}`;
            if (resto === cola) return null;
            if (resto.endsWith(`-${cola}`)) {
                resto = resto.slice(0, -cola.length - 1);
                const sede = resto.replace(/-game-\d+$/, '');
                return sede
                    .split('-')
                    .map((p) => (p === 'svns' ? 'SVNS' : p ? p[0].toUpperCase() + p.slice(1) : p))
                    .join(' ');
            }
        }
    }
    return null;
}

export function parseAfricaSevens(html: string, nowMs: number): OfficialMatch[] {
    const league = wrLeagueBySlug(SLUG);
    if (!league) return [];
    const desde = new Date(nowMs).getUTCFullYear() - (TEMPORADAS - 1);
    const salida: OfficialMatch[] = [];
    for (const fila of html.split('class="score-cms-item').slice(1)) {
        const enlace = fila.match(/href="\/matches\/([^"]+)"/)?.[1];
        const fecha = textOf(fila.match(/class="match-date">([\s\S]*?)<\/div><\/div>/)?.[1] ?? '')
            .match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
        // Los nombres de la fila, no los del <script> que Webflow mete adentro.
        const crudos = [...fila.matchAll(/class="match-team-name">([^<]*)</g)].map((m) => decodeHtml(m[1]).trim());
        if (!enlace || !fecha || crudos.length < 2) continue;
        const anio = Number(fecha[3]);
        // La temporada es el ano de la fecha. El `data-season` de Webflow va ANTES
        // de la clase por la que se corta, asi que en cada pedazo queda el de la
        // fila siguiente: leerlo corria la temporada una fila.
        if (anio < desde) continue;
        const mes = MESES[fecha[2].toLowerCase()];
        if (!mes) continue;
        const tantos = [...(fila.match(/class="score-line">((?:\s*<div>[^<]*<\/div>)+)/)?.[1] ?? '').matchAll(/<div>([^<]*)<\/div>/g)]
            .map((m) => intOf(m[1]))
            .filter((n): n is number => n !== null);
        const conMarcador = tantos.length === 2;
        // El nombre corriente para la ficha; el de la fuente para leer la sede del slug.
        const [local, visita] = crudos.map(nombreDe);
        // Sin hora en la fuente: mediodia de Africa oriental, que cae el mismo dia en todo el continente.
        const kickoff = zonedToUtcMs(anio, mes, Number(fecha[1]), 12, 0, 'Africa/Nairobi');
        const m = buildMatch(
            league, SOURCE, enlace, kickoff,
            { name: local, logo: getNationalTeamFlag(local) ?? '', score: conMarcador ? tantos[0] : null },
            { name: visita, logo: getNationalTeamFlag(visita) ?? '', score: conMarcador ? tantos[1] : null },
            africaLegOf(enlace, crudos[0], crudos[1]), nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export async function fetchRugbyAfrica(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const vistos = new Map<string, OfficialMatch>();
    let url: string | null = `${HOST}/mens-sevens`;
    for (let i = 0; url && i < PAGINAS; i++) {
        const html = await get(url);
        for (const m of parseAfricaSevens(html, nowMs)) vistos.set(m.id, m);
        const siguiente = findNextPage(html);
        url = siguiente ? `${HOST}/mens-sevens${siguiente}` : null;
    }
    return { matches: [...vistos.values()], tables: {} };
}
