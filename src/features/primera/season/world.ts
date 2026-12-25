/*
 * El mundo de las selecciones: divisiones por continente con ascensos y descensos, y el reparto de lugares para
 * el Mundial. Solo arma listas; los partidos se juegan en cups.ts. Puro y serializable.
 */
import type { Gender, Sport } from '../data/model.ts';
import { CONTINENTS, continentOf, type Continent } from '../data/names.ts';

export type Region = Continent | 'Mundo';
export type Ladders = Partial<Record<Region, string[][]>>;
/** El código de la selección sale del id y no de la sigla: la sigla se puede editar. */
export const codeOf = (id: string) => id.split('-').pop()!.toUpperCase();
export const regionOf = (id: string): Continent => continentOf(codeOf(id));

/** Año del Mundial dentro del ciclo de cuatro, y cuántas van directo por el Mundial anterior. */
export const CYCLE: Record<Sport, Record<Gender, { mod: number; direct: number }>> = {
    rugby: { m: { mod: 3, direct: 12 }, f: { mod: 1, direct: 8 } }, hockey: { m: { mod: 2, direct: 8 }, f: { mod: 2, direct: 8 } },
};

/* ---------- divisiones ---------- */
const SIZE = 6;
/** De a seis; las que sobran se suman a la última si no llegan a cuatro. */
export function chunk(ids: string[], first = SIZE): string[][] {
    const out: string[][] = ids.length ? [ids.slice(0, first)] : [];
    for (let i = first; i < ids.length; i += SIZE) out.push(ids.slice(i, i + SIZE));
    if (out.length > 1 && out[out.length - 1].length < 4) { const l = out.pop()!; out[out.length - 1].push(...l); }
    return out;
}
/** El rugby masculino, como en la realidad: hasta cuatro divisiones, y la última junta a todas las demás por zonas. */
export function tiers(l: string[], top: number, step: number): string[][] {
    const out = [l.slice(0, top)]; let i = top;
    while (out.length < 3 && l.length - i >= step + 4) { out.push(l.slice(i, i + step)); i += step; }
    if (i < l.length) out.push(l.slice(i));
    return out.filter((d) => d.length);
}
export const stepOf = (k: Region) => (k === 'Asia' ? 4 : 6);
/** Una partida de antes tenía muchas divisiones chicas: a fin de año pasa a las cuatro de verdad, sin cambiar el orden. */
export const retier = (l: Ladders): Ladders => Object.fromEntries((Object.keys(l) as Region[]).sort().map((k) => [k, tiers(l[k]!.flat(), l[k]![0].length, stepOf(k))]));
/** `sorted`: de mejor a peor. `fixed`: las que tienen torneo propio y cerrado. `first`: la primera división de cada continente, si ya existe. */
export function buildLadders(sport: Sport, sorted: string[], fixed: Set<string>, first: Partial<Record<Continent, string[]>>, tiered = false): Ladders {
    const out: Ladders = {}, rest = sorted.filter((id) => !fixed.has(id));
    if (sport === 'hockey') { out.Mundo = [rest.slice(0, 9), rest.slice(9, 17)]; rest.splice(0, 17); }
    for (const k of CONTINENTS) {
        const top = first[k] ?? [], l = rest.filter((id) => regionOf(id) === k && !top.includes(id));
        const divs = tiered ? tiers([...top, ...l], Math.min(8, top.length || 6), stepOf(k)) : top.length ? [top.slice(), ...(l.length ? chunk(l) : [])] : chunk(l);
        if (divs.length) out[k] = divs;
    }
    return out;
}
export function placeOf(l: Ladders, id: string): { region: Region; div: number } | null {
    for (const k of Object.keys(l).sort() as Region[]) { const div = l[k]!.findIndex((d) => d.includes(id)); if (div >= 0) return { region: k, div }; }
    return null;
}
const LOWER: Partial<Record<Region, string[]>> = { Europa: ['Rugby Europe Trophy', 'Rugby Europe Conference', 'Rugby Europe Development'], Asia: ['Asia · División 1', 'Asia · División 2', 'Asia · División 3'], América: ['Americas Rugby Challenge'] };
const FIRST: Record<string, string> = { 'rugby-m-Europa': 'Rugby Europe Championship', 'rugby-m-África': 'Copa de África', 'rugby-m-Asia': 'Campeonato de Asia', 'rugby-m-América': 'Sudamericano' };
export function divName(sport: Sport, gender: Gender, region: Region, div: number): string {
    if (region === 'Mundo') return div ? 'Copa de Naciones' : 'Pro League';
    const low = sport === 'rugby' && gender === 'm' && div ? LOWER[region]?.[div - 1] : undefined;
    return low ?? (div ? `${region} · ${div + 1}.ª división` : FIRST[`${sport}-${gender}-${region}`] ?? (sport === 'rugby' && gender === 'm' ? `Copa de ${region}` : `Liga de ${region}`));
}
/** Cuántas cambian entre una división y la de abajo. */
export const swaps = (up: string[], down: string[]) => (up.length && down.length ? 1 : 0);
/** Aplica ascensos y descensos. `ord`: cada división ya ordenada por cómo terminó. `better`: ordena por ranking. */
export function promote(ord: Ladders, better: (a: string, b: string) => number): Ladders {
    const out: Ladders = {};
    for (const k of Object.keys(ord).sort() as Region[]) {
        const d = ord[k]!, n = d.map((q, i) => (i ? swaps(d[i - 1], q) : 0));
        out[k] = d.map((q, i) => [...(i ? d[i - 1].slice(-n[i]) : []), ...q.slice(n[i], i + 1 < d.length ? q.length - n[i + 1] : q.length), ...(i + 1 < d.length ? d[i + 1].slice(0, n[i + 1]) : [])]);
    }
    if (!out.Mundo) return out;
    // En hockey las dos últimas del mundo vuelven a su continente y suben las dos mejores campeonas.
    const last = out.Mundo[out.Mundo.length - 1], o = ord.Mundo![ord.Mundo!.length - 1], down = o.slice(-2);
    const up = CONTINENTS.flatMap((k) => (ord[k]?.[0]?.length ? [ord[k]![0][0]] : [])).sort(better).slice(0, 2);
    out.Mundo[out.Mundo.length - 1] = [...last.filter((id) => !down.includes(id)), ...up];
    for (const k of CONTINENTS) {
        const l = [...down.filter((id) => regionOf(id) === k), ...(out[k] ?? []).flat().filter((id) => !up.includes(id))];
        if (l.length) out[k] = chunk(l); else delete out[k];
    }
    return out;
}

/* ---------- clasificación ---------- */
/** Cuántos lugares le tocan a cada continente: los que ganaría por ranking, con uno asegurado y nunca todos. */
export function allot(cands: string[], open: number): Partial<Record<Continent, number>> {
    const by = CONTINENTS.map((k) => ({ k, l: cands.filter((id) => regionOf(id) === k), p: 0 })).filter((q) => q.l.length);
    const top = new Set(cands.slice(0, open)), at = (id: string | undefined) => (id === undefined ? Infinity : cands.indexOf(id));
    for (const q of by) q.p = Math.max(Math.min(1, q.l.length - 1), Math.min(q.l.length - 1, q.l.filter((id) => top.has(id)).length));
    const sum = () => by.reduce((n, q) => n + q.p, 0);
    while (sum() < open) { const l = by.filter((q) => q.p < q.l.length - 1).sort((a, b) => at(a.l[a.p]) - at(b.l[b.p])); if (!l.length) break; l[0].p++; }
    while (sum() > open) { const l = by.filter((q) => q.p > 1).sort((a, b) => at(b.l[b.p - 1]) - at(a.l[a.p - 1])); if (!l.length) break; l[0].p--; }
    return Object.fromEntries(by.map((q) => [q.k, q.p]));
}
/** La ronda previa de un continente: las mejores esperan y el resto juega por zona. Sin previa si son pocas. */
export function previa(n: number, places: number): { seeds: number; groups: number } | null {
    if (n <= 12) return null;
    let s = Math.min(16, Math.max(8, 4 * Math.ceil(Math.max(places * 2, (2 * n) / 7) / 4)));
    while (s > 8 && s * 1.5 > n) s -= 4;
    return { seeds: s / 2, groups: s / 2 };
}
