/*
 * Mudar una partida de Mi Club: cambiar unos clubes por otros en todos los lugares donde aparecen. Puro.
 */
import type { Club } from '../data/model.ts';
import type { Result } from './league.ts';

/** Lo que no se toca: de qué club vino cada jugador y cómo terminó cada copa es historia, y `open` guarda la temporada como empezó. */
const KEEP = new Set(['squad', 'market', 'files', 'ut', 'p', 'open', 'rec', 'done', 'tell', 'album']);
/** Una copia con los ids cambiados, sean un valor o el nombre de un campo. */
export function swapIds<T>(x: T, to: Map<string, string>): T {
    const go = (v: unknown): unknown => {
        if (typeof v === 'string') return to.get(v) ?? v;
        if (Array.isArray(v)) return v.map(go);
        if (!v || typeof v !== 'object') return v;
        return Object.fromEntries(Object.entries(v).map(([k, q]) => [to.get(k) ?? k, KEEP.has(k) ? q : go(q)]));
    };
    return go(x) as T;
}
export const flip = (to: Map<string, string>) => new Map([...to].map(([a, b]): [string, string] => [b, a]));
/** A cada uno de los que se van, el libre de nivel más parecido. Del más fuerte al más flojo, sin repetir. */
export function pairUp(out: string[], free: Club[], level: (id: string) => number): Map<string, string> {
    const left = free.map((c) => c.id).sort(), to = new Map<string, string>();
    for (const id of out.slice().sort((a, b) => level(b) - level(a) || a.localeCompare(b))) {
        const want = level(id); let k = 0;
        left.forEach((q, i) => { if (Math.abs(level(q) - want) < Math.abs(level(left[k]) - want)) k = i; });
        if (left.length) to.set(id, left.splice(k, 1)[0]);
    }
    return to;
}
/** En los partidos ya jugados, el rival cambió de gente: quién le anotó y lo que hizo cada uno se reparten de nuevo. El marcador no se toca. */
export function clearSheets(l: Result[], moved: Set<string>) { for (const r of l) { if (r.sc) r.sc = [moved.has(r.h) ? null : r.sc[0], moved.has(r.a) ? null : r.sc[1]]; for (const k of ['nu', 'nr'] as const) if (r[k] && moved.has(r[k]!.s ? r.a : r.h)) delete r[k]; } }
/** Los nombres de los que se fueron, cambiados en un texto. */
export function swapNames(text: string, names: Map<string, string>): string {
    const l = [...names.keys()].sort((a, b) => b.length - a.length || a.localeCompare(b)).map((q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return l.length ? text.replace(new RegExp(l.join('|'), 'g'), (q) => names.get(q) ?? q) : text;
}
