/**
 * El año de un jugador: la solapa "2026" de su ficha (titular, línea de tiempo y
 * abanico de rivales). Sin dependencias de servidor: la pantalla vuelve a sumar
 * cada vez que se "reproduce" el año.
 *
 * Solo entran partidos JUGADOS (estado final). Una formación cargada para un
 * partido que todavía no se jugó, o que se suspendió, no es parte del año.
 */

import type { PlayerProfileMatch, PlayerProfileTeam } from './localPlayerProfile.ts';
import { seasonKeyOf, totalsOf } from './playerProfileAggregate.ts';

const PLAYED = new Set(['final', 'finished']);

export type PlayerYearCompetition = {
    key: string;
    tournamentId: string | null;
    name: string | null;
    matches: PlayerProfileMatch[];
};

export type PlayerYear = {
    year: string;
    /** En orden de juego: el primero del año primero. */
    matches: PlayerProfileMatch[];
    /** Por cantidad de partidos, de más a menos. */
    competitions: PlayerYearCompetition[];
};

/** El rival de un partido; `null` si no se sabe de qué lado jugó. */
export function rivalOf(match: PlayerProfileMatch): PlayerProfileTeam | null {
    if (match.side === 'home') return match.away;
    if (match.side === 'away') return match.home;
    return null;
}

/** "24-17", primero el propio. `null` sin lado o sin marcador. */
export function scoreOf(match: PlayerProfileMatch): string | null {
    const rival = rivalOf(match);
    if (!rival) return null;
    const own = match.side === 'home' ? match.home : match.away;
    return own.score === null || rival.score === null ? null : `${own.score}-${rival.score}`;
}

/**
 * El último año en el que jugó, no el año del reloj: en enero la ficha sigue
 * mostrando la temporada que terminó en vez de una solapa vacía.
 */
export function buildPlayerYear(matches: PlayerProfileMatch[]): PlayerYear | null {
    const played = matches
        .filter((match) => match.date && match.status && PLAYED.has(match.status))
        .sort((a, b) => Date.parse(a.date as string) - Date.parse(b.date as string));
    if (played.length === 0) return null;

    const year = (played[played.length - 1].date as string).slice(0, 4);
    const ofYear = played.filter((match) => (match.date as string).startsWith(year));

    const byKey = new Map<string, PlayerYearCompetition>();
    for (const match of ofYear) {
        const key = seasonKeyOf(match);
        const competition = byKey.get(key)
            || { key, tournamentId: match.tournamentId, name: match.tournamentName, matches: [] };
        competition.matches.push(match);
        byKey.set(key, competition);
    }

    return {
        year,
        matches: ofYear,
        competitions: [...byKey.values()].sort((a, b) => b.matches.length - a.matches.length),
    };
}

/** Cuántos clubes distintos enfrentó. */
export function rivalCount(matches: PlayerProfileMatch[]): number {
    return new Set(matches.map((match) => rivalOf(match)?.id).filter(Boolean)).size;
}

/** La frase que resume el año. Lo que más dice primero: tries, puntos, partidos. */
export function yearHeadline(matches: PlayerProfileMatch[]): string {
    const totals = totalsOf(matches);
    const games = totals.matches === 1 ? '1 partido' : `${totals.matches} partidos`;
    if (totals.tries > 0) {
        const rivals = rivalCount(matches.filter((match) => match.stats.tries > 0));
        const tries = totals.tries === 1 ? '1 try' : `${totals.tries} tries`;
        if (rivals === 0) return `${tries} en ${games}.`;
        return `${tries} ante ${rivals === 1 ? '1 rival' : `${rivals} rivales`}.`;
    }
    if (totals.points > 0) {
        return `${totals.points === 1 ? '1 punto' : `${totals.points} puntos`} en ${games}.`;
    }
    if (totals.wins > 0) {
        return `${games}, ${totals.wins === 1 ? '1 ganado' : `${totals.wins} ganados`}.`;
    }
    return `${games} en el año.`;
}
