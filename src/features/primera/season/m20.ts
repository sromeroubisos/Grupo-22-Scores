/* El Mundial M20: cuánto rinde cada juvenil y quiénes la forman. Los nombres son inventados, como en los clubes. Puro. */
import { hashSeed } from '../../career/engine/random.ts';
import { makeSquad, type Player } from '../data/model.ts';
import { codeOf } from './world.ts';

export const M20 = 'r-m20';
/** Las dieciséis de 2026, por cómo les fue en los últimos tres. */
const LEVEL: Record<string, number> = { RSA: 76, FRA: 75, NZL: 74, ENG: 74, ARG: 71, AUS: 71, IRL: 71, WAL: 69, ITA: 68, GEO: 66, SCO: 65, ESP: 62, FIJ: 61, JPN: 60, USA: 58, URU: 58 };
export const M20_TEAMS = Object.keys(LEVEL);
export const youthLevel = (id: string) => LEVEL[codeOf(id)] ?? 55;
/** El plantel de un año, de 18 a 20. Cada año es otro: a los 21 ya no se puede jugar. */
export function youthSquad(id: string, year: number, level: number, formation: string): Player[] {
    const seed = `m20:${id}:${year}`;
    return makeSquad('rugby', seed, level, 'm', formation, 0, codeOf(id)).map((p, i) => ({ ...p, age: 18 + (hashSeed(`${seed}:${i}`) % 3) }));
}
