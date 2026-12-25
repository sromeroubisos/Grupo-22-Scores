/*
 * El Ranfurly Shield, el trofeo que en Nueva Zelanda pasa de mano en mano: lo defiende el que lo tiene cada vez que juega
 * de local por la liga, y el que le gana en esa cancha se lo lleva. Si empatan, lo retiene. De visitante nunca se pone en
 * juego, y en los playoffs tampoco. No sabe de la carrera: sale de los resultados. Puro.
 */
import { winnerOf, type Result } from './league.ts';

export const SHIELD = 'Ranfurly Shield', SHIELD_LEAGUE = 'nz-npc';
/** Quién lo tenía al terminar 2026. */
export const SHIELD_FIRST = 'nz-counties-manukau';
export interface Shield { /** Quién lo tiene. */ now: string; /** Los desafíos del año, en orden: `took`, si cambió de manos. */ games: { r: Result; took: boolean }[] }
/** Cómo pasó de mano en mano desde que empezó el año. */
export function shieldRun(from: string, results: Result[]): Shield {
    const out: Shield = { now: from, games: [] };
    for (const r of results) if (r.h === out.now) { const took = r.hs !== r.as && winnerOf(r) === r.a; out.games.push({ r, took }); if (took) out.now = r.a; }
    return out;
}
