/**
 * /api/cron/rugbypass-sync
 *
 * Trae el calendario de RugbyPass y lo persiste en `external_match_cache`, que
 * es la fuente DB-first de /api/matches. Reemplaza a FlashScore en las
 * competiciones de `RUGBYPASS_COMPETITIONS`: el equivalente de FlashScore se
 * apaga en `rugbyPassSupersedes.ts`, no se muestra en ningun lado.
 *
 * Por que se cambia de proveedor: en FlashScore el rugby llega mutilado.
 * `matches/list` no completa `match_status`, asi que un partido TERMINADO llega
 * con `is_finished: false` y se publica como programado. RugbyPass manda
 * `sts: 'Result'` explicito.
 *
 * Es UNA sola llamada al proveedor (~2 MB con el calendario entero), asi que no
 * hace falta iterar por fecha como hace fixture-sync.
 *
 * Vercel Cron: cada hora. Autenticacion: Bearer {CRON_SECRET}.
 */
import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isMissingTableError } from '@/lib/utils/supabaseSchema';
import { mapExternalMatchToCached, upsertMatches } from '@/lib/services/externalMatchCache';
import {
    getRugbyPassEventsFor,
    getRugbyPassFixtures,
    getRugbyPassSeasonFixtures,
    getRugbyPassSeasons,
} from '@/lib/services/rugbyPass';
import {
    RUGBYPASS_COMPETITIONS,
    RUGBYPASS_SEASON_PAGES,
    rugbyPassTeamSlugOf,
    type RugbyPassMatch,
} from '@/lib/services/rugbyPassParser';
import { competitionsWithoutSupersede } from '@/lib/services/rugbyPassSupersedes';

export const dynamic = 'force-dynamic';
// 17 paginas de competicion x (temporadas + 2 fixtures): con 60 s no entraban.
export const maxDuration = 300;

const SPORT = 'rugby';

/** Tanda de upsert. 1498 partidos entran en cuatro viajes. */
const UPSERT_BATCH = 400;

/** Las tres primeras letras alcanzan para la abreviatura de la tarjeta. */
function shortName(name: string): string {
    return name.trim().slice(0, 3).toUpperCase() || 'EQU';
}

function toCached(match: RugbyPassMatch) {
    return mapExternalMatchToCached({
        id: match.id,
        sport: SPORT,
        tournamentId: match.tournamentId,
        tournamentName: match.competitionName,
        countryName: match.country,
        homeTeam: {
            id: match.home.id,
            name: match.home.name,
            logo: match.home.logo,
            shortName: shortName(match.home.name),
            image_path: match.home.logo,
            small_image_path: match.home.logo,
        },
        awayTeam: {
            id: match.away.id,
            name: match.away.name,
            logo: match.away.logo,
            shortName: shortName(match.away.name),
            image_path: match.away.logo,
            small_image_path: match.away.logo,
        },
        score: { home: match.home.score, away: match.away.score },
        status: match.status,
        // Solo se llama con partidos de hora conocida: ver el filtro de abajo.
        dateTime: match.kickoff as string,
        roundLabel: match.roundLabel,
    });
}

/**
 * CUANTAS TEMPORADAS SE REFRESCAN de cada pagina de competicion.
 *
 * Dos: la que se esta jugando y la siguiente, que el proveedor publica con
 * meses de anticipacion (el Seis Naciones 2027 ya esta cargado en septiembre de
 * 2026). Con una sola, el fixture del ano que viene no entraria hasta enero y
 * la pantalla de proximos partidos se quedaria corta justo cuando la miran.
 *
 * Las temporadas VIEJAS no se piden nunca acá: no cambian, y bajarlas cada hora
 * seria pagar cuarenta requests para reescribir lo mismo. Esas entran una vez,
 * con `src/scripts/rugbypass-temporadas.ts`.
 */
const TEMPORADAS_POR_PAGINA = 2;

/**
 * LOS PARTIDOS QUE NO ESTAN EN EL CALENDARIO.
 *
 * `load-init-fixtures-data` trae seis competiciones y nada mas — medido: de sus
 * 1498 partidos, cero son del Seis Naciones o de las copas europeas. El resto
 * sale de la pagina de cada competicion, que ademas acepta temporada.
 *
 * Una pagina que falla no puede voltear la corrida: el calendario ya se escribio
 * y estas son un agregado. Se cuenta y se sigue.
 */
async function syncPaginasDeCompeticion(): Promise<{
    matches: RugbyPassMatch[];
    pages: number;
    failed: string[];
}> {
    const matches: RugbyPassMatch[] = [];
    const failed: string[] = [];
    let pages = 0;

    const pedirPagina = async (pagina: string) => {
        try {
            const temporadas = (await getRugbyPassSeasons(pagina)).slice(0, TEMPORADAS_POR_PAGINA);
            // Sin lista de temporadas no se adivina un ano: pedir uno inventado
            // devuelve vacio y quedaria como "esta competicion no tiene partidos".
            if (temporadas.length === 0) {
                failed.push(`${pagina}: sin lista de temporadas`);
                return;
            }
            for (const temporada of temporadas) {
                matches.push(...(await getRugbyPassSeasonFixtures(pagina, temporada)));
                pages++;
            }
        } catch (e) {
            failed.push(`${pagina}: ${e instanceof Error ? e.message : String(e)}`);
        }
    };

    // De a tres paginas a la vez: con diecisiete, de a una no entraba en el
    // tiempo de la funcion, y todas juntas es golpear al proveedor de rafaga.
    const PARALELAS = 3;
    const paginas = [...RUGBYPASS_SEASON_PAGES];
    for (let i = 0; i < paginas.length; i += PARALELAS) {
        await Promise.all(paginas.slice(i, i + PARALELAS).map(pedirPagina));
    }

    return { matches, pages, failed };
}

/** Cuantas fichas se abren por corrida. Cada una es un request aparte. */
const MAX_EVENT_FETCHES = 30;

/** Hasta cuando atras se buscan eventos de un partido ya jugado. */
const EVENT_LOOKBACK_MS = 48 * 60 * 60 * 1000;

/**
 * LOS EVENTOS DEL PARTIDO.
 *
 * No hay API: vienen renderizados en la ficha (`/live/<slug>/?g=<id>`), asi que
 * es un request por partido. Por eso se acotan a los que empezaron hace menos de
 * 48 h y se saltean los que YA tienen eventos guardados y estan cerrados: un
 * partido terminado no cambia mas, no tiene sentido volver a bajarlo cada hora.
 *
 * Van a `external_match_events` y no a `match_events` porque esa ultima exige
 * `match_id UUID REFERENCES matches(id)`, y un partido externo no esta en
 * `matches`. Si la tabla todavia no existe (la migracion se corre a mano), esto
 * se saltea y lo reporta en vez de voltear la sincronizacion.
 */
async function syncRugbyPassEvents(
    supabase: SupabaseClient,
    fixtures: RugbyPassMatch[]
): Promise<{ fetched: number; written: number; skipped: boolean }> {
    const ahora = Date.now();
    const candidatos = fixtures.filter((m) => {
        if (!m.kickoffKnown || (m.status !== 'final' && m.status !== 'live')) return false;
        const desde = ahora - new Date(m.kickoff as string).getTime();
        return desde > 0 && desde < EVENT_LOOKBACK_MS;
    });
    if (candidatos.length === 0) return { fetched: 0, written: 0, skipped: false };

    const { data: yaGuardados, error: readError } = await supabase
        .from('external_match_events')
        .select('match_id')
        .in('match_id', candidatos.map((m) => m.id));

    if (readError) {
        if (readError.code === '42P01' || isMissingTableError(readError, 'external_match_events')) {
            console.warn('[rugbypass-sync] external_match_events no existe: aplicar 20260906120000_external_match_events.sql');
            return { fetched: 0, written: 0, skipped: true };
        }
        throw readError;
    }

    const conEventos = new Set((yaGuardados ?? []).map((r) => String(r.match_id)));
    // Un partido en vivo se vuelve a bajar aunque ya tenga eventos: le faltan los
    // que pasaron desde la ultima corrida.
    const pendientes = candidatos
        .filter((m) => m.status === 'live' || !conEventos.has(m.id))
        .slice(0, MAX_EVENT_FETCHES);

    let fetched = 0;
    let written = 0;

    for (const partido of pendientes) {
        let eventos;
        try {
            eventos = await getRugbyPassEventsFor(
                partido.gameId,
                rugbyPassTeamSlugOf(partido.home.id),
                rugbyPassTeamSlugOf(partido.away.id),
            );
        } catch (e) {
            console.warn(`[rugbypass-sync] no se pudieron leer los eventos de ${partido.id}:`, e);
            continue;
        }
        fetched++;
        // Sin eventos no se escribe nada: la Farah Palmer Cup y el Super Rugby
        // Aupiki traen marcador pero no linea de tiempo, y eso NO es un error.
        if (eventos.length === 0) continue;

        const filas = eventos.map((e, i) => ({
            match_id: partido.id,
            sort_order: i,
            type: e.type,
            side: e.side,
            minute: e.minute,
            player_name: e.playerName,
            player_slug: e.playerSlug,
            home_score: e.homeScore,
            away_score: e.awayScore,
        }));

        const { error: upsertError } = await supabase
            .from('external_match_events')
            .upsert(filas, { onConflict: 'match_id,sort_order' });
        if (upsertError) {
            console.warn(`[rugbypass-sync] upsert de eventos de ${partido.id} falló:`, upsertError.message);
            continue;
        }
        written += filas.length;
    }

    return { fetched, written, skipped: false };
}

export async function GET(request: NextRequest) {
    if (!(await authorizeCronRequest(request, 'rugbypass-sync'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startedAt = Date.now();
    const adminClient = createAdminClient();

    let fixtures: RugbyPassMatch[];
    try {
        fixtures = await getRugbyPassFixtures();
    } catch (e) {
        console.error('[rugbypass-sync] el proveedor no contesto:', e);
        return NextResponse.json(
            { ok: false, reason: 'provider_unavailable', message: String(e) },
            { status: 502 }
        );
    }

    /**
     * Un partido sin hora confirmada NO se guarda.
     *
     * `external_match_cache.date_time` no admite "solo la fecha", asi que
     * guardarlo obligaria a inventar una hora — y es exactamente el error del
     * proveedor: medianoche UTC leida como horario se muestra a las 21:00 del
     * DIA ANTERIOR en Argentina. Se saltea y se cuenta.
     *
     * No se pierde nada permanente: son fixtures futuros sin horario asignado
     * todavia (Top 14 83%, Pro D2 89%, y 0% en los partidos ya jugados), y este
     * cron corre cada hora, asi que entran solos cuando el horario aparece.
     */
    // Las competiciones que no viajan en el calendario. Van al MISMO upsert: son
    // partidos iguales a los otros, solo que entraron por otra puerta.
    const paginas = await syncPaginasDeCompeticion();
    if (paginas.failed.length > 0) {
        console.warn('[rugbypass-sync] páginas de competición con problemas:', paginas.failed.join(' · '));
    }

    // El mismo partido puede venir por las dos puertas —los test matches estan
    // en el calendario Y en la pagina de `internationals`—, y un upsert con la
    // clave repetida en la misma tanda lo rechaza entero. Gana el calendario,
    // que es la fuente con la que ya se venia escribiendo.
    const delCalendario = new Set(fixtures.map((m) => m.id));
    const todos = [...fixtures, ...paginas.matches.filter((m) => !delCalendario.has(m.id))];

    const conHora = todos.filter((m) => m.kickoffKnown);
    const sinHora = todos.length - conHora.length;

    let written = 0;
    let storageUnavailable = false;

    for (let i = 0; i < conHora.length; i += UPSERT_BATCH) {
        const tanda = conHora.slice(i, i + UPSERT_BATCH).map(toCached);
        const result = await upsertMatches(tanda, adminClient);
        written += result.written;
        if (result.skipped) storageUnavailable = true;
    }

    // Los eventos van despues de los partidos: la FK apunta a la cache, asi que
    // la fila del partido tiene que existir antes que sus eventos.
    let eventos = { fetched: 0, written: 0, skipped: false };
    try {
        eventos = await syncRugbyPassEvents(adminClient, todos);
    } catch (e) {
        console.warn('[rugbypass-sync] la sincronización de eventos falló:', e);
    }

    const porTorneo: Record<string, { total: number; guardados: number; sinHora: number }> = {};
    for (const c of RUGBYPASS_COMPETITIONS) {
        const propios = todos.filter((m) => m.competitionId === c.id);
        porTorneo[c.name] = {
            total: propios.length,
            guardados: propios.filter((m) => m.kickoffKnown).length,
            sinHora: propios.filter((m) => !m.kickoffKnown).length,
        };
    }

    const elapsed = Date.now() - startedAt;
    console.log(
        `[rugbypass-sync] ${written} partidos escritos de ${todos.length} ` +
        `(${fixtures.length} del calendario + ${todos.length - fixtures.length} de ${paginas.pages} páginas) en ${elapsed}ms` +
        (sinHora ? ` — ${sinHora} sin horario confirmado, no se publican` : '') +
        (eventos.fetched ? ` — eventos: ${eventos.written} de ${eventos.fetched} fichas` : '') +
        (eventos.skipped ? ' — eventos SALTEADOS: falta la migración external_match_events' : '') +
        (storageUnavailable ? ' — CACHÉ NO DISPONIBLE: no se escribió nada' : '')
    );

    return NextResponse.json(
        {
            ok: !storageUnavailable,
            written,
            fetched: todos.length,
            fromCalendar: fixtures.length,
            fromCompetitionPages: todos.length - fixtures.length,
            competitionPagesFailed: paginas.failed,
            skippedNoKickoffTime: sinHora,
            events: eventos,
            elapsed,
            tournaments: porTorneo,
            // Si esto trae algo que no sean Internationals (3) y el Rugby Europe
            // Championship (269), alguien sumo una competicion y se olvido de
            // apagar la de FlashScore.
            competitionsWithoutSupersede: competitionsWithoutSupersede(),
            ...(storageUnavailable
                ? {
                    storage: 'unavailable' as const,
                    reason: 'external_match_cache no existe. Aplicar 20260701090000_restore_external_match_cache.sql.',
                }
                : {}),
        },
        { status: storageUnavailable ? 500 : 200 }
    );
}
