/*
 * El cuadro de los playoffs de una liga, de la primera ronda a la final: lo que ya se jugó, lo que viene y, antes de
 * que empiece, quién jugaría contra quién con la tabla de hoy. Sirve igual para la liga propia y para las otras. Puro.
 */
import { roundName, seeded, winnerOf, type Result } from './league.ts';

export interface Cross { h: string | null; a: string | null; /** De dónde sale el que todavía no se conoce. */ from: [string, string]; r: Result | null }
export interface Stage { name: string; /** Cuántas fechas después de la última de la liga se juega. */ day: number; games: Cross[] }
const NAME: Record<number, string> = { 1: 'Final', 2: 'Semifinales', 4: 'Cuartos de final' };
/** El cuadro antes de que haya tabla: en lugar de clubes, los puestos. */
export const emptyBracket = (cut: number, place = (n: number) => `${n}.º de la tabla`): Stage[] => bracketOf(Array.from({ length: cut }, (_, i) => `${i + 1}`)).map((q) => ({ ...q, games: q.games.map((g) => ({ h: null, a: null, from: [g.h ? place(Number(g.h)) : g.from[0], g.a ? place(Number(g.a)) : g.from[1]], r: null })) }));
/** `seeds`: los clasificados, del primero al último. `ko`: las rondas jugadas; la última puede ir por la mitad. Con seis, los dos primeros esperan en la semifinal. */
export function bracketOf(seeds: string[], ko: Result[][] = []): Stage[] {
    const six = seeds.length === 6, out: Stage[] = [];
    if (seeds.length < 2) return out;
    let pairs: [string | null, string | null][] = [];
    if (six) pairs = [[seeds[3], seeds[4]], [seeds[2], seeds[5]]];
    else { const l = seeded(seeds); pairs = l.map(([h, a]) => [h, a]); }
    let from: [string, string][] = pairs.map(() => ['', '']);
    for (let i = 0; pairs.length; i++) {
        const day = ko[i], first = six && !i, short = first ? 'cuartos' : pairs.length === 2 ? 'semifinal' : pairs.length === 8 ? 'octavos' : 'cuartos';
        const games: Cross[] = day && day.length >= pairs.length ? day.map((r) => ({ h: r.h, a: r.a, from: ['', ''], r })) : pairs.map(([h, a], k) => ({ h, a, from: from[k], r: day?.find((r) => r.h === h && r.a === a) ?? null }));
        out.push({ name: first ? NAME[4] : NAME[pairs.length] ?? roundName(pairs.length * 2), day: i + 1, games });
        const won = games.map((g) => (g.r ? winnerOf(g.r) : null)), hint = games.map((_, k) => `Ganador de ${short} ${k + 1}`);
        if (first) { pairs = [[seeds[0], won[0]], [seeds[1], won[1]]]; from = [['', hint[0]], ['', hint[1]]]; continue; }
        if (games.length === 1) break;
        pairs = []; from = [];
        for (let k = 0; k < won.length; k += 2) { pairs.push([won[k], won[k + 1]]); from.push([hint[k], hint[k + 1]]); }
    }
    return out;
}
