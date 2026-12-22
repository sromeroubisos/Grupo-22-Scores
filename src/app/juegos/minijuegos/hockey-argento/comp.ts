/* Competencias: fixture, tabla, simulación y cuadros. Puro y sin entorno: se prueba en Node. */
import { clamp, type Rand } from './random.ts';

export interface Game {
    h: string;
    a: string;
    /** Resultado (null: sin jugar). `p` es la definición por penales, si hizo falta. */
    s: [number, number] | null;
    p?: [number, number];
}

export interface TableRow {
    id: string;
    pj: number;
    g: number;
    e: number;
    p: number;
    gf: number;
    gc: number;
    pts: number;
}

/** Todos contra todos (método del círculo). `legs` 2 = ida y vuelta. */
export function roundRobin(ids: string[], legs: 1 | 2, rand: Rand): Game[][] {
    const list: (string | null)[] = [...ids];
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    if (list.length % 2) list.push(null);
    const n = list.length;
    const rounds: Game[][] = [];
    for (let r = 0; r < n - 1; r++) {
        const games: Game[] = [];
        for (let i = 0; i < n / 2; i++) {
            const x = list[i];
            const y = list[n - 1 - i];
            if (!x || !y) continue;
            // El que queda fijo alterna de local; el resto alterna por mesa.
            const swap = i === 0 ? r % 2 === 1 : i % 2 === 1;
            games.push({ h: swap ? y : x, a: swap ? x : y, s: null });
        }
        rounds.push(games);
        list.splice(1, 0, list.pop() as string | null);
    }
    if (legs === 2) rounds.push(...rounds.map((g) => g.map((m) => ({ h: m.a, a: m.h, s: null }))));
    return rounds;
}

/** Tres puntos por ganar, uno por empatar. Desempata diferencia de gol, goles a favor y orden estable. */
export function standings(ids: string[], games: Game[]): TableRow[] {
    const rows = new Map<string, TableRow>(ids.map((id) => [id, { id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }]));
    for (const m of games) {
        if (!m.s) continue;
        const [x, y] = m.s;
        for (const [id, f, c] of [[m.h, x, y], [m.a, y, x]] as [string, number, number][]) {
            const r = rows.get(id);
            if (!r) continue;
            r.pj++;
            r.gf += f;
            r.gc += c;
            if (f > c) {
                r.g++;
                r.pts += 3;
            } else if (f === c) {
                r.e++;
                r.pts++;
            } else r.p++;
        }
    }
    return [...rows.values()].sort((a, b) => b.pts - a.pts || b.gf - b.gc - (a.gf - a.gc) || b.gf - a.gf || a.id.localeCompare(b.id));
}

function poisson(mean: number, rand: Rand): number {
    const limit = Math.exp(-mean);
    let k = 0;
    let p = rand();
    while (p > limit && k < 12) {
        k++;
        p *= rand();
    }
    return k;
}

/** Resultado simulado según el nivel de cada uno: unos cuatro goles por partido. */
export function simScore(rh: number, ra: number, rand: Rand, neutral = false): [number, number] {
    const d = (rh - ra) / 22 + (neutral ? 0 : 0.12);
    return [poisson(clamp(1.9 * Math.exp(d * 0.75), 0.25, 7), rand), poisson(clamp(1.9 * Math.exp(-d * 0.75), 0.25, 7), rand)];
}

/** Penales simulados: cinco por lado y después muerte súbita. */
export function simShootout(rand: Rand): [number, number] {
    const goal = () => (rand() < 0.62 ? 1 : 0);
    let a = 0;
    let b = 0;
    for (let i = 0; i < 5; i++) {
        a += goal();
        b += goal();
    }
    while (a === b) {
        a += goal();
        b += goal();
    }
    return [a, b];
}

export function winnerOf(g: Game): string | null {
    if (!g.s) return null;
    if (g.s[0] !== g.s[1]) return g.s[0] > g.s[1] ? g.h : g.a;
    if (g.p) return g.p[0] > g.p[1] ? g.h : g.a;
    return null;
}

/** Primera ronda de un cuadro con los equipos ya sembrados: 1 contra el último, 2 contra el anteúltimo. */
export function seedBracket(ids: string[]): Game[] {
    let order = [0, 1];
    while (order.length < ids.length) {
        const n = order.length * 2;
        order = order.flatMap((x) => [x, n - 1 - x]);
    }
    const out: Game[] = [];
    for (let i = 0; i < order.length; i += 2) out.push({ h: ids[order[i]], a: ids[order[i + 1]], s: null });
    return out;
}

export function nextRound(round: Game[]): Game[] {
    const w = round.map(winnerOf);
    const out: Game[] = [];
    for (let i = 0; i + 1 < w.length; i += 2) {
        const x = w[i];
        const y = w[i + 1];
        if (x && y) out.push({ h: x, a: y, s: null });
    }
    return out;
}

export const koName = (games: number) =>
    games === 1 ? 'Final' : games === 2 ? 'Semifinales' : games === 4 ? 'Cuartos de final' : games === 8 ? 'Octavos de final' : `Ronda de ${games * 2}`;
