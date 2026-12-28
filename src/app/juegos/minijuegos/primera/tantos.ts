/*
 * El partido simulado contado en la pantalla: en qué minuto cae cada tanto. El resultado ya está guardado; acá se reparte
 * para mostrarlo, siempre igual para el mismo partido, y no se guarda ni suma a ninguna estadística. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../../../features/career/engine/random.ts';
import type { Sport } from '../../../../features/primera/data/model.ts';
import type { Result } from '../../../../features/primera/season/league.ts';

export interface Tanto { min: number; side: 0 | 1; kind: 'Try' | 'Conversión' | 'Penal' | 'Gol'; pts: number; /** Solo si quedó anotado quién fue. */ who?: string }
/** Los tries pueden faltar: entonces se elige una cuenta posible. */
export type Marcador = Pick<Result, 'h' | 'a' | 'hs' | 'as' | 'sc'> & { ht?: number; at?: number };

const mezclar = <T,>(l: T[], rng: Rng): T[] => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
/** Tries, conversiones y penales que dan justo ese total, o null si no hay forma. */
export function cuenta(total: number, tries: number | undefined, valor = 5): [number, number, number] | null {
    const con = (t: number): [number, number, number] | null => {
        const resto = total - t * valor; if (resto < 0) return null;
        // Lo común es convertir tres de cada cuatro: se prueba desde ahí para los costados.
        const c = Array.from({ length: t + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - t * 0.74) - Math.abs(b - t * 0.74) || b - a).find((q) => resto - q * 2 >= 0 && (resto - q * 2) % 3 === 0);
        return c === undefined ? null : [t, c, (resto - c * 2) / 3];
    };
    const justo = tries === undefined ? null : con(tries); if (justo) return justo;
    for (const t of Array.from({ length: Math.floor(total / valor) + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - total / 8.5) - Math.abs(b - total / 8.5) || a - b)) { const q = con(t); if (q) return q; }
    return null;
}
/** Los tantos en orden. Null si el marcador no se puede armar: ahí se muestra sin desglose. */
export function tantos(sport: Sport, r: Marcador, largo: number, valor = 5): Tanto[] | null {
    const rng = createRng(hashSeed(`simulado:${r.h}:${r.a}:${r.hs}-${r.as}`)), jugadas: Omit<Tanto, 'min'>[][] = [];
    for (const side of [0, 1] as const) {
        const total = side ? r.as : r.hs, hoja = r.sc?.[side] ?? [], autores = hoja.flatMap(([, name, n]) => Array<string>(n).fill(name));
        if (sport === 'hockey') { const l = autores.length === total ? mezclar(autores, rng) : []; for (let i = 0; i < total; i++) jugadas.push([{ side, kind: 'Gol', pts: 1, who: l[i] }]); continue; }
        const q = cuenta(total, side ? r.at : r.ht, valor); if (!q) return null;
        const [t, c, p] = q, l = autores.length === t ? mezclar(autores, rng) : [], pie = hoja.find(([, , n, pts]) => pts > n * 5)?.[1];
        const mios: Omit<Tanto, 'min'>[][] = Array.from({ length: t }, (_, i) => [{ side, kind: 'Try', pts: valor, who: l[i] }]);
        for (const j of mezclar(mios, rng).slice(0, c)) j.push({ side, kind: 'Conversión', pts: 2, who: pie });
        for (let i = 0; i < p; i++) mios.push([{ side, kind: 'Penal', pts: 3, who: pie }]);
        jugadas.push(...mios);
    }
    // Un minuto para cada jugada mientras alcancen. El primero y el último quedan libres.
    const libres = Array.from({ length: Math.max(1, largo - 2) }, (_, i) => i + 2); let bolsa: number[] = [];
    const mins = jugadas.map(() => { if (!bolsa.length) bolsa = mezclar(libres, rng); return bolsa.pop()!; }).sort((a, b) => a - b);
    return mezclar(jugadas, rng).flatMap((j, i) => j.map((q) => ({ ...q, min: mins[i] })));
}
