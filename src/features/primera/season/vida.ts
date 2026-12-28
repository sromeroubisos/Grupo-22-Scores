/*
 * La historia de cada club de la pirámide propia: cuánto valía, en qué división estaba y cómo terminó cada temporada. Se
 * anota al cerrar el año, porque el nivel cambia y después no se puede saber. Los títulos salen del palmarés. Puro.
 */
import { finalOrder, levelOf, others, type Career } from './club.ts';
import { historial, type Palmares } from './palmares.ts';

/** Por club, de a cuatro: temporada, nivel, división y puesto. El puesto es 0 si no se sabe. */
export type Vidas = Record<string, number[]>;
/** De cuántas temporadas se guarda. */
export const KEEP_VIDA = 12;
export interface Anio { n: number; level: number; div: number; pos: number }

/** Suma la temporada que terminó. */
export function anotarVidas(c: Career): Vidas {
    const out: Vidas = {}, tours = others(c, true).filter((t) => t.group === 'tuya' && !t.knockout && !t.past), place = new Map<string, number>();
    for (const t of tours) t.rows.forEach((r, i) => place.set(r.id, i + 1));
    if (c.div >= 0) finalOrder(c).forEach((id, i) => place.set(id, i + 1));
    c.divs.forEach((ids, div) => ids.forEach((id) => {
        const was = (c.vidas?.[id] ?? []).filter((_, i, l) => l[i - (i % 4)] !== c.season);
        out[id] = [...was, c.season, Math.round(levelOf(c, id)), div, place.get(id) ?? 0].slice(-4 * KEEP_VIDA);
    }));
    // El que se fue de la pirámide conserva lo suyo, por si vuelve.
    for (const id of Object.keys(c.vidas ?? {}).sort()) if (!out[id] && c.season - c.vidas![id].at(-4)! < KEEP_VIDA) out[id] = c.vidas![id];
    return out;
}
export const vidaDe = (v: Vidas | undefined, id: string): Anio[] => { const l = v?.[id] ?? [], out: Anio[] = []; for (let i = 0; i + 3 < l.length; i += 4) out.push({ n: l[i], level: l[i + 1], div: l[i + 2], pos: l[i + 3] }); return out; };
/** En qué temporadas cambió de división: la que cerró antes de moverse. `div` es la de hoy. */
export function saltos(l: Anio[], div: number): { n: number; sube: boolean }[] {
    return l.flatMap((q, i) => { const next = l[i + 1] ? (l[i + 1].n === q.n + 1 ? l[i + 1].div : q.div) : div < 0 ? q.div : div; return next === q.div ? [] : [{ n: q.n, sube: next < q.div }]; });
}
/** Lo que ganó desde que empezó la carrera, lo más repetido primero. */
export function titulosDe(p: Palmares, id: string): { t: string; years: number[] }[] {
    return Object.values(p).map((t) => ({ t: t.n, years: historial(t).filter((q) => q.w === id).map((q) => q.n).sort((a, b) => a - b) })).filter((q) => q.years.length).sort((a, b) => b.years.length - a.years.length || a.t.localeCompare(b.t));
}
/** Si lo guardado se puede mostrar: lo usa la copia de seguridad. */
export const soundVidas = (v: unknown): boolean => v === undefined || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((l) => Array.isArray(l) && l.length % 4 === 0 && l.length <= 4 * KEEP_VIDA && l.every((q) => typeof q === 'number' && Number.isFinite(q))));
