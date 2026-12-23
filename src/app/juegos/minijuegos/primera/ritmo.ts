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
