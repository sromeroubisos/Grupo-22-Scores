/*
 * El ranking de copas: cuánto vale cada una por los ocho mejores que la juegan, y quién la ganó la última vez. Entran las
 * del mundo y las de la pirámide propia, también las que creó el usuario. No guarda nada. Puro y determinista.
 */
import { CLUBS, findClub } from '../data/model.ts';
import { extraName, idsIn, ME, others, yearOf, type Career } from './club.ts';
import { copasDe } from './copas.ts';
import { historial, palmaresDe } from './palmares.ts';
import { rankingClubes } from './ranking.ts';

export interface CopaRk { id: string; name: string; zone: string; /** De selecciones. */ sel: boolean; pts: number; pos: number; /** La juega el club. */ mia: boolean; /** El último que la ganó, por su id. */ campeon: string | null }
/** Cuántos de los que la juegan cuentan. */
const MEJORES = 8;
const hechas = new WeakMap<Career, CopaRk[]>();
/** Las copas de mayor a menor. El puesto es aparte para las de clubes y las de selecciones. */
export function rankingCopas(c: Career): CopaRk[] {
    let l = hechas.get(c); if (l) return l;
    const pts = new Map(rankingClubes(c).map((q) => [q.id, q.pts])), sels = new Map(CLUBS[c.sport].filter((q) => q.group === 'sel').map((q) => [q.id, q.level])), by = new Map<string, Omit<CopaRk, 'pos'>>();
    const ultimo = new Map<string, { n: number; w: string }>(); for (const t of Object.values(palmaresDe(c))) { const h = historial(t)[0]; if (h && h.n > (ultimo.get(t.n)?.n ?? 0)) ultimo.set(t.n, h); }
    const put = (id: string, name: string, zone: string, ids: readonly string[], sel: boolean) => {
        if (by.has(name) || ids.length < 3) return; const v = ids.map((q) => (sel ? sels.get(q) : pts.get(q)) ?? findClub(c.sport, q)?.level ?? 50).sort((a, b) => b - a).slice(0, MEJORES);
        by.set(name, { id, name, zone, sel, pts: v.reduce((a, b) => a + b, 0) / v.length, mia: ids.includes(ME) || (!!c.champs && name === extraName(c)), campeon: ultimo.get(name)?.w ?? null });
    };
    // Primero las propias: si una del mundo se llama igual, es la misma y esta tiene a los que la juegan de verdad.
    for (const [i, q] of (c.real?.cups ?? []).entries()) put(`propia-${i}`, q.name, c.real!.zone, idsIn(c, q), false);
    for (const t of others(c)) if (t.group === 'copa') put(t.id, t.name, t.zone, t.ids, false);
    for (const t of copasDe(yearOf(c))) if (!t.siete && !t.juv) put(t.id, t.name, t.zone === 'De un país' ? '' : t.zone, t.ids, !!t.sel);
    const n = { true: 0, false: 0 }; l = [...by.values()].sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name)).map((q) => ({ ...q, pos: ++n[`${q.sel}`] }));
    hechas.set(c, l); return l;
}
