/*
 * La escala pareja de Mi Club, en rugby. La vara es Europa: el mejor de cada división vale lo mismo en cualquier región
 * que el mejor de esa división en Europa, el segundo que el segundo, y así. Empezar en Uruguay o en Inglaterra es el mismo
 * camino. Es solo de Mi Club: el catálogo no se toca, y cada club conserva su puesto entre los de su región. Puro.
 */
import { clamp, findClub, levelCargado, type Gender, type Sport } from '../data/model.ts';
import { clubsOf, isApart, regionOf, shapeOf, type Region } from '../data/regions.ts';
import { groupsOf, LEVELS, openGrupos } from './grupos.ts';

/** Donde hay menos de cinco divisiones, a cuáles de las de Europa equivalen: la primera es siempre la primera. */
const SAME: Record<number, number[]> = { 2: [0, 1], 3: [0, 1, 2], 4: [0, 1, 2, 3], 5: [0, 1, 2, 3, 4] };
const LOW = 38, TOP = 90;
/** Donde se sigue por grupos regionales: cuánto baja cada categoría desde el último de la última de Europa, y cuánto hay del mejor al último de un grupo. */
const REG = { gap: 1, step: 3.5, span: 3 };
/** Las franquicias que juegan aparte, donde los clubes son amateurs: a la par de Primera. */
const APART = { from: 67, at: 84, step: 0.5 };

/**
 * La vara de hoy: de 60 para arriba, tres puntos por cada cuatro. Los mejores equipos quedan más abajo y más cerca de los
 * demás, y casi nadie pasa de 85. Las partidas de antes siguen con la 1 hasta el año siguiente (`aLaVara`).
 */
export type Vara = 1 | 2;
export const bajo = (v: number, vara: Vara = 2) => (vara === 1 || v <= 60 ? v : 60 + (v - 60) * 0.75);
/** Al revés: una valoración de hoy, en la vara de antes. */
export const subo = (v: number) => (v <= 60 ? v : 60 + (v - 60) / 0.75);
const bar: Partial<Record<Vara, number[][]>> = {};
/** Lo que vale cada puesto de cada división de Europa, del mejor al último. */
function europe(vara: Vara): number[][] {
    const was = bar[vara]; if (was) return was;
    const l = clubsOf('rugby', 'm', 'eu'), { size, at } = shapeOf('rugby', 'm', 'eu')!;
    return (bar[vara] = at.map((i) => l.slice(i, i + size).map((q) => bajo(levelCargado('rugby', q.id)!, vara)).sort((a, b) => b - a)));
}
/** El valor de un puesto, de 0 el mejor a 1 el último, aunque las divisiones tengan distinto largo. */
function spot(l: number[], f: number): number { const x = clamp(f, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return l[i] + (l[i + 1] - l[i]) * (x - i); }

const TABLES = new Map<string, Map<string, number>>();
function tableOf(gender: Gender, region: Region, vara: Vara): Map<string, number> {
    const key = `${gender}:${region}:${vara}`, was = TABLES.get(key); if (was) return was;
    const l = clubsOf('rugby', gender, region), { size, at } = shapeOf('rugby', gender, region)!, eu = SAME[at.length].map((i) => europe(vara)[i]), out = new Map<string, number>();
    l.forEach((q, n) => {
        let i = -1; while (i + 1 < at.length && n >= at[i + 1]) i++;
        // Los que quedaron arriba de Primera, los de una división y los que están entre dos, que esperan un lugar.
        const v = i < 0 ? eu[0][0] + 1 : n < at[i] + size ? spot(eu[i], (n - at[i]) / (size - 1))
            : i + 1 < at.length ? (() => { const a = eu[i].at(-1)!, b = eu[i + 1][0], from = at[i] + size - 1; return a + ((b - a) * (n - from)) / (at[i + 1] - from); })()
                : eu[i].at(-1)! - (n - at[i] - size + 1) * 0.05;
        out.set(q.id, clamp(v, LOW, TOP));
    });
    // En una categoría regional todos los grupos valen lo mismo, puesto por puesto.
    if (shapeOf('rugby', gender, region)!.grupos) openGrupos(l.slice(at.at(-1)! + size).map((q) => q.id)).forEach((d, k) => groupsOf(d).forEach((g) => { const v = evenSteps(gender, region, at.length + k, g.length, vara); g.forEach((id, n) => out.set(id, v[n])); }));
    TABLES.set(key, out); return out;
}
/** Cuánto vale un club en Mi Club, o null si no es de esa región. */
export function evenLevel(sport: Sport, gender: Gender, region: Region, id: string, vara: Vara = 2): number | null {
    const q = sport === 'rugby' ? findClub(sport, id) : undefined;
    if (!q || q.gender !== gender || regionOf(id) !== region || !shapeOf(sport, gender, region)) return null;
    if (isApart(q, region)) return bajo(APART.at + ((levelCargado(sport, id) ?? APART.from) - APART.from) * APART.step, vara);
    return tableOf(gender, region, vara).get(id) ?? null;
}
/** Lo que vale cada puesto de una división de `n` clubes, del mejor al último. Una de más, abajo de la última, es la de Desarrollo. */
export function evenSteps(gender: Gender, region: Region, i: number, n: number, vara: Vara = 2): number[] {
    const { at: divs, grupos } = shapeOf('rugby', gender, region)!, l = europe(vara)[SAME[divs.length][i]], low = europe(vara).at(-1)!.at(-1)!, at = (k: number) => (n > 1 ? k / (n - 1) : 0), r = i - divs.length;
    if (grupos && !l) return Array.from({ length: n }, (_, k) => low - REG.gap - REG.step * Math.min(r, LEVELS) - REG.span * at(k));
    return Array.from({ length: n }, (_, k) => (l ? spot(l, at(k)) : low - 3 - 5 * at(k)));
}
/** De la escala de antes a esta: el promedio de cada división va al de la suya, y en el medio, parejo. `roof`: el tope de antes. */
export function evenMap(was: number[], now: number[], roof: number): (v: number) => number {
    const x = was.slice(); for (let i = 1; i < x.length; i++) x[i] = Math.min(x[i], x[i - 1] - 1);
    const a = [roof, ...x], b = [99, ...now];
    return (v) => { let i = a.findIndex((q) => v >= q); i = i < 0 ? a.length - 1 : Math.max(1, i); return clamp(b[i] + ((v - a[i]) * (b[i - 1] - b[i])) / (a[i - 1] - a[i]), 1, 99); };
}
/** El rango de una división, de 0 la Primera: el mejor y el último. */
export function evenBand(gender: Gender, region: Region, i: number, vara: Vara = 2): [number, number] { const l = evenSteps(gender, region, i, 10, vara); return [l[0], l[9]]; }
