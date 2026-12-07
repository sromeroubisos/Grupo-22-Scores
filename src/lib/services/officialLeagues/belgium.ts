/**
 * BELGICA: la Division 1 masculina, desde Twizzit, el sistema de competicion
 * de Belgium Rugby (rugby.be lo embebe en /competitions/; el dominio no tiene
 * robots.txt).
 *
 * Medido el 2026-12-07:
 *  - El widget de posiciones (`/v2/ranking/widget?o=28061&wsid=48896`) trae en
 *    un JSON embebido las divisiones y sus series con los equipos; la primera
 *    masculina es la serie "SEN D1" (206312 en 2026-27, cambia cada ano).
 *  - `/v2/ajax/ranking/widget/series/<id>/games` devuelve los partidos (la
 *    misma llamada que hace el widget al tocar "ver mas") con fecha sin ano
 *    ("15/11"), hora y marcador; los equipos van abreviados ("LAHU SEN MEN 1").
 *  - La pagina de la serie trae la tabla oficial.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, decodeHtml, intOf, parseClock, seasonStartYear, slugOf, textOf, yearInSeason, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

const HOST = 'https://app.twizzit.com';
const WIDGET = `${HOST}/v2/ranking/widget?o=28061&lg=2&wsid=48896`;
const SOURCE = 'be';
const SLUG = 'd1-belgica';
const SERIE = 'SEN D1';

export interface BelgianTeam {
    name: string;
    club: string;
    logo: string;
}

/** Las abreviaturas que el compactado no adivina. */
const ABREVIATURAS: Record<string, string> = {
    ROCO: 'ottignies',
    BUCS: 'saint-josse',
    LIEG: 'liegeois',
};

/** La serie y sus equipos, del JSON embebido del widget. */
export function findBelgianSeries(widgetHtml: string): { id: string; teams: BelgianTeam[] } | null {
    const inicio = widgetHtml.indexOf('new TeamNavigator(');
    if (inicio < 0) return null;
    const crudo = widgetHtml.slice(inicio).match(/data:\s*(\{[\s\S]*?\}),\s*seriesOrder/)?.[1];
    if (!crudo) return null;
    let data: Record<string, { name?: string; series?: Record<string, { name?: string; teams?: Record<string, { name?: string; club?: { name?: string; image?: string } }> }> }>;
    try {
        data = JSON.parse(crudo);
    } catch {
        return null;
    }
    for (const division of Object.values(data)) {
        for (const [id, serie] of Object.entries(division.series ?? {})) {
            if (String(serie.name ?? '').trim() !== SERIE) continue;
            const teams = Object.values(serie.teams ?? {}).map((t) => ({
                name: String(t.name ?? '').trim(),
                club: String(t.club?.name ?? t.name ?? '').trim(),
                logo: t.club?.image ? `${HOST}${t.club.image}` : '',
            }));
            return { id, teams };
        }
    }
    return null;
}

/** "LAHU SEN MEN 1" → el equipo de La Hulpe. */
export function resolveBelgianCode(label: string, teams: readonly BelgianTeam[]): BelgianTeam | null {
    const codigo = label.trim().split(/\s+/)[0]?.toUpperCase() ?? '';
    if (!codigo) return null;
    const pista = ABREVIATURAS[codigo];
    const compacto = (v: string) => slugOf(v).replace(/\b(rugby|club|royal|rc|sen|men|lad)\b/g, '').replace(/-/g, '');
    return teams.find((t) => (pista ? slugOf(t.club).includes(pista) : compacto(t.club).includes(codigo.toLowerCase())))
        ?? teams.find((t) => compacto(t.club).startsWith(codigo.toLowerCase().slice(0, 3)))
        ?? null;
}

export function parseBelgianGames(html: string, teams: readonly BelgianTeam[], league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const inicio = seasonStartYear(nowMs, league.seasonStartMonth);
    const salida: OfficialMatch[] = [];
    const bloques = html.split(/<a href="\/v2\/ranking\/widget\/game\?id=/).slice(1);
    for (const b of bloques) {
        const id = b.match(/^(\d+)/)?.[1];
        const fecha = b.match(/class="[^"]*\bdate">\s*(\d{1,2})\/(\d{1,2})\s*</);
        const titulo = decodeHtml(b.match(/title-wrapper[^>]*>\s*<div>([^<]*)<\/div>/)?.[1] ?? '').trim();
        const lados = titulo.split(/\s+-\s+/);
        if (!id || !fecha || lados.length !== 2) continue;
        const mes = +fecha[2];
        const anio = yearInSeason(mes, inicio, league.seasonStartMonth);
        const hora = parseClock(b.match(/class="[^"]*\btime">\s*([^<]*?)\s*</)?.[1]) ?? [15, 0];
        const goles = textOf(b.match(/class="score">([\s\S]*?)<\/span>/)?.[1] ?? '').match(/^(\d+)\s*-\s*(\d+)$/);
        const local = resolveBelgianCode(lados[0], teams);
        const visita = resolveBelgianCode(lados[1], teams);
        const kickoff = zonedToUtcMs(anio, mes, +fecha[1], hora[0], hora[1], 'Europe/Brussels');
        const m = buildMatch(
            league, SOURCE, id, kickoff,
            { name: local?.club ?? lados[0].trim(), logo: local?.logo, score: goles ? +goles[1] : null },
            { name: visita?.club ?? lados[1].trim(), logo: visita?.logo, score: goles ? +goles[2] : null },
            null, nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export function parseBelgianTable(html: string, teams: readonly BelgianTeam[]): OfficialTableRow[] {
    const tabla = html.match(/<table class="table ranking-table">[\s\S]*?<\/table>/)?.[0];
    if (!tabla) return [];
    const filas: OfficialTableRow[] = [];
    for (const tr of tabla.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const c = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => textOf(x[1]));
        // # Team GW W V G DV DT DS Ptn
        if (c.length < 10 || intOf(c[0]) === null) continue;
        const n = (i: number) => intOf(c[i]) ?? 0;
        const equipo = teams.find((t) => t.name === c[1]);
        filas.push({
            position: n(0), name: equipo?.club ?? c[1].replace(/\s+SEN MEN \d+$/i, ''), logo: equipo?.logo ?? '',
            played: n(2), won: n(3), lost: n(4), drawn: n(5),
            pointsFor: n(6), pointsAgainst: n(7), points: n(9), tryBonus: null, losingBonus: null,
        });
    }
    return filas;
}

export async function fetchBelgium(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const league = wrLeagueBySlug(SLUG)!;
    const serie = findBelgianSeries(await get(WIDGET));
    if (!serie) throw new Error(`no se encontro la serie ${SERIE} en el widget de Twizzit`);
    const juegos = await get(`${HOST}/v2/ajax/ranking/widget/series/${serie.id}/games?limitPast=300&limitFuture=300&widgetSettingsId=48896&languageId=2`);
    const tabla = parseBelgianTable(await get(`${HOST}/v2/ranking/widget/series?id=${serie.id}&wsid=48896&lg=2`), serie.teams);
    return { matches: parseBelgianGames(juegos, serie.teams, league, nowMs), tables: tabla.length ? { [SLUG]: tabla } : {} };
}
