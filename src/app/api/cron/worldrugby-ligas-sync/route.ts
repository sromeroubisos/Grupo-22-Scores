/**
 * /api/cron/worldrugby-ligas-sync
 *
 * Las ligas de clubes que publica World Rugby (ver `worldRugbyLeagues.ts`) a
 * `external_match_cache`, que es la fuente DB-first de /api/matches. Reemplaza
 * a FlashScore en esas ligas: su copia se apaga al leer, en `matchFeedDedupe`.
 *
 * Una corrida: la lista de eventos de los ultimos 13 meses y los proximos 10
 * (2-3 pedidos), y el calendario de cada evento que es de una liga registrada
 * (~12). Las temporadas nuevas entran solas: el evento se reconoce por el
 * rotulo, no por el id.
 *
 * Vercel Cron: cada hora. Autenticacion: Bearer {CRON_SECRET}.
 */
import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { mapExternalMatchToCached, upsertMatchHistory } from '@/lib/services/externalMatchCache';
import { WR_API_URL } from '@/lib/services/worldRugbyEventParser';
import { escudoDe } from '@/lib/services/officialLeagues/common';
import { getNationalTeamFlag } from '@/lib/utils/teamLogoOverrides';
import {
    WR_LEAGUES,
    WR_LEAGUE_LOGO,
    parseWrLeagueSchedule,
    wrLeagueOfEventLabel,
    type WrLeagueMatch,
} from '@/lib/services/worldRugbyLeagues';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const DIA = 86_400_000;
const UPSERT_BATCH = 400;

async function wrJson(path: string): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
        const res = await fetch(`${WR_API_URL}${path}`, {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} en ${path}`);
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

const isoDia = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function toCached(m: WrLeagueMatch) {
    // Club: su escudo local. Seleccion (Rugby Africa, Asia Rugby): la bandera,
    // que solo existe para el nombre pelado del pais — las juveniles quedan sin.
    const equipo = (lado: WrLeagueMatch['home']) => {
        const logo = escudoDe(lado.id, '') || getNationalTeamFlag(lado.name) || '';
        return {
            id: lado.id,
            name: lado.name,
            logo,
            shortName: lado.name.trim().slice(0, 3).toUpperCase() || 'EQU',
            image_path: logo,
            small_image_path: logo,
        };
    };
    return mapExternalMatchToCached({
        id: m.id,
        sport: 'rugby',
        tournamentId: m.tournamentId,
        tournamentName: m.tournamentName,
        countryName: m.country,
        homeTeam: equipo(m.home),
        awayTeam: equipo(m.away),
        score: { home: m.home.score, away: m.away.score },
        status: m.status,
        dateTime: m.kickoffIso,
        roundLabel: m.roundLabel,
    });
}

export async function GET(request: Request) {
    if (!(await authorizeCronRequest(request, 'worldrugby-ligas-sync'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const enSeco = url.searchParams.get('dry') === '1';
    const ahora = Date.now();
    const errors: string[] = [];

    // ── Los eventos ─────────────────────────────────────────────────────────
    const eventos: { id: string; label: string; inicio: number | null }[] = [];
    // Ventana comun de 400 dias; una competicion que no se juega todos los anos
    // pide mas (`lookbackDays`) y solo ella usa lo que queda fuera de la comun.
    const VENTANA_COMUN = 400;
    const ventanaMaxima = Math.max(VENTANA_COMUN, ...WR_LEAGUES.map((l) => l.lookbackDays ?? 0));
    try {
        const desde = isoDia(ahora - ventanaMaxima * DIA);
        const hasta = isoDia(ahora + 300 * DIA);
        for (let pagina = 0; pagina < 10; pagina++) {
            const json = (await wrJson(
                `/event?startDate=${desde}&endDate=${hasta}&pageSize=100&page=${pagina}`
            )) as {
                content?: { id?: string; label?: string; start?: { millis?: number } }[];
                pageInfo?: { numPages?: number };
            };
            for (const e of json.content ?? []) {
                if (e.id && e.label) eventos.push({ id: e.id, label: e.label, inicio: e.start?.millis ?? null });
            }
            if (pagina + 1 >= (json.pageInfo?.numPages ?? 1)) break;
        }
    } catch (e) {
        const mensaje = `lista de eventos: ${e instanceof Error ? e.message : String(e)}`;
        console.error(`[worldrugby-ligas-sync] ${mensaje}`);
        return NextResponse.json({ ok: false, error: mensaje }, { status: 502 });
    }

    // ── Los calendarios ─────────────────────────────────────────────────────
    const partidos: WrLeagueMatch[] = [];
    const porLiga: Record<string, number> = {};
    for (const evento of eventos) {
        const liga = wrLeagueOfEventLabel(evento.label);
        if (!liga) continue;
        const ventana = Math.max(VENTANA_COMUN, liga.lookbackDays ?? 0);
        if (evento.inicio !== null && evento.inicio < ahora - ventana * DIA) continue;
        try {
            const json = await wrJson(`/event/${evento.id}/schedule?language=en`);
            const delEvento = parseWrLeagueSchedule(json, liga, ahora);
            partidos.push(...delEvento);
            porLiga[evento.label] = delEvento.length;
        } catch (e) {
            errors.push(`${evento.label}: ${e instanceof Error ? e.message : String(e)}`);
        }
    }

    // Una liga registrada que no aparece en la lista no es un error: puede
    // estar entre temporadas. Que no aparezca NINGUNA si lo es.
    if (Object.keys(porLiga).length === 0 && errors.length === 0) {
        errors.push('ningun evento de la lista coincide con una liga registrada');
    }

    let escritos = 0;
    if (!enSeco && partidos.length > 0) {
        const admin = createAdminClient();
        const filas = partidos.map(toCached);
        try {
            for (let i = 0; i < filas.length; i += UPSERT_BATCH) {
                // Con guarda: World Rugby carga el marcador de los torneos chicos
                // horas o dias tarde (la Division 1 de Asia seguia "U" 0-0 al dia
                // siguiente), y un resultado cargado a mano no puede volver a
                // "programado" en la corrida siguiente. Un final con marcador solo
                // lo reemplaza otro final con marcador.
                const r = await upsertMatchHistory(filas.slice(i, i + UPSERT_BATCH), admin);
                escritos += r.written;
                if (r.skipped) {
                    errors.push('external_match_cache no disponible');
                    break;
                }
            }
        } catch (e) {
            errors.push(`escritura: ${e instanceof Error ? e.message : String(e)}`);
        }
    }

    for (const e of errors) console.error(`[worldrugby-ligas-sync] ${e}`);
    return NextResponse.json(
        {
            ok: errors.length === 0,
            dry: enSeco,
            eventos: porLiga,
            partidos: partidos.length,
            escritos,
            logo: WR_LEAGUE_LOGO,
            errors,
        },
        { status: errors.length > 0 && !enSeco ? 502 : 200 }
    );
}
