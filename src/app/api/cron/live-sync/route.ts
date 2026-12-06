/**
 * /api/cron/live-sync
 *
 * Fetches live match state from FlashScore and persists it to external_match_cache.
 * Called by Vercel Cron every minute: "* * * * *"
 *
 * Authentication: Bearer {CRON_SECRET} header (set in Vercel env vars)
 */
import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { NextRequest, NextResponse } from 'next/server';
import { getFlashScoreLiveMatches, isFlashScoreAvailable } from '@/lib/services/flashscore';
import { getActiveSports } from '@/lib/data/sports';
import { createAdminClient } from '@/lib/supabase/admin';
import { isFlashScoreEnabledForSport, isFootballSport } from '@/lib/externalProviderPolicy';
import { getEspnFootballMatches } from '@/lib/services/espnFootball';
import {
    detectFootballChanges,
    notifyFootballChanges,
    type FootballNotifyResult,
    type PreviousLiveState,
} from '@/lib/notifications/footballLiveNotifications';
import type { Match } from '@/types/match';
import {
    mapFlashScoreMatchToCached,
    upsertMatches,
    resetStaleLiveMatches
} from '@/lib/services/externalMatchCache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getRugbyPassPoll, getRugbyPassMatchDetail } from '@/lib/services/rugbyPass';
import { RUGBYPASS_MATCH_ID_PREFIX, rugbyPassTeamSlugOf } from '@/lib/services/rugbyPassParser';
import { decidirRugbyPass } from '@/lib/services/rugbyPassLiveDecision';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * AVISOS DE FÚTBOL.
 *
 * El fútbol externo no pasa por `matches`, así que los triggers que avisan
 * "partido finalizado" y "evento del club" no lo ven. Acá se hace lo mismo
 * desde el cron: la fila guardada en `external_match_cache` es el estado
 * anterior, lo que ESPN trae ahora es el nuevo, y la diferencia son los hechos
 * (comienzo, gol, expulsión, final). Ver `footballLiveNotifications.ts`.
 *
 * Corre ANTES de escribir la caché —si no, el estado anterior ya sería el
 * nuevo— y nunca tumba el sync: un aviso que falla se registra y el marcador
 * se escribe igual.
 *
 * Devuelve además los partidos que estaban en vivo y terminaron, con su
 * marcador final según ESPN, para que la caché no se quede con el último
 * marcador visto en vivo.
 */
async function notificarFutbol(
    supabase: SupabaseClient,
    liveMatches: Match[],
): Promise<{ result: FootballNotifyResult; finished: Match[] }> {
    const liveIds = liveMatches.map((m) => m.id);
    const idList = liveIds.length > 0
        ? `,id.in.(${liveIds.map((id) => `"${id.replace(/"/g, '')}"`).join(',')})`
        : '';

    const { data, error } = await supabase
        .from('external_match_cache')
        .select('id, status, score')
        .eq('sport', 'football')
        .or(`status.eq.live${idList}`);
    if (error) throw error;

    const previous = new Map<string, PreviousLiveState>();
    for (const row of data ?? []) {
        previous.set(String(row.id), {
            id: String(row.id),
            status: String(row.status ?? ''),
            score: row.score && typeof row.score === 'object'
                ? {
                    home: typeof row.score.home === 'number' ? row.score.home : null,
                    away: typeof row.score.away === 'number' ? row.score.away : null,
                }
                : null,
        });
    }

    // Mismo request que el de vivo (memoryCache): no cuesta otro viaje a ESPN.
    const liveSet = new Set(liveIds);
    const finished = (await getEspnFootballMatches(new Date()))
        .filter((m) => m.status === 'final' && !liveSet.has(m.id) && previous.get(m.id)?.status === 'live');

    const changes = detectFootballChanges(previous, liveMatches, finished);
    const result = await notifyFootballChanges(changes, supabase);
    return { result, finished };
}

/**
 * Un partido de rugby dura unos 80 minutos de juego mas el entretiempo: 100
 * minutos desde el kickoff es el piso para darlo por terminado.
 */
/** Cuanto antes del kickoff empieza a sondearse un partido. */
const PRE_KICKOFF_MS = 15 * 60 * 1000;

/**
 * SONDEO EN VIVO DE RUGBYPASS.
 *
 * El poll acepta muchos ids en una sola llamada y contesta chico (318 bytes
 * para cuatro partidos), asi que la ventana entera del dia sale en un request.
 *
 * Solo distingue en-vivo de no-en-vivo: NO sabe decir "termino". Por eso un
 * partido se cierra recien cuando el poll lo da como no-vivo Y ya pasaron
 * `RUGBY_MATCH_SPAN_MS` desde el kickoff. Sin esa guarda, el entretiempo —donde
 * el proveedor bien puede contestar 0— cerraria el partido a los 40 minutos.
 */
async function syncRugbyPassLive(supabase: SupabaseClient) {
    const ahora = Date.now();
    const desde = new Date(ahora - 6 * 60 * 60 * 1000).toISOString();
    const hasta = new Date(ahora + PRE_KICKOFF_MS).toISOString();

    const { data: filas, error } = await supabase
        .from('external_match_cache')
        // Solo lo que hace falta para decidir. `select('*')` invitaba a
        // devolver la fila entera al escribir, y ahi estaba el bug.
        .select('id, status, date_time, score, home_team, away_team')
        .like('id', `${RUGBYPASS_MATCH_ID_PREFIX}%`)
        .in('status', ['scheduled', 'live'])
        .gte('date_time', desde)
        .lte('date_time', hasta);

    if (error) {
        console.error('[live-sync] no se pudieron leer las filas de RugbyPass:', error.message);
        return { polled: 0, updated: 0, failed: 0 };
    }
    if (!filas || filas.length === 0) return { polled: 0, updated: 0, failed: 0 };

    const porGameId = new Map<number, any>();
    for (const fila of filas) {
        const gameId = Number(String(fila.id).slice(RUGBYPASS_MATCH_ID_PREFIX.length));
        if (Number.isFinite(gameId)) porGameId.set(gameId, fila);
    }

    const resultados = await getRugbyPassPoll([...porGameId.keys()]);
    const cambiadas: any[] = [];

    const pollPorGameId = new Map(resultados.map((r) => [r.gameId, r]));

    // LA FICHA MANDA, EL POLL ES RESPALDO (ver rugbyPassLiveDecision.ts): el poll
    // contesta `status 0` y 0-0 con el partido en el segundo tiempo, y con eso
    // el cron dejaba el marcador en 0-0 y cerraba el partido a los 100 minutos.
    // Son pocas filas por corrida, asi que se pide la ficha de cada una.
    for (const [gameId, fila] of porGameId) {
        let ficha = null;
        try {
            const detalle = await getRugbyPassMatchDetail(
                gameId,
                rugbyPassTeamSlugOf(String(fila.home_team?.id ?? '')),
                rugbyPassTeamSlugOf(String(fila.away_team?.id ?? '')),
            );
            if (detalle) {
                ficha = {
                    gameId: detalle.gameId,
                    terminado: detalle.status === 'result',
                    home: detalle.homeScore,
                    away: detalle.awayScore,
                };
            }
        } catch (e) {
            console.warn(`[live-sync] ficha de RugbyPass ${gameId} no disponible, se usa el poll:`, e);
        }

        const decision = decidirRugbyPass(fila, gameId, ficha, pollPorGameId.get(gameId) ?? null, ahora);
        if (decision.cambio) {
            cambiadas.push({ id: fila.id, status: decision.status, score: decision.score });
        }
    }

    /**
     * SE ESCRIBEN LAS DOS COLUMNAS QUE CAMBIAN, NO LA FILA ENTERA.
     *
     * La primera version leia con `select('*')` y devolvia `{ ...fila }` al
     * upsert. `external_match_cache` tiene columnas GENERADAS —`home_team_id`
     * entre ellas—, y Postgres rechaza el insert entero con 428C9: «cannot
     * insert a non-DEFAULT value into column». O sea que el sondeo en vivo de
     * RugbyPass no escribio nunca.
     *
     * Y no se veia: el error se registraba con un `console.warn` y la funcion
     * contestaba `updated: 0`, que es indistinguible de "no habia nada que
     * actualizar". En la pantalla el sintoma era un partido en vivo clavado en
     * 0-0 que, al abrirlo, mostraba el marcador de verdad — porque la ficha,
     * cuando el partido esta en juego, le pregunta al proveedor en vez de leer
     * la cache.
     *
     * Por eso ahora el fallo se CUENTA y viaja en la respuesta del cron: un
     * sondeo que no pudo escribir tiene que poder verse sin abrir la pantalla.
     */
    let updated = 0;
    let fallidas = 0;
    for (const cambio of cambiadas) {
        const { error: updateError } = await supabase
            .from('external_match_cache')
            .update({ status: cambio.status, score: cambio.score })
            .eq('id', cambio.id);
        if (updateError) {
            fallidas += 1;
            console.error(`[live-sync] RugbyPass ${cambio.id} no se pudo actualizar:`, updateError.message);
            continue;
        }
        updated += 1;
    }

    return { polled: resultados.length, updated, failed: fallidas };
}


export async function GET(request: NextRequest) {
    if (!(await authorizeCronRequest(request, 'live-sync'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startedAt = Date.now();
    const adminClient = createAdminClient();
    const activeSports = getActiveSports();

    const results = await Promise.allSettled(
        activeSports.map(async (sport) => {
            if (!isFlashScoreEnabledForSport(sport.id)) {
                return { sport: sport.id, synced: 0, skipped: true };
            }

            let apiFailed = false;
            let liveMatches: Awaited<ReturnType<typeof getFlashScoreLiveMatches>> = [];

            try {
                liveMatches = await getFlashScoreLiveMatches(sport.id);
            } catch (e) {
                apiFailed = true;
                console.error(`[live-sync] FlashScore failed for sport=${sport.id}:`, e);
            }

            if (apiFailed) {
                return { sport: sport.id, synced: 0, error: 'api_failed' };
            }

            let notifications: FootballNotifyResult | { error: string } | null = null;
            let finishedNow: Match[] = [];
            if (isFootballSport(sport.id)) {
                try {
                    const out = await notificarFutbol(adminClient, liveMatches);
                    notifications = out.result;
                    finishedNow = out.finished;
                } catch (e) {
                    notifications = { error: e instanceof Error ? e.message : String(e) };
                    console.warn('[live-sync] los avisos de fútbol fallaron:', e);
                }
            }

            // `synced` es lo que se ESCRIBIÓ, no lo que trajo el proveedor: si la
            // caché no existe, informar liveMatches.length sería inventar trabajo.
            let written = 0;
            let storageSkipped = false;

            // Los que terminaron entran con su marcador final: la fila en vivo
            // tenía el último visto, y `resetStaleLiveMatches` solo cambia el estado.
            const toWrite = [...liveMatches, ...finishedNow];
            if (toWrite.length > 0) {
                const cached = toWrite.map(m => mapFlashScoreMatchToCached(m, sport.id));
                const result = await upsertMatches(cached, adminClient);
                written = result.written;
                storageSkipped = result.skipped;
            }

            // Only reset stale live rows when API call succeeded (even if zero results = all finished)
            //
            // CON FLASHSCORE CORTADO la lista llega vacia sin que nada falle, y
            // "vacia" aca significa "cerra todo lo que esta en vivo" — tambien
            // lo de los proveedores virtuales del mismo deporte. Un silencio
            // del proveedor no es un final de partido: si FlashScore no esta,
            // solo cierran los deportes que salen de ESPN.
            const deProveedorPropio = isFootballSport(sport.id)
                || sport.id === 'american-football'
                || sport.id === 'motorsport';
            if (deProveedorPropio || isFlashScoreAvailable()) {
                const currentLiveIds = liveMatches.map(m => m.id);
                await resetStaleLiveMatches(currentLiveIds, sport.id, adminClient);
            }

            const extra = notifications ? { notifications } : {};
            return storageSkipped
                ? { sport: sport.id, synced: written, fetched: liveMatches.length, storage: 'unavailable' as const, ...extra }
                : { sport: sport.id, synced: written, ...extra };
        })
    );

    // RugbyPass va aparte del bucle de FlashScore: es su propio proveedor, con
    // su propia ventana y su propio criterio de cierre.
    let rugbyPass = { polled: 0, updated: 0, failed: 0 };
    try {
        rugbyPass = await syncRugbyPassLive(adminClient);
    } catch (e) {
        console.warn('[live-sync] el sondeo de RugbyPass falló:', e);
    }

    const summary = results.map((r, i) =>
        r.status === 'fulfilled' ? r.value : { sport: activeSports[i].id, error: String(r.reason) }
    );

    const totalSynced = summary.reduce((acc, s: any) => acc + (s.synced ?? 0), 0);
    const storageUnavailable = summary.some((s: any) => s.storage === 'unavailable');
    const elapsed = Date.now() - startedAt;

    console.log(
        `[live-sync] Done: ${totalSynced} live matches written in ${elapsed}ms` +
        (rugbyPass.polled > 0 ? ` — RugbyPass: ${rugbyPass.updated}/${rugbyPass.polled}` : '') +
        (rugbyPass.failed > 0 ? ` — RugbyPass NO ESCRIBIO ${rugbyPass.failed}` : '') +
        (storageUnavailable ? ' — CACHÉ NO DISPONIBLE: no se escribió nada' : '')
    );

    // Mismo criterio que fixture-sync: si la caché no existe el job no cumplió y
    // responde 500, para que el cron se vea en rojo en vez de verde con un
    // contador inflado.
    return NextResponse.json(
        {
            ok: !storageUnavailable,
            synced: totalSynced,
            elapsed,
            sports: summary,
            rugbypass: rugbyPass,
            ...(storageUnavailable
                ? {
                    storage: 'unavailable' as const,
                    reason: 'external_match_cache no existe. Aplicar 20260701090000_restore_external_match_cache.sql o dar de baja este cron.',
                }
                : {}),
        },
        { status: storageUnavailable ? 500 : 200 },
    );
}
