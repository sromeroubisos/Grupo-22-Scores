/*
 * El Modo carrera: la pirámide real. Cada división guarda su nombre, a cuál asciende y cuántos suben; los clubes van
 * en `divs`, igual que en Mi Club. Acá están las cuentas de ascensos y descensos y los torneos que se juegan
 * además de la liga. No sabe de la carrera: recibe lo que necesita. Puro.
 */
import type { Rng } from '../../career/engine/random.ts';
import { HOME_LEAGUE, leagueById, LEAGUES, LEAST, OWN_DIVISION, systemOf, type OwnDivision } from '../data/leagues.ts';
import { eraOf, oldOf, type Conf } from '../data/eras.ts';
import { cuts } from '../data/past.ts';
import { countryOf } from '../data/names.ts';
import { isAmateur } from '../data/scale.ts';
import { clamp, findClub, levelAs, rawFor, type Gender, type Player, type Sport } from '../data/model.ts';

import { allowed, cupAfter, cupFor, cupRivals, type Path } from './clubcups.ts';
import { openCupos, placeFor, SIDE_NAME, type Cupos } from './cupos.ts';
import { euroPlace, euroRivals, type Euro } from './eurocopas.ts';
import { fixture } from './league.ts';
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
    /** Qué copas se eligió jugar, y con qué elección arrancó este año (ver `Path`). */ path?: Path; on?: Path;
    /** Los lugares de cada liga en las copas abiertas de Europa, si se eligieron. Usan `copas` igual que las de América. */ euro?: Euro;
    /** El formato cambiado a mano, por división. */ fmt?: Record<string, Fmt>; /** Lo que cambia el año que viene. */ edit?: Edit;
    /** Las copas que comparten varias ligas: cuáles de la pirámide la juegan y qué clubes vienen de afuera. */ cups?: Common[];
    /** Las divisiones armadas a mano que entran o salen el año que viene. */ plan?: { add: OwnDivision[]; out: string[] };
    /** El plantel con el que un equipo propio juega este torneo, si se lo eligió por región. */ squads?: Record<string, Roster>;
}
/** El formato de una liga cuando se lo cambia: veces que se enfrentan y cuántos juegan por el título (cero, gana la tabla). */
export interface Fmt { laps?: 1 | 2; cut?: number; /** Las conferencias. Null, si se las sacó. */ conf?: Conf | null }
export interface Common { name: string; in: string[]; far: string[] }
/** Las copas en común que tocan a esa pirámide, según el catálogo de hoy. */
export function commonCups(sport: Sport, tiers: Tier[]): Common[] {
    return LEAGUES[sport].filter((l) => l.cup).flatMap((l) => {
        const all = [l.id, ...l.cup!.with].filter((id, i, q) => q.indexOf(id) === i && leagueById(sport, id)?.gender === l.gender), here = all.filter((id) => tiers.some((t) => t.id === id));
        return here.length && (all.length > 1 || !l.own) ? [{ name: l.cup!.name, in: here, far: all.filter((id) => !here.includes(id)).flatMap((id) => leagueById(sport, id)!.clubs) }] : [];
    });
}
export interface Roster { l: Player[]; /** Su valoración, ya calculada. */ lv: number }
/** Un cambio de torneo para el año que viene: el formato de una división, los que suben y bajan, y los clubes que entran y salen de la del club propio. */
export interface Edit { league: string; /** Cómo se llama desde ahora: el nombre de la época que se copió. */ title?: string; fmt: Fmt; up?: number; down?: number; add: string[]; out: string[]; squads?: Record<string, Roster> }
/** Si una liga se juega en la escala local (`data/scale.ts`): las de los clubes amateurs de América. En una armada a mano, si tiene alguno. */
export const inLocal = (sport: Sport, leagues: string[], clubs: string[]) => sport === 'rugby' && (leagues.some((id) => isAmateur(sport, id)) || (leagues.every((id) => id.startsWith(OWN_DIVISION)) && clubs.some((id) => isAmateur(sport, id))));
export function openReal(sport: Sport, league: string, land: string, short: boolean, format: { /** Equipos de antes que vuelven. */ past?: string[]; cut?: number; path?: Path; /** Como se jugaba en otra época (`data/eras.ts`), y el club que se eligió: entra aunque ese año no estuviera. */ era?: string; from?: string } = {}): { real: Real; divs: string[][] } {
    if (sport === 'rugby' && isNoa({ tiers: systemOf(sport, league) as unknown as Tier[] })) { const q = openNoa(land); return format.path ? { ...q, real: { ...q.real, path: format.path } } : q; }
    const era = sport === 'rugby' ? eraOf(league, format.era) : undefined, old = oldOf(league), all = systemOf(sport, league), today = all.find((l) => l.id === league)!.clubs;
    const play = era ? [...era.teams, ...(format.from && !era.teams.includes(format.from) ? [format.from] : [])] : [...today, ...(format.past ?? []).filter((id) => old[id] && !today.includes(id)).sort()], moved = play.some((id) => !today.includes(id)) || play.length < today.length, under = all.find((l) => l.up === league)?.id;
    // Nadie juega en dos divisiones: el que sube a este formato deja la suya, y el que ese año no estaba arranca en la de abajo.
    const here = (l: { id: string; clubs: string[] }) => (l.id === league ? play : !moved ? l.clubs : [...l.clubs.filter((id) => !play.includes(id)), ...(l.id === under ? today.filter((id) => !play.includes(id)) : [])]);
    const sys = all.filter((l) => l.id === league || !moved || here(l).length >= LEAST);
    const divs = sys.map((l) => here(l).filter((id) => findClub(sport, id)));
    const local = inLocal(sport, sys.map((l) => l.id), divs.flat()), mean = (d: string[]) => d.reduce((v, id) => v + levelAs(sport, findClub(sport, id)!, local), 0) / Math.max(1, d.length);
    const tiers = sys.map((l, i): Tier => ({ id: l.id, name: (l.id === league && era?.title) || l.name, up: sys.findIndex((q) => q.id === l.up), swap: l.swap, rank: clamp(Math.round((mean(divs[i]) - 36) / 4) / 2, 1, 6) }));
    // Subir siempre paga más: cada división mueve al menos medio escalón más que las que ascienden a ella.
    for (let n = 0; n < tiers.length; n++) for (const t of tiers) if (t.up >= 0) tiers[t.up].rank = Math.max(tiers[t.up].rank, t.rank + 0.5);
    const home: Record<string, string> = {};
    sys.forEach((l, i) => { if (below(tiers, i).length > 1) for (const id of l.clubs) if (HOME_LEAGUE[id]) home[id] = HOME_LEAGUE[id]; });
    const cups = commonCups(sport, tiers);
    return { real: { zone: sys[0].zone, tiers, short, land, home, ...(cups.length ? { cups } : {}), est: sys.some((l) => l.est), ...(format.cut && !era ? { cut: format.cut } : {}), ...(era ? { fmt: { [league]: { laps: era.laps, cut: era.cut, ...(era.conf ? { conf: structuredClone(era.conf) } : {}) } } } : {}), ...(format.path ? { path: format.path } : {}) }, divs };
}
/** Las divisiones que ascienden a `i`. */
export const below = (tiers: Tier[], i: number): number[] => tiers.flatMap((t, k) => (t.up === i ? [k] : []));
/** Con cuántos clubes una división no manda a nadie arriba, donde varias ascienden a la misma. */
const FEW = 4;
/** Cuántos bajan de `i`. Si cuelgan varias, de cada una sube solo el campeón: no baja nadie más que los que suben. */
export function drops(tiers: Tier[], divs: string[][], i: number): number {
    const kids = below(tiers, i);
    if (!kids.length) return 0;
    const cap = Math.max(1, Math.floor(divs[i].length / 4)), want = kids.reduce((v, k) => v + tiers[k].swap, 0);
    return Math.min(cap, want, kids.length > 1 ? kids.filter((k) => divs[k].length > FEW).length : want);
}
/** Cuántos suben de `i`. Donde varias ligas ascienden a la misma, sube el campeón. */
export function climbs(tiers: Tier[], divs: string[][], i: number): number {
    const up = tiers[i].up;
    if (up < 0) return 0;
    return below(tiers, up).length > 1 ? 1 : drops(tiers, divs, up);
}
/** Cuántos de la división más alta juegan por el título: los que se eligieron, o cuatro. Cero, si define la tabla. */
export const playoffs = (real: Real, divs: string[][], i: number): number => { const n = divs[i].length, own = real.fmt?.[real.tiers[i].id]?.cut; if (real.noa) return n ? FORMAT[i].cut : 0; if (own !== undefined && real.tiers[i].up < 0) return own && Math.min(own, ...cuts(n).slice(-1)); return real.tiers[i].up >= 0 ? 0 : real.cut ? Math.min(real.cut, ...cuts(n).slice(-1)) : n >= 6 ? 4 : 0; };
/** Las conferencias de esa división con los clubes que la juegan hoy. El que no está en ninguna va a la más chica. Null, si es una sola tabla. */
export function confOf(real: Real, ids: string[], i: number): Conf | null {
    const q = real.tiers[i]?.up < 0 ? real.fmt?.[real.tiers[i].id]?.conf : null; if (!q) return null;
    const o = fitConf(q, ids); return o.of.length > 1 ? o : null;
}
/** Las mismas conferencias, con esos clubes. */
export function fitConf(q: Conf, ids: string[]): Conf {
    const of = q.of.map((z) => ids.filter((id) => z.includes(id)));
    for (const id of ids) if (!of.some((z) => z.includes(id))) of.reduce((a, b) => (b.length < a.length ? b : a)).push(id);
    // Ninguna se queda con menos de dos: se achica la más grande y, si no alcanzan los clubes, hay una conferencia menos.
    const names = q.names.slice(), least = () => of.reduce((m, z, i) => (z.length < of[m].length ? i : m), 0);
    while (of.length > 1 && ids.length < of.length * 2) { const i = least(), [gone] = of.splice(i, 1); names.splice(i, 1); for (const id of gone) of[least()].push(id); }
    while (of.length > 1 && of[least()].length < 2) of[least()].push(of.reduce((a, b) => (b.length > a.length ? b : a)).pop()!);
    return { ...q, names, of };
}
/** Conferencias nuevas: parejas en cantidad y con los del mismo país juntos. */
export function drawConf(sport: Sport, ids: string[], n: number, cross: number): Conf {
    const land = (id: string) => { const q = findClub(sport, id); return q ? countryOf(q.id, q.group) : ''; }, l = ids.slice().sort((a, b) => land(a).localeCompare(land(b)) || a.localeCompare(b)), of: string[][] = [];
    for (let i = 0, from = 0; i < n; i++) { const size = Math.floor(l.length / n) + Number(i < l.length % n); of.push(l.slice(from, from + size)); from += size; }
    return { names: of.map((_, i) => `Conferencia ${'ABCD'[i]}`), of, cross };
}
/** Cuántas veces se enfrentan todos: ida y vuelta, el doble en las ligas muy chicas, una sola si se eligió la corta. */
export const laps = (real: Real, n: number, id?: string) => (id && real.fmt?.[id]?.laps) || (n <= 5 ? 4 : n > 10 && real.short ? 1 : 2);

/** Las divisiones después de los cruces. `orders`: cada una por posición. `me` asciende siempre que sale campeón. */
export function reshuffle(real: Real, divs: string[][], orders: string[][], me: string, level: (id: string) => number): string[][] {
    const out = divs.map((d) => d.slice()), { tiers } = real;
    const move = (id: string, a: number, b: number) => { out[a] = out[a].filter((q) => q !== id); out[b].push(id); };
    tiers.forEach((_, i) => {
        // El campeón propio sube siempre, también desde una división donde nadie más tendría lugar.
        const kids = below(tiers, i), n = drops(tiers, divs, i) || Number(kids.length > 1 && kids.some((q) => orders[q][0] === me));
        if (!n) return;
        const down = orders[i].slice(-n);
        if (kids.length === 1) { for (const id of orders[kids[0]].slice(0, n)) move(id, kids[0], i); for (const id of down) move(id, i, kids[0]); return; }
        // Los campeones de cada liga pelean los lugares; el que ya se quedó con pocos clubes no manda a nadie.
        const champs = kids.filter((q) => divs[q].length > FEW || orders[q][0] === me).map((q) => ({ q, id: orders[q][0] })).sort((a, b) => Number(b.id === me) - Number(a.id === me) || level(b.id) - level(a.id) || a.id.localeCompare(b.id)).slice(0, n);
        for (const { q, id } of champs) { real.home[id] = tiers[q].id; move(id, q, i); }
        for (const id of down.slice(-champs.length)) {
            const at = tiers.findIndex((t) => t.id === real.home[id]), to = kids.includes(at) ? at : kids.slice().sort((a, b) => out[a].length - out[b].length || a - b)[0];
            real.home[id] = tiers[to].id; move(id, i, to);
        }
    });
    return out;
}

/* ---------- después de la liga ---------- */
export interface Extra {
    name: string; /** Un rival por partido, en orden. */ rivals: string[]; /** La copa que se juega después de esta, pase lo que pase. */ then?: string;
    /** Arranca con una fase previa: el que la pierde sigue en la copa de abajo. */ previa?: boolean; /** Los cuatro del grupo, donde lo hay, con el club propio primero. */ grp?: string[];
}
/** Una de las copas abiertas de Europa: la previa, si toca, tres partidos de grupo y desde octavos. */
export function drawEuro(league: string, name: string, previa: boolean, me: string, rng: Rng, euro: Euro): Extra | null {
    const q = euroRivals(euro, league, name), level = (id: string) => findClub('rugby', id)?.level ?? 0, sort = (l: string[]) => l.sort((a, b) => level(a) - level(b) || a.localeCompare(b));
    const first = previa ? q.previa.filter((id) => id !== me).sort() : [], was = first.length ? [rng.pick(first)] : [], pool = q.ids.filter((id) => id !== me && !was.includes(id)).sort(), out: string[] = [];
    while (out.length < 7 && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    if (out.length < 7) return null;
    // Al grupo van uno flojo, uno parejo y uno fuerte; después, cada ronda es más difícil.
    const s = sort(out), grp = [me, s[0], s[2], s[4]], own = fixture(grp, false).map((r) => r.find((p) => p.includes(me))!).map(([h, a]) => (h === me ? a : h));
    return { name, rivals: [...was, ...own, s[1], s[3], s[5], s[6]], grp, ...(was.length ? { previa: true } : {}) };
}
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
export function extraFor(sport: Sport, gender: Gender, league: string, pos: number, won: boolean, me: string, rng: Rng, prize?: string, cupos: Cupos = openCupos(), path?: Path, euro?: Euro): Extra | null {
    if (path === 'europa') { const p = euro ? euroPlace(euro, league, pos, won, prize) : null; return p && drawEuro(league, p.name, p.previa, me, rng, euro!); }
    const main = allowed(cupFor(sport, league, pos, won, prize), path), place = allowed(sport === 'rugby' && gender === 'm' ? placeFor(cupos, league, pos, won, prize === SIDE_NAME.lib || prize === SIDE_NAME.sud) : null, path);
    const x = drawCup(sport, gender, league, main ?? place, me, rng, cupos);
    return x && main && place ? { ...x, then: place } : x;
}
/** La copa a la que se clasifica ganando otra. */
export const extraAfter = (sport: Sport, gender: Gender, league: string, name: string, me: string, rng: Rng, cupos?: Cupos, path?: Path) => drawCup(sport, gender, league, allowed(cupAfter(sport, gender, name), path), me, rng, cupos);
