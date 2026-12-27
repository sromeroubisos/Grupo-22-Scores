/* Cómo venís jugando en cada dificultad: es de este dispositivo y de quien juega, no de una partida. */
import type { Sport } from '@/features/primera/data/model';
import { nextLean, type Pace } from '@/features/primera/match/adapt';
import type { Difficulty } from '@/features/primera/match/core';

const key = (sport: Sport, d: Difficulty) => `g22-primera-ritmo-${sport}-${d}`;
/** De -1, venís perdiendo por mucho, a 1, venís ganando sin esfuerzo. */
export function leanOf(sport: Sport, d: Difficulty): number {
    try { const v = Number(localStorage.getItem(key(sport, d))); return Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : 0; } catch { return 0; }
}
export function keepLean(sport: Sport, d: Difficulty, kind: Pace, lead: number) {
    try { localStorage.setItem(key(sport, d), String(nextLean(kind, leanOf(sport, d), lead))); } catch { /* sin acceso: el próximo arranca parejo */ }
}

/* Los últimos partidos de cada dificultad: por cuánto ganaste o perdiste. Con eso se ve si te queda chica o grande. */
const lista = (sport: Sport, d: Difficulty) => `g22-primera-partidos-${sport}-${d}`, CUANTOS = 10;
function ultimos(sport: Sport, d: Difficulty): number[] {
    try { const l: unknown = JSON.parse(localStorage.getItem(lista(sport, d)) ?? '[]'); return Array.isArray(l) ? l.filter((q): q is number => Number.isFinite(q)).slice(-CUANTOS) : []; } catch { return []; }
}
export function keepResult(sport: Sport, d: Difficulty, lead: number) {
    try { localStorage.setItem(lista(sport, d), JSON.stringify([...ultimos(sport, d), lead].slice(-CUANTOS))); } catch { /* sin acceso: no queda anotado */ }
}
/** Cómo te fue en esa dificultad, en una frase. Vacío si todavía no jugaste. */
export function resumenDe(sport: Sport, d: Difficulty): string {
    const l = ultimos(sport, d); if (!l.length) return '';
    const n = l.filter((q) => q > 0).length, dif = Math.round(l.reduce((a, b) => a + b, 0) / l.length);
    return `En esta dificultad ganaste ${n} de los últimos ${l.length}. Diferencia promedio: ${dif > 0 ? '+' : ''}${dif}.`;
}
/** Le ganás siempre y por mucho: conviene probar la que sigue. */
export function quedaChica(sport: Sport, d: Difficulty): boolean { const l = ultimos(sport, d).slice(-3); return l.length === 3 && l.every((q) => q >= (sport === 'hockey' ? 3 : 15)); }
