/*
 * CÓMO SE LLAMAN LOS CLUBES. El juego los nombra por su ciudad y sus colores: no usa la marca de ninguno. Quien quiera otros
 * nombres pone un complemento de la Comunidad: una lista de id → nombre y sigla, que queda solo en su dispositivo.
 *
 * Lo guardado se escribió con el nombre que tenía cada club ese día. El catálogo trae la huella del nombre de antes (un
 * número, no el nombre), y con eso una partida vieja reconoce a sus clubes y se pone al día sin cambiar ningún resultado. Puro.
 */
import { hashSeed } from '../../career/engine/random.ts';
import type { Sport } from './model.ts';

/** Id del club → nombre y sigla. */
export type Nombres = Readonly<Record<string, readonly [string, string]>>;
interface Ficha { name: string; short: string; /** La huella del nombre de antes. */ was: number; /** Un país: no cambia de nombre. */ sel: boolean }
const FICHAS: Record<Sport, Map<string, Ficha>> = { rugby: new Map(), hockey: new Map() }, PUESTOS: Record<Sport, Nombres> = { rugby: {}, hockey: {} };

/** Suma renglones del catálogo. Lo llama `model.ts` al armarse. */
export const anotar = (sport: Sport, rows: readonly string[]) => { for (const r of rows) { const f = r.split('|'); FICHAS[sport].set(f[0], { name: f[1], short: f[2], was: Number(f[10] ?? 0), sel: f[9] === 'sel' }); } };
/** El que está puesto. Undefined: va el del catálogo. */
export const puesto = (sport: Sport, id: string): readonly [string, string] | undefined => (Object.hasOwn(PUESTOS[sport], id) ? PUESTOS[sport][id] : undefined);
export const puestos = (sport: Sport): Nombres => PUESTOS[sport];
/** Cambia la lista. El catálogo se rehace aparte: `ponerNombres`, en `model.ts`. */
export const anotarPuestos = (sport: Sport, n: Nombres) => { PUESTOS[sport] = n; };
/** Si es un club del catálogo, que puede llevar otro nombre. */
export const seNombra = (sport: Sport, id: string): boolean => { const f = FICHAS[sport].get(id); return !!f && !f.sel; };
/** Cómo se llama hoy, si `name` es uno que tuvo antes. Undefined: ese nombre no es suyo, o es el que ya tiene. `antes`: los que se acaban de sacar. */
export function alDia(sport: Sport, id: string, name: string, antes: Nombres = {}): readonly [string, string] | undefined {
    const f = FICHAS[sport].get(id); if (!f || f.sel) return undefined;
    const now = puesto(sport, id) ?? [f.name, f.short] as const; if (now[0] === name) return undefined;
    return name === f.name || (f.was && hashSeed(name) === f.was) || (Object.hasOwn(antes, id) && antes[id][0] === name) ? now : undefined;
}
/** Algo guardado, con cada club como se llama hoy: los que llevan `id` y `name`, y los pares de id y nombre. El que alguien renombró a mano queda igual. Lo que no cambia es el mismo objeto. */
export function rebautizar<T>(sport: Sport, v: T, antes: Nombres = {}): T {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) {
        if (v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string') { const now = alDia(sport, v[0], v[1], antes); return now ? [v[0], now[0]] as T : v; }
        let hay = false; const out = v.map((x) => { const y = rebautizar(sport, x, antes); if (y !== x) hay = true; return y; }); return hay ? out as T : v;
    }
    // Un jugador no trae clubes adentro.
    const q = v as Record<string, unknown>; if (q.sk) return v;
    let out: Record<string, unknown> | null = null;
    for (const [k, x] of Object.entries(q)) { const y = rebautizar(sport, x, antes); if (y !== x) (out ??= { ...q })[k] = y; }
    const now = typeof q.id === 'string' && typeof q.name === 'string' ? alDia(sport, q.id, q.name, antes) : undefined;
    if (now) { out ??= { ...q }; out.name = now[0]; if (typeof q.short === 'string') out.short = now[1]; }
    return (out ?? v) as T;
}
