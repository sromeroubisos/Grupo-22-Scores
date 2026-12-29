/*
 * Las categorías regionales de Mi Club, en el rugby de la Argentina: debajo de la División 5 se juega en diez grupos de
 * diez, armados por región. Cada categoría se guarda como una sola lista de cien, un grupo detrás del otro. Puro.
 *
 * De la primera categoría regional suben los dos finalistas de un playoff entre los primeros de cada grupo y los mejores
 * segundos. En la de abajo cada grupo tiene su playoff y el campeón sube al grupo de su región. El último de cada grupo baja.
 */
import { LEAGUES } from '../data/leagues.ts';
import type { Row } from './league.ts';

/** Cuántos juegan en cada grupo, cuántas categorías regionales hay, cuántos entran al playoff de la primera y al de cada grupo de abajo. */
export const PER = 10, LEVELS = 2, TOP_CUT = 16, LOW_CUT = 4;
/** Las regiones, con sus grupos y las zonas de las ligas reales que las forman. */
export const ZONAS: { label: string; groups: string[]; zones: string[] }[] = [
    { label: 'Buenos Aires', groups: ['Buenos Aires A', 'Buenos Aires B', 'Buenos Aires C'], zones: ['Buenos Aires'] },
    { label: 'Litoral', groups: ['Litoral'], zones: ['Litoral'] },
    { label: 'Córdoba', groups: ['Córdoba'], zones: ['Córdoba'] },
    { label: 'Noroeste', groups: ['Noroeste'], zones: ['Tucumán, Salta, Santiago y Jujuy', 'Santiago del Estero', 'Salta y Jujuy'] },
    { label: 'Nordeste', groups: ['Nordeste'], zones: ['Nordeste'] },
    { label: 'Cuyo y Andina', groups: ['Cuyo y Andina'], zones: ['Cuyo', 'Catamarca y La Rioja'] },
    { label: 'Pampeana', groups: ['Pampeana'], zones: ['Pampeana'] },
    { label: 'Patagonia', groups: ['Patagonia'], zones: ['Patagonia'] },
];
export const GRUPOS = ZONAS.flatMap((z, zona) => z.groups.map((label) => ({ label, zona })));
/** El primer grupo de esa región. */
export const firstGroup = (zona: number) => Math.max(0, GRUPOS.findIndex((g) => g.zona === zona));
/** Juegan la liga de Córdoba, pero son de Catamarca y La Rioja. */
const ANDINOS = ['ar-los-teros-r-c', 'ar-los-hurones', 'ar-catamarca-rugby-club'];
let homes: Map<string, number> | null = null;
/** De qué región es un club del catálogo. */
export function zonaOf(id: string): number | undefined {
    if (!homes) { homes = new Map(ANDINOS.map((id) => [id, ZONAS.findIndex((z) => z.zones.includes('Catamarca y La Rioja'))])); for (const l of LEAGUES.rugby) if (l.gender === 'm') { const z = ZONAS.findIndex((q) => q.zones.includes(l.zone)); if (z >= 0) for (const q of l.clubs) if (!homes.has(q)) homes.set(q, z); } }
    return homes.get(id);
}
export const groupsOf = (ids: string[]): string[][] => Array.from({ length: Math.ceil(ids.length / PER) }, (_, g) => ids.slice(g * PER, (g + 1) * PER));
/** Los reparte de a uno, ida y vuelta, para que los grupos de una misma región salgan parejos. */
function deal(l: string[], n: number): string[][] {
    const out: string[][] = Array.from({ length: n }, () => []);
    l.forEach((id, i) => { const k = i % n; out[Math.floor(i / n) % 2 ? n - 1 - k : k].push(id); });
    return out;
}
/** Las categorías regionales con los clubes de `pool`, que va del más fuerte al más flojo: los mejores de cada región, arriba.
    `low`: cuáles son más flojos que los de la última división nacional. Con eso, los otros entran solo si en su región no alcanzan. */
export function openGrupos(pool: string[], low: (id: string) => boolean = () => true): string[][] {
    const by = ZONAS.map((z, i) => { const l = pool.filter((id) => zonaOf(id) === i), k = l.findIndex(low); return l.slice(Math.max(0, Math.min(k < 0 ? l.length : k, l.length - PER * LEVELS * z.groups.length))); }), out: string[][] = [];
    for (let k = 0; k < LEVELS; k++) out.push(ZONAS.flatMap((z, i) => deal(by[i].splice(0, PER * z.groups.length), z.groups.length)).flat());
    return out;
}
const best = (a: Row, b: Row) => b.pts - a.pts || (b.pf - b.pc) - (a.pf - a.pc) || b.pf - a.pf || a.id.localeCompare(b.id);
/** Quiénes juegan el playoff de la primera categoría regional: los primeros de cada grupo y, hasta completar, los mejores segundos. Del que mejor terminó al que peor. */
export function qualifiers(tables: Row[][]): string[] {
    const ids = [...tables.map((t) => t[0]).sort(best), ...tables.map((t) => t[1]).sort(best)].slice(0, TOP_CUT).map((r) => r.id), at = (id: string) => tables.findIndex((t) => t.some((r) => r.id === id));
    // En la primera ronda nadie se cruza con uno de su grupo: el segundo cambia de lugar con otro segundo.
    for (let i = tables.length; i < ids.length; i++) if (at(ids[i]) === at(ids[ids.length - 1 - i])) { const k = i + 1 < ids.length ? i + 1 : i - 1; [ids[i], ids[k]] = [ids[k], ids[i]]; }
    return ids;
}
/** El orden de un grupo que se define por playoff: el campeón, el otro finalista y después la tabla. */
export const afterFinal = (ids: string[], two: string[]) => [...two, ...ids.filter((id) => !two.includes(id))];

export interface Year {
    /** Los que bajan de la última división nacional y los que suben a ella. */ fall: string[]; rise: string[];
    /** Por categoría, cada grupo del primero al último. En la de abajo, primero el que ganó el playoff. */ order: string[][][];
    /** Los que no están en ninguna división, en el orden en que entran. */ spare: string[];
    /** El club propio y la región de los que no son del catálogo. */ me: string; zona: number;
    /** Los que acaban de llegar de la división de Desarrollo: se quedan donde están. */ safe?: string[];
}
/** Cómo quedan las categorías regionales el año que viene. Un lugar que se abre en una región lo ocupa el que sigue, y el que sobra baja: el club propio solo baja si terminó último. */
export function turnGrupos(y: Year): string[][] {
    const out: string[][][] = [[], []], spare = y.spare.slice(), safe = new Set([y.me, ...(y.safe ?? [])]);
    ZONAS.forEach((_, z) => {
        const G = GRUPOS.flatMap((g, i) => (g.zona === z ? [i] : [])), cap = PER * G.length;
        /** Los de la región, por puesto: primero los primeros de cada grupo. */
        const by = (k: number) => Array.from({ length: PER }, (_, p) => G.map((g) => y.order[k][g][p])).flat().filter((id) => id !== undefined);
        const down = G.map((g) => y.order[0][g].at(-1)!).filter((id) => !y.rise.includes(id)), up = G.map((g) => y.order[1][g].find((id) => !y.safe?.includes(id))!), came = y.fall.filter((id) => (zonaOf(id) ?? y.zona) === z);
        const hi = [...came, ...by(0).filter((id) => !y.rise.includes(id) && !down.includes(id)), ...up], lo = [...down, ...by(1).filter((id) => !up.includes(id))], fixed = new Set([...came, ...up, ...safe]);
        while (hi.length > cap) { const i = hi.findLastIndex((id) => !fixed.has(id)); lo.unshift(...hi.splice(i, 1)); }
        while (hi.length < cap) { const i = lo.findIndex((id) => !down.includes(id) && !y.safe?.includes(id)); hi.push(...lo.splice(i, 1)); }
        while (lo.length > cap) lo.splice(lo.findLastIndex((id) => !safe.has(id) && !down.includes(id)), 1);
        while (lo.length < cap && spare.length) { const i = spare.findIndex((id) => zonaOf(id) === z); lo.push(...spare.splice(Math.max(0, i), 1)); }
        // El que sigue en la categoría sigue en su grupo; los demás van a donde haya lugar.
        [hi, lo].forEach((l, k) => { const sets = G.map((g) => l.filter((id) => y.order[k][g].includes(id))); for (const id of l) if (!sets.some((q) => q.includes(id))) sets.reduce((a, b) => (b.length < a.length ? b : a)).push(id); G.forEach((g, i) => { out[k][g] = sets[i]; }); });
    });
    return out.map((l) => l.flat());
}
