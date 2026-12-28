/* Los torneos juveniles: cuánto rinde cada selección y quiénes la forman. Los M20 de rugby parten de los planteles de 2026; los M18 son inventados siempre, porque son menores. Puro. */
import { hashSeed } from '../../career/engine/random.ts';
import { makeSquad, named, type Gender, type Player, type Sport } from '../data/model.ts';
import { M20_SQUADS } from '../data/squads.m20.generated.ts';
import { BASE_YEAR, readRows, RUGBY_ROWS, type RealSquad } from '../data/squads.ts';
import { codeOf } from './world.ts';

export const M20 = 'r-m20';
/** Las dieciséis de 2026, por cómo les fue en los últimos tres. */
const LEVEL: Record<string, number> = { RSA: 76, FRA: 75, NZL: 74, ENG: 74, ARG: 71, AUS: 71, IRL: 71, WAL: 69, ITA: 68, GEO: 66, SCO: 65, ESP: 62, FIJ: 61, JPN: 60, USA: 58, URU: 58 };
/** Las que juegan los otros torneos, estimadas por cómo les fue en 2025 y 2026. */
const LOWER: Record<string, number> = { CHI: 57, POR: 56, BEL: 55, NED: 53, ROU: 53, CAN: 53, KEN: 48, HKG: 50, NAM: 49, BRA: 48, ZIM: 49, KOR: 48, CZE: 48, GER: 48, PAR: 47, SUI: 46, POL: 46, TUN: 44, SRI: 43, TPE: 40 };
export const M20_TEAMS = Object.keys(LEVEL);
/** Si es un torneo de juveniles, por su nombre interno. Los M18 van aparte: son más chicos. */
export const isYouth = (comp: string) => /-m(18|20)|-junior$/.test(comp);
const isM18 = (comp: string) => comp.includes('-m18');
export const youthLevel = (id: string) => LEVEL[codeOf(id)] ?? LOWER[codeOf(id)] ?? 55;
/** Lo que vale una selección en un torneo juvenil. `senior`: lo que vale la mayor. */
export const levelInYouth = (comp: string, sport: Sport, id: string, senior: number) => (sport === 'hockey' ? senior - 14 : youthLevel(id) - (isM18(comp) ? 6 : 0));
/** Los que jugaron en 2026 y ese año todavía tienen edad: al que se pasa de los 20 lo reemplaza un inventado. */
function conocidos(id: string, year: number): RealSquad | undefined {
    const rows = Object.hasOwn(M20_SQUADS, codeOf(id)) ? M20_SQUADS[codeOf(id)] : '', on = year - BASE_YEAR; if (!rows || on < 0 || on > 2) return undefined;
    return Object.fromEntries(Object.entries(readRows(rows, RUGBY_ROWS)).map(([pos, l]) => [pos, l!.map((q) => ({ ...q, age: q.age + on, ovr: q.ovr + on * 2 })).filter((q) => q.age <= 20)]));
}
/** El plantel de un año, de 18 a 20, o de 17 y 18 en los M18. Cada año es otro. */
export function youthSquad(comp: string, sport: Sport, gender: Gender, id: string, year: number, level: number, formation: string): Player[] {
    const small = isM18(comp), seed = `${small ? 'm18' : 'm20'}:${id}:${year}`;
    const l = makeSquad(sport, seed, level, gender, formation, 0, codeOf(id)).map((p, i) => ({ ...p, age: small ? 17 + (hashSeed(`${seed}:${i}`) % 2) : 18 + (hashSeed(`${seed}:${i}`) % 3) }));
    const son = small || sport !== 'rugby' || gender !== 'm' ? undefined : conocidos(id, year);
    return son ? named(l, son, codeOf(id), level - youthLevel(id)) : l;
}
