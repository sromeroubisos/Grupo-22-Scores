/**
 * La ficha de una LIGA de World Rugby, para `/api/tournaments?id=wr-liga-<slug>`.
 *
 * Mismo molde que `rugbyPassTournamentBundle.ts`: los partidos salen de
 * `external_match_cache` (los deja el cron `worldrugby-ligas-sync` cada hora) y
 * no se le vuelve a pedir nada a la fuente para dibujar el torneo. La tabla es
 * CALCULADA con esos resultados y lleva la nota que lo dice: la fuente no
 * publica tabla ni tries (ver `worldRugbyLeagues.ts`).
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import {
    WR_LEAGUE_LOGO,
    computeWrLeagueTable,
    wrLeagueTableNote,
    wrLeagueSeasonOf,
    wrLeagueTournamentId,
    wrLeagueGroupKey,
    wrLeagueZoneLabels,
    parseWrLeagueTournamentId,
    type WrLeagueDef,
} from './worldRugbyLeagues.ts';

const PROVIDER = 'worldrugby';

/**
 * La tabla OFICIAL de las ligas que la publican (Gales, Escocia, Georgia,
 * Paises Bajos, Belgica): la deja el cron `ligas-oficiales-sync` en
 * `external_tournament_standings_overrides` con este id, sin tabla propia ni
 * migracion. Esa tabla solo se lee por id, asi que no se cruza con las demas.
 */
export const OFFICIAL_TABLE_ID_PREFIX = 'liga-tabla:';
export const OFFICIAL_TABLE_KIND = 'official_league_table';

export interface OfficialTableRowLike {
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
    group?: string;
}

async function leerTablaOficial(supabase: SupabaseClient, tournamentId: string): Promise<OfficialTableRowLike[] | null> {
    try {
        const { data } = await supabase
            .from('external_tournament_standings_overrides')
            .select('groups')
            .eq('id', `${OFFICIAL_TABLE_ID_PREFIX}${tournamentId}`)
            .maybeSingle();
        const grupos = Array.isArray((data as { groups?: unknown } | null)?.groups) ? (data as { groups: unknown[] }).groups : [];
        // Una entrada por grupo (Serie A1, Serie B); las ligas de tabla unica, una sola sin nombre.
        const rows = grupos
            .filter((g) => (g as { kind?: unknown })?.kind === OFFICIAL_TABLE_KIND)
            .flatMap((g) => {
                const { rows: filas, name } = g as { rows?: unknown; name?: unknown };
                if (!Array.isArray(filas)) return [];
                const nombre = typeof name === 'string' && name ? name : undefined;
                return (filas as OfficialTableRowLike[]).map((f) => ({ ...f, group: f.group ?? nombre }));
            });
        return rows.length > 0 ? rows : null;
    } catch {
        return null;
    }
}

interface CachedRow {
    id: string;
    sport: string | null;
    tournament_id: string | null;
    country_name: string | null;
    home_team: { id?: string; name?: string; logo?: string } | null;
    away_team: { id?: string; name?: string; logo?: string } | null;
    score: { home: number | null; away: number | null } | null;
    status: string;
    date_time: string;
    round_label: string | null;
}

// --------------------------------------------------------------------------
// El cuadro
// --------------------------------------------------------------------------

type CuadroEquipo = { id: string; name: string; logo: string };

export interface WrLeagueBracketMatch {
    match_id: string;
    home_team: CuadroEquipo;
    away_team: CuadroEquipo;
    score_home: number | null;
    score_away: number | null;
    winner_id: string | null;
    match_start_iso: string | null;
    status: 'finished' | 'live' | 'scheduled';
    bracket_slot: number;
    round_index: number;
}

export interface WrLeagueBracket {
    stageId: string;
    name: string;
    active: boolean;
    rounds: { round_id: string; name: string; matches: WrLeagueBracketMatch[] }[];
}

/**
 * El cuadro de una temporada, armado con el `round_label` que deja el cron (la
 * fase de World Rugby en castellano). Mismo formato que las llaves de Dakar: los
 * nombres de ronda son los que reconoce `PlayoffBracket` (la final con campeon,
 * el tercer puesto aparte). Una liga sin fases no tiene cuadro.
 */
export function buildWrLeagueBrackets(
    filas: readonly Pick<CachedRow, 'id' | 'home_team' | 'away_team' | 'score' | 'status' | 'date_time' | 'round_label'>[],
    tournamentId: string,
): WrLeagueBracket[] {
    const rondas = [
        { id: 'cuartos', label: 'Cuartos de final', name: 'Cuartos de final' },
        { id: 'semis', label: 'Semifinal', name: 'Semifinales' },
        { id: 'final', label: 'Final', name: 'Final' },
        { id: 'tercer', label: 'Tercer puesto', name: 'Tercer puesto' },
    ];
    const equipo = (lado: CachedRow['home_team']): CuadroEquipo => ({ id: lado?.id ?? '', name: lado?.name ?? '', logo: lado?.logo ?? '' });
    const rounds = rondas
        .map((ronda) => ({
            ronda,
            partidos: filas
                .filter((f) => (f.round_label ?? '').trim() === ronda.label)
                .sort((a, b) => a.date_time.localeCompare(b.date_time) || a.id.localeCompare(b.id)),
        }))
        .filter((r) => r.partidos.length > 0)
        .map(({ ronda, partidos }, indice) => ({
            round_id: `${tournamentId}-${ronda.id}`,
            name: ronda.name,
            matches: partidos.map((f, slot): WrLeagueBracketMatch => {
                const home = equipo(f.home_team);
                const away = equipo(f.away_team);
                const final = f.status === 'final';
                const h = final || f.status === 'live' ? f.score?.home ?? null : null;
                const a = final || f.status === 'live' ? f.score?.away ?? null : null;
                const decidido = final && h !== null && a !== null && h !== a;
                return {
                    match_id: f.id,
                    home_team: home,
                    away_team: away,
                    score_home: h,
                    score_away: a,
                    winner_id: decidido ? (h! > a! ? home.id : away.id) : null,
                    match_start_iso: f.date_time,
                    status: final ? 'finished' : f.status === 'live' ? 'live' : 'scheduled',
                    bracket_slot: slot + 1,
                    round_index: indice + 1,
                };
            }),
        }));
    // Sin semifinal ni final no es un cuadro: un tercer puesto suelto no se dibuja.
    if (!rounds.some((r) => r.name === 'Semifinales' || r.name === 'Final')) return [];
    return [{ stageId: `${tournamentId}-cuadro`, name: 'Cuadro', active: true, rounds }];
}

function equipoVista(lado: CachedRow['home_team']) {
    const id = lado?.id ?? '';
    const name = lado?.name ?? '';
    return {
        id,
        team_id: id,
        name,
        short_name: name,
        logo: lado?.logo ?? '',
        image_path: lado?.logo ?? '',
        small_image_path: lado?.logo ?? '',
        team_url: '',
        country_name: name,
        provider: PROVIDER,
        source: PROVIDER,
    };
}

function partidoVista(fila: CachedRow, league: WrLeagueDef) {
    const fecha = new Date(fila.date_time);
    const valida = !Number.isNaN(fecha.getTime());
    return {
        match_id: fila.id,
        event_key: fila.id,
        timestamp: valida ? Math.floor(fecha.getTime() / 1000) : null,
        date: valida ? fecha.toISOString() : fila.date_time,
        match_status: fila.status,
        event_status: fila.status,
        status: fila.status,
        status_text: fila.status === 'final' ? 'Finalizado' : fila.status === 'live' ? 'En vivo' : 'Programado',
        event_name: fila.round_label ?? '',
        round_number: null,
        tournament_id: fila.tournament_id ?? '',
        tournament_name: league.name,
        tournament_name_short: league.name,
        tournament_logo: league.logo ?? (league.source ? '' : WR_LEAGUE_LOGO),
        tournament_stage_name: fila.round_label ?? '',
        country_name: fila.country_name ?? league.country,
        sport_id: fila.sport ?? 'rugby',
        home_team: equipoVista(fila.home_team),
        away_team: equipoVista(fila.away_team),
        home_team_name: fila.home_team?.name ?? '',
        away_team_name: fila.away_team?.name ?? '',
        home_team_logo: fila.home_team?.logo ?? '',
        away_team_logo: fila.away_team?.logo ?? '',
        scores: { home: fila.score?.home ?? null, away: fila.score?.away ?? null, penalties: null },
        url: '',
        provider: PROVIDER,
        source: PROVIDER,
    };
}

export async function getWrLeagueTournamentBundle(
    league: WrLeagueDef,
    supabase: SupabaseClient,
    requestedSeason?: string | null,
    nowIso: string = new Date().toISOString()
) {
    const tournamentId = wrLeagueTournamentId(league.slug);
    const { data } = await supabase
        .from('external_match_cache')
        .select('id, sport, tournament_id, country_name, home_team, away_team, score, status, date_time, round_label')
        .eq('tournament_id', tournamentId)
        .order('date_time', { ascending: false });
    const todas = (data ?? []) as CachedRow[];

    // Temporadas, de la mas nueva a la mas vieja. Por defecto, la de hoy si
    // tiene partidos; si no, la mas reciente.
    const temporadas = [...new Set(todas.map((f) => wrLeagueSeasonOf(league, f.date_time)).filter((t): t is string => !!t))]
        .sort((a, b) => b.localeCompare(a));
    const pedida = String(requestedSeason ?? '').trim();
    const hoy = wrLeagueSeasonOf(league, nowIso);
    const temporada = temporadas.includes(pedida)
        ? pedida
        : hoy && temporadas.includes(hoy) ? hoy : temporadas[0] ?? null;
    const filas = temporada ? todas.filter((f) => wrLeagueSeasonOf(league, f.date_time) === temporada) : todas;

    const results = filas.filter((f) => f.status === 'final').map((f) => partidoVista(f, league));
    const fixtures = filas
        .filter((f) => f.status !== 'final')
        .sort((a, b) => a.date_time.localeCompare(b.date_time))
        .map((f) => partidoVista(f, league));

    // Vigente si tiene algun partido de hace menos de 30 dias o por jugar. Se
    // mira la FECHA y no el estado: una edicion vieja sin marcadores publicados
    // (la Zona B de la Africa Cup) no puede quedar "en curso" para siempre.
    const ultimaFecha = filas.reduce((max, f) => (f.date_time > max ? f.date_time : max), '');
    const vigente = ultimaFecha !== '' && Date.parse(ultimaFecha) >= Date.parse(nowIso) - 30 * 24 * 3600 * 1000;

    // La tabla oficial vale solo para la temporada en curso: es lo unico que
    // publican las federaciones. Las temporadas viejas se calculan.
    const oficial = temporada && temporada === hoy ? await leerTablaOficial(supabase, tournamentId) : null;
    const logos = new Map<string, string>();
    const ids = new Map<string, string>();
    for (const f of todas) {
        for (const lado of [f.home_team, f.away_team]) {
            if (lado?.name && lado.logo && !logos.has(lado.name)) logos.set(lado.name, lado.logo);
            if (lado?.name && lado.id && !ids.has(lado.name)) ids.set(lado.name, lado.id);
        }
    }
    // El equipo de la tabla oficial es el mismo de los partidos: mismo id (si no,
    // la ficha cuenta el doble de equipos). Georgia nombra distinto en la tabla
    // ("Khvamli Tbilisi") que en los partidos ("Khvamli"): vale el prefijo.
    const delPartido = (nombre: string): string | null => {
        if (ids.has(nombre)) return nombre;
        const candidatos = [...ids.keys()].filter((n) => nombre.startsWith(`${n} `));
        return candidatos.length === 1 ? candidatos[0] : null;
    };
    const tabla = oficial
        ? oficial.map((f) => {
            const comun = delPartido(f.name);
            const nombre = comun ?? f.name;
            return {
            teamId: (comun && ids.get(comun)) || `liga-tabla-${f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            name: nombre,
            // El de los partidos primero: es el escudo LOCAL; el de la tabla de la
            // fuente cuelga de un servidor ajeno.
            logo: logos.get(nombre) || f.logo || '',
            played: f.played, won: f.won, drawn: f.drawn, lost: f.lost,
            pointsFor: f.pointsFor, pointsAgainst: f.pointsAgainst, diff: f.pointsFor - f.pointsAgainst,
            tryBonus: f.tryBonus, losingBonus: f.losingBonus ?? 0, points: f.points,
            group: f.group,
            };
        })
        : computeWrLeagueTable(filas).map((f) => ({ ...f, logo: logos.get(f.name) ?? '', tryBonus: null as number | null, group: undefined as string | undefined }));
    // La posicion se cuenta dentro de cada grupo.
    const enGrupo = new Map<string, number>();
    // Un torneo de seven por zonas y cuadro no tiene tabla general (`noTable`).
    const rows = (league.noTable ? [] : tabla).map((f) => {
        const grupo = f.group ?? league.name;
        const i = enGrupo.get(grupo) ?? 0;
        enGrupo.set(grupo, i + 1);
        const identidad = {
            id: f.teamId, team_id: f.teamId, name: f.name, short_name: f.name,
            logo: f.logo, image_path: f.logo, team_url: '', provider: PROVIDER, source: PROVIDER,
        };
        return {
            position: i + 1,
            rank: i + 1,
            name: f.name,
            team_name: f.name,
            team_id: f.teamId,
            team_logo: f.logo,
            logo: f.logo,
            team_url: '',
            team: identidad,
            participant: identidad,
            group_name: grupo,
            // Para que la etiqueta de zona se resuelva dentro de SU grupo.
            group_id: wrLeagueGroupKey(tournamentId, grupo),
            matches_played: f.played,
            matches_total: f.played,
            played: f.played,
            wins: f.won,
            won: f.won,
            draws: f.drawn,
            drawn: f.drawn,
            losses: f.lost,
            lost: f.lost,
            goals_for: f.pointsFor,
            goals_against: f.pointsAgainst,
            scored: f.pointsFor,
            conceded: f.pointsAgainst,
            goal_difference: f.diff,
            try_bonus: f.tryBonus,
            losing_bonus: f.losingBonus,
            bonus_points: (f.tryBonus ?? 0) + f.losingBonus,
            points: f.points,
            points_total: f.points,
            provider: PROVIDER,
            source: PROVIDER,
        };
    });
    const cuadros = buildWrLeagueBrackets(filas, tournamentId);
    const nota = oficial ? `Tabla oficial de ${league.source?.name ?? 'la federacion'}.` : wrLeagueTableNote(league);
    const standings = [...enGrupo.keys()].map((grupo) => ({
        group_name: grupo,
        name: grupo,
        note: nota,
        rows: rows.filter((r) => r.group_name === grupo),
    }));

    return {
        ids: { tournamentId, stageId: tournamentId, templateId: tournamentId, seasonId: temporada },
        details: {
            id: tournamentId,
            tournament_id: tournamentId,
            tournament_stage_id: tournamentId,
            tournament_template_id: tournamentId,
            season_id: temporada,
            season: temporada,
            is_current: vigente,
            name: league.name,
            full_name: league.name,
            country: { name: league.country },
            sport: { sport_id: 'rugby', name: 'Rugby' },
            logo: league.logo ?? (league.source ? '' : WR_LEAGUE_LOGO),
            image_path: league.logo ?? (league.source ? '' : WR_LEAGUE_LOGO),
            logo_url: league.logo ?? (league.source ? '' : WR_LEAGUE_LOGO),
            banner_url: '',
            primary_color: null,
            secondary_color: null,
            url: league.source?.url ?? 'https://www.world.rugby/',
            source: PROVIDER,
            provider: PROVIDER,
        },
        results,
        fixtures,
        standings,
        standingsForm: [] as unknown[],
        standingsHtFt: [] as unknown[],
        standingsOverUnder: [] as unknown[],
        teamLabels: wrLeagueZoneLabels(
            league,
            tournamentId,
            standings.map((g) => ({ name: g.group_name, size: g.rows.length })),
        ) as unknown[],
        topScorers: [] as unknown[],
        // El cuadro, si la temporada tiene fases de eliminacion (la Division 1 de
        // Asia: semifinales, tercer puesto y final). `draw` es el que abre.
        draw: (cuadros[0]?.rounds ?? []) as unknown[],
        brackets: cuadros,
        // Sin `id` a proposito: ver el comentario gemelo en el bundle de RugbyPass.
        archives: temporadas.map((t) => ({ season_id: t, display_name: t, name: `Temporada ${t}` })),
    };
}

// --------------------------------------------------------------------------
// Ficha de un partido de liga de federacion
// --------------------------------------------------------------------------

/** El prefijo de los partidos que el sync de federaciones escribe en la cache. */
export const OFFICIAL_LEAGUE_MATCH_PREFIX = 'liga-';
export const OFFICIAL_LEAGUE_MATCH_SOURCE = 'liga-oficial';

/** `liga-<fuente>-<id>`; nunca `liga-tabla:` (esa es la tabla, no un partido). */
export function isOfficialLeagueMatchId(value: unknown): boolean {
    return /^liga-[a-z]+-[a-z0-9-]+$/i.test(String(value ?? ''));
}

/**
 * La ficha de un partido de las ligas de federacion (FIR, WRU, SRU, DRV, …).
 *
 * El endpoint de partidos no tenia rama para los ids `liga-`: caian al camino
 * de partido local y la pantalla decia "No se encontró el partido" aunque la
 * fila estuviera en la cache. Las federaciones publican marcador y fecha, nada
 * mas: la ficha es la cabecera y la tabla del grupo del partido.
 */
export async function getOfficialLeagueMatchBundle(matchId: string, supabase: SupabaseClient) {
    if (!isOfficialLeagueMatchId(matchId)) return null;
    const { data, error } = await supabase
        .from('external_match_cache')
        .select('id, sport, tournament_id, tournament_name, country_name, home_team, away_team, score, status, date_time, round_label')
        .eq('id', matchId)
        .maybeSingle();
    let row: unknown = data;
    if (!error && !row && /^liga-fir-/i.test(matchId)) {
        // Links viejos: hasta el 07/12/2026 el id de la FIR no llevaba la
        // categoria (`liga-fir-<fase>-…`). Si el resto apunta a UN solo partido
        // de hoy (`liga-fir-<categoria>-<fase>-…`), se abre ese.
        const resto = matchId.slice('liga-fir-'.length).toLowerCase();
        const { data: candidatos } = await supabase
            .from('external_match_cache')
            .select('id, sport, tournament_id, tournament_name, country_name, home_team, away_team, score, status, date_time, round_label')
            .like('id', `liga-fir-%-${resto}`)
            .limit(2);
        if (candidatos?.length === 1) row = candidatos[0];
    }
    if (error || !row) return null;
    const fila = row as CachedRow & { tournament_name?: string | null };
    const league = parseWrLeagueTournamentId(fila.tournament_id);

    // La tabla del grupo donde juega el local; si la tabla falla, la ficha abre igual.
    let standings: Record<string, unknown>[] = [];
    let tournamentLogo = '';
    if (league) {
        try {
            const torneo = await getWrLeagueTournamentBundle(league, supabase, wrLeagueSeasonOf(league, fila.date_time));
            tournamentLogo = String(torneo.details.logo ?? '');
            const local = fila.home_team?.name ?? '';
            const grupo = torneo.standings.find((g) => g.rows.some((r) => r.name === local)) ?? (torneo.standings.length === 1 ? torneo.standings[0] : null);
            standings = grupo ? grupo.rows : [];
        } catch (e) {
            console.warn('[ligas oficiales] tabla no disponible:', e instanceof Error ? e.message : e);
        }
    }

    const kickoff = new Date(fila.date_time);
    const final = fila.status === 'final';
    const home = final ? fila.score?.home ?? null : null;
    const away = final ? fila.score?.away ?? null : null;
    const equipo = (lado: CachedRow['home_team'], score: number | null) => ({
        id: lado?.id ?? '',
        name: lado?.name ?? '',
        logo: lado?.logo ?? '',
        score,
        teamUrl: '',
        league: fila.tournament_id ?? '',
    });
    const vacio: unknown[] = [];

    return {
        source: OFFICIAL_LEAGUE_MATCH_SOURCE,
        match: {
            id: fila.id,
            externalProvider: OFFICIAL_LEAGUE_MATCH_SOURCE,
            sportId: 'rugby',
            status: fila.status,
            statusText: final ? 'Finalizado' : fila.status === 'live' ? 'En vivo' : 'Programado',
            date: kickoff.toISOString(),
            time: kickoff.toLocaleTimeString('es-AR', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                timeZone: 'America/Argentina/Buenos_Aires',
            }),
            tournament: league?.name ?? fila.tournament_name ?? '',
            tournamentLogo,
            tournamentId: fila.tournament_id ?? '',
            tournamentSeason: league ? wrLeagueSeasonOf(league, fila.date_time) ?? '' : '',
            category: league?.country ?? fila.country_name ?? '',
            round: fila.round_label ?? '',
            venue: '',
            referee: null,
            attendance: null,
            home: equipo(fila.home_team, home),
            away: equipo(fila.away_team, away),
            scores: { home, away, penalties: null },
            url: league?.source?.url ?? '',
            lineups: null,
            standings,
            h2h: vacio,
            events: vacio,
            stats: vacio,
            periods: vacio,
            officials: vacio,
            draw: vacio,
            form: vacio,
            topScorers: vacio,
        },
        h2h: vacio,
        standings,
        events: vacio,
        stats: vacio,
        periods: vacio,
        lineups: null,
        localPlayerRows: vacio,
        playerStats: null,
    };
}
