/*
 * El Super Rugby Américas en el Modo carrera. Se juega de febrero a junio, cuando los clubes de la región ya están en
 * su torneo: el que tiene lugar en una franquicia no puede jugar en su club hasta que termine. Le pasa a tu club y a
 * los rivales. Quién es de cada club sale de `origen.ts`. Puro.
 */
import { leagueById } from '../data/leagues.ts';
import { findClub, type Player, type Pos } from '../data/model.ts';
import { prosOf } from '../data/origen.ts';
import { squadOf } from '../data/squads.ts';

/** Lo que lleva en `sel` el que está con su franquicia. */
export const SRA = 'SRA';
/** El calendario, en fines de semana: el Super Rugby Américas empieza cuatro antes que los torneos de los clubes, y un regional de punta a punta ocupa veintiséis. */
const AHEAD = 4, YEAR = 26;
/**
 * Cuántas fechas del regional se juegan sin ellos. `sra`: las que tiene el Super Rugby Américas, con sus playoffs: las
 * diecisiete de siempre ocupan la primera mitad del año. `total`: las que tiene el regional hoy; `normal`: las que tiene en
 * su formato de siempre. Si se le agregaron fechas, el regional se alarga y el otro no: vuelven en la misma de siempre.
 */
export function sraRounds(sra: number, total: number, normal: number): number {
    const weeks = Math.max(0, sra - AHEAD); return Math.min(total, weeks, Math.ceil(Math.min(total, normal) * Math.min(1, weeks / YEAR)));
}
/** Cuánto menos vale el que entra por uno de ellos, en la escala local. */
export const SUB_GAP = 7;
/** Los puestos entre los que alguien se puede mover: el que en el club es ala, en la franquicia puede ser segunda línea. */
const LINE: Partial<Record<Pos, number>> = { PI: 1, HO: 1, SL: 2, TL: 2, MS: 3, AP: 3, CE: 3, WI: 3, FB: 3 };
let all: Map<string, { club: string; line?: number }> | null = null;
function people() {
    if (all) return all;
    all = new Map();
    for (const club of leagueById('rugby', 'sra')?.clubs ?? []) for (const [pos, l] of Object.entries(squadOf(club) ?? {})) for (const p of l ?? []) all.set(`${p.first} ${p.last}`, { club, line: LINE[pos as Pos] });
    return all;
}
/** El club del catálogo con el que nació ese jugador: su id es el del club y su número. */
export const cunaDe = (id: string | undefined) => { const at = id?.replace(/-x?\d+$/, ''); return at && at !== id && findClub('rugby', at) ? at : undefined; };
/**
 * En qué franquicia juega, o null. Del plantel de un club se van solo los que ese club tiene en el Super Rugby Américas; al
 * que llegó de otro lado se lo busca por nombre y puesto.
 */
export function franchiseOf(p: Pick<Player, 'first' | 'last' | 'pos' | 'aka' | 'leg'> & { id?: string }): string | null {
    if (p.leg) return null;
    const name = p.aka ? p.aka.join(' ') : `${p.first} ${p.last}`, at = cunaDe(p.id);
    if (at) return prosOf(at).find((q) => q.key === name || q.was === name)?.from ?? null;
    const q = people().get(name); return q && q.line === LINE[p.pos] ? q.club : null;
}
