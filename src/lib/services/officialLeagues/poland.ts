/**
 * POLONIA: la Ekstraliga desde polskie.rugby, la web de la Union Polaca
 * (HTML renderizado en el servidor; robots.txt permite todo).
 *
 * Medido el 2026-12-07: la pagina de la temporada (`/sezon/39/ekstraliga-rugby-20262027`;
 * el numero cambia cada ano y se busca en el menu de la portada) trae la tabla
 * oficial (M, W, P, R, B = "a favor-en contra", Pkt b. = bonus, Pkt) y, bajo
 * "Wyniki", las fechas ("Kolejka IX") con cada partido: "13:00 # 22/08/2026",
 * local, los dos tantos y visitante.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, escudoDe, intOf, parseClock, romanToInt, syntheticId, teamId, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

const HOST = 'https://polskie.rugby';
const SOURCE = 'pzr';
const SLUG = 'ekstraliga-polonia';

/**
 * El nombre del club sin el sponsor: las dos ultimas palabras, como los acorta
 * la propia PZR en sus tablas ("WizjaMed Grot Budowlani Łódź" → "Budowlani Łódź").
 * El sponsor cambia en la misma temporada ("ORLEN Orkan Sochaczew" y "RC Orkan
 * Sochaczew" en la misma pagina): con el nombre entero, un club serian dos.
 */
export function shortPolishName(value: string): string {
    const palabras = decodeHtml(value).trim().split(/\s+/).filter(Boolean);
    return palabras.slice(-2).join(' ');
}

/** La temporada en curso de la Ekstraliga, del menu de la portada. */
export function findEkstraligaUrl(homeHtml: string): string | null {
    const urls = [...homeHtml.matchAll(/href="((?:https:\/\/polskie\.rugby)?\/sezon\/(\d+)\/ekstraliga[^"]*)"/g)]
        .sort((a, b) => Number(b[2]) - Number(a[2]));
    const url = urls[0]?.[1];
    if (!url) return null;
    return url.startsWith('http') ? url : `${HOST}${url}`;
}

export function parsePolandMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const inicio = html.indexOf('<div class="calendar">');
    if (inicio < 0) return [];
    const salida: OfficialMatch[] = [];
    for (const ronda of html.slice(inicio).split('<div class="one-round">').slice(1)) {
        const titulo = decodeHtml(ronda.match(/<h4 class="title">([^<]*)</)?.[1] ?? '').trim();
        const numero = titulo.match(/Kolejka\s+([IVXLC]+|\d+)/i)?.[1];
        const n = numero ? (/^\d+$/.test(numero) ? Number(numero) : romanToInt(numero)) : null;
        for (const p of ronda.split('<div class="one-match">').slice(1)) {
            const fecha = p.match(/(\d{1,2}:\d{2})\s*#\s*(\d{2})\/(\d{2})\/(\d{4})/);
            const local = shortPolishName(textOf(p.match(/<span class="home">([\s\S]*?)<\/span>/)?.[1] ?? ''));
            const visita = shortPolishName(textOf(p.match(/<span class="away">([\s\S]*?)<\/span>/)?.[1] ?? ''));
            if (!fecha || !local || !visita) continue;
            const tantos = [...p.matchAll(/class="[^"]*\bscore">([^<]*)</g)].map((m) => intOf(m[1]));
            const hora = parseClock(fecha[1]) ?? [13, 0];
            const kickoff = zonedToUtcMs(+fecha[4], +fecha[3], +fecha[2], hora[0], hora[1], 'Europe/Warsaw');
            const conMarcador = tantos.length === 2 && tantos[0] !== null && tantos[1] !== null;
            const m = buildMatch(
                league, SOURCE, syntheticId(`${fecha[4]}${fecha[3]}${fecha[2]}`, local, visita), kickoff,
                { name: local, score: conMarcador ? tantos[0] : null },
                { name: visita, score: conMarcador ? tantos[1] : null },
                n ? `Fecha ${n}` : titulo || null, nowMs
            );
            if (m) salida.push(m);
        }
    }
    return salida;
}

export function parsePolandTable(html: string): OfficialTableRow[] {
    const tabla = [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)].map((m) => m[1])
        .find((t) => /Drużyna|Dru&#380;yna/.test(t) && /Pkt b\./.test(t));
    if (!tabla) return [];
    const filas: OfficialTableRow[] = [];
    for (const tr of tabla.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
        const c = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => textOf(m[1]));
        // #, Druzyna, M, W, P, R, B (pf-pa), Pkt b., Pkt
        if (c.length < 9 || intOf(c[0]) === null) continue;
        const tantos = c[6].match(/^(\d+)\s*[-–:]\s*(\d+)$/);
        const n = (i: number) => intOf(c[i]) ?? 0;
        const nombre = shortPolishName(c[1]);
        filas.push({
            position: n(0), name: nombre, logo: escudoDe(teamId(SOURCE, nombre), ''),
            played: n(2), won: n(3), lost: n(4), drawn: n(5),
            pointsFor: tantos ? +tantos[1] : 0, pointsAgainst: tantos ? +tantos[2] : 0,
            // La PZR publica el bonus en una sola columna.
            tryBonus: n(7), losingBonus: null, points: n(8),
        });
    }
    return filas;
}

export async function fetchPoland(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const url = findEkstraligaUrl(await get(`${HOST}/`));
    if (!url) throw new Error('no se encontro la Ekstraliga en el menu de polskie.rugby');
    const html = await get(url);
    const tabla = parsePolandTable(html);
    return { matches: parsePolandMatches(html, wrLeagueBySlug(SLUG)!, nowMs), tables: tabla.length ? { [SLUG]: tabla } : {} };
}
