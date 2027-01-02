/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * Los planteles de verdad, vengan de donde vengan: el Super Rugby Américas (`sra2027.ts`) y Top 14, Premiership, URC y
 * las selecciones (`squads.generated.ts`), y los clubes con formaciones en nuestra base (`squads.clubs.generated.ts`). Se arman recién cuando alguien los pide.
 */
import type { Pos } from './model.ts';
import { SRA_LEVELS, SRA_SQUADS } from './sra2027.ts';
import { CLUB_SQUADS } from './squads.clubs.generated.ts';
import { FEM_SQUADS } from './squads.femeninos.generated.ts';
import { PAST_SQUADS } from './squads.past.generated.ts';
import { WORLD_LEVELS, WORLD_SQUADS } from './squads.generated.ts';

export interface Known { /** Solo la inicial, con un número si hay otra persona con la misma y el mismo apellido: ver `scripts/primera/iniciales.mjs`. */ first: string; last: string; ovr: number; age: number; /** k: patea a los palos. t: hace tries. j: juvenil con techo alto. J: con techo muy alto. */ tag?: 'k' | 't' | 'j' | 'J'; /** País, en los clubes. */ from?: string }
export type RealSquad = Partial<Record<Pos, Known[]>>;
/** El año al que corresponden las listas. */
export const BASE_YEAR = 2027;
/** Valoraciones puestas a mano, por club, en la escala del archivo generado: regenerarlo no las pisa. */
const FIXED: Record<string, Record<string, number>> = {
    // 86 se ve como 63.
    'ar-club-la-tablada': { 'E/Gimez Fernandez': 86 },
};
/** El orden de los puestos en una lista de rugby. */
export const RUGBY_ROWS: Pos[] = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'];
const done = new Map<string, RealSquad>();
/** Un plantel escrito en una línea: los puestos separados por punto y coma, y en cada uno los jugadores en su orden. */
export function readRows(rows: string, order: Pos[], fixed?: Record<string, number>): RealSquad {
    const l: RealSquad = {};
    rows.split(';').forEach((row, i) => { l[order[i]] = row ? row.split(',').map((q) => { const [first, last, v, age, tag, from] = q.split('/'); return { first, last, ovr: fixed?.[`${first}/${last}`] ?? Number(v), age: Number(age), ...(tag ? { tag: tag as Known['tag'] } : {}), ...(from ? { from } : {}) }; }) : []; });
    return l;
}
/** La lista publicada por la liga o el club manda sobre la de las formaciones. */
const deClub = (id: string): string | undefined => (Object.hasOwn(FEM_SQUADS, id) ? FEM_SQUADS[id] : Object.hasOwn(CLUB_SQUADS, id) ? CLUB_SQUADS[id] : undefined);
export function squadOf(id: string): RealSquad | undefined {
    if (Object.hasOwn(SRA_SQUADS, id)) return SRA_SQUADS[id];
    const was = done.get(id);
    const rows = was ? '' : Object.hasOwn(WORLD_SQUADS, id) ? WORLD_SQUADS[id] : Object.hasOwn(PAST_SQUADS, id) ? PAST_SQUADS[id] : (deClub(id) ?? '').replace(/^\d+:/, '');
    if (!rows) return was;
    const l = readRows(rows, RUGBY_ROWS, FIXED[id]);
    done.set(id, l);
    return l;
}
/** El nivel que sale del plantel. Sin plantel conocido, no hay. */
export const levelFrom = (id: string): number | undefined => SRA_LEVELS[id] ?? WORLD_LEVELS[id] ?? (deClub(id) ? parseInt(deClub(id)!, 10) : undefined);
/** Todos los que están en algún plantel. */
export const allSquads = (): Known[] => [...new Set([...Object.keys(SRA_SQUADS), ...Object.keys(WORLD_SQUADS), ...Object.keys(CLUB_SQUADS)])].flatMap((id) => Object.values(squadOf(id) ?? {}).flat());
let clubs: Map<string, string> | null = null;
/** En qué club juega, por nombre. */
export function clubOfKnown(first: string, last: string): string | undefined {
    if (!clubs) {
        clubs = new Map(); for (const id of [...Object.keys(SRA_SQUADS), ...Object.keys(WORLD_SQUADS)].sort()) if (id.startsWith('club-')) for (const l of Object.values(squadOf(id)!)) for (const p of l) clubs.set(`${p.first} ${p.last}`, id);
        // El que además jugó la Currie Cup sigue figurando en su franquicia.
        for (const id of Object.keys(CLUB_SQUADS)) if (id.startsWith('club-')) for (const l of Object.values(squadOf(id)!)) for (const p of l) if (!clubs.has(`${p.first} ${p.last}`)) clubs.set(`${p.first} ${p.last}`, id);
    }
    return clubs.get(`${first} ${last}`);
}
