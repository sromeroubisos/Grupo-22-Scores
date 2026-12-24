import type { SupabaseClient } from '@supabase/supabase-js';
import { INTERNATIONAL_FRIENDLY_SLUG, isInternationalFriendly } from '@/lib/utils/internationalFriendly';

export type FriendlyHome = { tournamentId: string; phaseId: string | null; seasonId: string | null };

/**
 * Dónde se guarda un amistoso cargado sin torneo: el torneo "Amistoso
 * Internacional" de ese deporte si los clubes son de distinto país, o `null`.
 *
 * Si algo falla devuelve `null`: perder el agrupado no puede impedir la carga.
 */
export async function findInternationalFriendlyHome(
    supabase: SupabaseClient,
    match: { sportId: string; homeClubId: string; awayClubId: string },
): Promise<FriendlyHome | null> {
    const [clubs, tournaments] = await Promise.all([
        supabase.from('clubs').select('id, country').in('id', [match.homeClubId, match.awayClubId]),
        supabase
            .from('tournaments')
            .select('id, current_season_id, phases:tournament_phases(id, season_id, order_index)')
            .eq('slug', INTERNATIONAL_FRIENDLY_SLUG)
            .eq('sport_id', match.sportId)
            .eq('is_active', true)
            .limit(1),
    ]);
    if (clubs.error || tournaments.error) {
        console.warn('[amistoso internacional]', clubs.error ?? tournaments.error);
        return null;
    }

    const country = (id: string) => clubs.data?.find((club) => club.id === id)?.country as string | null | undefined;
    const tournament = tournaments.data?.[0];
    if (!tournament || !isInternationalFriendly(country(match.homeClubId), country(match.awayClubId))) return null;

    // La ficha muestra solo la temporada vigente: el partido tiene que nacer en ella.
    const seasonId = (tournament.current_season_id as string | null) ?? null;
    const phases = [...(tournament.phases ?? [])]
        .filter((phase) => !seasonId || phase.season_id === seasonId)
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
    return { tournamentId: tournament.id as string, phaseId: phases[0]?.id ?? null, seasonId };
}
