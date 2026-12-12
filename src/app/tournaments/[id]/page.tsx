import { notFound, redirect } from 'next/navigation';
import { getReadClient } from '@/lib/supabase/read';
import { fetchTournamentData } from '@/lib/server/fetchTournamentData';
import { APP_TIMEZONE, getTodayKey } from '@/lib/timezone';
import { isBlockedTournamentId } from '@/lib/utils/blockedTournaments';
import TournamentDetailPage from './TournamentDetailClient';

/**
 * Ruta del proveedor cuando la fila de la base es solo la puerta de un torneo
 * que vive afuera (hoy: la Pro League de la FIH, `fih-wc-<id>`). La fila existe
 * para el buscador, el seguir y el slug legible; los partidos y la tabla salen
 * del proveedor, así que la página por slug quedaba vacía.
 */
async function externalRouteOf(id: string): Promise<string | null> {
    try {
        const supabase = await getReadClient();
        const column = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? 'id' : 'slug';
        const { data } = await supabase
            .from('tournaments')
            .select('external_id, data_source')
            .eq(column, id)
            .limit(1)
            .maybeSingle();
        const row = data as { external_id: string | null; data_source: string | null } | null;
        if (row?.data_source === 'fih' && /^fih-wc-\d+$/i.test(row.external_id || '')) return row.external_id;
        // La Champions y la Challenge Cup (data_source 'rugbypass') son la misma puerta: sus
        // partidos viven en `external_match_cache` bajo `rp-comp-<id>`. Abiertas por UUID o
        // slug caían en el camino "solo base", que lee `matches`: ahí hay 1.802 partidos del
        // archivo y PostgREST devuelve los primeros 1.000 (hasta 2012).
        if (row?.data_source === 'rugbypass' && /^rp-comp-\d+$/i.test(row.external_id || '')) return row.external_id;
    } catch {
        // Sin base no se sabe: la página sigue por su camino de siempre.
    }
    return null;
}

export default async function TournamentPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ seasonId?: string; season_id?: string; season?: string }>;
}) {
    const resolvedParams = await params;
    const resolvedSearchParams = await searchParams;
    const { id } = resolvedParams;
    const requestedSeasonId =
        resolvedSearchParams.seasonId ||
        resolvedSearchParams.season_id ||
        resolvedSearchParams.season ||
        null;

    if (isBlockedTournamentId(id)) {
        notFound();
    }

    const renderTodayKey = getTodayKey(APP_TIMEZONE);
    const renderYear = Number(renderTodayKey.slice(0, 4));

    // Only prefetch for DB tournaments (UUID or slug, not external provider ids)
    const isExternalTournament =
        id.toLowerCase().startsWith('fs-') ||
        id.toLowerCase().startsWith('ras-league-') ||
        id.toLowerCase().startsWith('espn-league-') ||
        id.toLowerCase().startsWith('espn-soccer-league-') ||
        id.toLowerCase().startsWith('espn-racing-league-') ||
        id.toLowerCase().startsWith('fih-wc-') ||
        id.toLowerCase().startsWith('fisu-') ||
        id.toLowerCase().startsWith('odesur-') ||
        id.toLowerCase().startsWith('wr-') ||
        id.toLowerCase().startsWith('dakar-');
    const isDbTournament = !isExternalTournament;
    let initialData = undefined;

    if (isDbTournament) {
        const externalRoute = await externalRouteOf(id);
        if (externalRoute) {
            redirect(`/tournaments/${encodeURIComponent(externalRoute)}`);
        }

        try {
            const data = await fetchTournamentData(id, { seasonId: requestedSeasonId });
            if (data?.error === 'Tournament not found') {
                notFound();
            }

            // Use any successful snapshot, even if partial, and let the client refresh it.
            if (data?.ok) {
                initialData = data;
            }
        } catch {
            // Fallback: client component will fetch on its own
        }
    }

    return (
        <TournamentDetailPage
            id={id}
            initialData={initialData}
            renderTodayKey={renderTodayKey}
            renderYear={renderYear}
        />
    );
}
