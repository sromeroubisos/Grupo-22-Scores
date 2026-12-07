/**
 * LIGAS DE CLUBES DESDE LA API DE WORLD RUGBY (2026-12-06).
 *
 * FlashScore se deja de pagar. Para varias ligas que solo venian de ahi, la API
 * publica de World Rugby (Pulselive, la misma que ya usan el U20 Challenger y el
 * circuito SVNS) publica el calendario y los resultados: Serie A Elite y Coppa
 * Italia, el Championship ingles, la Premiership Cup, el Heartland neozelandes,
 * el Super Rugby AUS y otras. Es la fuente oficial del rugby mundial, sin clave.
 *
 * ── LO QUE LA FUENTE TRAE Y LO QUE NO ───────────────────────────────────────
 * Medido el 2026-12-06 sobre 19 eventos: fecha, hora, sede, equipos y marcador,
 * completos (Serie A Elite: 20 de 20 jugados con resultado). Lo que NO trae en
 * las ligas de clubes: tabla oficial (`/standings` vuelve con `tables: []`),
 * fecha o ronda (`eventPhase: null`) y, salvo la Farah Palmer Cup, cronologia —
 * o sea, los tries. Sin tries no hay bonus ofensivo: la tabla que se arma aca es
 * CALCULADA (4 el triunfo, 2 el empate, 1 por perder por 7 o menos) y lo dice.
 *
 * ── POR QUE UN REGISTRO Y NO LOS IDS ────────────────────────────────────────
 * World Rugby abre un evento nuevo por temporada ("Serie A Elite 2027"), con id
 * nuevo. El registro empareja por el ROTULO, asi que la temporada que viene
 * entra sola, sin tocar codigo.
 */

import type { MatchStatus } from '@/types/match';
import { WR_MATCH_ID_PREFIX, classifyWrStatus } from './worldRugbyEventParser.ts';

export const WR_LEAGUE_TOURNAMENT_PREFIX = 'wr-liga-';
export const WR_LEAGUE_LOGO = '/competiciones/world-rugby.png';

export interface WrLeagueDef {
    /** Va en `wr-liga-<slug>`, que es la URL del torneo. */
    slug: string;
    name: string;
    /** `country_name` de la cache, en castellano. */
    country: string;
    /**
     * El rotulo del evento en World Rugby, sin el ano. `null` para las ligas
     * que NO salen de World Rugby sino de la web oficial de su federacion
     * (`officialLeagues/`, cron `ligas-oficiales-sync`): usan el mismo
     * registro para heredar la ficha de torneo, la tabla y el apagado de la
     * copia de FlashScore.
     */
    label: RegExp | null;
    /** De donde salen los datos, si no es World Rugby. Va en la nota de la tabla. */
    source?: { name: string; url: string };
    /**
     * Logo del torneo, siempre local (`public/competiciones/`, originales y variantes
     * en Recursos/COMPETICIONES): el propio (`liga-<slug>.png`) o, si la liga no
     * tiene, el de su federacion (`fed-*.png`).
     */
    logo?: string;
    /** Mes (1-12) en que arranca la temporada. 1 = ano calendario. */
    seasonStartMonth: number;
    /**
     * Como la publica FlashScore, normalizado (`normalizeLeagueKey`): sirve
     * para apagar la copia vieja mientras FlashScore siga pagado. Va con el pais
     * adelante, que es como llega ("ITALY: Serie A Elite"), y por eso no se
     * confunde con una liga homonima de otro pais.
     */
    flashScoreNames: readonly string[];
}

export const WR_LEAGUES: readonly WrLeagueDef[] = [
    {
        slug: 'serie-a-elite',
        name: 'Serie A Elite',
        country: 'Italia',
        logo: '/competiciones/liga-serie-a-elite.png',
        // Desde el 07/12 sale de la FIR (officialLeagues/italy.ts): World Rugby
        // la carga con atraso y sin fixture.
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: ['italy serie a elite'],
    },
    {
        slug: 'coppa-italia',
        name: 'Coppa Italia',
        country: 'Italia',
        logo: '/competiciones/liga-coppa-italia.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: ['italy coppa italia'],
    },
    // El resto de las categorias de clubes de la FIR (officialLeagues/italy.ts).
    {
        slug: 'supercoppa-italia',
        name: 'Supercoppa Italiana',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-a1-italia',
        name: 'Serie A1',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-b-italia',
        name: 'Serie B',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-a-elite-femenina',
        name: 'Serie A Elite Femenina',
        country: 'Italia',
        logo: '/competiciones/liga-serie-a-elite-femenina.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'serie-a-femenina-italia',
        name: 'Serie A Femenina',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'coppa-conference-femenina',
        name: 'Coppa Conference Femenina',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'under-18-italia',
        name: 'Campeonato Under 18',
        country: 'Italia',
        logo: '/competiciones/fed-fir.png',
        label: null,
        source: { name: 'la FIR', url: 'https://www.federugby.it/' },
        seasonStartMonth: 8,
        flashScoreNames: [],
    },
    {
        slug: 'english-championship',
        name: 'Championship',
        country: 'Inglaterra',
        logo: '/competiciones/liga-english-championship.png',
        label: /^English Championship \d{4}$/i,
        seasonStartMonth: 8,
        flashScoreNames: ['england championship rugby', 'england championship'],
    },
    {
        slug: 'premiership-rugby-cup',
        name: 'Premiership Rugby Cup',
        country: 'Inglaterra',
        logo: '/competiciones/liga-premiership-rugby-cup.png',
        label: /^Premiership Rugby Cup \d{4}$/i,
        seasonStartMonth: 8,
        flashScoreNames: ['england premiership rugby cup'],
    },
    {
        slug: 'pwr-cup',
        name: 'PWR Cup',
        country: 'Inglaterra',
        logo: '/competiciones/liga-pwr-cup.png',
        label: /^PWR Cup \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: [],
    },
    {
        slug: 'heartland-championship',
        name: 'Heartland Championship',
        country: 'Nueva Zelanda',
        logo: '/competiciones/liga-heartland-championship.png',
        label: /^Heartland Championship \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: ['new zealand heartland championships', 'new zealand heartland championship'],
    },
    {
        slug: 'farah-palmer-cup',
        name: 'Farah Palmer Cup',
        country: 'Nueva Zelanda',
        logo: '/competiciones/liga-farah-palmer-cup.png',
        label: /^Farah Palmer Cup \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: ['new zealand farah palmer cup women'],
    },
    {
        slug: 'super-rugby-aus',
        name: 'Super Rugby AUS',
        country: 'Australia',
        logo: '/competiciones/liga-super-rugby-aus.png',
        label: /^Super Rugby Aus \d{4}$/i,
        seasonStartMonth: 1,
        flashScoreNames: ['australia super rugby aus'],
    },
    {
        slug: 'celtic-challenge',
        name: 'Celtic Challenge',
        country: 'Internacional',
        logo: '/competiciones/liga-celtic-challenge.png',
        label: /^Celtic Challenge \d{4}$/i,
        seasonStartMonth: 8,
        flashScoreNames: ['europe celtic challenge women'],
    },
    {
        slug: 'japan-league-2',
        name: 'Japan Rugby League Two',
        country: 'Japón',
        logo: '/competiciones/liga-japan-league-2.png',
        label: /^Japan League 2 \d{4}$/i,
        seasonStartMonth: 12,
        flashScoreNames: ['japan league one division 2'],
    },
    // ── Desde la web oficial de cada federacion (`ligas-oficiales-sync`) ──
    {
        slug: 'super-rygbi-cymru',
        name: 'Super Rygbi Cymru',
        country: 'Gales',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['wales super rygbi cymru'],
        source: { name: 'la WRU', url: 'https://www.wru.wales/' },
        logo: '/competiciones/liga-super-rygbi-cymru.png',
    },
    {
        slug: 'admiral-national-league',
        name: 'Admiral National League',
        country: 'Gales',
        logo: '/competiciones/fed-wru.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['wales premiership'],
        source: { name: 'la WRU', url: 'https://www.wru.wales/' },
    },
    {
        slug: 'premiership-escocia',
        name: 'Arnold Clark Premiership',
        country: 'Escocia',
        logo: '/competiciones/fed-scottish-rugby.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['scotland premiership'],
        source: { name: 'Scottish Rugby', url: 'https://fixtures.scottishrugby.org/club-rugby' },
    },
    {
        slug: 'bundesliga-alemania',
        name: '1. Bundesliga',
        country: 'Alemania',
        logo: '/competiciones/liga-bundesliga-alemania.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['germany 1 bundesliga'],
        source: { name: 'Rugby Deutschland', url: 'https://www.rugbydeutschland.org/' },
    },
    {
        slug: 'liga-rumania',
        name: 'Liga de Rugby Kaufland',
        country: 'Rumania',
        logo: '/competiciones/liga-liga-rumania.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: ['romania liga nationala', 'romania superliga'],
        source: { name: 'la Federacion Rumana', url: 'https://rugbyromania.ro/' },
    },
    {
        slug: 'didi-10',
        name: 'Didi 10',
        country: 'Georgia',
        logo: '/competiciones/liga-didi-10.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['georgia didi 10'],
        source: { name: 'la Union Georgiana', url: 'https://rugby.ge/' },
    },
    {
        slug: 'ereklasse',
        name: 'Ereklasse',
        country: 'Países Bajos',
        logo: '/competiciones/fed-rugby-nederland.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['netherlands ereklasse'],
        source: { name: 'Rugby Nederland', url: 'https://rugby.nl/competitie/' },
    },
    {
        slug: 'd1-belgica',
        name: 'Division 1',
        country: 'Bélgica',
        logo: '/competiciones/liga-d1-belgica.png',
        label: null,
        seasonStartMonth: 8,
        flashScoreNames: ['belgium elite league', 'belgium division 1', 'belgium d1'],
        source: { name: 'Belgium Rugby', url: 'https://www.rugby.be/competitions/' },
    },
    {
        slug: 'extraliga-chequia',
        name: 'Extraliga',
        country: 'Chequia',
        logo: '/competiciones/liga-extraliga-chequia.png',
        label: null,
        seasonStartMonth: 1,
        flashScoreNames: ['czech republic extraliga', 'czechia extraliga'],
        source: { name: 'la Union Checa', url: 'https://www.rugbyunion.cz/souteze' },
    },
] as const;

export function wrLeagueTournamentId(slug: string): string {
    return `${WR_LEAGUE_TOURNAMENT_PREFIX}${slug}`;
}

export function wrLeagueBySlug(slug: string): WrLeagueDef | null {
    return WR_LEAGUES.find((l) => l.slug === slug) ?? null;
}

/** `serie-a-elite` de `wr-liga-serie-a-elite`; `null` si no es una liga registrada. */
export function parseWrLeagueTournamentId(value: unknown): WrLeagueDef | null {
    const texto = String(value ?? '').trim().toLowerCase();
    if (!texto.startsWith(WR_LEAGUE_TOURNAMENT_PREFIX)) return null;
    return wrLeagueBySlug(texto.slice(WR_LEAGUE_TOURNAMENT_PREFIX.length));
}

/** La liga de un evento de World Rugby, por su rotulo. */
export function wrLeagueOfEventLabel(label: unknown): WrLeagueDef | null {
    const texto = String(label ?? '').trim();
    return WR_LEAGUES.find((l) => l.label?.test(texto)) ?? null;
}

/** Minusculas, sin acentos ni puntuacion: "ITALY: Serie A Elite" → "italy serie a elite". */
export function normalizeLeagueKey(value: unknown): string {
    return String(value ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/** Temporada de una fecha: "2026" o "2026-27", igual que RugbyPass. */
export function wrLeagueSeasonOf(league: WrLeagueDef, iso: string): string | null {
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return null;
    const anio = fecha.getUTCFullYear();
    const mes = fecha.getUTCMonth() + 1;
    const inicio = league.seasonStartMonth;
    const anioInicio = mes >= inicio ? anio : anio - 1;
    if (inicio === 1) return String(anioInicio);
    return `${anioInicio}-${String((anioInicio + 1) % 100).padStart(2, '0')}`;
}

// --------------------------------------------------------------------------
// Partidos
// --------------------------------------------------------------------------

export interface WrLeagueMatch {
    id: string;
    tournamentId: string;
    tournamentName: string;
    country: string;
    kickoffIso: string;
    status: MatchStatus;
    home: { id: string; name: string; score: number | null };
    away: { id: string; name: string; score: number | null };
    venue: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function obj(value: unknown): Record<string, unknown> | null {
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function num(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    return null;
}

/** Un lugar del cuadro sin dueno ("Winner SF1", "TBC") no es un equipo. */
function esPlaceholder(nombre: string): boolean {
    return !nombre || /^(tbc|tba|tbd)$/i.test(nombre) || /^(winner|loser)\b/i.test(nombre) || /^\d+(st|nd|rd|th)\b/i.test(nombre);
}

export function wrLeagueTeamId(rawId: unknown, name: string): string {
    const id = String(rawId ?? '').trim();
    return `wr-team-${id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

/**
 * Los partidos de un `/event/{id}/schedule`. Se descartan los que no tienen los
 * dos equipos definidos o no tienen hora: la cache exige las dos cosas.
 */
export function parseWrLeagueSchedule(json: unknown, league: WrLeagueDef, nowMs: number): WrLeagueMatch[] {
    const root = obj(json);
    const crudos = Array.isArray(root?.matches) ? (root.matches as unknown[]) : [];
    const salida: WrLeagueMatch[] = [];

    for (const crudo of crudos) {
        const m = obj(crudo);
        if (!m) continue;
        const matchId = String(m.matchId ?? '').toLowerCase();
        if (!UUID_RE.test(matchId)) continue;

        const kickoffMs = num(obj(m.time)?.millis);
        if (kickoffMs === null) continue;

        const equipos = Array.isArray(m.teams) ? (m.teams as unknown[]).map(obj) : [];
        const nombres = equipos.map((e) => String(e?.name ?? '').trim());
        if (nombres.length < 2 || esPlaceholder(nombres[0]) || esPlaceholder(nombres[1])) continue;

        const status = classifyWrStatus(String(m.status ?? ''), kickoffMs, nowMs);
        const jugado = status === 'final' || status === 'live';
        const marcador = Array.isArray(m.scores) ? (m.scores as unknown[]) : [];
        const venue = obj(m.venue);

        salida.push({
            id: `${WR_MATCH_ID_PREFIX}${matchId}`,
            tournamentId: wrLeagueTournamentId(league.slug),
            tournamentName: league.name,
            country: league.country,
            kickoffIso: new Date(kickoffMs).toISOString(),
            status,
            home: { id: wrLeagueTeamId(equipos[0]?.id, nombres[0]), name: nombres[0], score: jugado ? num(marcador[0]) ?? 0 : null },
            away: { id: wrLeagueTeamId(equipos[1]?.id, nombres[1]), name: nombres[1], score: jugado ? num(marcador[1]) ?? 0 : null },
            venue: [String(venue?.name ?? '').trim(), String(venue?.city ?? '').trim()].filter(Boolean).join(', ') || null,
        });
    }
    return salida;
}

// --------------------------------------------------------------------------
// La copia de FlashScore
// --------------------------------------------------------------------------

/**
 * La liga registrada de la que esta fila es COPIA de FlashScore, o `null`.
 *
 * Se compara el nombre entero tal como llega ("ITALY: Serie A Elite"), con el
 * pais adelante: "Championship" a secas es tambien una liga de futbol y la de
 * Gales. Nunca matchea una fila de World Rugby (`wr-`).
 */
export function flashScoreCopyOf(match: {
    id?: unknown;
    tournamentName?: unknown;
    countryName?: unknown;
    tournament?: { name?: unknown; country?: unknown } | null;
}): WrLeagueDef | null {
    const propio = String(match.id ?? '').toLowerCase();
    if (propio.startsWith('wr-') || propio.startsWith('liga-')) return null;
    const nombre = String(match.tournamentName ?? match.tournament?.name ?? '');
    const pais = String(match.countryName ?? match.tournament?.country ?? '');
    const candidatos = new Set([
        normalizeLeagueKey(nombre),
        normalizeLeagueKey(`${pais} ${nombre.split(':').pop() ?? ''}`),
    ]);
    for (const league of WR_LEAGUES) {
        if (league.flashScoreNames.some((n) => candidatos.has(n))) return league;
    }
    return null;
}

/** Las ligas que traen al menos un partido de World Rugby en esta tanda. */
export function wrLeaguesPresent(matches: readonly { tournamentId?: unknown; tournament?: { id?: unknown } | null }[]): Set<string> {
    const presentes = new Set<string>();
    for (const m of matches) {
        const league = parseWrLeagueTournamentId(m.tournamentId ?? m.tournament?.id);
        if (league) presentes.add(league.slug);
    }
    return presentes;
}

// --------------------------------------------------------------------------
// Tabla calculada
// --------------------------------------------------------------------------

export interface WrLeagueTableRow {
    teamId: string;
    name: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    pointsFor: number;
    pointsAgainst: number;
    diff: number;
    losingBonus: number;
    points: number;
}

/**
 * 4 el triunfo, 2 el empate, 1 por perder por 7 o menos. Sin bonus ofensivo:
 * la fuente no publica los tries (ver el encabezado), y la pantalla lo avisa.
 * Desempate: puntos, diferencia, tantos a favor, nombre.
 */
export function computeWrLeagueTable(
    matches: readonly { status: string; home_team: { id?: string; name?: string } | null; away_team: { id?: string; name?: string } | null; score: { home: number | null; away: number | null } | null }[]
): WrLeagueTableRow[] {
    const filas = new Map<string, WrLeagueTableRow>();
    const fila = (id: string, name: string) => {
        let f = filas.get(id);
        if (!f) {
            f = { teamId: id, name, played: 0, won: 0, drawn: 0, lost: 0, pointsFor: 0, pointsAgainst: 0, diff: 0, losingBonus: 0, points: 0 };
            filas.set(id, f);
        }
        return f;
    };

    for (const m of matches) {
        if (m.status !== 'final') continue;
        const h = m.score?.home;
        const a = m.score?.away;
        if (typeof h !== 'number' || typeof a !== 'number') continue;
        const local = fila(String(m.home_team?.id ?? m.home_team?.name ?? ''), String(m.home_team?.name ?? ''));
        const visita = fila(String(m.away_team?.id ?? m.away_team?.name ?? ''), String(m.away_team?.name ?? ''));
        for (const [yo, pf, pc] of [[local, h, a], [visita, a, h]] as const) {
            yo.played += 1;
            yo.pointsFor += pf;
            yo.pointsAgainst += pc;
            if (pf > pc) { yo.won += 1; yo.points += 4; }
            else if (pf === pc) { yo.drawn += 1; yo.points += 2; }
            else {
                yo.lost += 1;
                if (pc - pf <= 7) { yo.losingBonus += 1; yo.points += 1; }
            }
        }
    }

    return [...filas.values()]
        .map((f) => ({ ...f, diff: f.pointsFor - f.pointsAgainst }))
        .sort((x, y) => y.points - x.points || y.diff - x.diff || y.pointsFor - x.pointsFor || x.name.localeCompare(y.name));
}

/** La nota de la tabla calculada, con la fuente de la liga. */
export function wrLeagueTableNote(league: WrLeagueDef): string {
    if (!league.source) return WR_LEAGUE_TABLE_NOTE;
    return `Tabla calculada con los resultados que publica ${league.source.name}: 4 por triunfo, 2 por empate y 1 por perder por 7 o menos. No incluye el bonus ofensivo porque la fuente no publica los tries.`;
}

export const WR_LEAGUE_TABLE_NOTE =
    'Tabla calculada con los resultados de World Rugby: 4 por triunfo, 2 por empate y 1 por perder por 7 o menos. No incluye el bonus ofensivo porque la fuente no publica los tries.';
