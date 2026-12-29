/*
 * LA GENTE DE UNA PARTIDA DE ANTES: se guardó con el apellido que tenía cada uno ese día. Si con una vocal cambiada es uno de
 * los planteles, pasa a llamarse como hoy; con la misma cara, los mismos números y el mismo id. El que ya está al día, el
 * inventado y el que alguien nombró a mano quedan igual. Puro.
 */
import { limar } from './apellidos.ts';
import { todosLosDeAbajo } from './bajo.ts';
import { LEGENDS } from './legends.ts';
import { EPOCA_SQUADS } from './squads.epoca.generated.ts';
import { allSquads } from './squads.ts';
import { TOP_100 } from './top.ts';

let known: Set<string> | null = null;
const CORTO = /^\p{L}\d*$/u;
/** El apellido de hoy. Undefined: no hay nada que cambiar. */
function hoy(first: string, last: string): string | undefined {
    if (!CORTO.test(first)) return undefined;
    // Una carta del mercado lleva la inicial sin el número.
    if (!known) {
        known = new Set(); const add = (f: string, l: string) => { known!.add(`${f}/${l}`).add(`${f[0]}/${l}`); };
        for (const q of [...allSquads(), ...LEGENDS, ...TOP_100]) add(q.first, q.last);
        for (const [f, l] of todosLosDeAbajo()) add(f, l);
        for (const t of Object.values(EPOCA_SQUADS)) for (const row of Object.values(t)) for (const q of row.split(/[,;]/)) { const [f, l] = q.split('/'); if (l) add(f, l); }
    }
    if (known.has(`${first}/${last}`)) return undefined;
    const now = limar(last); return known.has(`${first}/${now}`) ? now : undefined;
}
const junto = (t: unknown): unknown => { if (typeof t !== 'string') return t; const i = t.indexOf(' '), now = i > 0 ? hoy(t.slice(0, i), t.slice(i + 1)) : undefined; return now ? `${t.slice(0, i)} ${now}` : t; };
/** Los que ya no están en su club: "inicial apellido", en una lista o por club. */
const idos = (v: unknown): unknown => (Array.isArray(v) ? igual(v, v.map(junto)) : v && typeof v === 'object' ? campos(v as Record<string, unknown>, (_, x) => idos(x)) : v);
const igual = (was: unknown[], now: unknown[]) => (now.some((x, i) => x !== was[i]) ? now : was);
function campos(q: Record<string, unknown>, f: (k: string, x: unknown) => unknown): Record<string, unknown> {
    let out: Record<string, unknown> | null = null; for (const [k, x] of Object.entries(q)) { const y = f(k, x); if (y !== x) (out ??= { ...q })[k] = y; } return out ?? q;
}
/** Algo guardado, con cada jugador como se llama hoy. Lo que no cambia es el mismo objeto. */
export function genteAlDia<T>(v: T): T {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return igual(v, v.map(genteAlDia)) as T;
    const q = v as Record<string, unknown>;
    if (q.sk && typeof q.first === 'string' && typeof q.last === 'string') {
        if (Array.isArray(q.aka)) { const [f, l] = q.aka as [string, string], now = hoy(f, l); return now ? { ...q, aka: [f, now] } as T : v; }
        const now = q.ini ? undefined : hoy(q.first, q.last); return now ? { ...q, last: now } as T : v;
    }
    // Uno que se está ojeando.
    if (typeof q.f === 'string' && typeof q.l === 'string' && typeof q.club === 'string') { const now = hoy(q.f, q.l); return now ? { ...q, l: now } as T : v; }
    return campos(q, (k, x) => (k === 'gone' ? idos(x) : genteAlDia(x))) as T;
}
