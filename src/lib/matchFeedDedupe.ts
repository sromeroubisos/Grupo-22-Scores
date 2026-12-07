/**
 * EL MISMO PARTIDO, DOS VECES, PORQUE SON DOS FUENTES.
 *
 * Argentina-Australia del 29/8 salía dos veces en la portada: una desde rugbyarchive
 * ("Puma Trophy", 12:00, id `ra-761228`) y otra desde el proveedor vivo
 * ("Friendly International", 19:00, id `trgyZr5s`). Es el mismo partido: el archivo
 * anuncia el fixture con una hora de relleno y el proveedor tiene la de verdad.
 *
 * Gana la fila del proveedor vivo, que es la que trae la hora real, el id navegable
 * y la que se va a llenar de marcador cuando el partido empiece.
 *
 * Que la condición sea "una de cada fuente" no es un detalle de implementación:
 * rugbyarchive carga ida y vuelta con la MISMA fecha cuando el original no la
 * precisa, así que dos filas de archivo el mismo día contra el mismo rival son dos
 * partidos REALES y tienen que sobrevivir las dos.
 */

// Relativo y con extension: este modulo tambien corre bajo `node --test`, que
// no resuelve el alias `@/`.
import {
    isSupersededByRugbyPass,
    normalizeTournamentKey,
    rugbyPassCompetitionIdOf,
} from './services/rugbyPassSupersedes.ts';
import { flashScoreCopyOf, parseWrLeagueTournamentId, wrLeaguesPresent } from './services/worldRugbyLeagues.ts';

function diaDe(value: unknown): string | null {
    const dt = new Date(String(value ?? ''));
    return Number.isNaN(dt.getTime()) ? null : dt.toISOString().slice(0, 10);
}

export function isArchiveMatchId(value: unknown): boolean {
    return String(value ?? '').toLowerCase().startsWith('ra-');
}

export function isRugbyPassFeedMatchId(value: unknown): boolean {
    return String(value ?? '').toLowerCase().startsWith('rp-');
}

/**
 * Quien gana cuando dos fuentes traen el MISMO partido. Mas alto, mas manda.
 *
 * RugbyPass va arriba del proveedor generico porque en rugby ese proveedor
 * llega mutilado: `matches/list` no completa `match_status`, asi que un partido
 * terminado se publica como programado. RugbyPass dice `Result` explicito.
 *
 * Que sea un numero y no un `if` anidado no es cosmetico: antes habia DOS
 * fuentes y alcanzaba con preguntar "cual es el archivo". Con tres, cada `if`
 * nuevo es una combinacion mas que alguien se olvida de cubrir.
 */
export function feedSourceRank(id: unknown): number {
    if (isRugbyPassFeedMatchId(id)) return 2;
    if (isArchiveMatchId(id)) return 0;
    return 1;
}

type FeedMatchLike = {
    id?: unknown;
    dateTime?: unknown;
    status?: unknown;
    score?: unknown;
    homeTeam?: { name?: unknown } | null;
    awayTeam?: { name?: unknown } | null;
    tournamentId?: unknown;
    tournamentName?: unknown;
    countryName?: unknown;
    tournamentUrl?: unknown;
    // El enriquecido de /api/matches guarda el torneo anidado, no plano.
    tournament?: { id?: unknown; name?: unknown; country?: unknown; url?: unknown } | null;
};

export function buildFeedMatchIdentity(match: FeedMatchLike | null | undefined): string | null {
    const dt = new Date(String(match?.dateTime ?? ''));
    if (Number.isNaN(dt.getTime())) return null;

    const names = [match?.homeTeam?.name, match?.awayTeam?.name]
        .map((n) => String(n || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, ''))
        .filter(Boolean);
    if (names.length < 2) return null;

    // Insensible a la orientación: cada fuente decide por su cuenta quién es local.
    return `${dt.toISOString().slice(0, 10)}|${names.slice().sort().join('|')}`;
}

/**
 * EL TORNEO ENTERO, NO SOLO EL PARTIDO REPETIDO.
 *
 * El pliegue por identidad compara fecha + nombres de equipo, y los nombres NO
 * coinciden entre proveedores: RugbyPass dice "Stade Rochelais" donde FlashScore
 * dice "La Rochelle". Con eso solo, el mismo partido del Top 14 saldria dos
 * veces igual. Por eso, cuando una competicion entra por RugbyPass, la de
 * FlashScore se apaga entera.
 *
 * ── PERO SOLO SI HAY CON QUE REEMPLAZARLA ───────────────────────────────────
 * El reemplazo es CONDICIONAL: se apaga la fila de FlashScore unicamente si en
 * esta misma tanda vino al menos un partido de RugbyPass de esa competicion.
 *
 * Sin esa condicion, apagar es destruir: la primera version apagaba siempre, y
 * como el cron de RugbyPass todavia no habia corrido, los seis torneos
 * desaparecieron de la pantalla de partidos. Vale igual para el dia que el
 * proveedor se caiga — antes de quedarse sin nada, se muestra el viejo.
 *
 * La decision de QUE torneo reemplaza a cual vive en `rugbyPassSupersedes.ts`,
 * que resuelve por id y por pais y nunca por nombre pelado (hay un "Top 14"
 * frances y un "Top 14" argentino, y el argentino tiene que seguir apareciendo).
 */
export function dropSupersededMatches<T extends FeedMatchLike>(input: T[]): T[] {
    // Las ligas que trae World Rugby (`wr-liga-*`) apagan su copia de
    // FlashScore, pero POR DIA: World Rugby carga algunas ligas con una o dos
    // fechas de atraso (Serie A Elite: medido el 06/12, lo ultimo era del
    // 28/11 y FlashScore ya tenia el 05/12). Una fila de FlashScore se apaga
    // solo si World Rugby trae esa liga ESE dia; si no, se muestra la vieja.
    const ligasWr = wrLeaguesPresent(input);
    const diasWr = new Set<string>();
    if (ligasWr.size > 0) {
        for (const m of input) {
            const liga = parseWrLeagueTournamentId(m.tournamentId ?? m.tournament?.id);
            const dia = diaDe(m.dateTime);
            if (liga && dia) diasWr.add(`${liga.slug}|${dia}`);
        }
    }
    // Las ligas con FUENTE OFICIAL (`source`: la federacion publica el fixture
    // entero) apagan su copia de FlashScore SIEMPRE, no solo el dia que traen
    // partidos: FlashScore ya no actualiza, y un partido que la federacion
    // reprogramo seguia en FlashScore en su fecha vieja, un dia sin filas
    // nuestras, y salia de mas (Bundesliga 28/11: la federacion 2, FlashScore 5).
    const matches = input.filter((m) => {
        const copia = flashScoreCopyOf(m);
        if (!copia) return true;
        if (copia.source) return false;
        if (!ligasWr.has(copia.slug)) return true;
        const dia = diaDe(m.dateTime);
        return !!dia && !diasWr.has(`${copia.slug}|${dia}`);
    });
    const cubiertas = new Set<number>();
    for (const m of matches) {
        const compId = rugbyPassCompetitionIdOf(m);
        if (compId !== null) cubiertas.add(compId);
    }
    if (cubiertas.size === 0) return matches;
    return matches.filter((m) => !isSupersededByRugbyPass(m, cubiertas));
}

/**
 * EL TOP 14 DE LA URBA YA ES NUESTRO: FLASHSCORE NO LO DUPLICA.
 *
 * Medido el 2026-10-29: Newman-Alumni salia dos veces en la portada, una desde el
 * torneo propio ("Top 14 de la URBA", club "Club Newman" / "Asoc. Alumni") y otra
 * desde FlashScore ("ARGENTINA: Top 14", "Newman" / "Alumni"). El pliegue por
 * identidad no los junta —los nombres de club no coinciden— y FlashScore ademas
 * cambia el id de la ETAPA cada vez que arranca una fase (`fs-ofv2oc3e` hasta la
 * fecha 17, `fs-d8xaqyyq` desde la siguiente), asi que apagar un id puntual
 * quedaba corto a la semana. Por eso se reconoce por pais + nombre, no por id.
 *
 * Es condicional, como el reemplazo de RugbyPass: la fila de FlashScore solo se
 * apaga si en esta tanda vino el torneo propio. Sin eso, el dia que el sync de la
 * URBA se caiga el Top 14 desapareceria de la pantalla.
 */
const TORNEO_PROPIO_TOP14 = 'top 14 de la urba';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function nombresDelTorneo(m: FeedMatchLike): string[] {
    return [m.tournamentName, m.tournament?.name]
        .map((v) => normalizeTournamentKey(v))
        .filter(Boolean);
}

function esTop14PropioDeLaUrba(m: FeedMatchLike): boolean {
    if (!UUID.test(String(m.id ?? ''))) return false;
    return nombresDelTorneo(m).includes(TORNEO_PROPIO_TOP14);
}

/** El Top 14 argentino TAL COMO LO PUBLICA FlashScore: nunca una fila propia ni de otra fuente. */
function esTop14ArgentinoDeFlashScore(m: FeedMatchLike): boolean {
    const id = String(m.id ?? '');
    if (UUID.test(id) || isArchiveMatchId(id) || isRugbyPassFeedMatchId(id)) return false;

    const rotulo = [m.tournamentName, m.tournament?.name]
        .flatMap((v) => String(v ?? '').split(':'))
        .map(normalizeTournamentKey)
        .filter(Boolean);
    const pais = normalizeTournamentKey(m.countryName ?? m.tournament?.country);
    // El pais viene adentro del nombre ("ARGENTINA: Top 14") o en su campo; con el
    // nombre solo, el Top 14 frances caeria en la misma bolsa.
    const esArgentina = pais === 'argentina' || rotulo.includes('argentina');
    return esArgentina && rotulo.includes('top 14');
}

export function dropFlashScoreTop14DuplicadoPorElPropio<T extends FeedMatchLike>(matches: T[]): T[] {
    if (!matches.some(esTop14PropioDeLaUrba)) return matches;
    return matches.filter((m) => !esTop14ArgentinoDeFlashScore(m));
}

/**
 * CUALQUIER TORNEO PROPIO APAGA SU COPIA DE FLASHSCORE.
 *
 * Medido el 2026-12-06: Sao Miguel-Santarem salia dos veces bajo "Portugal:
 * Super XV", el final 47-12 del torneo propio (lo carga `superxv-sync`) y el
 * "09:00" de FlashScore, que dejo de actualizarse. Es la regla del Top 14 de
 * arriba en general: si en esta tanda vino un torneo propio (id uuid) y una fila
 * de FlashScore dice el MISMO nombre en el MISMO pais ("PORTUGAL: Super XV" vs
 * "Super XV" / Portugal), la de FlashScore se cae. Condicional, igual que las
 * otras: sin el propio en la tanda, FlashScore sigue siendo lo unico que hay.
 */
const PAISES: Record<string, string> = {
    espana: 'spain', italia: 'italy', inglaterra: 'england', francia: 'france',
    gales: 'wales', escocia: 'scotland', irlanda: 'ireland', alemania: 'germany',
    brasil: 'brazil', belgica: 'belgium', 'paises bajos': 'netherlands',
    'estados unidos': 'usa', 'united states': 'usa', sudafrica: 'south africa',
    'nueva zelanda': 'new zealand', japon: 'japan', rumania: 'romania', georgia: 'georgia',
};
const paisCanonico = (v: unknown) => {
    const k = normalizeTournamentKey(v);
    return PAISES[k] ?? k;
};

/** Ids de FlashScore: 8 alfanumericos. Nunca uuid, archivo, RugbyPass, World Rugby ni otro virtual. */
export function esFilaDeFlashScore(id: unknown): boolean {
    return /^(?=.*[A-Za-z])[A-Za-z0-9]{8}$/.test(String(id ?? ''));
}

/**
 * Rugby Europe: FlashScore lo cuelga de "EUROPE" y le recorta el nombre ("Europe
 * Super Cup", "Rugby Europe Trophy"); el torneo propio es de "Internacional" y se
 * llama entero ("Rugby Europe Super Cup", "Rugby Europe Men's Trophy"). Los dos
 * caen en `rugby europe|super cup`. El femenino conserva su "women s" y no se cruza
 * con el masculino.
 */
function claveTorneo(pais: string, nombre: string): string {
    if ((pais === 'europe' || pais === 'internacional') && /^(rugby )?europe /.test(nombre)) {
        return `rugby europe|${nombre.replace(/^(rugby )?europe /, '').replace(/^men s /, '')}`;
    }
    return `${pais}|${nombre}`;
}

function torneoPropioClave(m: FeedMatchLike): string | null {
    if (!UUID.test(String(m.id ?? ''))) return null;
    if (!UUID.test(String(m.tournament?.id ?? m.tournamentId ?? ''))) return null;
    const nombre = normalizeTournamentKey(m.tournament?.name ?? m.tournamentName);
    const pais = paisCanonico(m.tournament?.country ?? m.countryName);
    return nombre && pais ? claveTorneo(pais, nombre) : null;
}

function copiaFlashScoreClave(m: FeedMatchLike): string | null {
    if (!esFilaDeFlashScore(m.id)) return null;
    const rotulo = String(m.tournament?.name ?? m.tournamentName ?? '');
    const corte = rotulo.indexOf(':');
    const nombre = normalizeTournamentKey(corte >= 0 ? rotulo.slice(corte + 1) : rotulo);
    const pais = paisCanonico(corte >= 0 ? rotulo.slice(0, corte) : (m.tournament?.country ?? m.countryName));
    return nombre && pais ? claveTorneo(pais, nombre) : null;
}

export function dropFlashScoreCopiaDeTorneoPropio<T extends FeedMatchLike>(matches: T[]): T[] {
    const propios = new Set<string>();
    for (const m of matches) {
        const clave = torneoPropioClave(m);
        if (clave) propios.add(clave);
    }
    if (propios.size === 0) return matches;
    return matches.filter((m) => {
        const clave = copiaFlashScoreClave(m);
        return !clave || !propios.has(clave);
    });
}

/**
 * FLASHSCORE YA NO ACTUALIZA (se dejo de pagar): una fila suya que sigue
 * "programada" 36 h despues de la hora de inicio es un partido que la fuente
 * nunca cerro, no uno por jugarse. Mostrarla como "10:15" engana.
 */
const VENCIDA_MS = 36 * 60 * 60 * 1000;

const tieneMarcador = (score: unknown) => {
    const sc = (score ?? null) as { home?: unknown; away?: unknown } | null;
    return sc !== null && sc.home !== null && sc.home !== undefined && sc.away !== null && sc.away !== undefined;
};

export function dropFlashScoreProgramadosVencidos<T extends FeedMatchLike>(matches: T[], nowMs: number): T[] {
    return matches.filter((m) => {
        if (!esFilaDeFlashScore(m.id)) return true;
        // "Final" sin marcador: FlashScore lo cerró sin resultado (Italia W-Argentina W
        // a la misma hora que el de los hombres, Pakistán-Uzbekistán dos veces). Se
        // dibujaba "- -" y no hay de dónde completarlo.
        if (String(m.status ?? '') === 'final' && !tieneMarcador(m.score)) return false;
        if (String(m.status ?? '') !== 'scheduled') return true;
        const ms = new Date(String(m.dateTime ?? '')).getTime();
        return Number.isNaN(ms) || nowMs - ms < VENCIDA_MS;
    });
}

/**
 * EL ARCHIVO PUEDE TRAER OTRO DIA, NO SOLO OTRA HORA.
 *
 * Medido el 2026-11-05: Irlanda-Argentina salia tres veces. Las dos buenas
 * (FlashScore y RugbyPass) dicen viernes 6/11 20:10 UTC, o sea 17:10 en
 * Argentina. La del archivo (`ra-760979`, "Admiral Brown Cup") dice sabado 7/11
 * 12:00 UTC: un dia corrido y la hora de relleno, que en Argentina se lee 9:00.
 * El pliegue por identidad compara el DIA, asi que no las juntaba.
 *
 * La fila de archivo sin hora real nunca le gana a una fuente viva con el mismo
 * cruce cerca (24 h). Sin fuente viva, el archivo sigue siendo lo unico que hay.
 */
const VENTANA_ARCHIVO_MS = 24 * 60 * 60 * 1000;

function parejaDeNombres(match: FeedMatchLike): string | null {
    const names = [match?.homeTeam?.name, match?.awayTeam?.name]
        .map((n) => String(n || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, ''))
        .filter(Boolean);
    return names.length < 2 ? null : names.slice().sort().join('|');
}

export function dropArchiveRowsShadowedByLiveSource<T extends FeedMatchLike>(matches: T[]): T[] {
    const vivas = new Map<string, number[]>();
    for (const m of matches) {
        if (isArchiveMatchId(m.id)) continue;
        const pareja = parejaDeNombres(m);
        const ms = new Date(String(m.dateTime ?? '')).getTime();
        if (!pareja || Number.isNaN(ms)) continue;
        const lista = vivas.get(pareja);
        if (lista) lista.push(ms);
        else vivas.set(pareja, [ms]);
    }
    if (vivas.size === 0) return matches;

    return matches.filter((m) => {
        if (!isArchiveMatchId(m.id)) return true;
        const pareja = parejaDeNombres(m);
        const ms = new Date(String(m.dateTime ?? '')).getTime();
        if (!pareja || Number.isNaN(ms)) return true;
        const cerca = vivas.get(pareja);
        return !cerca?.some((v) => Math.abs(v - ms) <= VENTANA_ARCHIVO_MS);
    });
}

export function dedupeCrossSourceMatches<T extends FeedMatchLike>(matches: T[]): T[] {
    /**
     * Por identidad se guarda el MEJOR rango visto y todas las filas que lo
     * empatan — no una sola posicion.
     *
     * La version anterior comparaba solo contra la primera fila guardada, y con
     * tres fuentes o mas eso deja pasar duplicados: el 2026-09-05 habia CUATRO
     * filas "Argentina vs Australia" el mismo dia — el Seven universitario de la
     * FISU (que es otro partido de verdad), el archivo, FlashScore y RugbyPass.
     * El Seven ocupaba el lugar con rango 1, FlashScore empataba ese rango y se
     * colaba, y RugbyPass despues reemplazaba al Seven en vez de a FlashScore.
     * Resultado: el partido salia dos veces y el hincha entraba al que no tiene
     * datos.
     */
    const grupos = new Map<string, { mejorRango: number; posiciones: number[] }>();
    const salida: (T | null)[] = [];

    // Primero se apaga el torneo reemplazado y despues se pliega lo que quedo:
    // al reves, una fila que igual se iba a descartar podria ganarle el lugar a
    // la buena y dejar el partido con los datos del proveedor equivocado.
    for (const match of dropArchiveRowsShadowedByLiveSource(
        dropFlashScoreProgramadosVencidos(
            dropFlashScoreCopiaDeTorneoPropio(
                dropFlashScoreTop14DuplicadoPorElPropio(dropSupersededMatches(matches))
            ),
            Date.now()
        )
    )) {
        const identidad = buildFeedMatchIdentity(match);
        if (!identidad) {
            salida.push(match);
            continue;
        }

        const rango = feedSourceRank(match.id);
        const grupo = grupos.get(identidad);

        if (!grupo) {
            grupos.set(identidad, { mejorRango: rango, posiciones: [salida.length] });
            salida.push(match);
            continue;
        }

        // Ya hay una fuente mejor para este partido.
        if (rango < grupo.mejorRango) continue;

        // Esta es mejor que todo lo guardado: las anteriores se caen.
        if (rango > grupo.mejorRango) {
            for (const pos of grupo.posiciones) salida[pos] = null;
            grupo.mejorRango = rango;
            grupo.posiciones = [salida.length];
            salida.push(match);
            continue;
        }

        // Mismo rango: son dos partidos REALES y sobreviven los dos. rugbyarchive
        // carga ida y vuelta con la misma fecha cuando el original no la precisa,
        // y un Seven puede coincidir en dia y rivales con un partido de XV.
        grupo.posiciones.push(salida.length);
        salida.push(match);
    }

    return salida.filter((m): m is T => m !== null);
}

/** Los estados en los que un partido ya no espera nada del proveedor. */
const ESTADOS_CERRADOS = new Set(['final', 'cancelled', 'postponed']);

type CachedRowLike = {
    id?: unknown;
    status?: unknown;
    score?: unknown;
    date_time?: unknown;
    home_team?: { name?: unknown } | null;
    away_team?: { name?: unknown } | null;
    tournament_id?: unknown;
    tournament_name?: unknown;
    country_name?: unknown;
};

function rowToFeedLike(row: CachedRowLike): FeedMatchLike {
    return {
        id: row.id,
        dateTime: row.date_time,
        homeTeam: row.home_team,
        awayTeam: row.away_team,
        tournamentId: row.tournament_id,
        tournamentName: row.tournament_name,
        countryName: row.country_name,
    };
}

/**
 * UNA FILA VIEJA NO PUEDE TAPAR EL DIA ENTERO.
 *
 * `/api/matches` descarta la caché de un día completo cuando encuentra una fila
 * vencida sin resultado, y repara contra el proveedor. La intención es buena
 * —un final que el sync no vio— pero el castigo es colectivo: el 2026-09-05 una
 * sola fila ("Puma Trophy, Argentina vs Australia, scheduled", con el kickoff
 * pasado) tiró abajo los 12 partidos de RugbyPass de ese día, y con ellos el
 * reemplazo, así que volvían a verse los del proveedor viejo.
 *
 * Lo absurdo del caso: RugbyPass TENIA ese mismo partido cerrado, 28-28. La
 * respuesta ya estaba en la caché.
 *
 * Así que una fila vencida deja de pedir reparación cuando:
 *   - otra fuente trae el MISMO partido ya cerrado (misma identidad), o
 *   - su torneo lo reemplaza RugbyPass, porque esa fila no se va a servir.
 */
export function hasStaleRowsNeedingRepair(
    rows: CachedRowLike[],
    nowMs: number,
    staleAfterMs = 3 * 60 * 60 * 1000
): boolean {
    const vivas = dropSupersededMatches(rows.map(rowToFeedLike));
    const vivasPorId = new Set(vivas.map((m) => String(m.id)));

    const identidadesCerradas = new Set<string>();
    for (const row of rows) {
        if (!ESTADOS_CERRADOS.has(String(row.status))) continue;
        const identidad = buildFeedMatchIdentity(rowToFeedLike(row));
        if (identidad) identidadesCerradas.add(identidad);
    }

    return rows.some((row) => {
        if (ESTADOS_CERRADOS.has(String(row.status))) return false;
        // Ya la apagó el reemplazo: no se sirve, no hay nada que reparar.
        if (!vivasPorId.has(String(row.id))) return false;

        const kickoffMs = new Date(String(row.date_time)).getTime();
        if (Number.isNaN(kickoffMs) || nowMs - kickoffMs <= staleAfterMs) return false;

        const identidad = buildFeedMatchIdentity(rowToFeedLike(row));
        // Otra fuente ya lo cerró: la caché tiene la respuesta.
        return !(identidad && identidadesCerradas.has(identidad));
    });
}

/**
 * LO MISMO, SOBRE LAS FILAS CRUDAS DE LA CACHE, ANTES DE CORTAR POR DIA.
 *
 * `/api/matches` pide la cache con +-1 dia UTC y recien despues se queda con la
 * fecha pedida. Si el archivo corrio el partido de dia (el viernes en la fuente
 * viva, el sabado en el archivo), cada dia se arma por separado y el pliegue
 * nunca ve las dos filas juntas: el sabado mostraba la del archivo a las 9:00.
 * Por eso el filtro corre sobre la ventana completa, antes del corte.
 */
export function dropShadowedArchiveCacheRows<T extends CachedRowLike>(rows: T[]): T[] {
    const vivas = new Set(
        dropArchiveRowsShadowedByLiveSource(rows.map(rowToFeedLike)).map((m) => String(m.id)),
    );
    return rows.filter((r) => vivas.has(String(r.id)));
}

