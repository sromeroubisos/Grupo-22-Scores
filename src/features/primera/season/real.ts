/*
 * El Modo carrera: la pirámide real. Cada división guarda su nombre, a cuál asciende y cuántos suben; los clubes van
 * en `divs`, igual que en Mi Club. Acá están las cuentas de ascensos y descensos y los torneos que se juegan
 * además de la liga. No sabe de la carrera: recibe lo que necesita. Puro.
 */
import type { Reglas } from '../data/reglas.ts';
import type { Rng } from '../../career/engine/random.ts';
import { COPAS, crosses, entran, farOf, HOME_LEAGUE, leagueById, originalLeague, LEAGUES, LEAST, MAX_CRUCE, OWN_DIVISION, PLAYOUT, PROPIOS, systemOf, type CupForm, type Far, type Fmt, type OwnDivision } from '../data/leagues.ts';
import { eraOf, oldOf, type Conf } from '../data/eras.ts';
import { cuts } from '../data/past.ts';
import { countryOf } from '../data/names.ts';
import { isAmateur } from '../data/scale.ts';
import { clamp, findClub, levelAs, rawFor, type Gender, type Player, type Sport } from '../data/model.ts';

import { TURNOS, turnoDe, type Turno } from './comun.ts';
import { allowed, cupAfter, cupFor, cupRivals, type Path } from './clubcups.ts';
import { openCupos, placeFor, SIDE_NAME, type Cupos } from './cupos.ts';
import { euroPlace, euroRivals, type Euro } from './eurocopas.ts';
import { fixture, winnerOf, type Result, type Row } from './league.ts';
import { FORMAT, isNoa, openNoa, type Noa } from './noa.ts';

export interface Tier { id: string; name: string; /** Posición de la de arriba, o -1. */ up: number; swap: number; /** Desde 1, de a medio: cuánta plata mueve. */ rank: number; /** Su campeón no sube directo: juega un partido con el último de la de arriba. Es lo mismo que `ac: 1` sin nadie que suba directo. */ po?: true; /** Cuántos juegan un partido de acceso, además de los `swap` que suben directo, y si es en la cancha del de abajo. */ ac?: number; abajo?: true; /** Tiene `swap` lugares propios en la de arriba: suben esos y vuelven los suyos peor ubicados. */ propio?: true }
export interface Real {
    /** Las reglas de convocatoria que cambiaron en esta carrera. */ reglas?: Reglas;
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
    /** Ya tiene los formatos de verdad (`data/formatos.ts`). */ al?: 1;
    /** El formato de cada división, si no es el de siempre. */ fmt?: Record<string, Fmt>; /** Lo que cambia el año que viene en la división propia, y en las otras. */ edit?: Edit; otras?: Record<string, Edit>; /** A qué división va cada club el año que viene, si se eligió, termine donde termine. */ destinos?: Record<string, string>; /** Cuántos lugares da la liga en las copas de América, si se eligió. */ fijos?: { lib: number; sud: number };
    /** Las copas que comparten varias ligas: cuáles de la pirámide la juegan y qué clubes vienen de afuera. */ cups?: Common[];
    /** Cómo terminó cada división el año pasado, si a alguna copa entran unos pocos de cada una. */ order?: Record<string, string[]>;
    /** Las divisiones armadas a mano que entran o salen el año que viene. */ plan?: { add: OwnDivision[]; out: string[] };
    /** Los clubes que se sumaron o se sacaron de los otros torneos del mundo, y cómo quedan el año que viene. */ ajenos?: Record<string, Ajeno>; ajenosVa?: Record<string, Ajeno>;
    /** El plantel con el que un equipo propio juega este torneo, si se lo eligió por región. */ squads?: Record<string, Roster>;
}
export type { Fmt };
export interface Ajeno { add: string[]; out: string[] }
export interface Common extends CupForm { name: string; in: string[]; /** Los de afuera de la pirámide. Donde entran unos pocos de cada liga, solo esos. */ far: string[]; /** Cuántos entran de cada liga, y de una en particular. */ top?: number; por?: Record<string, number>; /** El campeón juega la Libertadores. */ lib?: true; /** De qué división es, y qué lugar ocupa entre las copas del año: la internacional o una de las que se sumaron. */ by?: string; int?: true; k?: 'cup3' | 'cup4'; /** Cómo se llaman las ligas de afuera. */ more?: string[]; /** Se acaba de crear en la carrera: el club propio entra invitado. */ nueva?: true }
/** Las copas en común que tocan a esa pirámide, según el catálogo de hoy. */
export function commonCups(sport: Sport, tiers: Tier[], fmt: Record<string, Fmt> = {}): Common[] {
    const libre = new Map<string, Set<Turno>>();
    return LEAGUES[sport].flatMap((l) => COPAS.flatMap((k): Common[] => {
        const mine = fmt[l.id]?.cups, q = mine?.[k] !== undefined ? mine[k] : l[k]; if (!q) return [];
        const all = [l.id, ...q.with].filter((id, i, q) => q.indexOf(id) === i && leagueById(sport, id)?.gender === l.gender), here = all.filter((id) => tiers.some((t) => t.id === id));
        // Una que se armó con otras ligas que ya no están no se juega. Con la división sola, sí, si se la pensó así.
        if (!here.length || (all.length < 2 && l.own && q.with.length)) return [];
        // Dos copas de la misma división no van en el mismo lugar del año: la segunda toma otro que esté libre.
        const turno = [turnoDe(k), ...TURNOS].find((t) => here.every((id) => !libre.get(id)?.has(t))); if (!turno) return [];
        for (const id of here) libre.set(id, (libre.get(id) ?? new Set()).add(turno));
        return [{ name: q.name, in: here, far: all.filter((id) => !here.includes(id)).flatMap((id) => { const l = leagueById(sport, id)!.clubs.filter((x) => findClub(sport, x)), n = entran(q, id); return n ? l.slice(0, n) : l; }), by: l.id, ...(all.length > here.length ? { more: all.filter((id) => !here.includes(id)).map((id) => leagueById(sport, id)!.name) } : {}), ...(turno === 'inter' ? { int: true as const } : turno !== 'local' ? { k: turno } : {}), ...(q.top ? { top: q.top } : {}), ...(q.por ? { por: q.por } : {}), ...(q.lib ? { lib: true as const } : {}), ...(q.groups ? { groups: q.groups, pass: q.pass ?? 2, laps: q.laps ?? 1 } : {}) }];
    }));
}
/** En qué lugar del año va una copa entre ligas. */
export const turnoEn = (q: Common): Turno => (q.int ? 'inter' : q.k ?? 'local');
export interface Roster { l: Player[]; /** Su valoración, ya calculada. */ lv: number }
/** Un cambio de torneo para el año que viene: el formato de una división, los que suben y bajan, y los clubes que entran y salen de la del club propio. */
export interface Edit { league: string; /** Cómo se llama desde ahora: el nombre de la época que se copió. */ title?: string; fmt: Fmt; /** Es un formato entero: no queda nada del de antes, salvo las copas y los descuentos. */ nuevo?: true; /** Cuántos suben y bajan directo, y cuántos más lo juegan en un play-out. */ up?: number; down?: number; acUp?: number; acDown?: number; add: string[]; out: string[]; /** Con cuántos clubes tiene que quedar: los que faltan ascienden de la división de abajo y los que sobran bajan. */ size?: number; squads?: Record<string, Roster> }
/** Si una liga se juega en la escala local (`data/scale.ts`): las de los clubes amateurs de América. En una armada a mano, si tiene alguno. */
export const inLocal = (sport: Sport, leagues: string[], clubs: string[]) => sport === 'rugby' && (leagues.some((id) => isAmateur(sport, id)) || (leagues.every((id) => id.startsWith(OWN_DIVISION)) && clubs.some((id) => isAmateur(sport, id))));
/** Los partidos de acceso que tiene esa liga en el catálogo. */
const accesoDe = (l: { ac?: number; abajo?: true }) => ({ ...(l.ac ? { ac: l.ac } : {}), ...(l.abajo ? { abajo: l.abajo } : {}) });
/** Una carrera de antes de que las ligas tuvieran su formato de verdad: lo toma al empezar el año. Lo que se cambió a mano queda como está. */
export function alDia(sport: Sport, real: Real) {
    if (real.al || real.noa) return;
    real.al = 1; const ids = real.tiers.map((t) => t.id);
    for (const t of real.tiers) {
        const l = originalLeague(sport, t.id); if (!l || real.fmt?.[t.id]) continue;
        if (l.up && t.swap >= 1) { if (l.ac) { t.ac = l.ac; t.swap = l.swap; if (l.abajo) t.abajo = l.abajo; } else if (l.swap > t.swap) t.swap = l.swap; }
        const f = fmtOf(sport, t.id, ids); if (!f) continue;
        // Si al empezar se eligió cuántos entran a los playoffs, vale eso.
        real.fmt = { ...real.fmt, [t.id]: { ...f, ...(t.up < 0 && real.cut && real.cut !== 4 ? { cut: real.cut } : {}) } };
    }
}
export function openReal(sport: Sport, league: string, land: string, short: boolean, format: { /** Equipos de antes que vuelven. */ past?: string[]; cut?: number; path?: Path; /** Como se jugaba en otra época (`data/eras.ts`), y el club que se eligió: entra aunque ese año no estuviera. */ era?: string; from?: string } = {}): { real: Real; divs: string[][] } {
    if (sport === 'rugby' && isNoa({ tiers: systemOf(sport, league) as unknown as Tier[] })) { const q = openNoa(land); return format.path ? { ...q, real: { ...q.real, path: format.path } } : q; }
    const era = sport === 'rugby' ? eraOf(league, format.era) : undefined, old = oldOf(league), all = systemOf(sport, league), today = all.find((l) => l.id === league)!.clubs;
    const play = era ? [...era.teams, ...(format.from && !era.teams.includes(format.from) ? [format.from] : [])] : [...today, ...(format.past ?? []).filter((id) => old[id] && !today.includes(id)).sort()], moved = play.some((id) => !today.includes(id)) || play.length < today.length, under = all.find((l) => l.up === league)?.id;
    // Nadie juega en dos divisiones: el que sube a este formato deja la suya, y el que ese año no estaba arranca en la de abajo.
    const here = (l: { id: string; clubs: string[] }) => (l.id === league ? play : !moved ? l.clubs : [...l.clubs.filter((id) => !play.includes(id)), ...(l.id === under ? today.filter((id) => !play.includes(id)) : [])]);
    const sys = all.filter((l) => l.id === league || !moved || here(l).length >= LEAST);
    const divs = sys.map((l) => here(l).filter((id) => findClub(sport, id)));
    const local = inLocal(sport, sys.map((l) => l.id), divs.flat()), mean = (d: string[]) => d.reduce((v, id) => v + levelAs(sport, findClub(sport, id)!, local), 0) / Math.max(1, d.length);
    const tiers = sys.map((l, i): Tier => ({ id: l.id, name: (l.id === league && era?.title) || l.name, up: sys.findIndex((q) => q.id === l.up), swap: l.swap, rank: clamp(Math.round((mean(divs[i]) - 36) / 4) / 2, 1, 6), ...(PLAYOUT.includes(l.id) && l.ac === undefined ? { po: true as const } : {}), ...accesoDe(l), ...(PROPIOS.includes(l.id) && !crosses(sport).has(l.id) ? { propio: true as const } : {}) }));
    // Subir siempre paga más: cada división mueve al menos medio escalón más que las que ascienden a ella.
    for (let n = 0; n < tiers.length; n++) for (const t of tiers) if (t.up >= 0) tiers[t.up].rank = Math.max(tiers[t.up].rank, t.rank + 0.5);
    const home: Record<string, string> = {};
    // Los de arriba también: cuando bajen dos veces, vuelven a la liga de su zona.
    if (tiers.some((_, i) => below(tiers, i).length > 1)) for (const l of sys) for (const id of l.clubs) if (HOME_LEAGUE[id]) home[id] = HOME_LEAGUE[id];
    const cups = commonCups(sport, tiers), fmt = Object.fromEntries(sys.flatMap((l): [string, Fmt][] => { const f = era && l.id === league ? { laps: era.laps, cut: era.cut, ...(era.conf ? { conf: structuredClone(era.conf) } : {}) } : fmtOf(sport, l.id, tiers.map((t) => t.id), era ? league : undefined); return f ? [[l.id, f]] : []; }));
    // El corte que se eligió al empezar manda sobre el de la liga.
    if (format.cut && !era && fmt[league]) fmt[league] = { ...fmt[league], cut: format.cut };
    return { real: { zone: sys[0].zone, al: 1, tiers, short, land, home, ...(cups.length ? { cups } : {}), est: sys.some((l) => l.est), ...(format.cut && !era ? { cut: format.cut } : {}), ...(Object.keys(fmt).length ? { fmt } : {}), ...(format.path ? { path: format.path } : {}) }, divs };
}
/** Una liga de afuera, con los clubes que existen. */
export function farIn(sport: Sport, id: string): Far | undefined { const l = farOf(sport, id); return l && { ...l, clubs: l.clubs.filter((q) => findClub(sport, q)) }; }
/** El formato con el que arranca una liga del catálogo en una carrera que juega `tiers`. `not`: con esa no se cruza. */
export function fmtOf(sport: Sport, id: string, tiers: string[], not?: string): Fmt | null {
    const { cruce: _c, ...rest } = structuredClone(leagueById(sport, id)?.fmt ?? {}); void _c; const q = crosses(sport).get(id), on = q && q.with !== not ? { cruce: { ...q, ...(tiers.includes(q.with) ? {} : { far: farIn(sport, q.with) }) } } : {}, f: Fmt = { ...rest, ...on };
    return Object.keys(f).length ? f : null;
}
/** Con quién cruza los playoffs una división: la posición de la otra, o -1 si es de otra pirámide, y cuántos entran de cada una. */
export interface Mix { id: string; at: number; n: number; far?: Far }
/** Los cruces de cada división. Cada una se cruza con una sola, y tiene que haber clubes de los dos lados. */
export function mixes(real: Real, divs: string[][]): (Mix | null)[] {
    const out: (Mix | null)[] = real.tiers.map(() => null); if (!real.fmt || real.noa) return out;
    const used = new Set<string>(), all = new Set(divs.flat());
    real.tiers.forEach((t, i) => {
        const q = real.fmt![t.id]?.cruce; if (!q || used.has(t.id) || used.has(q.with) || !divs[i].length) return;
        const at = real.tiers.findIndex((x) => x.id === q.with), far = at < 0 && q.far ? { ...q.far, clubs: q.far.clubs.filter((id) => !all.has(id)) } : undefined, size = at >= 0 ? divs[at].length : far?.clubs.length ?? 0;
        if (at === i || size < LEAST) return;
        const n = Math.max(1, Math.min(q.n, MAX_CRUCE, size - 1, divs[i].length - 1));
        out[i] = { id: q.with, at, n, ...(far ? { far } : {}) }; used.add(t.id); used.add(q.with); if (at >= 0) out[at] = { id: t.id, at: i, n };
    });
    return out;
}
/** Los clasificados de dos ligas que se cruzan, del primero al último: los dos punteros, los dos segundos y así. En la primera ronda nadie juega con uno de la suya. */
export function crossSeeds(a: Row[], b: Row[], n: number): string[] {
    const per = (r?: Row) => (r ? r.pts / Math.max(1, r.pj) : 0), [x, y] = [a, b].sort((p, q) => per(q[0]) - per(p[0]) || (p[0]?.id ?? '').localeCompare(q[0]?.id ?? ''));
    return Array.from({ length: n }, (_, i) => [x[i], y[i]]).flat().filter(Boolean).map((r) => r.id);
}
/** Una tabla según cómo terminaron los playoffs: el campeón, el otro finalista y después el resto. Los que no son de ahí no cuentan. */
export function byRun(ids: string[], ko: Result[][] | undefined): string[] {
    const end = ko?.at(-1); if (end?.length !== 1) return ids;
    const w = winnerOf(end[0]), two = [w, end[0].h === w ? end[0].a : end[0].h].filter((id) => ids.includes(id));
    return [...two, ...ids.filter((id) => !two.includes(id))];
}
/** El orden que vale para subir, según cómo se sube donde hay playoffs: por los playoffs, por la tabla, o el primero de la tabla y después los playoffs. */
export function porSubir(ids: string[], ko: Result[][] | undefined, sube?: Fmt['sube']): string[] {
    if (sube === 'tabla') return ids;
    const l = byRun(ids, ko); return sube ? [ids[0], ...l.filter((id) => id !== ids[0])] : l;
}
/** Las divisiones que ascienden a `i`. */
export const below = (tiers: Tier[], i: number): number[] => tiers.flatMap((t, k) => (t.up === i ? [k] : []));
/** Con cuántos clubes una división no manda a nadie arriba, donde varias ascienden a la misma. */
const FEW = 4;
/** Qué división tiene lugares propios en `i`, o -1. */
const propioEn = (tiers: Tier[], i: number) => { const kids = below(tiers, i); return kids.length > 1 ? kids.find((k) => tiers[k].propio) ?? -1 : -1; };
/** Quiénes bajan de una tabla donde una liga tiene lugares propios: los `n` suyos peor ubicados y los `m` últimos de los demás. El primero no baja nunca. */
export function bajanDe(order: string[], propios: string[], n: number, m: number): { propios: string[]; otros: string[] } {
    const l = order.slice(1), suyos = l.filter((id) => propios.includes(id)).slice(-n), resto = l.filter((id) => !propios.includes(id)), otros = m ? (resto.length >= m ? resto : l.filter((id) => !suyos.includes(id))).slice(-m) : [];
    // Si no le queda ninguno arriba, igual sube el campeón y baja el que sigue.
    return { propios: suyos.length ? suyos : l.filter((id) => !otros.includes(id)).slice(-1), otros };
}
/** Los que tienen lugar propio en `i` y cuántos son, o null si los descensos van por la tabla. */
export function propiosDe(real: Pick<Real, 'tiers' | 'home'>, divs: string[][], i: number): { ids: string[]; n: number; m: number } | null {
    const k = propioEn(real.tiers, i); return k < 0 || divs[k].length <= real.tiers[k].swap ? null : { ids: divs[i].filter((id) => real.home[id] === real.tiers[k].id), n: real.tiers[k].swap, m: below(real.tiers, i).filter((q) => q !== k && divs[q].length).length };
}
/** Cuántos bajan de `i`. Si cuelgan varias, de cada una sube solo el campeón: no baja nadie más que los que suben. */
export function drops(tiers: Tier[], divs: string[][], i: number): number {
    const kids = below(tiers, i);
    if (!kids.length) return 0;
    const own = propioEn(tiers, i); if (own >= 0) return tiers[own].swap + kids.length - 1;
    const ac = kids.length === 1 ? tiers[kids[0]].ac ?? 0 : 0, cap = Math.max(1, Math.floor(divs[i].length / (ac ? 3 : 4))), want = kids.reduce((v, k) => v + tiers[k].swap, ac);
    return Math.min(cap, want, kids.length > 1 ? kids.filter((k) => divs[k].length > FEW).length : want);
}
/** Cuántos suben de `i`. Donde varias ligas ascienden a la misma, sube el campeón. */
export function climbs(tiers: Tier[], divs: string[][], i: number): number {
    const up = tiers[i].up;
    if (up < 0) return 0;
    return below(tiers, up).length > 1 ? (tiers[i].propio ? tiers[i].swap : 1) : drops(tiers, divs, up);
}
/** Los partidos de acceso entre dos divisiones: la de arriba, la de abajo, cuántos cambian sin jugarlo y cuántos lo juegan. */
export interface Acceso { up: number; kid: number; d: number; n: number; /** En la cancha del de abajo. */ abajo?: true }
/** Todos los de la pirámide. Solo donde asciende una única división. */
export function accesos(tiers: Tier[], divs: string[][]): Acceso[] {
    return tiers.flatMap((t, kid): Acceso[] => {
        const want = t.po ? Number(t.swap === 1) : t.ac ?? 0; if (!want || t.up < 0 || divs[kid].length < 2 || divs[t.up].length < 2 || below(tiers, t.up).length !== 1) return [];
        const all = drops(tiers, divs, t.up), n = Math.min(want, all); return n ? [{ up: t.up, kid, d: all - n, n, ...(t.abajo ? { abajo: true as const } : {}) }] : [];
    });
}
/** Quién juega con quién: el último de los que no bajan directo con el primero de los que no suben directo, y así. */
export const cruces = (q: Acceso, orders: string[][]): { arriba: string; abajo: string }[] => Array.from({ length: q.n }, (_, j) => ({ arriba: orders[q.up][orders[q.up].length - 1 - q.d - j], abajo: orders[q.kid][q.d + j] })).filter((p) => p.arriba && p.abajo);
/** Cuántos juegan los playoffs de esa división: con los cruzados, los de las dos ligas. Cero, si define la tabla. */
export const playoffs = (real: Real, divs: string[][], i: number): number => (mixes(real, divs)[i]?.n ?? 0) * 2 || ownCut(real, divs, i);
/** Cuántos entran si se juegan solo entre los de la división: los que se eligieron o, en la más alta, cuatro. */
export const ownCut = (real: Real, divs: string[][], i: number): number => { const n = divs[i].length, own = real.fmt?.[real.tiers[i].id]?.cut; if (real.noa) return n ? FORMAT[i].cut : 0; if (own !== undefined) return own && Math.min(own, ...cuts(n).slice(-1)); return real.tiers[i].up >= 0 ? 0 : real.cut ? Math.min(real.cut, ...cuts(n).slice(-1)) : n >= 6 ? 4 : 0; };
/** Las conferencias de esa división con los clubes que la juegan hoy. El que no está en ninguna va a la más chica. Null, si es una sola tabla. */
export function confOf(real: Real, ids: string[], i: number): Conf | null {
    const q = real.tiers[i] && real.fmt?.[real.tiers[i].id]?.conf; if (!q) return null;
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
    return { names: of.map((_, i) => `${n > 4 ? 'Grupo' : 'Conferencia'} ${'ABCDEFGH'[i]}`), of, cross };
}
/** Cuántas veces se enfrentan todos: ida y vuelta, el doble en las ligas muy chicas, una sola si se eligió la corta. */
export const laps = (real: Real, n: number, id?: string) => (id && real.fmt?.[id]?.laps) || (n <= 5 ? 4 : (n > 20 && !!id && !real.fmt?.[id]?.conf) || (n > 10 && real.short) ? 1 : 2);
/** Si esa división juega Apertura y Clausura. No va con playoffs cruzados ni donde después de la primera rueda siguen algunos. */
export const conDos = (real: Real, divs: string[][], i: number): boolean => { const f = real.fmt?.[real.tiers[i]?.id]; return !!f?.dos && !real.noa && !f.top && !mixes(real, divs)[i] && ownCut(real, divs, i) > 1; };
/** Cómo se sube de esa división. Con dos campeones por año, por la tabla anual. */
export const comoSube = (real: Real, divs: string[][], i: number): Fmt['sube'] => { const q = real.fmt?.[real.tiers[i]?.id]?.sube ?? undefined; /* Si entran todos a los playoffs, el primero no puede esperar afuera. */ return conDos(real, divs, i) ? 'tabla' : q === 'espera' && ownCut(real, divs, i) >= divs[i].length ? 'directo' : q; };
/** La última fecha del Apertura, de `n`. */
export const mitad = (n: number) => Math.ceil(n / 2);

/** Dos divisiones que cruzaron los playoffs, y cómo terminaron todos los que los jugaron. */
export interface Mixed { of: [number, number]; order: string[] }
/** Quiénes suben a `i` donde varias ligas ascienden a la misma. Los campeones pelean los lugares; si dos cruzaron los playoffs, de ahí sube el que los ganó y, si queda lugar, el otro finalista. */
export function rise(real: Real, divs: string[][], orders: string[][], i: number, me: string, level: (id: string) => number, mixed: Mixed[] = []): { q: number; id: string }[] {
    const kids = below(real.tiers, i), here = mixed.filter((m) => m.of.every((q) => kids.includes(q))), from = (id: string) => kids.find((q) => divs[q].includes(id))!, first = (id: string) => here.some((m) => m.order[0] === id) || kids.some((q) => !here.some((m) => m.of.includes(q)) && orders[q][0] === id);
    const own = propiosDe(real, divs, i);
    if (own) { const k = propioEn(real.tiers, i), n = bajanDe(orders[i], own.ids, own.n, own.m).propios.length; return kids.filter((q) => divs[q].length).flatMap((q) => orders[q].slice(0, q === k ? n : 1).map((id) => ({ q, id }))); }
    // El campeón propio sube siempre, también desde una división donde nadie más tendría lugar.
    const n = drops(real.tiers, divs, i) || Number(kids.length > 1 && first(me));
    // La que ya se quedó con pocos clubes no manda a nadie.
    const units = [...here.map((m) => m.order.slice(0, 2).map((id) => ({ q: from(id), id }))), ...kids.filter((q) => !here.some((m) => m.of.includes(q))).map((q) => [{ q, id: orders[q][0] }])].map((l) => l.filter((e) => divs[e.q].length > FEW || e.id === me));
    const sort = (l: { q: number; id: string }[]) => l.sort((a, b) => Number(b.id === me) - Number(a.id === me) || level(b.id) - level(a.id) || a.id.localeCompare(b.id));
    return [...sort(units.flatMap((l) => l.slice(0, 1))), ...sort(units.flatMap((l) => l.slice(1)))].slice(0, n);
}
/** Las divisiones después de los cruces. `orders`: cada una por posición. `me` asciende siempre que sale campeón. `pasan`: los que ganaron el partido de acceso y a quién le sacaron el lugar. */
export function reshuffle(real: Real, divs: string[][], orders: string[][], me: string, level: (id: string) => number, mixed: Mixed[] = [], pasan: { arriba: string; abajo: string }[] = []): string[][] {
    const out = divs.map((d) => d.slice()), { tiers } = real;
    const move = (id: string, a: number, b: number) => { out[a] = out[a].filter((q) => q !== id); out[b].push(id); };
    tiers.forEach((_, i) => {
        const ac = accesos(tiers, divs).find((q) => q.up === i);
        if (ac) {
            for (const id of orders[ac.kid].slice(0, ac.d)) move(id, ac.kid, i);
            for (const id of ac.d ? orders[i].slice(-ac.d) : []) move(id, i, ac.kid);
            for (const p of cruces(ac, orders)) if (pasan.some((q) => q.arriba === p.arriba && q.abajo === p.abajo)) { move(p.abajo, ac.kid, i); move(p.arriba, i, ac.kid); }
            return;
        }
        const kids = below(tiers, i), champs = kids.length > 1 ? rise(real, divs, orders, i, me, level, mixed) : [], n = kids.length > 1 ? champs.length : drops(tiers, divs, i);
        if (!n) return;
        const own = propiosDe(real, divs, i);
        if (own) {
            // Uno por uno: cada liga recupera tantos como mandó.
            const k = propioEn(tiers, i), b = bajanDe(orders[i], own.ids, own.n, own.m), otras = champs.filter((e) => e.q !== k);
            for (const { q, id } of champs) { real.home[id] = tiers[q].id; move(id, q, i); }
            for (const id of b.propios) { real.home[id] = tiers[k].id; move(id, i, k); }
            b.otros.forEach((id, j) => { const to = otras[j].q; real.home[id] = tiers[to].id; move(id, i, to); });
            return;
        }
        const down = orders[i].slice(-n);
        if (kids.length === 1) { for (const id of orders[kids[0]].slice(0, n)) move(id, kids[0], i); for (const id of down) move(id, i, kids[0]); return; }
        for (const { q, id } of champs) { real.home[id] = tiers[q].id; move(id, q, i); }
        for (const id of down) {
            // Con playoffs cruzados pueden subir dos de la misma liga: el que baja va a la que quedó más corta.
            const at = tiers.findIndex((t) => t.id === real.home[id]), least = kids.slice().sort((a, b) => out[a].length - out[b].length || a - b)[0], to = kids.includes(at) && !(mixed.some((m) => m.of.includes(at)) && out[at].length > out[least].length + 1) ? at : least;
            real.home[id] = tiers[to].id; move(id, i, to);
        }
    });
    return out;
}

/* ---------- después de la liga ---------- */
export interface Extra {
    name: string; /** Un rival por partido, en orden. */ rivals: string[]; /** La copa que se juega después de esta, pase lo que pase. */ then?: string;
    /** Arranca con una fase previa: el que la pierde sigue en la copa de abajo. */ previa?: boolean; /** Los cuatro del grupo, donde lo hay, con el club propio primero. */ grp?: string[]; /** El grupo es de ida y vuelta. */ laps?: 2;
}
/** Una de las copas abiertas de Europa: la previa, si toca, tres partidos de grupo y desde octavos. */
export function drawEuro(league: string, name: string, previa: boolean, me: string, rng: Rng, euro: Euro): Extra | null {
    const q = euroRivals(euro, league, name), level = (id: string) => findClub('rugby', id)?.level ?? 0, sort = (l: string[]) => l.sort((a, b) => level(a) - level(b) || a.localeCompare(b));
    const first = previa ? q.previa.filter((id) => id !== me).sort() : [], was = first.length ? [rng.pick(first)] : [], pool = q.ids.filter((id) => id !== me && !was.includes(id)).sort(), out: string[] = [];
    while (out.length < 7 && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    if (out.length < 7) return null;
    const { rivals, grp } = conGrupo(me, sort(out), false);
    return { name, rivals: [...was, ...rivals], grp, ...(was.length ? { previa: true } : {}) };
}
/** El grupo y el cuadro de un club. Al grupo van uno flojo, uno parejo y uno fuerte; después, cada ronda es más difícil. `s`: siete, del más flojo al más fuerte. */
function conGrupo(me: string, s: string[], vuelta: boolean) {
    const grp = [me, s[0], s[2], s[4]], own = fixture(grp, vuelta).map((r) => r.find((p) => p.includes(me))!).map(([h, a]) => (h === me ? a : h)); return { rivals: [...own, s[1], s[3], s[5], s[6]], grp };
}
/** La copa con sus rivales, uno por ronda y cada uno más fuerte. Null si no hay con quién jugarla. */
export function drawCup(sport: Sport, gender: Gender, league: string, name: string | null, me: string, rng: Rng, cupos: Cupos = openCupos()): Extra | null {
    if (!name) return null;
    const { ids, n } = cupRivals(sport, gender, league, name, cupos), pool = ids.filter((id) => id !== me && findClub(sport, id)).sort(), out: string[] = [];
    // La Libertadores y la Sudamericana tienen grupos de cuatro, de ida y vuelta, y después desde octavos.
    const grupos = sport === 'rugby' && Object.values(SIDE_NAME).includes(name) && pool.length >= 7, total = grupos ? 7 : n;
    while (out.length < total && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    if (out.length < total) return null;
    out.sort((a, b) => rawFor(sport, findClub(sport, a)!) - rawFor(sport, findClub(sport, b)!) || a.localeCompare(b));
    return grupos ? { name, ...conGrupo(me, out, true), laps: 2 } : { name, rivals: out };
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
