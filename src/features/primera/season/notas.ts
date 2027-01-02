/*
 * El puntaje de cada jugador en un partido. Todos arrancan del mismo número y se mueven por dos cosas:
 *   - lo suyo: lo que hizo contra lo que le tocaba hacer. Lo que le toca sale de su puesto y de lo que hizo su propio club
 *     ese día: si hubo que tacklear mucho se espera más de todos, y si no tuvieron la pelota nadie queda mal por no avanzar;
 *   - lo del club: el resultado, por cuánto, y cómo le fue contra el rival en metros y en tackles.
 * Lo suyo tiene freno: un try solo da un buen partido, no uno perfecto. Puro.
 */
import type { Pos, Sport } from '../data/model.ts';
import type { Planilla, Side } from '../match/core.ts';

export interface Hizo { id: string; side: Side; pos: Pos; /** Qué parte del partido jugó. */ mins: number; q?: Planilla; /** Tries o goles. */ n: number; /** Puntos con el pie, en rugby. */ pie: number }
type Cosa = 'tackles' | 'errados' | 'metros' | 'quiebres' | 'pases' | 'robos' | 'perdidas' | 'penales' | 'asistencias' | 'n';
const COSAS: readonly Cosa[] = ['tackles', 'errados', 'metros', 'quiebres', 'pases', 'robos', 'perdidas', 'penales', 'asistencias', 'n'];
/** Lo que vale cada cosa. */
const VALE: Record<Sport, Record<Cosa, number>> = {
    rugby: { tackles: 1, errados: -0.6, metros: 0.04, quiebres: 0.6, pases: 0.12, robos: 2.2, perdidas: -1.3, penales: -1.3, asistencias: 1.8, n: 2.4 },
    hockey: { tackles: 1, errados: -0.4, metros: 0.04, quiebres: 0.8, pases: 0.15, robos: 1, perdidas: -0.6, penales: -0.8, asistencias: 1.8, n: 2.4 },
};
/** Lo que hace cada puesto en un partido entero de seis minutos, en el orden de `COSAS`. Medido en partidos jugados por el motor. Sirve para repartir: importa cuánto hace uno contra otro. */
const TOCA: Record<Pos, readonly number[]> = {
    PI: [2.34, 1.99, 49.04, 3.26, 1.79, 0.21, 0.48, 0.28, 0.22, 0.36],
    HO: [2.69, 2.58, 49.87, 2.77, 1.29, 0.18, 0.24, 0.26, 0.12, 0.46],
    SL: [2.29, 1.83, 37.43, 2.25, 1.36, 0.33, 0.25, 0.27, 0.15, 0.35],
    TL: [2.5, 2.06, 56.85, 3.13, 1.38, 0.27, 0.37, 0.29, 0.14, 0.54],
    MS: [2.84, 3.39, 9.56, 0.66, 22.6, 0, 0.1, 0.02, 1.16, 0.04],
    AP: [2.47, 3.15, 51.23, 2.34, 8.7, 0.01, 0.26, 0.24, 0.84, 0.41],
    WI: [0.46, 0.56, 12.84, 0.48, 0.78, 0.02, 0.08, 0.07, 0.01, 0.1],
    CE: [0.95, 0.83, 11.47, 0.55, 0.94, 0.02, 0.06, 0.09, 0.09, 0.14],
    FB: [2.97, 2.83, 13.15, 0.36, 2.31, 0, 0.06, 0.03, 0.09, 0.03],
    AR: [0.02, 0, 0, 0, 0.47, 0.47, 0.04, 0, 0, 0],
    DF: [0.63, 0, 13.88, 0.59, 5.79, 3.67, 1.72, 0.59, 0, 0],
    VO: [0.39, 0, 45.28, 0.87, 12.01, 3.09, 3.1, 0.45, 0.19, 0.02],
    DL: [0.3, 0, 29.11, 0.9, 11.45, 1.21, 3.01, 0.38, 0.4, 0.86],
};
/** Cuánto se separa del resto uno de cada puesto en un partido entero, ya mezclado con lo de todos. */
const VARIA: Record<Pos, number> = { SL: 4, TL: 3.9, MS: 3.5, AP: 3.5, WI: 3.4, CE: 3.4, FB: 3.4, PI: 4.1, HO: 3.9, AR: 1.8, DF: 2.8, VO: 2.7, DL: 3.1 };
/** Lo que le toca a cada puesto y cuánto varía. Lo simulado tiene la suya: ahí lo que hace cada uno se reparte con otros números. */
export interface Medida { toca: Record<Pos, readonly number[]>; varia: Record<Pos, number> }
const BASE = 6.5, SUBE = 2.7, BAJA = 1.8, PIE = 0.22;
/** Con menos que esto en la cancha no hay con qué juzgarlo. */
export const MINIMO = 0.25;
const largo = (seg: number) => Math.max(0.4, Math.min(3, (seg / 360) ** 0.8));
const de = (h: Hizo, k: Cosa) => (k === 'n' ? h.n : h.q?.[k] ?? 0);
const suma = (l: readonly Hizo[], k: Cosa) => l.reduce((v, h) => v + de(h, k), 0);

/** Lo que suma o resta el partido del club: el resultado, y los metros y los tackles contra los del rival. */
export function delClub(sport: Sport, l: readonly Hizo[], score: readonly [number, number], side: Side): number {
    const mios = l.filter((h) => h.side === side), otros = l.filter((h) => h.side !== side), dif = score[side] - score[1 - side];
    const parte = (a: number, b: number) => (a + b > 0 ? a / (a + b) - 0.5 : 0), acierta = (x: readonly Hizo[]) => { const t = suma(x, 'tackles'), e = suma(x, 'errados'); return t + e > 0 ? t / (t + e) : 0.5; };
    const juego = parte(suma(mios, 'metros'), suma(otros, 'metros')) + (sport === 'rugby' ? acierta(mios) - acierta(otros) : parte(suma(mios, 'robos'), suma(otros, 'robos')));
    return Math.sign(dif) * 0.2 + 0.4 * Math.tanh(dif / (sport === 'rugby' ? 16 : 2.5)) + 0.3 * Math.tanh(juego * 2);
}
/** Cuánto hizo de más o de menos para lo que le tocaba, en desvíos: cero es lo justo. */
export function deSobra(sport: Sport, h: Hizo, l: readonly Hizo[], seg = 360, { toca, varia }: Medida = { toca: TOCA, varia: VARIA }): number {
    const mios = l.filter((x) => x.side === h.side), w = VALE[sport]; let v = h.pie * PIE - ((h.q?.tiros ?? 0) - (h.q?.palos ?? 0)) * 0.6;
    COSAS.forEach((k, i) => {
        const total = suma(mios, k); if (!total) return;
        const pesa = mios.reduce((a, x) => a + toca[x.pos][i] * x.mins, 0);
        v += w[k] * (de(h, k) - (pesa > 0 ? (total * toca[h.pos][i] * h.mins) / pesa : total / mios.length));
    });
    return v / (varia[h.pos] * Math.sqrt(Math.min(1, h.mins) * largo(seg)));
}
/** De dónde parte uno de ese club con lo que va del partido: lo que tendría si hiciera justo lo que le toca. */
export const base = (sport: Sport, l: readonly Hizo[], score: readonly [number, number], side: Side) => BASE + delClub(sport, l, score, side);
/** El puntaje, con un decimal, o null si casi no jugó. */
export function notaEn(sport: Sport, h: Hizo, l: readonly Hizo[], score: readonly [number, number], seg = 360, medida?: Medida): number | null {
    if (!(h.mins >= MINIMO)) return null;
    const z = deSobra(sport, h, l, seg, medida), club = delClub(sport, l, score, h.side) * (0.5 + 0.5 * Math.min(1, h.mins));
    return Math.round(Math.max(3, Math.min(10, BASE + club + (z > 0 ? SUBE * Math.tanh(z / 3) : BAJA * Math.tanh(z / 2.2)))) * 10) / 10;
}
