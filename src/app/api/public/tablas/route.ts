import { NextRequest, NextResponse } from 'next/server';
import { GET as standingsGET } from '@/app/api/db/standings/route';
import { getReadClient } from '@/lib/supabase/read';
import { findCountryRecord } from '@/lib/data/countries';
import { isTournamentVisibleToPublic } from '@/lib/tournamentReview';
import { resolveSerializableLogoUrl } from '@/lib/utils/logoUrl';
import {
    buildPhaseTables,
    withLiveRows,
    type PublicTable,
    type PublicTableTournament,
    type StandingInput,
} from '@/lib/standings/publicTables';

export const dynamic = 'force-dynamic';

const CACHE_CONTROL = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';
/** PostgREST no devuelve más de 1000 filas por pedido. */
const PAGE_SIZE = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ReadClient = Awaited<ReturnType<typeof getReadClient>>;

type IndexRow = {
    id: string;
    name: string | null;
    display_name: string | null;
    sport_id: string | null;
    country: string | null;
    country_id: string | null;
    priority: number | null;
    status: string | null;
    is_visible: boolean | null;
    review_status: string | null;
    organizer: { name: string | null } | null;
    standings: Array<{ last_updated: string | null }>;
};

// La clave de servicio saltea las reglas de la base, así que `is_active` se pide
// a mano: un borrador no puede aparecer acá.
async function readIndex(supabase: ReadClient): Promise<PublicTableTournament[]> {
    const rows: IndexRow[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await supabase
            .from('tournaments')
            .select(`
                id, name, display_name, sport_id, country, country_id, priority, status, is_visible, review_status,
                organizer:unions!tournaments_union_id_fkey(name),
                standings:tournament_standings!tournament_standings_tournament_id_fkey!inner(last_updated)
            `)
            .eq('is_active', true)
            .gt('standings.played', 0)
            .order('last_updated', { referencedTable: 'standings', ascending: false })
            .limit(1, { referencedTable: 'standings' })
            .order('id')
            .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        const page = (data ?? []) as unknown as IndexRow[];
        rows.push(...page);
        if (page.length < PAGE_SIZE) break;
    }

    return rows
        .filter((row) => row.sport_id && isTournamentVisibleToPublic(row))
        .map((row) => {
            const country = findCountryRecord(row.country_id, row.country)?.nameEs
                ?? row.country
                ?? 'Internacional';
            return {
                id: row.id,
                name: (row.display_name || row.name || 'Torneo').trim(),
                sport: row.sport_id as string,
                group: row.organizer?.name?.trim() || country,
                argentina: country === 'Argentina',
                priority: row.priority ?? 0,
                updatedAt: row.standings[0]?.last_updated ?? null,
            };
        });
}

async function readStandings(supabase: ReadClient, tournamentId: string, seasonId: string | null) {
    let query = supabase
        .from('tournament_standings')
        .select(`
            club_id, position, played, won, drawn, lost, scored, conceded, bonus_points, points, stats,
            club:clubs!tournament_standings_club_id_fkey(name, logo_url),
            phase:tournament_phases!tournament_standings_phase_id_fkey(id, name, order_index, is_active),
            group:tournament_groups!tournament_standings_group_id_fkey(id, name, order_index)
        `)
        .eq('tournament_id', tournamentId)
        .eq('table_type', 'general')
        .order('position', { ascending: true });
    if (seasonId) query = query.eq('season_id', seasonId);
    const { data, error } = await query;
    if (error) throw error;
    return buildPhaseTables((data ?? []) as unknown as StandingInput[]);
}

// Reusa `/api/db/standings` tal cual, como los overlays: otra cuenta acá sería
// una segunda fuente de verdad contra la ficha.
async function readLiveTable(tournamentId: string, phaseId: string, table: PublicTable): Promise<PublicTable> {
    const params = new URLSearchParams({ tournament: tournamentId, phase: phaseId });
    if (table.id !== 'general') params.set('group', table.id);
    const response = await standingsGET(new NextRequest(`http://tablas.local/api/db/standings?${params}`));
    return withLiveRows(table, response.ok ? await response.json() : null);
}

async function readTournament(supabase: ReadClient, id: string) {
    const { data: tournament, error } = await supabase
        .from('tournaments')
        .select('id, season_id, status, is_visible, review_status, current_season_id')
        .eq('id', id)
        .eq('is_active', true)
        .maybeSingle();
    if (error) throw error;
    if (!tournament || !isTournamentVisibleToPublic(tournament)) return null;

    // La temporada vigente, igual que la ficha. Si todavía no tiene posiciones
    // (recién se abrió), se muestra la última que sí las tiene, con su nombre.
    const { data: seasons, error: seasonsError } = await supabase
        .from('tournament_seasons')
        .select('id, season_code, standings:tournament_standings!tournament_standings_season_id_fkey!inner(id)')
        .eq('tournament_id', id)
        .gt('standings.played', 0)
        .limit(1, { referencedTable: 'standings' })
        .order('season_code', { ascending: false });
    if (seasonsError) throw seasonsError;

    const current = tournament.current_season_id as string | null;
    const season = current
        ? seasons?.find((item) => item.id === current) ?? seasons?.[0] ?? null
        : null;

    const phases = await readStandings(supabase, id, season?.id ?? current);
    return {
        id,
        season: String(season?.season_code ?? tournament.season_id ?? ''),
        phases: await Promise.all(phases.map(async (phase) => ({
            ...phase,
            tables: await Promise.all(phase.tables.map(async (saved) => {
                const table = await readLiveTable(id, phase.id, saved);
                return {
                    ...table,
                    rows: table.rows.map((row) => ({
                        ...row,
                        // Un escudo embebido pesa cientos de KB: viaja como dirección.
                        logo: resolveSerializableLogoUrl(row.logo, { key: row.clubId, name: row.team }),
                    })),
                };
            })),
        }))),
    };
}

// GET /api/public/tablas               → torneos que tienen posiciones cargadas
// GET /api/public/tablas?torneo=<uuid> → sus tablas, por fase y zona
export async function GET(request: NextRequest) {
    const id = request.nextUrl.searchParams.get('torneo');
    if (id !== null && !UUID.test(id)) {
        return NextResponse.json({ error: 'Torneo inválido' }, { status: 400 });
    }

    try {
        const supabase = await getReadClient();
        const headers = { 'Cache-Control': CACHE_CONTROL };
        if (!id) {
            return NextResponse.json({ tournaments: await readIndex(supabase) }, { headers });
        }
        const tournament = await readTournament(supabase, id);
        return tournament
            ? NextResponse.json(tournament, { headers })
            : NextResponse.json({ error: 'Torneo no encontrado' }, { status: 404 });
    } catch (error) {
        console.error('[GET /api/public/tablas]', error);
        return NextResponse.json({ error: 'No se pudieron leer las tablas' }, { status: 500 });
    }
}
