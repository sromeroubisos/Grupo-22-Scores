/*
 * Los planteles de verdad, vengan de donde vengan: el Super Rugby Américas (`sra2027.ts`) y Top 14, Premiership, URC y
 * las selecciones (`squads.generated.ts`). Se arman recién cuando alguien los pide.
 */
import type { Pos } from './model.ts';
import { SRA_LEVELS, SRA_SQUADS } from './sra2027.ts';
import { WORLD_LEVELS, WORLD_SQUADS } from './squads.generated.ts';

export interface Known { first: string; last: string; ovr: number; age: number; /** k: patea a los palos. t: hace tries. j: juvenil con techo alto. J: con techo muy alto. */ tag?: 'k' | 't' | 'j' | 'J'; /** País, en los clubes. */ from?: string }
export type RealSquad = Partial<Record<Pos, Known[]>>;
/** El año al que corresponden las listas. */
export const BASE_YEAR = 2027;
const ORDER: Pos[] = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'], done = new Map<string, RealSquad>();
export function squadOf(id: string): RealSquad | undefined {
    if (Object.hasOwn(SRA_SQUADS, id)) return SRA_SQUADS[id];
    const was = done.get(id);
    if (was || !Object.hasOwn(WORLD_SQUADS, id)) return was;
    const l: RealSquad = {};
    WORLD_SQUADS[id].split(';').forEach((row, i) => { l[ORDER[i]] = row ? row.split(',').map((q) => { const [first, last, v, age, tag, from] = q.split('/'); return { first, last, ovr: Number(v), age: Number(age), ...(tag ? { tag: tag as Known['tag'] } : {}), ...(from ? { from } : {}) }; }) : []; });
    done.set(id, l);
    return l;
}
/** El nivel que sale del plantel. Sin plantel conocido, no hay. */
export const levelFrom = (id: string): number | undefined => SRA_LEVELS[id] ?? WORLD_LEVELS[id];
let clubs: Map<string, string> | null = null;
/** En qué club juega, por nombre. */
export function clubOfKnown(first: string, last: string): string | undefined {
    if (!clubs) { clubs = new Map(); for (const id of [...Object.keys(SRA_SQUADS), ...Object.keys(WORLD_SQUADS)].sort()) if (id.startsWith('club-')) for (const l of Object.values(squadOf(id)!)) for (const p of l) clubs.set(`${p.first} ${p.last}`, id); }
    return clubs.get(`${first} ${last}`);
}
