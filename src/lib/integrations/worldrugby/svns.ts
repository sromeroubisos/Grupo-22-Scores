/**
 * Circuito HSBC SVNS en la BASE: SVNS 1, 2 y 3 y el World Championship.
 *
 * El modelo es el del SVNS 2 que ya estaba cargado a mano: un torneo `circuit` por nivel,
 * género y temporada, con puntos por puesto (20, 18, 16…) que suman la tabla general. Los
 * partidos, los marcadores en vivo y la cronología salen de la API de World Rugby (la misma
 * que usa svns.com) y los mantiene `/api/cron/worldrugby-sync`.
 *
 * Hay dos formas de etapa:
 *  - `liga`: seis equipos todos contra todos. UNA fase de liga; su tabla es el puesto.
 *  - `grupos`: grupos y cuadro (SVNS 1, World Championship). DOS fases: "Grupos", con la tabla
 *    de cada grupo, y la de la etapa, con TODOS los partidos de cuadro y la clasificación final
 *    por puesto (`clasificacionFinal`), que es la que suma a la tabla general.
 *
 * Este módulo es PURO: entra JSON, sale dato. Sin red ni base. Lo prueba `svns.test.ts`.
 */

import {
    SVNS_DB_STAGES,
    wrCountryEs,
    type WrEventDef,
    type WrFixture,
    type WrSide,
} from '../../services/worldRugbyEventParser.ts';

export const SVNS_DB_PROVIDER = 'worldrugby';
export const SVNS_EXTERNAL_PREFIX = 'worldrugby:';

// --------------------------------------------------------------------------
// Catálogo de circuitos
// --------------------------------------------------------------------------

export type NivelSvns = 'svns' | 'svns2' | 'svns3' | 'wc';
export type GeneroSvns = 'm' | 'w';
export type FormatoEtapa = 'liga' | 'grupos';

export interface EtapaSvns {
    /** `wr-svns2-2026-nairobi-m`: el id del evento en el registro. */
    clave: string;
    def: WrEventDef;
    nombre: string;
    ciudad: string;
    formato: FormatoEtapa;
    desde: string;
    hasta: string;
}

export interface CircuitoSvns {
    /** `svns2-2026-m`. Va en `tournaments.external_id` como `worldrugby:svns2-2026-m`. */
    clave: string;
    externalId: string;
    nivel: NivelSvns;
    /** Año con el que World Rugby nombra la temporada (2026 = 2025-26, 2027 = 2026-27). */
    temporada: string;
    genero: GeneroSvns;
    nombre: string;
    slug: string;
    /** El torneo que ya existía cargado a mano y se revincula en vez de crearse. */
    slugExistente: string | null;
    /** Puntos de la tabla general por puesto en cada etapa (el 1.º primero). */
    puntosPorPuesto: number[];
    etapas: EtapaSvns[];
}

const ID_ETAPA = /^wr-(svns|svns2|svns3|wc)-(\d{4})-(.+)-([mw])$/;

const TIER_NOMBRE: Record<NivelSvns, string> = {
    svns: 'SVNS 1',
    svns2: 'SVNS 2',
    svns3: 'SVNS 3',
    wc: 'SVNS World Championship',
};

/** Cómo se juega cada nivel. El SVNS 3 de 2025-26 tuvo grupos y cuadro; el de 2026-27, liga de seis. */
export function formatoDe(nivel: NivelSvns, temporada: string): FormatoEtapa {
    if (nivel === 'svns' || nivel === 'wc') return 'grupos';
    if (nivel === 'svns3' && temporada === '2026') return 'grupos';
    return 'liga';
}

const ESCALA_6 = [20, 18, 16, 14, 12, 10];
const ESCALA_8 = [20, 18, 16, 14, 12, 10, 8, 6];
const ESCALA_12 = [20, 18, 16, 14, 12, 10, 8, 6, 4, 3, 2, 1];

/** Puntos por puesto de la serie oficial (`/series/{id}/standings`, medidos en 2025-26). */
export function puntosDe(nivel: NivelSvns, formato: FormatoEtapa): number[] {
    if (formato === 'liga') return ESCALA_6;
    return nivel === 'wc' ? ESCALA_12 : ESCALA_8;
}

/**
 * El circuito como "grado" del torneo: todos los SVNS van con `category = 'SVNS'` y el
 * circuito en `subcategory`. Con eso la cabecera ofrece cambiar de circuito (mismo año y
 * género) y de temporada (mismo circuito), como en los grados de la URBA.
 */
export const CATEGORIA_SVNS = 'SVNS';

export function subcategoriaDe(nivel: NivelSvns): string {
    return nivel === 'wc' ? 'World Championship' : TIER_NOMBRE[nivel];
}

function slugNivel(nivel: NivelSvns): string {
    return nivel === 'wc' ? 'svns-world-championship' : TIER_NOMBRE[nivel].toLowerCase().replace(' ', '-');
}

/** "2027" → "2026-27". */
export function temporadaLabel(temporada: string): string {
    return `${Number(temporada) - 1}-${temporada.slice(2)}`;
}

export function armarCircuitos(stages: readonly WrEventDef[] = SVNS_DB_STAGES): CircuitoSvns[] {
    const grupos = new Map<string, CircuitoSvns>();
    for (const def of stages) {
        const m = ID_ETAPA.exec(def.tournamentId);
        if (!m || !def.window) continue;
        const nivel = m[1] as NivelSvns;
        const temporada = m[2];
        const genero = m[4] as GeneroSvns;
        const clave = `${nivel}-${temporada}-${genero}`;
        let c = grupos.get(clave);
        if (!c) {
            const generoNombre = genero === 'm' ? 'Masculino' : 'Femenino';
            // La temporada 2025-26 de SVNS 2 ya existe con este nombre y slug.
            const esExistente = nivel === 'svns2' && temporada === '2026';
            const sufijo = esExistente ? '' : ` ${temporadaLabel(temporada)}`;
            c = {
                clave,
                externalId: `${SVNS_EXTERNAL_PREFIX}${clave}`,
                nivel,
                temporada,
                genero,
                nombre: `${TIER_NOMBRE[nivel]} - ${generoNombre}${sufijo}`,
                slug: `${slugNivel(nivel)}-${generoNombre.toLowerCase()}${esExistente ? '' : `-${temporadaLabel(temporada)}`}`,
                slugExistente: esExistente ? `svns-2-${generoNombre.toLowerCase()}` : null,
                puntosPorPuesto: puntosDe(nivel, formatoDe(nivel, temporada)),
                etapas: [],
            };
            grupos.set(clave, c);
        }
        const ciudad = def.city ?? def.name;
        c.etapas.push({
            clave: def.tournamentId, def, nombre: `Etapa ${ciudad}`, ciudad, formato: formatoDe(nivel, temporada),
            desde: def.window.start, hasta: def.window.end,
        });
    }
    const out = [...grupos.values()];
    for (const c of out) c.etapas.sort((a, b) => a.desde.localeCompare(b.desde));
    return out.sort((a, b) => a.clave.localeCompare(b.clave));
}

export const CIRCUITOS_SVNS: readonly CircuitoSvns[] = armarCircuitos();

export function circuitoPorClave(clave: string): CircuitoSvns | null {
    return CIRCUITOS_SVNS.find((c) => c.clave === clave) ?? null;
}

const DIA_MS = 86_400_000;

/** Las etapas en curso o cerca (un día antes, dos después): las únicas que el cron toca. */
export function etapasActivas(circuito: CircuitoSvns, ahora: Date): EtapaSvns[] {
    return circuito.etapas.filter((e) => {
        const desde = Date.parse(`${e.desde}T00:00:00Z`) - DIA_MS;
        const hasta = Date.parse(`${e.hasta}T00:00:00Z`) + 2 * DIA_MS;
        return ahora.getTime() >= desde && ahora.getTime() <= hasta;
    });
}

// --------------------------------------------------------------------------
// Clubes (selecciones de seven)
// --------------------------------------------------------------------------

export function slugPais(valor: string): string {
    return valor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * Ids de club posibles para una selección, en orden de preferencia. Los clubes que ya
 * estaban en la base mezclan idiomas (`alemania-7s`, `kenya-7s`, `espana-7s-w`,
 * `brazil-7s-w`), así que se prueba el nombre en inglés y en castellano. El primero que
 * exista se usa; si ninguno existe, se crea con el primero (el inglés de World Rugby).
 */
export function candidatosClub(pais: string, genero: GeneroSvns): string[] {
    const sufijo = genero === 'w' ? '-7s-w' : '-7s';
    const ingles = slugPais(pais);
    const castellano = slugPais(wrCountryEs(pais));
    return [...new Set([`${ingles}${sufijo}`, `${castellano}${sufijo}`])];
}

export function nombreClub(pais: string, genero: GeneroSvns): string {
    return `${wrCountryEs(pais)} 7s${genero === 'w' ? ' W' : ''}`;
}

// --------------------------------------------------------------------------
// Plan de partidos
// --------------------------------------------------------------------------

export function externalIdDe(matchId: string): string {
    return `${SVNS_EXTERNAL_PREFIX}${matchId.toLowerCase()}`;
}

export interface ExistenteSvns {
    id: string;
    external_id: string | null;
    home_club_id: string | null;
    away_club_id: string | null;
    date_time: string | null;
    status: string | null;
    score: { home?: number | null; away?: number | null } | null;
    venue: string | null;
}

export interface FilaNuevaSvns {
    external_id: string;
    home_club_id: string;
    away_club_id: string;
    date_time: string;
    status: string;
    score: { home: number; away: number } | null;
    venue: string | null;
    round_label: string | null;
    points_autocalculated: boolean;
    home_base_points: number;
    away_base_points: number;
    home_bonus_points: number;
    away_bonus_points: number;
}

/** Una fila nueva con el lugar que le toca en una etapa de grupos (en una liga, `fase` es null). */
export interface CrearSvns {
    fila: FilaNuevaSvns;
    /** `grupos` (partido de grupo) o `final` (cuadro). Null en una etapa de liga. */
    fase: 'grupos' | 'final' | null;
    /** Letra del grupo ("A") de un partido de grupo. */
    grupo: string | null;
}

export interface PlanSvns {
    crear: CrearSvns[];
    actualizar: { id: string; patch: Record<string, unknown>; cambios: string[]; externalId: string; matchId: string }[];
    /** Cada partido de World Rugby con su fila (null si se va a crear): sirve para la cronología. */
    vinculados: { matchId: string; externalId: string; filaId: string | null; fixture: WrFixture }[];
    sinCambios: number;
    equiposSinClub: string[];
    /** Filas cargadas a mano que ningún partido de World Rugby reclamó. */
    huerfanos: string[];
}

function marcador(f: WrFixture): { home: number; away: number } | null {
    if ((f.state === 'live' || f.state === 'final') && f.home.score !== null && f.away.score !== null) {
        return { home: f.home.score, away: f.away.score };
    }
    return null;
}

/**
 * Cruza lo que dice World Rugby con lo guardado y devuelve SOLO lo que cambió.
 *
 * - Una fila con `external_id` se actualiza por ese id.
 * - Una fila cargada a mano (sin `external_id`) se REVINCULA si juegan los mismos dos
 *   clubes, en cualquier orden, con menos de dos días de diferencia. Del dato manual no se
 *   toca nada salvo el id y, si World Rugby ya tiene el partido jugado, marcador y estado.
 * - Un partido que World Rugby todavía tiene "sin empezar" nunca pisa un resultado ya
 *   cargado: la fuente oficial manda solo cuando publica algo.
 * - Un cruce con lugares sin dueño ("1.º Grupo A") no se crea hasta que tenga equipos.
 */
export function planSvns(input: {
    fixtures: readonly WrFixture[];
    existentes: readonly ExistenteSvns[];
    resolverClub: (side: WrSide) => string | null;
    formato?: FormatoEtapa;
}): PlanSvns {
    const { fixtures, existentes, resolverClub } = input;
    const formato = input.formato ?? 'liga';
    const plan: PlanSvns = { crear: [], actualizar: [], vinculados: [], sinCambios: 0, equiposSinClub: [], huerfanos: [] };
    const sinClub = new Set<string>();
    const porExternal = new Map(existentes.filter((e) => e.external_id).map((e) => [e.external_id as string, e]));
    const libres = existentes.filter((e) => !e.external_id);
    const usados = new Set<string>();

    const ordenados = [...fixtures].sort((a, b) => (a.kickoffMs ?? 0) - (b.kickoffMs ?? 0) || (a.number ?? 0) - (b.number ?? 0));
    for (const f of ordenados) {
        if (f.kickoffMs === null || f.kickoffIso === null) continue;
        if (f.home.placeholder || f.away.placeholder) continue;
        const home = resolverClub(f.home);
        const away = resolverClub(f.away);
        if (!home) sinClub.add(f.home.name);
        if (!away) sinClub.add(f.away.name);
        if (!home || !away || home === away) continue;

        const externalId = externalIdDe(f.matchId);
        const score = marcador(f);
        const estado = f.state;

        let fila = porExternal.get(externalId) ?? null;
        let revinculada = false;
        if (!fila) {
            const kickoff = f.kickoffMs;
            fila = libres.find((e) => {
                if (usados.has(e.id) || !e.date_time) return false;
                const mismos = (e.home_club_id === home && e.away_club_id === away) || (e.home_club_id === away && e.away_club_id === home);
                return mismos && Math.abs(Date.parse(e.date_time) - kickoff) < 2 * DIA_MS;
            }) ?? null;
            revinculada = fila !== null;
        }

        if (!fila) {
            plan.crear.push({
                fase: formato === 'grupos' ? (f.pool ? 'grupos' : 'final') : null,
                grupo: formato === 'grupos' ? f.pool : null,
                fila: {
                    external_id: externalId,
                    home_club_id: home,
                    away_club_id: away,
                    date_time: f.kickoffIso,
                    status: estado,
                    score,
                    venue: f.venue || null,
                    round_label: formato === 'grupos' ? f.stageLabel : null,
                    points_autocalculated: true,
                    home_base_points: 0,
                    away_base_points: 0,
                    home_bonus_points: 0,
                    away_bonus_points: 0,
                },
            });
            plan.vinculados.push({ matchId: f.matchId, externalId, filaId: null, fixture: f });
            continue;
        }

        usados.add(fila.id);
        plan.vinculados.push({ matchId: f.matchId, externalId, filaId: fila.id, fixture: f });

        const cambios: string[] = [];
        const patch: Record<string, unknown> = {};
        if (revinculada) {
            patch.external_id = externalId;
            cambios.push('external_id');
        }
        const invertida = fila.home_club_id === away && fila.away_club_id === home;
        const jugado = estado === 'live' || estado === 'final';
        // World Rugby gana solo cuando publicó algo; "sin empezar" no pisa un dato cargado.
        const ceder = !jugado && (fila.status === 'final' || fila.status === 'live');
        if (!ceder) {
            if (invertida) {
                patch.home_club_id = home;
                patch.away_club_id = away;
                cambios.push('local/visitante');
            }
            if (fila.status !== estado) {
                patch.status = estado;
                cambios.push(`estado ${fila.status ?? '—'}→${estado}`);
            }
            const viejo = fila.score ? { home: fila.score.home ?? null, away: fila.score.away ?? null } : null;
            const igual = (!viejo && !score) || (!!viejo && !!score && viejo.home === score.home && viejo.away === score.away);
            if (!igual) {
                // Con la fila invertida el marcador manual está del otro lado: se reescribe entero.
                patch.score = score;
                cambios.push('marcador');
            }
            if (!revinculada && fila.date_time && Math.abs(Date.parse(fila.date_time) - f.kickoffMs) >= 60_000) {
                patch.date_time = f.kickoffIso;
                cambios.push('horario');
            }
        }
        if (cambios.length) plan.actualizar.push({ id: fila.id, patch, cambios, externalId, matchId: f.matchId });
        else plan.sinCambios += 1;
    }

    for (const e of libres) if (!usados.has(e.id)) plan.huerfanos.push(e.id);
    plan.equiposSinClub = [...sinClub];
    return plan;
}

// --------------------------------------------------------------------------
// Clasificación final de una etapa con grupos y cuadro
// --------------------------------------------------------------------------

export interface FilaClasificacion {
    clubId: string;
    position: number;
    /** Puntos de la tabla general que vale ese puesto. */
    points: number;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    scored: number;
    conceded: number;
}

/** El puesto que define una fase del cuadro: la final da 1.º y 2.º; "5th Place Play-Off", 5.º y 6.º. */
export function puestoDeFase(fase: string): number | null {
    const raw = fase.trim();
    if (/^(?:cup\s+)?final$/i.test(raw)) return 1;
    const m = raw.match(/^(\d+)(?:st|nd|rd|th)\s+Place\s+Play[-\s]?Off$/i);
    return m ? Number(m[1]) : null;
}

// --------------------------------------------------------------------------
// Cuadro de una etapa con grupos y cuadro
// --------------------------------------------------------------------------

export interface RondaCuadro {
    /** Nombre de `tournament_rounds`: "<cuadro> · <instancia>" ("Copa · Semifinales"). */
    nombre: string;
    /** `order_index` dentro de la fase: la Copa primero, después cada escalera de puestos. */
    orden: number;
}

/**
 * La ronda del cuadro que le toca a un cruce, por su rótulo (`wrPhaseLabel`). El nombre va
 * con el cuadro adelante, como el Seven de la República ("Puestos 5 a 8 · Semifinales"): la
 * pestaña Playoff separa por ese prefijo la Copa de cada escalera de puestos, y dentro de
 * cada una "Semifinales → Tercer puesto → Final" es la llave de siempre.
 *
 *   "Cuartos de final · Copa"       → Copa · Cuartos de final
 *   "Semifinal · Copa"              → Copa · Semifinales
 *   "Por el 3.º puesto"             → Copa · Tercer puesto
 *   "Final · Copa"                  → Copa · Final
 *   "Semifinal por el 5.º puesto"   → Puestos 5 a 8 · Semifinales
 *   "Por el 7.º puesto"             → Puestos 5 a 8 · Tercer puesto
 *   "Por el 5.º puesto"             → Puestos 5 a 8 · Final
 *
 * Un rótulo que no entiende queda como su propia ronda, al final.
 */
export function rondaCuadro(rotulo: string | null | undefined): RondaCuadro {
    const raw = String(rotulo ?? '').trim();
    const sinCopa = raw.replace(/\s*·\s*Copa$/i, '');
    if (/^Cuartos de final$/i.test(sinCopa)) return { nombre: 'Copa · Cuartos de final', orden: 1 };
    if (/^Semifinal$/i.test(sinCopa)) return { nombre: 'Copa · Semifinales', orden: 2 };
    if (/^Por el 3\.º puesto$/i.test(sinCopa)) return { nombre: 'Copa · Tercer puesto', orden: 3 };
    if (/^Final$/i.test(sinCopa)) return { nombre: 'Copa · Final', orden: 4 };

    const escalera = (desde: number) => `Puestos ${desde} a ${desde + 3}`;
    const semi = sinCopa.match(/^Semifinal por el (\d+)\.º puesto$/i);
    if (semi) {
        const desde = Number(semi[1]);
        return { nombre: `${escalera(desde)} · Semifinales`, orden: desde * 10 + 1 };
    }
    const puesto = sinCopa.match(/^Por el (\d+)\.º puesto$/i);
    if (puesto) {
        const n = Number(puesto[1]);
        // 5.º y 9.º son la final de su escalera; 7.º y 11.º, el "tercer puesto" de la misma.
        const desde = (n - 1) % 4 === 0 ? n : n - 2;
        return desde === n
            ? { nombre: `${escalera(desde)} · Final`, orden: desde * 10 + 3 }
            : { nombre: `${escalera(desde)} · Tercer puesto`, orden: desde * 10 + 2 };
    }
    return { nombre: raw || 'Fase final', orden: 990 };
}

/**
 * La clasificación final de la etapa, por lo que ya se jugó: cada final y cada partido por
 * un puesto reparte dos lugares (el ganador toma el de arriba, el perdedor el siguiente).
 * Los equipos con el puesto todavía sin definir no tienen fila: la etapa se completa a
 * medida que se juega y la tabla general solo suma lo decidido.
 *
 * Sale de lo que pasó en la cancha, no de una tabla aparte; los números de cada fila
 * (jugados, ganados, tantos) salen de TODOS los partidos terminados de la etapa.
 */
export function clasificacionFinal(
    fixtures: readonly WrFixture[],
    resolverClub: (side: WrSide) => string | null,
    puntosPorPuesto: readonly number[],
): FilaClasificacion[] {
    const puesto = new Map<string, number>();
    for (const f of fixtures) {
        if (f.pool || f.state !== 'final' || f.home.placeholder || f.away.placeholder) continue;
        if (f.home.score === null || f.away.score === null || f.home.score === f.away.score) continue;
        const base = puestoDeFase(f.phase);
        const home = resolverClub(f.home);
        const away = resolverClub(f.away);
        if (base === null || !home || !away) continue;
        const gana = f.home.score > f.away.score ? home : away;
        const pierde = gana === home ? away : home;
        puesto.set(gana, base);
        puesto.set(pierde, base + 1);
    }

    const filas = new Map<string, FilaClasificacion>();
    const fila = (clubId: string) => {
        let r = filas.get(clubId);
        if (!r) {
            r = { clubId, position: puesto.get(clubId) ?? 0, points: 0, played: 0, won: 0, drawn: 0, lost: 0, scored: 0, conceded: 0 };
            filas.set(clubId, r);
        }
        return r;
    };
    for (const f of fixtures) {
        if (f.state !== 'final' || f.home.placeholder || f.away.placeholder) continue;
        if (f.home.score === null || f.away.score === null) continue;
        const home = resolverClub(f.home);
        const away = resolverClub(f.away);
        if (!home || !away) continue;
        for (const [club, own, other] of [[home, f.home.score, f.away.score], [away, f.away.score, f.home.score]] as const) {
            const r = fila(club);
            r.played += 1;
            r.scored += own;
            r.conceded += other;
            if (own > other) r.won += 1;
            else if (own === other) r.drawn += 1;
            else r.lost += 1;
        }
    }

    return [...filas.values()]
        .filter((r) => r.position > 0)
        .map((r) => ({ ...r, points: puntosPorPuesto[r.position - 1] ?? 0 }))
        .sort((a, b) => a.position - b.position);
}
