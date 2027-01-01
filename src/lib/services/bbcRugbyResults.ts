/**
 * Segunda fuente de resultados para las ligas de World Rugby que la BBC tambien
 * sigue (`bbcTournament` en `worldRugbyLeagues.ts`).
 *
 * World Rugby deja partidos del Championship ingles sin cerrar: 0-0 "U" horas
 * despues del final, o con el marcador puesto y el estado en "U" durante meses
 * (7 y 8/11/2026). La BBC los tiene el mismo dia. Solo se usa para COMPLETAR lo
 * que World Rugby no cerro, y solo con partidos terminados ("FT").
 *
 * La fuente es el JSON que la pagina de resultados trae adentro
 * (`window.__INITIAL_DATA__`), una pagina por dia.
 */

import type { WrLeagueMatch } from './worldRugbyLeagues.ts';

export const BBC_RUGBY_RESULTS_URL = 'https://www.bbc.com/sport/rugby-union/scores-fixtures';

export interface BbcResult {
    /** Dia UTC, `2027-01-01`. */
    day: string;
    tournament: string;
    home: string;
    away: string;
    homeScore: number;
    awayScore: number;
}

type Obj = Record<string, unknown>;

const obj = (v: unknown): Obj | null => (v && typeof v === 'object' ? (v as Obj) : null);

function score(team: Obj): number | null {
    const raw = String(team.score ?? '').trim();
    return /^\d+$/.test(raw) ? Number(raw) : null;
}

/** Los partidos TERMINADOS de una pagina de resultados. Con un HTML que no se entiende, tira. */
export function parseBbcResults(html: string): BbcResult[] {
    const crudo = /window\.__INITIAL_DATA__\s*=\s*("(?:[^"\\]|\\.)*")\s*;/.exec(html)?.[1];
    if (!crudo) throw new Error('la pagina de BBC no trae __INITIAL_DATA__');
    const salida: BbcResult[] = [];
    const recorrer = (nodo: unknown): void => {
        if (Array.isArray(nodo)) return nodo.forEach(recorrer);
        const o = obj(nodo);
        if (!o) return;
        const home = obj(o.home);
        const away = obj(o.away);
        if (!home || !away || typeof o.startDateTime !== 'string') return Object.values(o).forEach(recorrer);

        if (o.status !== 'PostEvent' || o.period !== 'FT') return;
        const inicio = new Date(o.startDateTime);
        const homeScore = score(home);
        const awayScore = score(away);
        if (Number.isNaN(inicio.getTime()) || homeScore === null || awayScore === null) return;
        salida.push({
            day: inicio.toISOString().slice(0, 10),
            tournament: String(obj(o.tournament)?.urn ?? '').split(':').pop() ?? '',
            home: String(home.fullName ?? ''),
            away: String(away.fullName ?? ''),
            homeScore,
            awayScore,
        });
    };
    recorrer(JSON.parse(JSON.parse(crudo) as string));
    return salida;
}

/** Palabras del nombre, sin las que una fuente pone y la otra no. */
function palabras(nombre: string): string[] {
    return nombre
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .split(' ')
        .filter((p) => p && !['rfc', 'rugby', 'university'].includes(p));
}

/** "Doncaster Knights" es "Doncaster"; "Hartpury University RFC" es "Hartpury RFC". */
export function mismoClub(a: string, b: string): boolean {
    const [corto, largo] = [palabras(a), palabras(b)].sort((x, y) => x.length - y.length);
    return corto.length > 0 && corto.every((p, i) => largo[i] === p);
}

/**
 * Los partidos de `pendientes` que la BBC da por terminados, ya cerrados con su
 * marcador. Los que no encuentra no salen.
 */
export function completarConBbc(
    pendientes: readonly WrLeagueMatch[],
    torneo: string,
    resultados: readonly BbcResult[]
): WrLeagueMatch[] {
    return pendientes.flatMap((m) => {
        const r = resultados.find(
            (x) =>
                x.tournament === torneo &&
                x.day === m.kickoffIso.slice(0, 10) &&
                mismoClub(x.home, m.home.name) &&
                mismoClub(x.away, m.away.name)
        );
        if (!r) return [];
        return [{
            ...m,
            status: 'final' as const,
            home: { ...m.home, score: r.homeScore },
            away: { ...m.away, score: r.awayScore },
        }];
    });
}
