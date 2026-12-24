/*
 * El Modo carrera: la pirámide real. Cada división guarda su nombre, a cuál asciende y cuántos suben; los clubes van
 * en `divs`, igual que en Mi Club. Acá están las cuentas de ascensos y descensos y los torneos que se juegan
 * además de la liga. No sabe de la carrera: recibe lo que necesita. Puro.
 */
import type { Rng } from '../../career/engine/random.ts';
import { HOME_LEAGUE, systemOf } from '../data/leagues.ts';
import { cuts, PAST } from '../data/past.ts';
import { clamp, findClub, rawFor, type Gender, type Sport } from '../data/model.ts';

import { allowed, cupAfter, cupFor, cupRivals, type Path } from './clubcups.ts';
import { openCupos, placeFor, SIDE_NAME, type Cupos } from './cupos.ts';
import { FORMAT, isNoa, openNoa, type Noa } from './noa.ts';

export interface Tier { id: string; name: string; /** Posición de la de arriba, o -1. */ up: number; swap: number; /** Desde 1, de a medio: cuánta plata mueve. */ rank: number }
export interface Real {
    zone: string; tiers: Tier[];
    /** Una sola rueda en las ligas largas. */ short: boolean;
    /** De qué país es la gente del club. */ land: string;
    /** A qué división vuelve cada club, donde de una cuelgan varias. */ home: Record<string, string>;
    /** Orden de fuerza aproximado. */ est: boolean;
    /** Cuántos clasifican a los playoffs, si se eligió al armar el torneo. */ cut?: number;
    /** El año en dos etapas del NOA. */ noa?: Noa;
    /** Los lugares de cada país en la Libertadores y la Sudamericana, y los partidos propios de este año en esas copas. */ cupos?: Cupos; copas?: { won: number; lost: number };
    /** Qué copas se eligió jugar, y con qué elección arrancó este año. Sin elegir, las dos. */ path?: Path; on?: Path;
}
export function openReal(sport: Sport, league: string, land: string, short: boolean, format: { /** Equipos de antes que vuelven. */ past?: string[]; cut?: number } = {}): { real: Real; divs: string[][] } {
    if (sport === 'rugby' && isNoa({ tiers: systemOf(sport, league) as unknown as Tier[] })) return openNoa(land);
    const sys = systemOf(sport, league), divs = sys.map((l) => [...l.clubs, ...(l.id === league ? (format.past ?? []).filter((id) => PAST[l.id]?.[id]).sort() : [])].filter((id) => findClub(sport, id)));
    const mean = (d: string[]) => d.reduce((v, id) => v + rawFor(sport, findClub(sport, id)!), 0) / Math.max(1, d.length);
    const tiers = sys.map((l, i): Tier => ({ id: l.id, name: l.name, up: sys.findIndex((q) => q.id === l.up), swap: l.swap, rank: clamp(Math.round((mean(divs[i]) - 36) / 4) / 2, 1, 6) }));
    // Subir siempre paga más: cada división mueve al menos medio escalón más que las que ascienden a ella.
    for (let n = 0; n < tiers.length; n++) for (const t of tiers) if (t.up >= 0) tiers[t.up].rank = Math.max(tiers[t.up].rank, t.rank + 0.5);
    const home: Record<string, string> = {};
    sys.forEach((l, i) => { if (below(tiers, i).length > 1) for (const id of l.clubs) if (HOME_LEAGUE[id]) home[id] = HOME_LEAGUE[id]; });
    return { real: { zone: sys[0].zone, tiers, short, land, home, est: sys.some((l) => l.est), ...(format.cut ? { cut: format.cut } : {}) }, divs };
}
/** Las divisiones que ascienden a `i`. */
export const below = (tiers: Tier[], i: number): number[] => tiers.flatMap((t, k) => (t.up === i ? [k] : []));
/** Cuántos bajan de `i`. */
export function drops(tiers: Tier[], divs: string[][], i: number): number {
    const kids = below(tiers, i);
    if (!kids.length) return 0;
    const cap = Math.max(1, Math.floor(divs[i].length / 4));
    return Math.min(cap, kids.reduce((v, k) => v + tiers[k].swap, 0));
}
/** Cuántos suben de `i`. Donde varias ligas ascienden a la misma, sube el campeón. */
export function climbs(tiers: Tier[], divs: string[][], i: number): number {
    const up = tiers[i].up;
    if (up < 0) return 0;
    return below(tiers, up).length > 1 ? 1 : drops(tiers, divs, up);
}
/** Cuántos de la división más alta juegan por el título: los que se eligieron, o cuatro. Cero, si define la tabla. */
export const playoffs = (real: Real, divs: string[][], i: number): number => { const n = divs[i].length; if (real.noa) return n ? FORMAT[i].cut : 0; return real.tiers[i].up >= 0 ? 0 : real.cut ? Math.min(real.cut, ...cuts(n).slice(-1)) : n >= 6 ? 4 : 0; };
/** Cuántas veces se enfrentan todos: ida y vuelta, el doble en las ligas muy chicas, una sola si se eligió la corta. */
export const laps = (real: Real, n: number) => (n <= 5 ? 4 : n > 10 && real.short ? 1 : 2);

/** Las divisiones después de los cruces. `orders`: cada una por posición. `me` asciende siempre que sale campeón. */
export function reshuffle(real: Real, divs: string[][], orders: string[][], me: string, level: (id: string) => number): string[][] {
    const out = divs.map((d) => d.slice()), { tiers } = real;
    const move = (id: string, a: number, b: number) => { out[a] = out[a].filter((q) => q !== id); out[b].push(id); };
    tiers.forEach((_, i) => {
        const kids = below(tiers, i), n = drops(tiers, divs, i);
        if (!n) return;
        const down = orders[i].slice(-n);
        if (kids.length === 1) { for (const id of orders[kids[0]].slice(0, n)) move(id, kids[0], i); for (const id of down) move(id, i, kids[0]); return; }
        // Los campeones de cada liga pelean los lugares; el que ya se quedó con pocos clubes no manda a nadie.
        const champs = kids.filter((q) => divs[q].length > 4 || orders[q][0] === me).map((q) => ({ q, id: orders[q][0] })).sort((a, b) => Number(b.id === me) - Number(a.id === me) || level(b.id) - level(a.id) || a.id.localeCompare(b.id)).slice(0, n);
        for (const { q, id } of champs) { real.home[id] = tiers[q].id; move(id, q, i); }
        for (const id of down.slice(-champs.length)) {
            const at = tiers.findIndex((t) => t.id === real.home[id]), to = kids.includes(at) ? at : kids.slice().sort((a, b) => out[a].length - out[b].length || a - b)[0];
            real.home[id] = tiers[to].id; move(id, i, to);
        }
    });
    return out;
}

/* ---------- después de la liga ---------- */
export interface Extra { name: string; rivals: string[]; /** La copa que se juega después de esta, pase lo que pase. */ then?: string }
/** La copa con sus rivales, uno por ronda y cada uno más fuerte. Null si no hay con quién jugarla. */
export function drawCup(sport: Sport, gender: Gender, league: string, name: string | null, me: string, rng: Rng, cupos: Cupos = openCupos()): Extra | null {
    if (!name) return null;
    const { ids, n } = cupRivals(sport, gender, league, name, cupos), pool = ids.filter((id) => id !== me && findClub(sport, id)).sort(), out: string[] = [];
    while (out.length < n && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    return out.length === n ? { name, rivals: out.sort((a, b) => rawFor(sport, findClub(sport, a)!) - rawFor(sport, findClub(sport, b)!) || a.localeCompare(b)) } : null;
}
/**
 * Lo que se ganó con la temporada anterior: en qué liga, en qué puesto, si fue el campeón y qué copa ganó. Puede dar dos
 * cosas: la copa del país (el Torneo del Interior, el Nacional) y un lugar en la Libertadores o la Sudamericana.
 */
export function extraFor(sport: Sport, gender: Gender, league: string, pos: number, won: boolean, me: string, rng: Rng, prize?: string, cupos: Cupos = openCupos(), path?: Path): Extra | null {
    const main = allowed(cupFor(sport, league, pos, won, prize), path), place = allowed(sport === 'rugby' && gender === 'm' ? placeFor(cupos, league, pos, won, prize === SIDE_NAME.lib || prize === SIDE_NAME.sud) : null, path);
    const x = drawCup(sport, gender, league, main ?? place, me, rng, cupos);
    return x && main && place ? { ...x, then: place } : x;
}
/** La copa a la que se clasifica ganando otra. */
export const extraAfter = (sport: Sport, gender: Gender, league: string, name: string, me: string, rng: Rng, cupos?: Cupos, path?: Path) => drawCup(sport, gender, league, allowed(cupAfter(sport, gender, name), path), me, rng, cupos);
