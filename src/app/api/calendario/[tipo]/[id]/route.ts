import { NextRequest, NextResponse } from 'next/server';
import { armarCalendario, type PartidoCalendario } from '@/lib/calendario/ics';
import { isMatchVisibleToPublic } from '@/lib/matchReview';
import { absoluteUrl } from '@/lib/seo/siteUrl';
import { getReadClient } from '@/lib/supabase/read';

/**
 * GET /api/calendario/{club|torneo}/{id}
 *
 * El fixture como calendario para suscribirse. Es público: lo pide Google o el
 * teléfono, sin sesión, así que la visibilidad se revisa acá (el cliente de
 * lectura usa la clave de servicio y saltea las políticas de la base).
 */
export const dynamic = 'force-dynamic';

const DIAS_ATRAS = 30;
const TOPE = 500;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLUMNAS = `
    id, date_time, updated_at, status, venue, notes, round_label, sport_id,
    is_visible, review_status,
    homeClub:home_club_id(name, short_name),
    awayClub:away_club_id(name, short_name),
    tournament:tournaments!matches_tournament_id_fkey(name, display_name, sport_id, is_visible, is_active)
`;

type Club = { name?: string | null; short_name?: string | null };
type Torneo = {
    name?: string | null;
    display_name?: string | null;
    sport_id?: string | null;
    is_visible?: boolean | null;
    is_active?: boolean | null;
};
type Fila = {
    id: string;
    date_time: string | null;
    updated_at: string | null;
    status: string | null;
    venue: string | null;
    notes: string | null;
    round_label: string | null;
    sport_id: string | null;
    is_visible: boolean | null;
    review_status: string | null;
    homeClub: Club | Club[] | null;
    awayClub: Club | Club[] | null;
    tournament: Torneo | Torneo[] | null;
};

function uno<T>(valor: T | T[] | null | undefined): T | null {
    return Array.isArray(valor) ? valor[0] ?? null : valor ?? null;
}

function torneoPublico(torneo: Torneo | null): boolean {
    return torneo?.is_visible !== false && torneo?.is_active !== false;
}

function nombreClub(club: Club | null): string {
    return club?.name || club?.short_name || 'A definir';
}

function falla(estado: number, mensaje: string) {
    return NextResponse.json({ error: mensaje }, { status: estado, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ tipo: string; id: string }> },
) {
    const { tipo, id: crudo } = await params;
    const id = crudo.trim();
    if ((tipo !== 'club' && tipo !== 'torneo') || !id || id.length > 200) return falla(404, 'Calendario no encontrado');
    if (tipo === 'torneo' && !UUID_RE.test(id)) return falla(404, 'Torneo no encontrado');

    try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = (await getReadClient()) as any;

        const duenio = tipo === 'club'
            ? await db.from('clubs').select('name, is_visible').eq('id', id).maybeSingle()
            : await db.from('tournaments').select('name, display_name, is_visible, is_active').eq('id', id).maybeSingle();
        if (duenio.error) throw duenio.error;
        if (!duenio.data || !torneoPublico(duenio.data)) return falla(404, 'Calendario no encontrado');

        const desde = new Date(Date.now() - DIAS_ATRAS * 86400000).toISOString();
        const pedir = (columna: string) => db
            .from('matches')
            .select(COLUMNAS)
            .eq(columna, id)
            .gte('date_time', desde)
            .order('date_time', { ascending: true })
            .limit(TOPE);

        const respuestas = await Promise.all(
            (tipo === 'club' ? ['home_club_id', 'away_club_id'] : ['tournament_id']).map(pedir),
        );
        const filas = new Map<string, Fila>();
        for (const respuesta of respuestas) {
            // Un error no puede salir como calendario vacío: el teléfono borraría
            // todos los partidos que ya tenía agendados.
            if (respuesta.error) throw respuesta.error;
            for (const fila of (respuesta.data ?? []) as Fila[]) filas.set(fila.id, fila);
        }

        const partidos: PartidoCalendario[] = [...filas.values()]
            .filter((fila) => fila.date_time && isMatchVisibleToPublic(fila) && torneoPublico(uno(fila.tournament)))
            .sort((a, b) => String(a.date_time).localeCompare(String(b.date_time)))
            .map((fila) => {
                const torneo = uno(fila.tournament);
                return {
                    id: fila.id,
                    inicio: fila.date_time as string,
                    actualizado: fila.updated_at,
                    estado: fila.status,
                    local: nombreClub(uno(fila.homeClub)),
                    visitante: nombreClub(uno(fila.awayClub)),
                    torneo: torneo?.display_name || torneo?.name,
                    fecha: fila.round_label,
                    sede: fila.venue,
                    notas: fila.notes,
                    deporte: fila.sport_id || torneo?.sport_id,
                    url: absoluteUrl(`/matches/${fila.id}`),
                };
            });

        const nombre = duenio.data.display_name || duenio.data.name || 'Fixture';
        return new NextResponse(armarCalendario(`${nombre} · G22 Scores`, partidos, new Date()), {
            headers: {
                'Content-Type': 'text/calendar; charset=utf-8',
                'Content-Disposition': 'inline; filename="g22-fixture.ics"',
                'Cache-Control': 'public, max-age=0, s-maxage=1800, stale-while-revalidate=3600',
            },
        });
    } catch (error) {
        console.error('[calendario] no se pudo armar', { tipo, id, error });
        return falla(503, 'No se pudo armar el calendario. Probá de nuevo en un rato.');
    }
}
