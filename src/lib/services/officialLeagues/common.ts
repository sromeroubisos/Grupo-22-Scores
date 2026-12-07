/**
 * LIGAS DESDE LA WEB OFICIAL DE CADA FEDERACION (2026-12-07).
 *
 * FlashScore se deja de pagar y World Rugby no publica estas ligas. Cada una
 * sale de la pagina publica de su federacion, leida como la lee un navegador y
 * respetando el `robots.txt` de cada sitio (medido el 2026-12-07: todos
 * permiten; AllUnited, el de Paises Bajos, pide 10 s entre pedidos y aca se
 * hace uno por hora).
 *
 * Cada fuente es un modulo puro (`parse*`) mas un `fetch*` que pide las
 * paginas. Todas devuelven lo mismo: partidos (`OfficialMatch`) y, si la fuente
 * la publica, la tabla oficial (`OfficialTableRow[]`). El cron
 * `ligas-oficiales-sync` los escribe en `external_match_cache` con el torneo
 * `wr-liga-<slug>` del registro de `worldRugbyLeagues.ts`, asi la ficha del
 * torneo, la tabla y el apagado de la copia de FlashScore son los mismos que
 * los de las ligas de World Rugby.
 */

import type { MatchStatus } from '@/types/match';
import { wrLeagueTournamentId, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import { ESCUDOS_LOCALES } from './escudos.generated.ts';

export const OFFICIAL_MATCH_PREFIX = 'liga-';

export interface OfficialTeam {
    id: string;
    name: string;
    logo: string;
    score: number | null;
}

export interface OfficialMatch {
    id: string;
    tournamentId: string;
    tournamentName: string;
    country: string;
    kickoffIso: string;
    status: MatchStatus;
    home: OfficialTeam;
    away: OfficialTeam;
    roundLabel: string | null;
}

export interface OfficialTableRow {
    position: number;
    name: string;
    logo: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    pointsFor: number;
    pointsAgainst: number;
    tryBonus: number | null;
    losingBonus: number | null;
    points: number;
    /** El grupo, cuando la liga juega en varios (Serie A1, Serie B). Sin grupo: tabla unica. */
    group?: string;
}

export interface OfficialLeagueResult {
    matches: OfficialMatch[];
    /** Tabla oficial por slug de liga. Solo las que la fuente publica. */
    tables: Record<string, OfficialTableRow[]>;
}

// --------------------------------------------------------------------------
// Texto
// --------------------------------------------------------------------------

const ENTIDADES: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
};

export function decodeHtml(value: string): string {
    return value
        .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
        .replace(/&([a-z]+);/gi, (m, n) => ENTIDADES[n.toLowerCase()] ?? m);
}

/** El texto visible de un pedazo de HTML, en una linea. */
export function textOf(html: string): string {
    return decodeHtml(
        html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
            .replace(/<br\s*\/?>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
    )
        .replace(/\s+/g, ' ')
        .trim();
}

/** Las letras que NFD no descompone ("Łódź" quedaba "odz"). */
const SIN_DESCOMPONER: Record<string, string> = { 'ł': 'l', 'ø': 'o', 'ß': 'ss', 'đ': 'd', 'æ': 'ae', 'œ': 'oe', 'ħ': 'h', 'ı': 'i' };

export function slugOf(value: string): string {
    return value
        .toLowerCase()
        .replace(/[łøßđæœħı]/g, (c) => SIN_DESCOMPONER[c])
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

export function intOf(value: unknown): number | null {
    const texto = String(value ?? '').trim();
    if (!/^-?\d+$/.test(texto)) return null;
    return Number(texto);
}

// --------------------------------------------------------------------------
// Horas
// --------------------------------------------------------------------------

function offsetMs(utcMs: number, timeZone: string): number {
    const partes = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(utcMs));
    const g = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - utcMs;
}

/** La hora local de una zona (con su horario de verano) en milisegundos UTC. */
export function zonedToUtcMs(year: number, month: number, day: number, hour: number, minute: number, timeZone: string): number {
    const ingenua = Date.UTC(year, month - 1, day, hour, minute);
    const primera = offsetMs(ingenua, timeZone);
    let utc = ingenua - primera;
    const segunda = offsetMs(utc, timeZone);
    if (segunda !== primera) utc = ingenua - segunda;
    return utc;
}

/** "15:00", "15.00", "3:00 PM" → [15, 0]; `null` si no hay hora. */
export function parseClock(value: string | null | undefined): [number, number] | null {
    const m = String(value ?? '').trim().match(/^(\d{1,2})[:.](\d{2})\s*(am|pm)?$/i);
    if (!m) return null;
    let hora = Number(m[1]);
    const minuto = Number(m[2]);
    const sufijo = m[3]?.toLowerCase();
    if (sufijo === 'pm' && hora < 12) hora += 12;
    if (sufijo === 'am' && hora === 12) hora = 0;
    if (hora > 23 || minuto > 59) return null;
    return [hora, minuto];
}

/** El ano de una fecha sin ano ("25/09") dentro de la temporada que arranca en `startMonth` de `startYear`. */
export function yearInSeason(month: number, startYear: number, startMonth: number): number {
    return month >= startMonth ? startYear : startYear + 1;
}

/** El ano en que arranco la temporada que se juega en `nowMs`. */
export function seasonStartYear(nowMs: number, startMonth: number): number {
    const hoy = new Date(nowMs);
    const anio = hoy.getUTCFullYear();
    return hoy.getUTCMonth() + 1 >= startMonth ? anio : anio - 1;
}

// --------------------------------------------------------------------------
// Estado
// --------------------------------------------------------------------------

/**
 * Ninguna de estas fuentes publica en vivo: con marcador es final; sin
 * marcador, programado. Un partido sin resultado cuatro dias despues de la hora
 * no se muestra (`null`): la federacion no lo cargo o no se jugo, y dejarlo
 * como "programado" para siempre es mentir.
 */
export function statusOf(kickoffMs: number, home: number | null, away: number | null, nowMs: number): MatchStatus | null {
    if (home !== null && away !== null) return 'final';
    if (kickoffMs < nowMs - 4 * 86_400_000) return null;
    return 'scheduled';
}

export function teamId(source: string, name: string): string {
    return `liga-team-${source}-${slugOf(name)}`;
}

/**
 * El escudo LOCAL si lo tenemos (`public/clubs/<id>.png`), si no el que trae la
 * fuente. Ninguna fuente sirve escudos de todos sus clubes (Rumania, Georgia,
 * Escocia y Paises Bajos no publican ninguno), y los que sirven se cuelgan de
 * servidores ajenos: un equipo sin escudo es un hueco en la pantalla.
 */
export function escudoDe(id: string, deLaFuente: string | undefined): string {
    return ESCUDOS_LOCALES.has(id) ? `/clubs/${id}.png` : (deLaFuente ?? '');
}

export interface TeamInput {
    name: string;
    logo?: string;
    score: number | null;
}

export function buildMatch(
    league: WrLeagueDef,
    source: string,
    rawId: string,
    kickoffMs: number,
    home: TeamInput,
    away: TeamInput,
    roundLabel: string | null,
    nowMs: number,
    forcedStatus?: MatchStatus
): OfficialMatch | null {
    if (!home.name || !away.name || !Number.isFinite(kickoffMs)) return null;
    const status = forcedStatus ?? statusOf(kickoffMs, home.score, away.score, nowMs);
    if (!status) return null;
    const final = status === 'final';
    return {
        id: `${OFFICIAL_MATCH_PREFIX}${source}-${rawId}`,
        tournamentId: wrLeagueTournamentId(league.slug),
        tournamentName: league.name,
        country: league.country,
        kickoffIso: new Date(kickoffMs).toISOString(),
        status,
        home: { id: teamId(source, home.name), name: home.name, logo: escudoDe(teamId(source, home.name), home.logo), score: final ? home.score : null },
        away: { id: teamId(source, away.name), name: away.name, logo: escudoDe(teamId(source, away.name), away.logo), score: final ? away.score : null },
        roundLabel,
    };
}

export const isoDayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Un id estable para las fuentes que no numeran los partidos. */
export function syntheticId(dayKey: string, home: string, away: string): string {
    return `${dayKey}-${slugOf(home)}-${slugOf(away)}`;
}

/** "I", "XIV" → 1, 14. */
export function romanToInt(value: string): number | null {
    const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
    const s = value.toUpperCase();
    if (!/^[IVXLC]+$/.test(s)) return null;
    let total = 0;
    for (let i = 0; i < s.length; i++) {
        const a = v[s[i]];
        const b = v[s[i + 1]] ?? 0;
        total += a < b ? -a : a;
    }
    return total;
}

// --------------------------------------------------------------------------
// Pedidos
// --------------------------------------------------------------------------

export type Fetcher = (url: string) => Promise<string>;

const UA = 'Mozilla/5.0 (compatible; G22Scores/1.0; +https://www.grupo-22.com)';

/** GET con tiempo limite. Un codigo que no es 2xx es error, nunca una pagina vacia. */
export const httpText: Fetcher = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
        const res = await fetch(url, {
            headers: { 'User-Agent': UA, Accept: 'text/html,application/json;q=0.9,*/*;q=0.8' },
            cache: 'no-store',
            signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
        return await res.text();
    } finally {
        clearTimeout(timer);
    }
};
