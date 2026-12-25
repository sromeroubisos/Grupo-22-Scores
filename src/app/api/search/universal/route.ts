import { NextResponse } from 'next/server';
import { getReadClient } from '@/lib/supabase/read';
import { palabrasDe, patron, puntaje, raiz, esDivision } from '@/lib/search/palabras';
import { searchExternalTournamentCatalog } from '@/lib/server/externalTournamentCatalog';
import { getPreferredExternalProviderForSport } from '@/lib/externalProviderPolicy';

type SearchResult = {
    id: string;
    type: 'tournament' | 'club';
    title: string;
    subtitle: string;
    url: string;
    logo_url: string | null;
    searchWeight: number;
};

type TournamentSearchRow = {
    id: string;
    name: string | null;
    display_name: string | null;
    slug: string | null;
    sport_id: string | null;
    country_id: string | null;
    region: string | null;
    union_id: string | null;
    is_visible: boolean | null;
    review_status?: string | null;
    sport?: { name?: string | null } | null;
    country?: { name?: string | null } | null;
};

type ClubSearchRow = {
    id: string;
    name: string | null;
    short_name: string | null;
    slug: string | null;
    city: string | null;
    region: string | null;
    country: string | null;
    union_id: string | null;
    is_visible: boolean | null;
};

/** Cuántas filas se miran antes de ordenar: el corte a `limit` va DESPUÉS, si no lo mejor queda afuera. */
const CANDIDATOS = 300;

type ExternalTeamSearchRow = {
    id: string;
    name: string | null;
    short_name: string | null;
    sport: string | null;
    country: string | null;
    team_url: string | null;
    logo_url: string | null;
    source: string | null;
    rugbyarchive_id: string | null;
    last_fetched_at: string | null;
};

function sanitizeSearchLogoUrl(value: unknown, proxyKey: string): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('data:')) {
        return `/api/assets/team-logo?key=${encodeURIComponent(proxyKey)}`;
    }
    return trimmed;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const rawSearch = (searchParams.get('q') || '').slice(0, 80).trim();
    const requestedLimit = parseInt(searchParams.get('limit') || '12', 10);
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 50) : 12;

    if (!rawSearch || rawSearch.length < 2) {
        return NextResponse.json({ data: [] });
    }

    let debugInfo: Record<string, unknown> = {
        query: rawSearch,
    };

    try {
        const supabase = await getReadClient();
        const todas = palabrasDe(rawSearch);

        // Si con todas las palabras no hay nada ("super 9 zona norte"), se suelta la última: quien
        // escribe de más tiene que seguir viendo lo que ya encontró.
        for (let cuantas = todas.length; cuantas > 0; cuantas -= 1) {
            const palabras = todas.slice(0, cuantas);
            const busqueda = cuantas === todas.length ? rawSearch : palabras.join(' ');
            const { resultados, info } = await buscar(supabase, busqueda, palabras, limit);
            debugInfo = { ...debugInfo, ...info };
            if (resultados.length > 0 || cuantas === 1) return responder(resultados);
        }
        return responder([]);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('[Universal Search Error]:', message, debugInfo);
        return NextResponse.json({ data: [], error: 'No se pudo buscar. Probá de nuevo.' }, { status: 500 });
    }
}

function responder(data: SearchResult[]) {
    const response = NextResponse.json({ data });
    response.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return response;
}

async function buscar(
    supabase: Awaited<ReturnType<typeof getReadClient>>,
    busqueda: string,
    palabras: readonly string[],
    limit: number,
): Promise<{ resultados: SearchResult[]; info: Record<string, unknown> }> {
    // La provincia casi nunca está en el nombre del torneo: está en la unión que lo organiza.
    const largas = palabras.filter((p) => p.length >= 4 && !/^\d+$/.test(p));
    const uniones = new Map<string, string>();
    if (largas.length > 0) {
        const { data, error } = await supabase
            .from('unions')
            .select('id, name')
            .or(largas.map((p) => `name.ilike.${patron(raiz(p))}`).join(','))
            .limit(100);
        if (error) console.error('[Universal Search] Union Query Error:', error.message);
        for (const u of (data ?? []) as Array<{ id: string; name: string | null }>) uniones.set(u.id, u.name ?? '');
    }
    const deLaUnion = uniones.size > 0 ? `,union_id.in.(${[...uniones.keys()].map((id) => `"${id}"`).join(',')})` : '';

    // Cada palabra tiene que estar en algún lado; varios `.or()` seguidos se cumplen todos.
    let torneosQ = supabase.from('tournaments')
        .select('id, name, display_name, slug, sport_id, country_id, region, union_id, is_visible, review_status, sport:sports(name), country:countries(name)')
        .neq('is_visible', false);
    let clubesQ = supabase.from('clubs')
        .select('id, name, short_name, slug, city, region, country, union_id, is_visible')
        .neq('is_visible', false);
    // Se piden mas filas de las que entran en la lista: el mismo club real ocupa
    // varias filas (una por proveedor y por id de proveedor) y recien despues de
    // plegarlas se sabe cuantos clubes distintos hay. Con .limit(limit) una
    // busqueda de "argentina" gastaba cuatro lugares de doce en un solo club.
    let externosQ = supabase.from('external_teams')
        .select('id, name, short_name, sport, country, team_url, logo_url, source, rugbyarchive_id, last_fetched_at');
    for (const palabra of palabras) {
        const x = patron(palabra);
        const lugar = patron(raiz(palabra));
        torneosQ = torneosQ.or(`name.ilike.${x},display_name.ilike.${x},slug.ilike.${x},region.ilike.${lugar},country_id.ilike.${lugar}${deLaUnion}`);
        clubesQ = clubesQ.or(`name.ilike.${x},short_name.ilike.${x},slug.ilike.${x},city.ilike.${lugar},region.ilike.${lugar},country.ilike.${lugar}${deLaUnion}`);
        externosQ = externosQ.or(`name.ilike.${x},short_name.ilike.${x}`);
    }

    // Four sources: local tournaments and clubs, plus their external counterparts.
    // The provider offers no search endpoint (/search 404s), so external results come
    // from our own indexes: the tournament catalog fed by the matches feed, and the
    // external_teams cache filled by team lookups.
    const [tournamentsRes, clubsRes, externalTournaments, externalTeamsRes] = await Promise.all([
        torneosQ.limit(CANDIDATOS),
        clubesQ.limit(CANDIDATOS),
        searchExternalTournamentCatalog(palabras, limit * 2).catch(() => []),
        externosQ.limit(Math.min(limit * 4, 100)),
    ]);

    const info = {
        tCount: tournamentsRes.data?.length || 0,
        cCount: clubsRes.data?.length || 0,
    };
    if (tournamentsRes.error) console.error('[Universal Search] Tournament Query Error:', tournamentsRes.error);
    if (clubsRes.error) console.error('[Universal Search] Club Query Error:', clubsRes.error);

    const rawResults: SearchResult[] = [];
    const sumar = (prioridad: number, base: number | null, r: Omit<SearchResult, 'searchWeight'>) => {
        if (base === null) return;
        const division = r.type === 'club' && esDivision(r.title, busqueda) ? 1.5 : 0;
        rawResults.push({ ...r, searchWeight: base + division + prioridad * 0.1 });
    };

    for (const t of (tournamentsRes.data ?? []) as unknown as TournamentSearchRow[]) {
        if (t.is_visible === false || t.review_status === 'rejected') continue;
        const title = t.display_name || t.name || 'Torneo';
        const pais = t.country?.name || t.country_id;
        sumar(0, puntaje({ titulo: title, otros: [t.name, t.slug], contexto: [uniones.get(t.union_id ?? ''), t.region, pais] }, busqueda, palabras), {
            id: t.id,
            type: 'tournament',
            title,
            subtitle: `${t.sport?.name || t.sport_id || 'Torneo'} · ${pais || 'Internacional'}`,
            url: `/tournaments/${t.slug || t.id}`,
            logo_url: null,
        });
    }

    for (const c of (clubsRes.data ?? []) as ClubSearchRow[]) {
        if (c.is_visible === false) continue;
        const title = c.name || c.short_name || 'Club';
        sumar(1, puntaje({ titulo: title, otros: [c.short_name, c.slug], contexto: [uniones.get(c.union_id ?? ''), c.city, c.region, c.country] }, busqueda, palabras), {
            id: c.id,
            type: 'club',
            title,
            subtitle: `Club · ${c.city || c.country || ''}`,
            url: `/clubs/${c.slug || c.id}`,
            logo_url: null,
        });
    }

    // External results are additive: a competition or club we already hold locally is
    // the better record (curated name, logo, slug), so the local one wins on a name clash.
    const dbTournamentNames = new Set(rawResults.filter((r) => r.type === 'tournament').map((r) => r.title.toLowerCase()));
    const dbClubNames = new Set(rawResults.filter((r) => r.type === 'club').map((r) => r.title.toLowerCase()));
    const locales = new Set(rawResults.map((r) => r.id));

    for (const hit of externalTournaments) {
        if (dbTournamentNames.has(hit.name.toLowerCase())) continue;

        // The detail page resolves an external tournament from its provider URL, so
        // carry it through — without it the page has to guess which stage to open.
        const params = new URLSearchParams();
        if (hit.sport) params.set('sport', hit.sport);
        params.set('url', hit.url);

        sumar(2, puntaje({ titulo: hit.name }, busqueda, palabras), {
            id: hit.routeId,
            type: 'tournament',
            title: hit.name,
            subtitle: `${hit.sport || 'Torneo'} · ${hit.country || 'Internacional'}`,
            url: `/tournaments/${hit.routeId}?${params.toString()}`,
            logo_url: hit.logoUrl,
        });
    }

    for (const team of dedupeExternalTeams((externalTeamsRes.data ?? []) as ExternalTeamSearchRow[])) {
        const name = team.name || team.short_name || '';
        if (!name || !team.id) continue;
        if (dbClubNames.has(name.toLowerCase())) continue;

        const params = new URLSearchParams({ name });
        if (team.team_url) params.set('team_url', team.team_url);
        // El deporte viaja en el enlace: sin el, la ficha del club no sabe contra
        // que proveedor resolver y cae en el camino por defecto.
        if (team.sport) params.set('sport', team.sport);

        sumar(3, puntaje({ titulo: name, otros: [team.short_name] }, busqueda, palabras), {
            // El id ya trae su prefijo de fuente cuando no es de FlashScore
            // ('ra-team-595'); anteponerle otro arma un 'fs-team-ra-team-595'
            // que no es de ningun proveedor.
            id: team.id.includes('-') ? team.id : `fs-team-${team.id}`,
            type: 'club',
            title: name,
            subtitle: `Club · ${team.country || team.sport || 'Internacional'}`,
            url: `/clubs/${team.id}?${params.toString()}`,
            logo_url: sanitizeSearchLogoUrl(team.logo_url, team.id),
        });
    }

    const resultados = rawResults
        .sort((a, b) => {
            if (a.searchWeight !== b.searchWeight) return a.searchWeight - b.searchWeight;
            if (a.type !== b.type) return a.type === 'tournament' ? -1 : 1;
            return a.title.localeCompare(b.title, 'es');
        })
        .slice(0, limit);

    // Los escudos se piden al final y sólo de lo que se muestra: hay logos guardados adentro de la
    // fila, y traer los de todos los candidatos pesaría megas.
    const idsDe = (type: SearchResult['type']) => resultados.filter((r) => r.type === type && locales.has(r.id)).map((r) => r.id);
    const [logosTorneos, logosClubes] = await Promise.all((['tournament', 'club'] as const).map(async (type) => {
        const ids = idsDe(type);
        if (ids.length === 0) return [];
        const { data } = await supabase.from(type === 'club' ? 'clubs' : 'tournaments').select('id, logo_url').in('id', ids);
        return (data ?? []) as Array<{ id: string; logo_url: string | null }>;
    }));
    const logos = new Map([...logosTorneos, ...logosClubes].map((l) => [l.id, l.logo_url]));
    for (const r of resultados) if (logos.has(r.id)) r.logo_url = sanitizeSearchLogoUrl(logos.get(r.id), r.id);

    return { resultados, info };
}

/**
 * UN CLUB REAL, UNA FILA.
 *
 * `external_teams` guarda una fila por (proveedor, id del proveedor), asi que el
 * mismo club aparece repetido: "Argentina" tenia cuatro —tres de FlashScore y una de
 * rugbyarchive—, iguales en la lista salvo por el escudo, y de las cuatro una sola
 * abria con datos (498 partidos contra 43, 0 y 0).
 *
 * Se agrupa por nombre EXACTO mas deporte. Exacto a proposito: "Argentina 7s",
 * "Argentina A" y "Argentina W" son equipos distintos y no se pliegan con la mayor.
 */
function dedupeExternalTeams(rows: ExternalTeamSearchRow[]): ExternalTeamSearchRow[] {
    const grupos = new Map<string, ExternalTeamSearchRow>();

    for (const row of rows) {
        const nombre = (row.name || row.short_name || '').trim();
        if (!nombre || !row.id) continue;

        const clave = `${nombre.toLowerCase()}|${(row.sport || '').toLowerCase()}`;
        const actual = grupos.get(clave);
        if (!actual || comparaExternalTeams(row, actual) < 0) grupos.set(clave, row);
    }

    return Array.from(grupos.values());
}

/**
 * Las senales con que se elige cual de las filas repetidas es el club, en orden.
 * Ninguna es estetica: cada una separa la ficha que abre con datos de la cascara que
 * el proveedor nunca llego a completar.
 */
function rangoExternalTeam(team: ExternalTeamSearchRow): number[] {
    const preferido = getPreferredExternalProviderForSport(team.sport);
    return [
        // 1. El proveedor habilitado para ESE deporte. En rugby es FlashScore;
        //    rugbyarchive es el archivo historico, no la fuente viva.
        (team.source || '').toLowerCase() === preferido ? 0 : 1,
        // 2. Sin team_url no hay contra que resolver y la ficha abre en blanco.
        team.team_url ? 0 : 1,
        // 3. El escudo se escribe recien cuando una lectura del equipo trajo datos: su
        //    ausencia delata la fila creada al ver un nombre suelto en un partido.
        team.logo_url ? 0 : 1,
        // 4. El vinculo con el archivo historico, que es de donde sale el palmares.
        team.rugbyarchive_id ? 0 : 1,
        // 5. Y recien empatado todo lo anterior, la mas fresca. Va ultima porque la
        //    cascara suele ser la mas nueva: nace cada vez que aparece un partido.
        -(Date.parse(team.last_fetched_at || '') || 0),
    ];
}

function comparaExternalTeams(a: ExternalTeamSearchRow, b: ExternalTeamSearchRow): number {
    const ra = rangoExternalTeam(a);
    const rb = rangoExternalTeam(b);
    for (let i = 0; i < ra.length; i += 1) {
        if (ra[i] !== rb[i]) return ra[i] - rb[i];
    }
    // Desempate estable: sin esto el ganador depende del orden en que vino la consulta.
    return a.id.localeCompare(b.id);
}
