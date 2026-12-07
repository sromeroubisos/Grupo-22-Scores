/**
 * ITALIA: el matchcentre de federugby.it, la web de la FIR (autorizado por el
 * usuario el 2026-12-07; robots.txt solo prohibe /wp-admin/ e /iframe/).
 *
 * Medido el 2026-12-07: `firapi.php?action=categorie&stag=<AAAAaaaa>` lista
 * las categorias de la temporada (`{id, nome}`; la Elite masculina es
 * `SERIE A "ELITE" MASCHILE`), y `action=dettagli&id=<categoria>` devuelve
 * `fasi[].gironi[]` con:
 *   - `comunicati[]`: los comunicados oficiales, cada uno con
 *     `tipi_incontro[].giornate[].partite[]` (data "dd/mm/aaaa", ora, nombres
 *     legales, punteggio "30:21" o "-:-"). El mismo partido aparece en varios
 *     comunicados: vale el ULTIMO (el "Provvisorio" de la fecha recien jugada
 *     va al final). El fixture entero esta en un comunicado sin numero.
 *   - `classifica[]`: la tabla oficial (punteggio, mete, PJ/PG/PE/PP, puntos a
 *     favor y en contra).
 *
 * World Rugby carga esta liga con atraso y solo lo jugado (al 07/12 tenia hasta
 * el 28/11, sin fixture): por eso la Serie A Elite y la Coppa Italia salen de
 * aca y no del cron de World Rugby.
 *
 * Los partidos no traen numero: el id es fase + grupo + fecha + local +
 * visitante, estable aunque se reprograme el dia.
 */

import { wrLeagueBySlug, type WrLeagueDef } from '../worldRugbyLeagues.ts';
import {
    buildMatch, intOf, parseClock, slugOf, zonedToUtcMs,
    type Fetcher, type OfficialLeagueResult, type OfficialMatch, type OfficialTableRow,
} from './common.ts';

export const FIR_API = 'https://www.federugby.it/matchcentre/firapi.php';
const SOURCE = 'fir';

/** Las categorias que se leen, por slug de liga y por como las nombra la FIR. */
const CATEGORIAS: { slug: string; nombre: RegExp; tabla: boolean }[] = [
    { slug: 'serie-a-elite', nombre: /^SERIE A "?ELITE"? MASCHILE$/i, tabla: true },
    // Dos grupos y semifinales: una sola tabla mezclaria los grupos.
    { slug: 'coppa-italia', nombre: /^COPPA ITALIA MASCHILE$/i, tabla: false },
];

/**
 * Del nombre legal de la FIR ("RUGBY ROVIGO DELTA SRL SSD") al que usa todo el
 * mundo, con el escudo local que ya tenemos de cada club (`public/clubs/`,
 * listados en `escudos.generated.ts`).
 */
const CLUBES: { fir: RegExp; nombre: string; escudo: string }[] = [
    { fir: /FIAMME ORO/i, nombre: 'Fiamme Oro Rugby', escudo: 'wr-team-1395' },
    { fir: /VALORUGBY/i, nombre: 'Valorugby Emilia', escudo: 'wr-team-4547' },
    { fir: /ROVIGO/i, nombre: 'Rugby Rovigo Delta', escudo: 'wr-team-291' },
    { fir: /VIADANA/i, nombre: 'Rugby Viadana', escudo: 'wr-team-232' },
    { fir: /LYONS/i, nombre: 'Rugby Lyons Piacenza', escudo: 'wr-team-4118' },
    { fir: /PARABIAGO/i, nombre: 'Rugby Parabiago 1948', escudo: 'wr-team-3bcc49e4-196d-4532-a892-60e165146a0d' },
    { fir: /PETRARCA/i, nombre: 'Petrarca Rugby', escudo: 'wr-team-1378' },
    { fir: /VICENZA/i, nombre: 'Rangers Rugby Vicenza', escudo: 'wr-team-3517' },
    { fir: /MOGLIANO/i, nombre: 'Rugby Mogliano', escudo: 'wr-team-2568' },
    { fir: /BIELLA/i, nombre: 'Biella Rugby Club', escudo: 'wr-team-4479' },
    { fir: /ACCADEMIA/i, nombre: 'Accademia FIR', escudo: 'wr-team-4368' },
    { fir: /C\.?U\.?S\.?\s+TORINO/i, nombre: 'CUS Torino', escudo: 'wr-team-1650' },
];

/** Lo que sobra del nombre legal cuando el club no esta en la lista de arriba. */
const FORMA_JURIDICA = /(^|\s)(S\.?S\.?D\.?|A\.?S\.?D\.?|S\.?R\.?L\.?|A\.?\s?R\.?\s?L\.?|S\.?D\.?|G\.?S\.?|S\.?P\.?A\.?|ONLUS)(?=\s|$)/gi;

export function firTeam(legal: string): { name: string; logo: string | undefined } {
    const limpio = legal.replace(/\s+/g, ' ').trim();
    const club = CLUBES.find((c) => c.fir.test(limpio));
    if (club) return { name: club.nombre, logo: `/clubs/${club.escudo}.png` };
    const sinForma = limpio.replace(FORMA_JURIDICA, ' ').replace(/\s+/g, ' ').trim();
    const titulo = sinForma.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
    return { name: titulo || limpio, logo: undefined };
}

/** "Giornata 05" → "Fecha 5"; una fase de eliminacion va con su nombre. */
function rotulo(fase: string, giornata: string): string | null {
    if (/semifinal/i.test(fase)) return 'Semifinal';
    if (/\bfinale?\b/i.test(fase)) return 'Final';
    const n = giornata.match(/(\d+)/);
    if (n) return `Fecha ${Number(n[1])}`;
    return giornata.trim() || null;
}

/** La temporada de la FIR: "20262027" para la que arranca en agosto de 2026. */
export function firSeason(nowMs: number): string {
    const hoy = new Date(nowMs);
    const inicio = hoy.getUTCMonth() + 1 >= 8 ? hoy.getUTCFullYear() : hoy.getUTCFullYear() - 1;
    return `${inicio}${inicio + 1}`;
}

interface FirPartita {
    data?: string; ora?: string; home_nome?: string; guest_nome?: string; punteggio?: string;
}
interface FirGirone {
    girone?: string;
    comunicati?: { tipi_incontro?: { giornate?: { giornata?: string; partite?: FirPartita[] }[] }[] }[];
    classifica?: Record<string, unknown>[];
}
interface FirDettagli { result?: { fasi?: { fase?: string; gironi?: FirGirone[] }[] } }

export function parseFirMatches(json: unknown, league: WrLeagueDef, nowMs: number): OfficialMatch[] {
    const fasi = (json as FirDettagli)?.result?.fasi ?? [];
    const porId = new Map<string, OfficialMatch>();
    for (const fase of fasi) {
        const nombreFase = String(fase.fase ?? '');
        for (const girone of fase.gironi ?? []) {
            for (const comunicato of girone.comunicati ?? []) {
                for (const tipo of comunicato.tipi_incontro ?? []) {
                    for (const giornata of tipo.giornate ?? []) {
                        const nombreFecha = String(giornata.giornata ?? '');
                        for (const p of giornata.partite ?? []) {
                            const fecha = String(p.data ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
                            if (!fecha || !p.home_nome || !p.guest_nome) continue;
                            const hora = parseClock(p.ora) ?? [15, 0];
                            const kickoff = zonedToUtcMs(+fecha[3], +fecha[2], +fecha[1], hora[0], hora[1], 'Europe/Rome');
                            const marcador = String(p.punteggio ?? '').match(/^\s*(\d+)\s*:\s*(\d+)\s*$/);
                            const local = firTeam(p.home_nome);
                            const visita = firTeam(p.guest_nome);
                            const rawId = [nombreFase, String(girone.girone ?? ''), nombreFecha, local.name, visita.name].map(slugOf).join('-');
                            const m = buildMatch(
                                league, SOURCE, rawId, kickoff,
                                { name: local.name, logo: local.logo, score: marcador ? intOf(marcador[1]) : null },
                                { name: visita.name, logo: visita.logo, score: marcador ? intOf(marcador[2]) : null },
                                rotulo(nombreFase, nombreFecha), nowMs,
                            );
                            // El ultimo comunicado manda.
                            if (m) porId.set(m.id, m);
                        }
                    }
                }
            }
        }
    }
    return [...porId.values()];
}

export function parseFirTable(json: unknown): OfficialTableRow[] {
    const filas = (json as FirDettagli)?.result?.fasi?.[0]?.gironi?.[0]?.classifica ?? [];
    return filas
        .map((f, i): OfficialTableRow => {
            const equipo = firTeam(String(f.squadra ?? ''));
            const n = (k: string) => intOf(f[k]) ?? 0;
            return {
                position: i + 1,
                name: equipo.name,
                logo: equipo.logo ?? '',
                played: n('partite_giocate'),
                won: n('partite_vinte'),
                drawn: n('partite_pareggiate'),
                lost: n('partite_perse'),
                pointsFor: n('punti_fatti'),
                pointsAgainst: n('punti_subiti'),
                tryBonus: null,
                losingBonus: null,
                points: n('punteggio'),
            };
        })
        .filter((r) => r.name);
}

/** slug de liga → id de categoria de la FIR, por nombre (los ids cambian por temporada). */
export function findFirCategories(json: unknown): Map<string, string> {
    const lista = (json as { result?: { id?: unknown; nome?: unknown }[] })?.result ?? [];
    const salida = new Map<string, string>();
    for (const c of CATEGORIAS) {
        const hit = lista.find((x) => c.nombre.test(String(x.nome ?? '').trim()));
        if (hit && hit.id !== undefined && hit.id !== null) salida.set(c.slug, String(hit.id));
    }
    return salida;
}

export async function fetchItaly(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const temporada = firSeason(nowMs);
    const categorias = findFirCategories(JSON.parse(await get(`${FIR_API}?action=categorie&stag=${temporada}`)));
    const faltan = CATEGORIAS.filter((c) => !categorias.has(c.slug)).map((c) => c.slug);
    if (faltan.length) throw new Error(`la FIR no lista ${faltan.join(', ')} en ${temporada}`);

    const matches: OfficialMatch[] = [];
    const tables: Record<string, OfficialTableRow[]> = {};
    for (const c of CATEGORIAS) {
        const url = `${FIR_API}?action=dettagli&id=${categorias.get(c.slug)}&session_id=${temporada.slice(4)}`;
        const json = JSON.parse(await get(url));
        const league = wrLeagueBySlug(c.slug);
        if (!league) throw new Error(`liga desconocida: ${c.slug}`);
        const propios = parseFirMatches(json, league, nowMs);
        if (propios.length === 0) throw new Error(`${c.slug}: la FIR no devolvio partidos`);
        matches.push(...propios);
        if (c.tabla) {
            const tabla = parseFirTable(json);
            if (tabla.length) tables[c.slug] = tabla;
        }
    }
    return { matches, tables };
}
