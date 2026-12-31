/*
 * El desafío de la semana: el mismo para todos, calculado de la fecha que manda la pantalla. La lógica no lee el
 * reloj. Cuentan los partidos de Mi Club jugados a mano y el premio son créditos del juego.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import type { Sport } from '../data/model.ts';

export interface Weekly { id: number; kind: 'ganar' | 'anotar' | 'cerrar' | 'juveniles' | 'dificil' | 'paliza'; n: number; title: string; text: string; /** En partidos de recaudación. */ pay: number; points: number }
/** Cómo va: `n` de la semana `id`. */
export interface Streak { id: number; n: number; done: boolean; /** Los premios cobrados en la temporada. */ paid?: number; /** En Mi Club, cómo van los otros dos objetivos. */ n2?: number; n3?: number }
/** Cuántos desafíos por temporada dejan créditos y un sobre. Los demás, solo puntos. */
export const WEEK_PRIZES = 3;

/** Semanas desde el lunes 5 de enero de 1970, o null si la fecha no se entiende. Espera "AAAA-MM-DD". */
export function weekOf(date: string): number | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    // Días del calendario gregoriano, contados a mano: el año arranca en marzo.
    const a = mo > 2 ? y : y - 1, era = Math.floor(a / 400), yoe = a - era * 400, doy = Math.floor((153 * (mo + (mo > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const days = era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
    return Math.floor((days - 4) / 7);
}
/** Los tres de la semana en Mi Club: el desafío y dos más. Cada uno deja una mejora. Ninguno se repite de una semana a la otra. */
export const objetivosOf = (sport: Sport, week: number): Weekly[] => [0, 2, 4].map((salto) => weeklyOf(sport, week, salto));
/** Cuánto lleva cada uno de los tres. */
export const llevan = (w: Streak): [number, number, number] => [w.n, w.n2 ?? 0, w.n3 ?? 0];
export function weeklyOf(sport: Sport, week: number, salto = 0): Weekly {
    const rng = createRng(hashSeed(`semana:${sport}:${week}`)), rugby = sport === 'rugby', what = rugby ? 'tries' : 'goles';
    const all: Omit<Weekly, 'id'>[] = [
        { kind: 'ganar', n: 3, title: 'Tres para festejar', text: 'Ganá tres partidos.', pay: 3, points: 10 },
        { kind: 'anotar', n: rugby ? 12 : 9, title: 'Al ataque', text: `Hacé ${rugby ? 12 : 9} ${what} entre todos los partidos.`, pay: 3, points: 10 },
        { kind: 'cerrar', n: 2, title: 'Puerta cerrada', text: rugby ? 'Ganá dos partidos recibiendo 10 puntos o menos.' : 'Ganá dos partidos recibiendo un gol o ninguno.', pay: 3.5, points: 12 },
        { kind: 'juveniles', n: 2, title: 'La camada nueva', text: 'Ganá dos partidos con tres menores de 22 de titulares.', pay: 3.5, points: 14 },
        { kind: 'dificil', n: 2, title: 'Cuesta arriba', text: 'Ganá dos partidos en Difícil o más arriba.', pay: 4, points: 14 },
        { kind: 'paliza', n: 2, title: 'Sin sufrir', text: rugby ? 'Ganá dos partidos por 15 puntos o más.' : 'Ganá dos partidos por tres goles o más.', pay: 3.5, points: 12 },
    ];
    // De a cinco sobre seis: pasan todas antes de repetir y nunca sale la misma dos semanas seguidas.
    const q = all[(hashSeed(`vuelta:${sport}`) + week * 5 + salto) % all.length];
    return { id: week, ...q, points: q.points + rng.int(0, 2) };
}
/** Lo que se sabe de un partido propio terminado. */
export interface Facts { won: boolean; my: number; his: number; scored: number; young: number; hard: boolean }
export function stepOf(w: Weekly, sport: Sport, f: Facts): number {
    const rugby = sport === 'rugby', ok = {
        ganar: f.won, anotar: true, cerrar: f.won && f.his <= (rugby ? 10 : 1), juveniles: f.won && f.young >= 3, dificil: f.won && f.hard, paliza: f.won && f.my - f.his >= (rugby ? 15 : 3),
    }[w.kind];
    return !ok ? 0 : w.kind === 'anotar' ? f.scored : 1;
}
