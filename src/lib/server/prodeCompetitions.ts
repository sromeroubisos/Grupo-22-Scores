import { getReadClient } from '@/lib/supabase/read';
import { createAdminClient } from '@/lib/supabase/admin';
import { getProdeSourceSummary, normalizeProdeSourceBinding } from '@/lib/prode/source';
import { isFootballSport } from '@/lib/externalProviderPolicy';
import { SUPPORTED_ESPN_FOOTBALL_LEAGUES, toEspnFootballTournamentId } from '@/lib/services/espnFootball';
import { buildEspnFootballTournaments } from '@/lib/data/tournaments/espnFootballCatalog';
import { buildTeamLogoProxyUrl, normalizeLogoUrl } from '@/lib/utils/logoUrl';
import type {
    ProdeBaseCompetitionOption,
    ProdeCompetitionEventStats,
    ProdeSourceBinding,
    ProdePrivateLeagueSummary,
    PublicProdeCompetition,
    PublicProdeCompetitionDetail,
    PublicProdeEventSummary,
    PublicProdeUserTotal,
} from '@/lib/prode/types';

type AnyRow = Record<string, unknown>;
type SchemaStatus<T> = { schemaReady: boolean; data: T };
type QueryError = { code?: string; message?: string } | null;

interface SupabaseQueryLike<T> extends PromiseLike<{ data: T[] | null; error: QueryError }> {
    select(columns: string): SupabaseQueryLike<T>;
    in(column: string, values: readonly string[]): SupabaseQueryLike<T>;
    eq(column: string, value: string): SupabaseQueryLike<T>;
    order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }): SupabaseQueryLike<T>;
}

interface SupabaseClientLike {
    from(table: string): SupabaseQueryLike<AnyRow>;
}

interface SupabaseRpcClientLike extends SupabaseClientLike {
    rpc(fn: string, args?: Record<string, unknown>): PromiseLike<{ data: AnyRow[] | null; error: QueryError }>;
}

type UserIdentity = {
    name: string;
    avatarUrl: string | null;
};

function isMissingRelationError(error: { code?: string; message?: string } | null | undefined) {
    if (!error) return false;

    return (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        error.message?.includes('schema cache') ||
        error.message?.includes('relation') ||
        false
    );
}

function toSafeString(value: unknown) {
    return typeof value === 'string' ? value : '';
}

function toNullableString(value: unknown) {
    return typeof value === 'string' && value.trim() ? value : null;
}

function toFiniteNumber(value: unknown, fallback = 0) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : fallback;
}

function toFinitePriority(value: unknown, fallback = -1) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : fallback;
}

function toBoolean(value: unknown, fallback = false) {
    return typeof value === 'boolean' ? value : fallback;
}

function toRecord(value: unknown) {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};
}

function toRelatedRecord(value: unknown) {
    if (Array.isArray(value)) {
        return toRecord(value[0]);
    }

    return toRecord(value);
}

function toSentenceCase(value: string | null) {
    if (!value) return null;

    const cleaned = value
        .trim()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ');

    if (!cleaned) return null;

    return cleaned
        .split(' ')
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(' ');
}

function getDefaultStats(): ProdeCompetitionEventStats {
    return {
        total: 0,
        open: 0,
        live: 0,
        finished: 0,
        nextLockAt: null,
    };
}

function getDefaultMemberStats() {
    return {
        totalMembers: 0,
    };
}

function getSportLabel(value: string | null) {
    switch (value) {
        case 'rugby':
            return 'Rugby';
        case 'football':
            return 'Futbol';
        case 'basketball':
            return 'Basquet';
        case 'tennis':
            return 'Tenis';
        default:
            return value;
    }
}

/**
 * El nombre público del ranking. Sin nombre cargado ya NO se usa la parte
 * local del email: el leaderboard es público y "juan.perez1987" es un dato
 * personal (y medio email). Va "Jugador" + un sufijo corto del id, estable y
 * sin nada que identifique a la persona.
 */
function anonymousPlayerName(userId?: string | null) {
    const suffix = String(userId ?? '').replace(/[^0-9a-f]/gi, '').slice(-4).toUpperCase();
    return suffix ? `Jugador ${suffix}` : 'Jugador';
}

function resolveUserIdentity(source: unknown, fallback?: UserIdentity | null, userId?: string | null): UserIdentity {
    const userRow = toRelatedRecord(source);
    const name = toNullableString(userRow.name)
        || fallback?.name
        || anonymousPlayerName(userId ?? toNullableString(userRow.id));

    return {
        name,
        avatarUrl: toNullableString(userRow.avatar_url) || fallback?.avatarUrl || null,
    };
}

async function loadUserIdentityMap(client: SupabaseClientLike, userIds: string[]) {
    const uniqueUserIds = Array.from(new Set(userIds.filter(Boolean)));
    const identityMap = new Map<string, UserIdentity>();

    if (!uniqueUserIds.length) {
        return identityMap;
    }

    const { data, error } = await client
        .from('users')
        .select('id, name, avatar_url')
        .in('id', uniqueUserIds);

    if (error) {
        throw new Error(error.message || 'No se pudieron cargar los nombres del ranking del prode.');
    }

    ((data || []) as AnyRow[]).forEach((row) => {
        const userId = toSafeString(row.id);
        if (!userId) return;

        identityMap.set(userId, resolveUserIdentity(row, null, userId));
    });

    return identityMap;
}

function getPrivateLeagueLifecycle(row: AnyRow) {
    const metadata = toRecord(row.metadata);
    const lifecycle = toSafeString(metadata.lifecycle);
    return lifecycle === 'archived' || lifecycle === 'deleted' ? lifecycle : 'active';
}

function buildStatsMap(rows: AnyRow[]) {
    const now = Date.now();
    const statsMap = new Map<string, ProdeCompetitionEventStats>();

    rows.forEach((row) => {
        const competitionId = toSafeString(row.competition_id);
        if (!competitionId) return;

        const current = statsMap.get(competitionId) || getDefaultStats();
        current.total += 1;

        const status = toSafeString(row.status);
        if (status === 'live') current.live += 1;
        if (status === 'final' || status === 'scored') current.finished += 1;

        const lockAt = toNullableString(row.locks_at);
        if (lockAt) {
            const lockTime = new Date(lockAt).getTime();
            if (Number.isFinite(lockTime) && lockTime > now) {
                current.open += 1;
                if (!current.nextLockAt || lockTime < new Date(current.nextLockAt).getTime()) {
                    current.nextLockAt = lockAt;
                }
            }
        }

        statsMap.set(competitionId, current);
    });

    return statsMap;
}

function buildMemberStatsMap(rows: AnyRow[]) {
    const memberMap = new Map<string, { totalMembers: number }>();

    rows.forEach((row) => {
        const competitionId = toSafeString(row.competition_id);
        if (!competitionId) return;

        const current = memberMap.get(competitionId) || getDefaultMemberStats();
        current.totalMembers += 1;
        memberMap.set(competitionId, current);
    });

    return memberMap;
}

// Las competencias donde ya juega el usuario de la sesion, sacadas de las MISMAS
// filas que se recorren para contar participantes. Sin `viewerId` devuelve un set
// vacio y el lobby cae al modo explorar.
function buildViewerMembershipSet(rows: AnyRow[], viewerId: string | null | undefined) {
    const memberships = new Set<string>();
    if (!viewerId) return memberships;

    rows.forEach((row) => {
        if (toSafeString(row.user_id) !== viewerId) return;

        const competitionId = toSafeString(row.competition_id);
        if (competitionId) memberships.add(competitionId);
    });

    return memberships;
}

// `metadata` se manda entero al cliente, y adentro viaja el logo del torneo base que
// el asistente de ligas privadas guardó como data: URI. Son 2,77 MB repartidos en 20
// de las 38 competencias — el 99% del payload del lobby — para un dato que el lobby
// no dibuja: de metadata solo lee `featured`.
//
// No listamos qué campos conservar (metadata es abierta por diseño y una lista blanca
// se desactualiza sola): sacamos las imágenes embebidas donde estén y dejamos pasar
// el resto de la estructura intacta.
function stripEmbeddedImages(value: unknown): unknown {
    if (typeof value === 'string') {
        return value.startsWith('data:image') ? null : value;
    }

    if (Array.isArray(value)) {
        return value.map(stripEmbeddedImages);
    }

    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, stripEmbeddedImages(item)]),
        );
    }

    return value;
}

/**
 * Arma la URL del logo de una competencia.
 *
 * No consulta nada: el proxy ya sabe resolver `entity=tournament` contra
 * `tournaments` y `external_tournaments`, así que alcanza con darle el id del
 * torneo base. Eso evita dos consultas por carga del lobby y, sobre todo, evita
 * traer los data: URI de 70 KB al cliente.
 *
 * El `fallback` sale de `metadata.baseCompetition.logoUrl`, que para las
 * competencias externas es una URL de CDN de verdad. Para las locales llega en
 * null (lo dejó así `stripEmbeddedImages`) y el proxy busca por su cuenta.
 */
function buildCompetitionLogoUrl(row: AnyRow, binding: ProdeSourceBinding, metadata: Record<string, unknown>) {
    const tournamentKey = binding.localTournamentId || binding.externalTournamentId;
    if (!tournamentKey) return null;

    const baseCompetition = toRecord(metadata.baseCompetition);

    return buildTeamLogoProxyUrl({
        key: tournamentKey,
        entity: 'tournament',
        name: toSafeString(row.name),
        fallback: normalizeLogoUrl(baseCompetition.logoUrl),
    });
}

function mapCompetition(
    row: AnyRow,
    statsMap: Map<string, ProdeCompetitionEventStats>,
    memberStatsMap: Map<string, { totalMembers: number }>,
    viewerMemberships: Set<string> = new Set(),
): PublicProdeCompetition {
    const binding = normalizeProdeSourceBinding({
        source_type: row.source_type,
        local_tournament_id: row.local_tournament_id,
        external_provider: row.external_provider,
        external_tournament_id: row.external_tournament_id,
    });

    const metadata = stripEmbeddedImages(toRecord(row.metadata)) as Record<string, unknown>;

    return {
        id: toSafeString(row.id),
        name: toSafeString(row.name),
        slug: toSafeString(row.slug),
        description: toNullableString(row.description),
        sportId: toNullableString(row.sport_id),
        status: (toSafeString(row.status) || 'draft') as PublicProdeCompetition['status'],
        visibility: (toSafeString(row.visibility) || 'public') as PublicProdeCompetition['visibility'],
        sourceBinding: binding,
        sourceSummary: getProdeSourceSummary(binding),
        predictionLeadMinutes: toFiniteNumber(row.prediction_lead_minutes),
        startAt: toNullableString(row.start_at),
        endAt: toNullableString(row.end_at),
        metadata,
        logoUrl: buildCompetitionLogoUrl(row, binding, metadata),
        stats: statsMap.get(toSafeString(row.id)) || getDefaultStats(),
        members: memberStatsMap.get(toSafeString(row.id)) || getDefaultMemberStats(),
        viewerIsMember: viewerMemberships.has(toSafeString(row.id)),
    };
}

function mapEvent(row: AnyRow): PublicProdeEventSummary {
    return {
        id: toSafeString(row.id),
        homeLabel: toSafeString(row.home_label),
        awayLabel: toSafeString(row.away_label),
        startsAt: toSafeString(row.starts_at),
        locksAt: toSafeString(row.locks_at),
        status: (toSafeString(row.status) || 'scheduled') as PublicProdeEventSummary['status'],
        scoringStatus: toSafeString(row.scoring_status) || 'pending',
        sourceBinding: normalizeProdeSourceBinding({
            source_type: row.source_type,
            local_match_id: row.local_match_id,
            external_provider: row.external_provider,
            external_match_id: row.external_match_id,
        }),
        officialResult: row.official_result && typeof row.official_result === 'object'
            ? row.official_result as Record<string, unknown>
            : null,
    };
}

function mapBaseCompetitionFromTournament(row: AnyRow): ProdeBaseCompetitionOption {
    const rawId = toSafeString(row.id);
    const displayName = toSafeString(row.display_name) || toSafeString(row.name);
    const isApiManaged = toBoolean(row.is_api_managed);
    const dataSource = toNullableString(row.data_source);
    const sportLabel = toNullableString(row.sport_name) || toNullableString(row.sport_id) || toNullableString(row.sport);
    const countryLabel = toNullableString(row.country_name) || toNullableString(row.country);
    const catalogSource = isApiManaged ? 'api' as const : 'local' as const;

    return {
        id: `tournament:${rawId}`,
        name: toSafeString(row.name),
        displayName,
        sportId: toNullableString(row.sport_id),
        sportLabel,
        countryLabel,
        logoUrl: toNullableString(row.logo_url),
        status: toSafeString(row.status) || (toBoolean(row.is_active, true) ? 'active' : 'published'),
        catalogSource,
        catalogLabel: catalogSource === 'api'
            ? `API${dataSource ? ` - ${toSentenceCase(dataSource)}` : ''}`
            : 'Base local',
        isVisible: row.is_visible === null || row.is_visible === undefined ? true : toBoolean(row.is_visible, true),
        isApiManaged,
        dataSource,
        sourceBinding: resolveTournamentSourceBinding(rawId, dataSource, toNullableString(row.external_id)),
    };
}

// Las copas europeas (Champions Cup, Challenge Cup) viven en `tournaments` con
// la historia cargada en `matches`, pero la temporada en curso entra solo por el
// cache de RugbyPass (`rp-comp-<id>`). Atadas al torneo local, una liga privada
// quedaría sin un solo partido por jugar; atadas al cache, reusan la competencia
// del prode que ya existe para ese id.
function resolveTournamentSourceBinding(rawId: string, dataSource: string | null, externalId: string | null) {
    if (dataSource === 'rugbypass' && externalId && /^rp-comp-\d+$/.test(externalId)) {
        return normalizeProdeSourceBinding({
            source_type: 'external',
            external_provider: 'rugbypass',
            external_tournament_id: externalId,
        });
    }

    return normalizeProdeSourceBinding({
        source_type: 'local',
        local_tournament_id: rawId,
    });
}

function mapBaseCompetitionFromExternalTournament(row: AnyRow): ProdeBaseCompetitionOption {
    const externalId = toSafeString(row.id);
    const provider = toNullableString(row.source) || 'external';
    const displayName = toSafeString(row.display_name) || toSafeString(row.name);
    const sportLabel = toNullableString(row.sport);
    const countryLabel = toNullableString(row.country);

    return {
        id: `external:${provider}:${externalId}`,
        name: toSafeString(row.name),
        displayName,
        sportId: sportLabel,
        sportLabel,
        countryLabel,
        logoUrl: toNullableString(row.logo_url),
        status: 'available',
        catalogSource: 'api',
        catalogLabel: `API - ${toSentenceCase(provider) || 'Externa'}`,
        isVisible: true,
        isApiManaged: true,
        dataSource: provider,
        sourceBinding: normalizeProdeSourceBinding({
            source_type: 'external',
            external_provider: provider,
            external_tournament_id: externalId,
        }),
    };
}

/**
 * Catálogo base de fútbol del prode: SIEMPRE ESPN, igual que el resto de la web
 * (ver getPreferredExternalProviderForSport y prodePlay.getExternalBaseMatches).
 * El id externo `espn-soccer-league-<slug>` es el que prodePlay sabe resolver a
 * partidos vía getEspnFootballProdeEvents, así que catálogo y eventos quedan
 * consistentes en ESPN.
 */
function buildEspnFootballBaseCompetitions(): Array<{ option: ProdeBaseCompetitionOption; priority: number }> {
    const priorityByTournamentId = new Map(
        buildEspnFootballTournaments().map((tournament) => [
            tournament.id,
            toFinitePriority((tournament as { priority?: unknown }).priority),
        ]),
    );

    return SUPPORTED_ESPN_FOOTBALL_LEAGUES.map((league) => {
        const externalId = toEspnFootballTournamentId(league.slug);
        return {
            priority: priorityByTournamentId.get(externalId) ?? -1,
            option: {
                id: `external:espn:${externalId}`,
                name: league.name,
                displayName: league.name,
                sportId: 'football',
                sportLabel: 'Fútbol',
                countryLabel: league.countryName,
                logoUrl: null,
                status: 'available',
                catalogSource: 'api',
                catalogLabel: 'API - ESPN',
                isVisible: true,
                isApiManaged: true,
                dataSource: 'espn',
                sourceBinding: normalizeProdeSourceBinding({
                    source_type: 'external',
                    external_provider: 'espn',
                    external_tournament_id: externalId,
                }),
            } satisfies ProdeBaseCompetitionOption,
        };
    });
}

async function getAllTournamentCatalogRows() {
    const supabase = await getReadClient() as unknown as SupabaseRpcClientLike;

    try {
        const rpcResponse = await supabase.rpc('get_all_tournaments', {
            p_include_hidden: true,
            p_viewer_user_id: null,
        });

        if (!rpcResponse.error) {
            return rpcResponse.data || [];
        }
    } catch {
        // Fall back to direct table queries when the RPC is unavailable.
    }

    const selectVariants = [
        'id,name,display_name,logo_url,sport_id,country,status,is_visible,priority,is_api_managed,data_source,external_id',
        'id,name,display_name,logo_url,sport_id,country,status,is_visible,priority,is_api_managed,data_source',
        'id,name,display_name,logo_url,sport_id,country,status,is_visible,priority',
        'id,name,display_name,logo_url,sport_id,country,status,is_visible',
        'id,name,display_name,logo_url,sport_id,country,status',
        'id,name,display_name,logo_url,sport_id,country',
        'id,name,display_name,logo_url,sport_id,sport_name,country,country_name,status,is_visible,priority,is_api_managed,data_source,external_id',
        'id,name,display_name',
        'id,name',
    ];

    for (const selectColumns of selectVariants) {
        const fallbackResponse = await supabase.from('tournaments').select(selectColumns);

        if (!fallbackResponse.error) {
            return (fallbackResponse.data || []) as AnyRow[];
        }

        if (!isMissingRelationError(fallbackResponse.error) && fallbackResponse.error.code !== 'PGRST204') {
            throw new Error(fallbackResponse.error.message || 'No se pudo cargar el catalogo de torneos.');
        }
    }

    throw new Error('No se pudo cargar el catalogo de torneos.');
}

export async function listProdeBaseCompetitions(): Promise<SchemaStatus<ProdeBaseCompetitionOption[]>> {
    const supabase = await getReadClient() as unknown as SupabaseRpcClientLike;
    const [tournamentResult, externalResult] = await Promise.allSettled([
        getAllTournamentCatalogRows(),
        supabase
            .from('external_tournaments')
            .select('id, source, name, display_name, logo_url, sport, country'),
    ]);

    const tournamentRows = tournamentResult.status === 'fulfilled' ? tournamentResult.value : [];
    const externalRows = externalResult.status === 'fulfilled' && !externalResult.value.error
        ? (externalResult.value.data || []) as AnyRow[]
        : [];

    if (tournamentResult.status === 'rejected' && externalResult.status === 'rejected') {
        return { schemaReady: false, data: [] };
    }

    if (externalResult.status === 'fulfilled' && externalResult.value.error && !isMissingRelationError(externalResult.value.error)) {
        throw new Error(externalResult.value.error.message || 'No se pudo cargar el catalogo externo de torneos.');
    }

    if (tournamentResult.status === 'rejected' && externalRows.length === 0) {
        return { schemaReady: false, data: [] };
    }

    // Fútbol = ESPN siempre. Descartamos el fútbol gestionado por API/externos
    // (flashscore, etc.) tanto de `tournaments` como de `external_tournaments` y
    // lo reemplazamos por el catálogo ESPN. Los torneos de fútbol 100%
    // locales/manuales (is_api_managed=false) se conservan para poder agregarlos.
    const isFootballTournamentRow = (row: AnyRow) =>
        isFootballSport(row.sport_id) || isFootballSport(row.sport_name) || isFootballSport(row.sport);
    const footballFilteredTournamentRows = tournamentRows.filter(
        (row) => !isFootballTournamentRow(row) || !toBoolean(row.is_api_managed),
    );
    const footballFilteredExternalRows = externalRows.filter((row) => !isFootballSport(row.sport));

    const normalizedTournaments = footballFilteredTournamentRows.map((row) => ({
        row,
        mapped: mapBaseCompetitionFromTournament(row),
        priority: toFinitePriority(row.priority),
    }));
    const priorityMap = new Map(normalizedTournaments.map(({ mapped, priority }) => [mapped.id, priority]));

    const coveredExternalIds = new Set(
        normalizedTournaments
            .map(({ row }) => toNullableString(row.external_id))
            .filter((candidate): candidate is string => Boolean(candidate)),
    );

    const espnFootballCompetitions = buildEspnFootballBaseCompetitions();
    for (const { option, priority } of espnFootballCompetitions) {
        priorityMap.set(option.id, priority);
    }

    const catalog = [
        ...normalizedTournaments.map(({ mapped }) => mapped),
        ...footballFilteredExternalRows
            .filter((row) => {
                const externalId = toSafeString(row.id);
                return Boolean(externalId) && !coveredExternalIds.has(externalId);
            })
            .map((row) => mapBaseCompetitionFromExternalTournament(row)),
        ...espnFootballCompetitions.map(({ option }) => option),
    ];

    catalog.sort((left, right) => {
        const leftPriority = priorityMap.get(left.id) ?? -1;
        const rightPriority = priorityMap.get(right.id) ?? -1;

        if (left.catalogSource !== right.catalogSource) {
            return left.catalogSource === 'local' ? -1 : 1;
        }
        if (leftPriority !== rightPriority) {
            return rightPriority - leftPriority;
        }
        if (left.displayName !== right.displayName) {
            return left.displayName.localeCompare(right.displayName, 'es');
        }
        return left.id.localeCompare(right.id, 'es');
    });

    return {
        schemaReady: true,
        data: catalog,
    };
}

async function getCompetitionRows(filter?: { slug?: string }) {
    const supabase = await getReadClient() as unknown as SupabaseClientLike;
    let query = supabase
        .from('prode_competitions')
        .select([
            'id',
            'name',
            'slug',
            'description',
            'status',
            'visibility',
            'source_type',
            'local_tournament_id',
            'external_provider',
            'external_tournament_id',
            'sport_id',
            'prediction_lead_minutes',
            'start_at',
            'end_at',
            'metadata',
        ].join(','))
        .in('status', ['published', 'active', 'finished'])
        .order('start_at', { ascending: true, nullsFirst: false });

    if (filter?.slug) {
        query = query.eq('slug', filter.slug);
    }

    return query;
}

/**
 * Contadores del lobby, contados en la base (`prode_competition_event_stats`):
 * una fila por competencia en vez de las ~6000 filas de prode_events, que además
 * PostgREST cortaba en 1000 y dejaba los contadores en cero. Si la función todavía
 * no existe en la base, cae a la lectura vieja para no romper el lobby.
 */
async function loadCompetitionStatsMap(supabase: SupabaseRpcClientLike, competitionIds: string[]) {
    const rpcResponse = await supabase.rpc('prode_competition_event_stats', {
        p_competition_ids: competitionIds,
    });

    if (!rpcResponse.error) {
        const statsMap = new Map<string, ProdeCompetitionEventStats>();
        (rpcResponse.data || []).forEach((row) => {
            const competitionId = toSafeString(row.competition_id);
            if (!competitionId) return;
            statsMap.set(competitionId, {
                total: toFiniteNumber(row.total),
                open: toFiniteNumber(row.open),
                live: toFiniteNumber(row.live),
                finished: toFiniteNumber(row.finished),
                nextLockAt: toNullableString(row.next_lock_at),
            });
        });
        return statsMap;
    }

    const { data: eventRows, error: eventsError } = await supabase
        .from('prode_events')
        .select('competition_id, status, locks_at')
        .in('competition_id', competitionIds);

    if (eventsError && !isMissingRelationError(eventsError)) {
        throw new Error(eventsError.message || 'No se pudieron cargar los eventos de prode.');
    }

    return buildStatsMap((eventRows || []) as AnyRow[]);
}

export async function listPublicProdeCompetitions(viewerId?: string | null): Promise<SchemaStatus<PublicProdeCompetition[]>> {
    const { data: competitionRows, error } = await getCompetitionRows();

    if (error) {
        if (isMissingRelationError(error)) {
            return { schemaReady: false, data: [] };
        }
        throw new Error(error.message || 'No se pudieron cargar las competencias de prode.');
    }

    const competitions = (competitionRows || []) as AnyRow[];
    if (!competitions.length) {
        return { schemaReady: true, data: [] };
    }

    const competitionIds = competitions.map((competition) => toSafeString(competition.id)).filter(Boolean);
    const supabase = await getReadClient() as unknown as SupabaseRpcClientLike;
    const [statsMap, { data: memberRows, error: membersError }] = await Promise.all([
        loadCompetitionStatsMap(supabase, competitionIds),
        supabase
            .from('prode_competition_members')
            .select('competition_id, user_id')
            .in('competition_id', competitionIds)
            .eq('status', 'active'),
    ]);

    if (membersError && !isMissingRelationError(membersError)) {
        throw new Error(membersError.message || 'No se pudieron cargar los participantes del prode.');
    }

    const memberStatsMap = buildMemberStatsMap((memberRows || []) as AnyRow[]);
    const viewerMemberships = buildViewerMembershipSet((memberRows || []) as AnyRow[], viewerId);

    return {
        schemaReady: true,
        data: competitions.map((competition) => mapCompetition(competition, statsMap, memberStatsMap, viewerMemberships)),
    };
}

export async function getPublicProdeCompetitionDetail(slug: string): Promise<SchemaStatus<PublicProdeCompetitionDetail | null>> {
    const { data: competitionRows, error } = await getCompetitionRows({ slug });

    if (error) {
        if (isMissingRelationError(error)) {
            return { schemaReady: false, data: null };
        }
        throw new Error(error.message || 'No se pudo cargar la competencia de prode.');
    }

    const competition = ((competitionRows || [])[0] || null) as AnyRow | null;
    if (!competition) {
        return { schemaReady: true, data: null };
    }

    const supabase = await getReadClient() as unknown as SupabaseClientLike;
    const [{ data: eventRows, error: eventsError }, { data: memberRows, error: membersError }] = await Promise.all([
        supabase
            .from('prode_events')
            .select([
                'id',
                'competition_id',
                'home_label',
                'away_label',
                'starts_at',
                'locks_at',
                'status',
                'scoring_status',
                'source_type',
                'local_match_id',
                'external_provider',
                'external_match_id',
                'official_result',
            ].join(','))
            .eq('competition_id', toSafeString(competition.id))
            .order('starts_at', { ascending: true }),
        supabase
            .from('prode_competition_members')
            .select('competition_id')
            .eq('competition_id', toSafeString(competition.id))
            .eq('status', 'active'),
    ]);

    if (eventsError && !isMissingRelationError(eventsError)) {
        throw new Error(eventsError.message || 'No se pudieron cargar los eventos de la competencia.');
    }
    if (membersError && !isMissingRelationError(membersError)) {
        throw new Error(membersError.message || 'No se pudieron cargar los participantes de la competencia.');
    }

    const eventRowsList = (eventRows || []) as AnyRow[];
    const statsMap = buildStatsMap(eventRowsList.map((eventRow) => ({
        competition_id: competition.id,
        status: eventRow.status,
        locks_at: eventRow.locks_at,
    })));
    const memberStatsMap = buildMemberStatsMap((memberRows || []) as AnyRow[]);

    return {
        schemaReady: true,
        data: {
            competition: mapCompetition(competition, statsMap, memberStatsMap),
            events: eventRowsList.map((event) => mapEvent(event)),
        },
    };
}

export async function listPublicProdeUserTotals(): Promise<SchemaStatus<PublicProdeUserTotal[]>> {
    const supabase = createAdminClient() as unknown as SupabaseClientLike;
    const { data: rows, error } = await supabase
        .from('prode_user_totals')
        .select([
            'user_id',
            'total_points',
            'exact_hits',
            'correct_outcomes',
            'competitions_joined',
            'competitions_scored',
        ].join(','));

    if (error) {
        if (isMissingRelationError(error)) {
            return { schemaReady: false, data: [] };
        }
        throw new Error(error.message || 'No se pudo cargar la tabla total del prode.');
    }

    // La posición global se calcula acá, sobre TODOS los usuarios. La columna
    // `position` de prode_user_totals no sirve para esto: el cron solo conoce a los
    // usuarios de una competencia por vez, así que su position quedaba relativa al
    // subset y el ranking global salía intercalado sin orden real de puntos. Mismo
    // desempate que el motor: puntos → exactos → aciertos → user_id.
    const totalsRows = ((rows || []) as AnyRow[]).slice().sort((left, right) => {
        const pointDiff = toFiniteNumber(right.total_points) - toFiniteNumber(left.total_points);
        if (pointDiff !== 0) return pointDiff;

        const exactDiff = toFiniteNumber(right.exact_hits) - toFiniteNumber(left.exact_hits);
        if (exactDiff !== 0) return exactDiff;

        const outcomeDiff = toFiniteNumber(right.correct_outcomes) - toFiniteNumber(left.correct_outcomes);
        if (outcomeDiff !== 0) return outcomeDiff;

        return toSafeString(left.user_id).localeCompare(toSafeString(right.user_id), 'es');
    });

    const userIdentityMap = await loadUserIdentityMap(
        supabase,
        totalsRows.map((row) => toSafeString(row.user_id)),
    );

    return {
        schemaReady: true,
        data: totalsRows.map((row, index) => {
            const userIdentity = resolveUserIdentity(
                row.users,
                userIdentityMap.get(toSafeString(row.user_id)),
                toSafeString(row.user_id),
            );
            return {
                userId: toSafeString(row.user_id),
                userName: userIdentity.name,
                avatarUrl: userIdentity.avatarUrl,
                totalPoints: toFiniteNumber(row.total_points),
                exactHits: toFiniteNumber(row.exact_hits),
                correctOutcomes: toFiniteNumber(row.correct_outcomes),
                competitionsJoined: toFiniteNumber(row.competitions_joined),
                competitionsScored: toFiniteNumber(row.competitions_scored),
                position: index + 1,
            };
        }),
    };
}

export async function listUserPrivateLeagues(userId: string): Promise<SchemaStatus<ProdePrivateLeagueSummary[]>> {
    const supabase = await getReadClient() as unknown as SupabaseClientLike;
    const { data: membershipRows, error: membershipsError } = await supabase
        .from('prode_private_league_members')
        .select('private_league_id, user_id, role')
        .eq('user_id', userId);

    if (membershipsError) {
        if (isMissingRelationError(membershipsError)) {
            return { schemaReady: false, data: [] };
        }

        throw new Error(membershipsError.message || 'No se pudieron cargar tus ligas privadas.');
    }

    const memberships = (membershipRows || []) as AnyRow[];
    const leagueIds = Array.from(new Set(memberships.map((row) => toSafeString(row.private_league_id)).filter(Boolean)));

    if (!leagueIds.length) {
        return { schemaReady: true, data: [] };
    }

    const [{ data: leagueRows, error: leaguesError }, { data: memberCountRows, error: memberCountsError }] = await Promise.all([
        supabase
            .from('prode_private_leagues')
            .select('id, slug, name, invite_code, visibility, competition_id, owner_user_id, metadata')
            .in('id', leagueIds),
        supabase
            .from('prode_private_league_members')
            .select('private_league_id')
            .in('private_league_id', leagueIds),
    ]);

    if (leaguesError) {
        throw new Error(leaguesError.message || 'No se pudieron cargar tus ligas privadas.');
    }
    if (memberCountsError && !isMissingRelationError(memberCountsError)) {
        throw new Error(memberCountsError.message || 'No se pudo contar los miembros de tus ligas.');
    }

    const leagues = (leagueRows || []) as AnyRow[];
    const competitionIds = Array.from(new Set(leagues.map((row) => toSafeString(row.competition_id)).filter(Boolean)));
    const { data: competitionRows, error: competitionsError } = competitionIds.length
        ? await supabase
            .from('prode_competitions')
            .select('id, name, sport_id')
            .in('id', competitionIds)
        : { data: [], error: null };

    if (competitionsError && !isMissingRelationError(competitionsError)) {
        throw new Error(competitionsError.message || 'No se pudieron cargar las competencias de tus ligas.');
    }

    const competitionMap = new Map(
        ((competitionRows || []) as AnyRow[]).map((row) => [toSafeString(row.id), row]),
    );
    const memberCountMap = new Map<string, number>();
    ((memberCountRows || []) as AnyRow[]).forEach((row) => {
        const leagueId = toSafeString(row.private_league_id);
        memberCountMap.set(leagueId, (memberCountMap.get(leagueId) || 0) + 1);
    });
    const membershipMap = new Map(
        memberships.map((row) => [toSafeString(row.private_league_id), row]),
    );

    return {
        schemaReady: true,
        data: leagues
            .filter((row) => getPrivateLeagueLifecycle(row) === 'active')
            .map((row) => {
                const leagueId = toSafeString(row.id);
                const membership = membershipMap.get(leagueId) || {};
                const competition = competitionMap.get(toSafeString(row.competition_id)) || {};
                const role = toNullableString(membership.role);
                const ownerUserId = toSafeString(row.owner_user_id);

                return {
                    id: leagueId,
                    slug: toSafeString(row.slug),
                    name: toSafeString(row.name),
                    competitionName: toSafeString(competition.name) || 'Competencia',
                    sportLabel: getSportLabel(toNullableString(competition.sport_id)),
                    memberCount: memberCountMap.get(leagueId) || 0,
                    inviteCode: toNullableString(row.invite_code),
                    visibility: (toSafeString(row.visibility) || 'private') as 'private' | 'public',
                    role,
                    canManage: ownerUserId === userId || role === 'admin' || role === 'owner' || role === 'moderator',
                };
            })
            .sort((left, right) => left.name.localeCompare(right.name, 'es')),
    };
}
