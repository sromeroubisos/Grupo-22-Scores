/**
 * FRANCIA (rugby XV): monclubhouse.ffr.fr, la web de competiciones de la FFR
 * (Next.js renderizado en el servidor).
 *
 * Medido el 2026-12-07:
 *  - `/nationales/<competicion>/calendrier-resultats` redirige (meta refresh)
 *    a la fase y poule en curso (`qualification-50109`, `qualification-50110/72955`):
 *    el numero cambia cada temporada y asi no se escribe a mano.
 *  - La pagina de la fase trae la temporada entera como tarjetas `score-card`
 *    (fecha, hora, equipos con escudo, marcador y estado). La Nationale 2 juega
 *    en dos poules; la pagina de la primera nombra a las demas
 *    (`url_monclubhouse` en el JSON de Next).
 *  - `/classements` de la misma fase trae la tabla oficial (PTS, J, G, N, P,
 *    BO, BD; la diferencia, pero no los tantos a favor y en contra: salen de
 *    los partidos).
 *
 * Los escudos NO salen de la FFR: los sirve `api-web.monclubhouse.ffr.fr`, cuyo
 * robots.txt es `Disallow: /`. Solo van los locales (`ESCUDO_LOCAL`).
 *
 * robots.txt (medido el mismo dia) cierra `/api/*`, las fichas de partido
 * (`/*\/match*`), las paginas de cada club y las temporadas viejas: aca solo se
 * piden el calendario y la tabla de la temporada en curso, con un respiro de
 * un segundo entre pedido y pedido (lo que pide ffr.fr).
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, intOf, parseClock, slugOf, textOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

const HOST = 'https://monclubhouse.ffr.fr';
const SOURCE = 'ffr';
const ZONA = 'Europe/Paris';

export const FFR_COMPETITIONS: readonly { path: string; slug: string }[] = [
    { path: 'nationale', slug: 'nationale-francia' },
    { path: 'nationale-2', slug: 'nationale-2-francia' },
    { path: 'elite-1-feminine', slug: 'elite-1-femenina-francia' },
];

/** La fase en curso, de la redireccion de `/calendrier-resultats` ("/nationales/nationale-2/qualification-50110/72955"). */
export function findFfrPhasePath(html: string, competition: string): string | null {
    const re = new RegExp(`(/nationales/${competition}/qualification-\\d+(?:/\\d+)?)/calendrier-resultats`);
    return html.match(re)?.[1] ?? null;
}

/** Todas las poules de la fase, en el orden de la FFR. Sin poules, la fase sola. */
export function findFfrPools(html: string, phasePath: string): string[] {
    const fase = phasePath.match(/^(\/nationales\/[^/]+\/qualification-\d+)/)?.[1];
    if (!fase) return [phasePath];
    const re = new RegExp(`${fase.replace(/[/-]/g, (c) => `\\${c}`)}/(\\d+)`, 'g');
    const poules = [...new Set([...html.matchAll(re)].map((m) => m[1]))];
    return poules.length > 0 ? poules.map((p) => `${fase}/${p}`) : [phasePath];
}

/**
 * Escudos LOCALES de los clubes que ya estaban en `public/clubs/` (los del juego
 * Carrera de Rugby, revisados uno por uno el 2026-12-07). Mâcon y Langon tienen
 * ahi un escudo de relleno y el de Auch es el del FC Auch, no el del RC Auch:
 * no van. Los demas clubes quedan sin escudo hasta sumarlos con variantes.
 */
const ESCUDO_LOCAL: Record<string, string> = {
    'ca-perigourdin': 'perigueux',
    'cs-bourgoin-jallieu': 'bourgoin',
    'cs-vienne-rugby': 'vienne',
    'ol-marcquois-rugby': 'marcq',
    'rc-orleans': 'orleans',
    'rennes-etudiants-club': 'rennes',
    'rouen-normandie-rugby': 'rouen',
    'rugby-club-massy-essonne': 'massy',
    'rugby-club-de-suresnes-hauts-de-seine': 'suresnes',
    'sc-albi': 'albi',
    'stade-montois': 'stade-montois',
    'stade-olympique-chamberien-rugby-savoie-mont-blanc': 'chambery',
    'us-bressane': 'us-bressane',
    'us-carcassonnaise': 'carcassonne',
    'rugby-club-nimois': 'nimes',
    'saint-jean-de-luz-ol': 'saint-jean-de-luz',
    'blagnac-sporting-club-rugby': 'blagnac',
    'fc-grenoble-amazones': 'fc-grenoble',
    'montpellier-herault-rugby': 'montpellier',
    'rugby-club-toulon-provence-mediterranee': 'rc-toulon',
    'stade-rochelais': 'stade-rochelais',
    'stade-toulousain-rugby': 'stade-toulousain',
};

export function ffrLocalCrest(name: string): string | undefined {
    const archivo = ESCUDO_LOCAL[slugOf(name)];
    return archivo ? `/clubs/${archivo}.png` : undefined;
}

export function parseFfrMatches(html: string, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    for (const t of html.split(/<div class="score-card /).slice(1)) {
        const id = t.match(/href="[^"]*\/match\/(\d+)"/)?.[1];
        const fecha = t.match(/info-date">(\d{2})\/(\d{2})\/(\d{4})</);
        if (!id || !fecha) continue;
        const ronda = t.match(/info-date[^"]*">\s*Journ[ée]e\s+(\d+)\s*</)?.[1];
        const hora = parseClock(t.match(/info-time">([^<]*)</)?.[1]) ?? [15, 0];
        const nombres = [...t.matchAll(/class="team__team-name[^"]*">([^<]*)</g)].map((m) => decodeHtml(m[1]).trim());
        if (nombres.length < 2) continue;
        const marcador = t.match(/class="score-card__score\s[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? '';
        const goles = [...marcador.matchAll(/>(\d+)</g)].map((m) => intOf(m[1]));
        const estado = textOf(t.match(/badge__text[^"]*">([^<]*)</)?.[1] ?? '');
        const kickoff = zonedToUtcMs(+fecha[3], +fecha[2], +fecha[1], hora[0], hora[1], ZONA);
        const conMarcador = goles.length === 2;
        const m = buildMatch(
            league, SOURCE, id, kickoff,
            { name: nombres[0], logo: ffrLocalCrest(nombres[0]), score: conMarcador ? goles[0] : null },
            { name: nombres[1], logo: ffrLocalCrest(nombres[1]), score: conMarcador ? goles[1] : null },
            ronda ? `Fecha ${ronda}` : null, nowMs,
            !conMarcador && /report/i.test(estado) ? 'postponed' : !conMarcador && /annul/i.test(estado) ? 'cancelled' : undefined
        );
        if (m) salida.push(m);
    }
    return salida;
}

/**
 * La tabla oficial. La FFR no publica tantos a favor y en contra: se cuentan
 * de los partidos terminados de la misma poule (los nombres son los mismos en
 * las dos paginas).
 */
export function parseFfrTable(html: string, matches: readonly OfficialMatch[], group?: string): OfficialTableRow[] {
    const cuerpo = html.match(/<tbody class="phase-ranking__body">([\s\S]*?)<\/tbody>/)?.[1];
    if (!cuerpo) return [];
    const tantos = new Map<string, { pf: number; pa: number; logo: string }>();
    for (const m of matches) {
        for (const [yo, otro] of [[m.home, m.away], [m.away, m.home]] as const) {
            const t = tantos.get(yo.name) ?? { pf: 0, pa: 0, logo: yo.logo };
            if (m.status === 'final') {
                t.pf += yo.score ?? 0;
                t.pa += otro.score ?? 0;
            }
            tantos.set(yo.name, t);
        }
    }
    const filas: OfficialTableRow[] = [];
    for (const tr of cuerpo.matchAll(/<tr class="phase-ranking__row">([\s\S]*?)<\/tr>/g)) {
        const nombre = textOf(tr[1].match(/phase-ranking__cell--team[^>]*>([\s\S]*?)<\/td>/)?.[1] ?? '');
        const col = (c: string) => intOf(textOf(tr[1].match(new RegExp(`data-column="${c}"[^>]*>([\\s\\S]*?)</td>`))?.[1] ?? '')) ?? 0;
        const posicion = intOf(textOf(tr[1].match(/<td[^>]*>([\s\S]*?)<\/td>/)?.[1] ?? ''));
        if (!nombre || posicion === null) continue;
        const t = tantos.get(nombre);
        filas.push({
            position: posicion, name: nombre, logo: t?.logo ?? '',
            played: col('joues'), won: col('gagnes'), drawn: col('nuls'), lost: col('perdus'),
            pointsFor: t?.pf ?? 0, pointsAgainst: t?.pa ?? 0,
            tryBonus: col('bonusOffensif'), losingBonus: col('bonusDefensif'), points: col('pointTerrain'),
            ...(group ? { group } : {}),
        });
    }
    return filas;
}

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchFranceWith(get: Fetcher, nowMs: number, delayMs: number): Promise<OfficialLeagueResult> {
    const matches: OfficialMatch[] = [];
    const tables: Record<string, OfficialTableRow[]> = {};
    let primero = true;
    const pedir = async (path: string) => {
        if (!primero && delayMs > 0) await pausa(delayMs);
        primero = false;
        return get(`${HOST}${path}`);
    };
    for (const comp of FFR_COMPETITIONS) {
        const league = wrLeagueBySlug(comp.slug)!;
        const fase = findFfrPhasePath(await pedir(`/nationales/${comp.path}/calendrier-resultats`), comp.path);
        if (!fase) throw new Error(`${comp.path}: no se encontro la fase en curso`);
        const primera = await pedir(`${fase}/calendrier-resultats`);
        const poules = findFfrPools(primera, fase);
        const filas: OfficialTableRow[] = [];
        for (let i = 0; i < poules.length; i++) {
            const html = poules[i] === fase ? primera : await pedir(`${poules[i]}/calendrier-resultats`);
            const partidos = parseFfrMatches(html, league, nowMs);
            if (partidos.length === 0) throw new Error(`${comp.path}: la poule ${poules[i]} no trajo partidos`);
            matches.push(...partidos);
            const grupo = poules.length > 1 ? `Poule ${i + 1}` : undefined;
            filas.push(...parseFfrTable(await pedir(`${poules[i]}/classements`), partidos, grupo));
        }
        if (filas.length > 0) tables[comp.slug] = filas;
    }
    return { matches, tables };
}

export const fetchFrance = (get: Fetcher, nowMs: number) => fetchFranceWith(get, nowMs, 1100);
