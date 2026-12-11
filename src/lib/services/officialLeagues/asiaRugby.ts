/**
 * ASIA RUGBY: los torneos de seven desde macoocoo, el sistema de resultados que
 * usa la propia Asia Rugby (su web embebe los cuadros de macoocoo).
 *
 * Medido el 2026-12-08:
 *   - `macoocoo.com/index.php?r=rest/tournament/match&tournament=<id>&_=json`
 *     devuelve los partidos en JSON: fecha y hora local con su `tzOffset`,
 *     etapa (`Pool A`, `Quarter Final`, `Ranking 9-12`...), codigo del cruce
 *     (`ARMCH : C.SF.1`), equipos y marcador. Pedir el torneo PADRE trae todos
 *     sus hijos (las dos sedes de la serie, masculino y femenino). robots.txt
 *     solo bloquea a bots de buscadores puntuales.
 *   - asiarugby.com no tiene un listado de torneos legible de una vez, pero su
 *     portada embebe el cuadro de los ultimos resultados con el id de macoocoo.
 *     Se lee la portada (un pedido por hora; robots pide 10 s entre pedidos) y
 *     se sigue cualquier id nuevo y su padre: asi la edicion que viene entra
 *     sola, sin tocar el codigo.
 *
 * El XV: el Championship va por World Rugby. La Division 1 y el M19 van por
 * aca (2026-12-11): World Rugby no publica el M19 y carga la Division 1 tarde
 * y con la hora vieja (la final figuraba 16:00 de Malasia y se jugaba 14:00;
 * macoocoo y la transmision decian 14:00). macoocoo es el sistema de
 * resultados de la propia Asia Rugby.
 * Los escudos de cdn.macoocoo.com no se usan: cada seleccion sale con su
 * bandera local.
 */

import { wrLeagueBySlug } from '../worldRugbyLeagues.ts';
import { getNationalTeamFlag } from '../../utils/teamLogoOverrides.ts';
import { buildMatch, type Fetcher, type OfficialLeagueResult, type OfficialMatch } from './common.ts';

const SOURCE = 'asia';
const HOME = 'https://www.asiarugby.com/';
const api = (id: number) => `https://www.macoocoo.com/index.php?r=rest/tournament/match&tournament=${id}&_=json`;

/**
 * Los torneos padre de la temporada 2026 (seven). Quedan fijos para que la
 * temporada no se pierda cuando sale de la portada; las ediciones nuevas las
 * encuentra la portada.
 */
export const ASIA_KNOWN_PARENTS: readonly number[] = [
    2596, // Asia Rugby Emirates Sevens Series 2026 (China 7s y Sri Lanka 7s)
    2611, // Asia Rugby Emirates Sevens Trophy 2026 (dos regiones)
    2602, // Asia Rugby Emirates U18 Sevens 2026
    2605, // Asia Rugby Emirates U20s Sevens 2026
    2593, // Asia Rugby Emirates Men's Division 1 2026 (XV)
    2601, // Asia Rugby Emirates Men's U19 Championship 2026 (XV)
];

export interface MacoocooMatch {
    id: number;
    tournamentId: number;
    parentTournamentId: number | null;
    date: string;
    time: string;
    tzOffset: string;
    type: string;
    stage: string | null;
    matchDescription: string | null;
    subTournament: string;
    parentTournament: string;
    sportName: string;
    score1: string | null;
    score2: string | null;
    teams: { name: string }[];
}

/** Los ids de macoocoo que embebe una pagina de asiarugby.com. */
export function findMacoocooIds(html: string): number[] {
    return [...new Set([...html.matchAll(/tournament=(\d{3,6})/g)].map((m) => Number(m[1])))];
}

/** Que competicion del registro es un subtorneo, por su nombre. `null`: no va (XV, otro deporte). */
export function asiaSlugOf(m: Pick<MacoocooMatch, 'sportName' | 'subTournament' | 'parentTournament'>): string | null {
    const nombre = `${m.parentTournament ?? ''} ${m.subTournament ?? ''}`;
    if (/rugby union/i.test(m.sportName)) {
        // El XV: solo lo que World Rugby no publica a tiempo (ver arriba).
        if (/wom[ae]n|girls/i.test(nombre)) return null;
        if (/\bU-?19\b/i.test(nombre)) return 'asia-rugby-u19';
        if (/\bDivision\s+1\b/i.test(nombre)) return 'asia-rugby-division-1';
        return null;
    }
    if (!/sevens/i.test(m.sportName)) return null;
    const femenino = /women|girls/i.test(m.subTournament);
    const rama = femenino ? 'femenino' : 'masculino';
    if (/\bU-?18\b/i.test(nombre)) return `asia-sevens-m18-${rama}`;
    if (/\bU-?20/i.test(nombre)) return `asia-sevens-m20-${rama}`;
    if (/sevens trophy/i.test(nombre)) return `asia-sevens-trophy-${rama}`;
    if (/sevens series/i.test(nombre)) return `asia-sevens-series-${rama}`;
    return null;
}

/** El cruce en castellano, del codigo de macoocoo (`C.SF.1`, `5/6.F`, `3PO.F`) o de la etapa. */
export function asiaRoundLabel(stage: string | null, description: string | null): string | null {
    const codigo = String(description ?? '').replace(/^[^:]*:\s*/, '').trim().toUpperCase();
    // "PO34.F" (el partido por el 3.º y 4.º puesto de la Division 1).
    const playOff = codigo.match(/^PO(\d)\d?\.F\b/);
    if (playOff) return Number(playOff[1]) === 3 ? 'Tercer puesto' : `Por el ${playOff[1]}.º puesto`;
    const puesto = codigo.match(/^(\d+)(?:\/\d+|PO|P)?\.(SF|F)\b/);
    if (puesto) {
        const n = Number(puesto[1]);
        if (puesto[2] === 'SF') return `Semifinal por el ${n}.º puesto`;
        return n === 3 ? 'Tercer puesto' : `Por el ${n}.º puesto`;
    }
    if (/^C\.QF/.test(codigo)) return 'Cuartos de final';
    if (/^C\.SF/.test(codigo)) return 'Semifinal';
    if (/^C\.F\b/.test(codigo)) return 'Final';
    const etapa = String(stage ?? '').trim();
    const zona = etapa.match(/^(?:Pool|Group)\s+([A-Z])$/i);
    if (zona) return `Zona ${zona[1].toUpperCase()}`;
    const ranking = etapa.match(/^Ranking\s+(\d+)\s*-\s*(\d+)$/i);
    if (ranking) return `Clasificación ${ranking[1]}-${ranking[2]}`;
    if (/^quarter/i.test(etapa)) return 'Cuartos de final';
    if (/^semi/i.test(etapa)) return 'Semifinal';
    if (/^final$/i.test(etapa)) return 'Final';
    return etapa && etapa !== 'null' ? etapa : null;
}

const REGIONES: Record<string, string> = {
    'west & central': 'Oeste y Centro',
    'south, south-east & east': 'Sur, Sudeste y Este',
};

/** La sede o la region, para que dos sedes de una misma serie no se mezclen en el fixture. */
export function asiaLegOf(subTournament: string): string | null {
    const region = subTournament.match(/\(([^)]+)\)/)?.[1]?.trim();
    if (region) return REGIONES[region.toLowerCase()] ?? region;
    const sede = subTournament.match(/-\s*([^-]+?\s7s)\s*$/i)?.[1];
    return sede ? sede.trim() : null;
}

/** Como se nombra una seleccion: los alias de macoocoo pasan al nombre corriente. */
const NOMBRES: Record<string, string> = { KSA: 'Saudi Arabia', Korea: 'South Korea', 'Hong Kong': 'Hong Kong China' };
/** Sin el "U19" del XV juvenil ("Sri Lanka U19"): el torneo ya dice la categoria, y la bandera va por pais. */
const nombreDe = (valor: string) => {
    const limpio = valor.trim().replace(/\s+U-?\d{2}$/i, '');
    return NOMBRES[limpio] ?? limpio;
};

/** "+5:30" (Sri Lanka) llega con una cifra: se completa a "+05:30". */
export function asiaTzOffset(valor: string | null | undefined): string {
    const m = String(valor ?? '').trim().match(/^([+-])(\d{1,2}):(\d{2})$/);
    return m ? `${m[1]}${m[2].padStart(2, '0')}:${m[3]}` : '+08:00';
}

const tantoDe = (valor: string | null) => (/^\d+$/.test(String(valor ?? '').trim()) ? Number(valor) : null);

export function parseAsiaMatches(rows: MacoocooMatch[], nowMs: number): OfficialMatch[] {
    const salida: OfficialMatch[] = [];
    for (const r of rows) {
        const slug = asiaSlugOf(r);
        const league = slug ? wrLeagueBySlug(slug) : null;
        if (!league) continue;
        const [local, visita] = (r.teams ?? []).map((t) => nombreDe(t?.name ?? ''));
        if (!local || !visita) continue;
        const hora = /^\d{1,2}:\d{2}$/.test(r.time ?? '') ? r.time.padStart(5, '0') : '12:00';
        const zona = asiaTzOffset(r.tzOffset);
        const kickoff = Date.parse(`${r.date}T${hora}:00${zona}`);
        const s1 = tantoDe(r.score1);
        const s2 = tantoDe(r.score2);
        const conMarcador = s1 !== null && s2 !== null;
        const sede = asiaLegOf(r.subTournament ?? '');
        const ronda = asiaRoundLabel(r.stage, r.matchDescription);
        const m = buildMatch(
            league, SOURCE, String(r.id), kickoff,
            { name: local, logo: getNationalTeamFlag(local) ?? '', score: conMarcador ? s1 : null },
            { name: visita, logo: getNationalTeamFlag(visita) ?? '', score: conMarcador ? s2 : null },
            [sede, ronda].filter(Boolean).join(' · ') || null, nowMs
        );
        if (m) salida.push(m);
    }
    return salida;
}

export async function fetchAsiaRugby(get: Fetcher, nowMs: number): Promise<OfficialLeagueResult> {
    const pedidos = new Set<number>(ASIA_KNOWN_PARENTS);
    // La portada es opcional: si se cae, la temporada conocida sigue escribiendo.
    try {
        for (const id of findMacoocooIds(await get(HOME))) pedidos.add(id);
    } catch {
        // asiarugby.com caido: alcanza con los torneos conocidos.
    }

    const leidos = new Set<number>();
    const filas = new Map<number, MacoocooMatch>();
    const vistos = new Set<number>();
    const pendientes = [...pedidos];
    // Tope: una portada rara no puede disparar cien pedidos.
    while (pendientes.length > 0 && leidos.size < 20) {
        const id = pendientes.shift()!;
        // Ya leido, o hijo de un padre ya leido (la portada embebe hijos sueltos).
        if (leidos.has(id) || vistos.has(id)) continue;
        leidos.add(id);
        const rows = JSON.parse(await get(api(id))) as MacoocooMatch[];
        if (!Array.isArray(rows)) continue;
        for (const r of rows) {
            filas.set(r.id, r);
            vistos.add(Number(r.tournamentId));
            // Un hijo visto en la portada: el padre trae la edicion entera (las otras sedes).
            const padre = Number(r.parentTournamentId);
            if (padre && !leidos.has(padre) && !pendientes.includes(padre)) pendientes.push(padre);
        }
    }
    return { matches: parseAsiaMatches([...filas.values()], nowMs), tables: {} };
}
