/**
 * /api/cron/ligas-oficiales-sync
 *
 * Las ligas que salen de la web oficial de su federacion (ver
 * `officialLeagues/common.ts`): Gales, Escocia, Alemania, Rumania, Georgia,
 * Paises Bajos, Belgica, Chequia, Italia, Francia (FFR y FFR XIII), Polonia y el
 * seven de Asia Rugby y de Rugby Africa.
 * Los partidos van a `external_match_cache`
 * con el torneo `wr-liga-<slug>`, y la tabla oficial, cuando la fuente la
 * publica, a `external_tournament_standings_overrides` con id
 * `liga-tabla:wr-liga-<slug>` (la lee `worldRugbyLeagueBundle.ts`).
 *
 * Cada fuente corre por su lado: si una federacion cambia la pagina o se cae,
 * las demas escriben igual y la corrida contesta 502 nombrando la que fallo.
 * Una fuente que devuelve CERO partidos es un error, no un "sin novedades":
 * todas publican la temporada entera, asi que cero es un parser roto.
 *
 * `?fuente=gales` corre una sola; `?dry=1` no escribe.
 * Vercel Cron: cada hora. Autenticacion: Bearer {CRON_SECRET}.
 */
import { authorizeCronRequest } from '@/lib/server/cronAuth';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { mapExternalMatchToCached, upsertMatches } from '@/lib/services/externalMatchCache';
import { OFFICIAL_SOURCES } from '@/lib/services/officialLeagues';
import { httpText, OFFICIAL_MATCH_PREFIX, type OfficialMatch, type OfficialTableRow } from '@/lib/services/officialLeagues/common';
import { wrLeagueTournamentId } from '@/lib/services/worldRugbyLeagues';
import { OFFICIAL_TABLE_ID_PREFIX, OFFICIAL_TABLE_KIND } from '@/lib/services/worldRugbyLeagueBundle';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const UPSERT_BATCH = 400;

function toCached(m: OfficialMatch) {
    const equipo = (lado: OfficialMatch['home']) => ({
        id: lado.id,
        name: lado.name,
        logo: lado.logo,
        shortName: lado.name.trim().slice(0, 3).toUpperCase() || 'EQU',
        image_path: lado.logo,
        small_image_path: lado.logo,
    });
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

type Admin = ReturnType<typeof createAdminClient>;

const BORRADO_TANDA = 50;

/**
 * Borra de la cache los partidos PROPIOS (`liga-`) de un torneo que ya no
 * estan en la fuente, solo dentro del rango de fechas que la fuente acaba de
 * publicar: un partido reprogramado cambia de id en las fuentes que no numeran
 * (Escocia, Alemania, Paises Bajos) y sin esto quedaria duplicado. Lo de otras
 * temporadas no se toca.
 */
async function borrarViejos(admin: Admin, tournamentId: string, frescos: OfficialMatch[]): Promise<number> {
    const fechas = frescos.map((m) => m.kickoffIso).sort();
    const ids = new Set(frescos.map((m) => m.id));
    const { data, error } = await admin
        .from('external_match_cache')
        .select('id')
        .eq('tournament_id', tournamentId)
        .like('id', `${OFFICIAL_MATCH_PREFIX}%`)
        .gte('date_time', fechas[0])
        .lte('date_time', fechas[fechas.length - 1]);
    if (error) throw new Error(`limpieza de ${tournamentId}: ${error.message}`);
    const viejos = (data ?? []).map((f: { id: string }) => f.id).filter((id) => !ids.has(id));
    if (viejos.length === 0) return 0;
    // De a tandas: el filtro `in` viaja en la URL, y 500 ids largos de la FIR
    // la pasan de largo y PostgREST contesta 400 (pasó al cambiar el id de Italia).
    for (let i = 0; i < viejos.length; i += BORRADO_TANDA) {
        const { error: e2 } = await admin.from('external_match_cache').delete().in('id', viejos.slice(i, i + BORRADO_TANDA));
        if (e2) throw new Error(`limpieza de ${tournamentId}: ${e2.message}`);
    }
    return viejos.length;
}

async function guardarTabla(admin: Admin, slug: string, rows: OfficialTableRow[], fuente: string) {
    const ahora = new Date().toISOString();
    const { error } = await admin.from('external_tournament_standings_overrides').upsert({
        id: `${OFFICIAL_TABLE_ID_PREFIX}${wrLeagueTournamentId(slug)}`,
        source: 'ligas-oficiales-sync',
        // Una entrada por grupo (`name`); sin grupos, una sola sin nombre.
        groups: [...new Set(rows.map((r) => r.group ?? ''))].map((grupo) => ({
            kind: OFFICIAL_TABLE_KIND,
            name: grupo || null,
            source: fuente,
            rows: rows.filter((r) => (r.group ?? '') === grupo),
            updatedAt: ahora,
        })),
        updated_at: ahora,
    });
    if (error) throw new Error(`tabla ${slug}: ${error.message}`);
}

export async function GET(request: Request) {
    if (!(await authorizeCronRequest(request, 'ligas-oficiales-sync'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const enSeco = url.searchParams.get('dry') === '1';
    const sola = url.searchParams.get('fuente');
    const claves = Object.keys(OFFICIAL_SOURCES).filter((k) => !sola || k === sola);
    if (claves.length === 0) {
        return NextResponse.json({ error: `fuente desconocida: ${sola}`, fuentes: Object.keys(OFFICIAL_SOURCES) }, { status: 400 });
    }

    const ahora = Date.now();
    const admin = enSeco ? null : createAdminClient();
    const resumen: Record<string, unknown> = {};
    const errors: string[] = [];

    await Promise.all(claves.map(async (clave) => {
        try {
            const { matches, tables } = await OFFICIAL_SOURCES[clave](httpText, ahora);
            if (matches.length === 0) throw new Error('la fuente no devolvio partidos (¿cambio la pagina?)');

            // Un id repetido haria fallar el upsert entero.
            const unicos = [...new Map(matches.map((m) => [m.id, m])).values()];
            const porTorneo = new Map<string, OfficialMatch[]>();
            for (const m of unicos) porTorneo.set(m.tournamentId, [...(porTorneo.get(m.tournamentId) ?? []), m]);

            let escritos = 0;
            let borrados = 0;
            if (admin) {
                const filas = unicos.map(toCached);
                for (let i = 0; i < filas.length; i += UPSERT_BATCH) {
                    const r = await upsertMatches(filas.slice(i, i + UPSERT_BATCH), admin);
                    if (r.skipped) throw new Error('external_match_cache no disponible');
                    escritos += r.written;
                }
                for (const [torneo, delTorneo] of porTorneo) borrados += await borrarViejos(admin, torneo, delTorneo);
                for (const [slug, rows] of Object.entries(tables)) await guardarTabla(admin, slug, rows, clave);
            }

            resumen[clave] = {
                partidos: unicos.length,
                finales: unicos.filter((m) => m.status === 'final').length,
                torneos: Object.fromEntries([...porTorneo].map(([t, l]) => [t, l.length])),
                tablas: Object.keys(tables),
                escritos,
                borrados,
            };
        } catch (e) {
            const mensaje = `${clave}: ${e instanceof Error ? e.message : String(e)}`;
            errors.push(mensaje);
            resumen[clave] = { error: mensaje };
            console.error(`[ligas-oficiales-sync] ${mensaje}`);
        }
    }));

    return NextResponse.json(
        { ok: errors.length === 0, dry: enSeco, fuentes: resumen, errors },
        { status: errors.length > 0 ? 502 : 200 }
    );
}
