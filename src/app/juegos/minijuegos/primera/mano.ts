/* Dónde le quedan cómodos los botones a cada uno. Es del dispositivo, como la cámara. Los corrimientos van en partes de
   la pantalla, no en píxeles: si la pantalla cambia de tamaño, quedan en el mismo lugar. */
export type Corrido = [/** Para la derecha. */ x: number, /** Para abajo. */ y: number, /** Tamaño: 1 es el de siempre. */ t: number];
export interface Mano { /** El stick a la derecha y los botones a la izquierda. */ zurdo: boolean; stick: [number, number]; /** Por momento del partido y por botón. */ btn: Record<string, Record<string, Corrido>> }
export const DE_FABRICA: Mano = { zurdo: false, stick: [0, 0], btn: {} };
export const CHICO = 0.7, GRANDE = 1.5;

/** Los pases y el drop están en el mismo lugar con la pelota en la mano y en el ruck: moverlos en uno los mueve en el otro. */
const IGUAL: Record<string, [string, string[]]> = { mio: ['pases', ['pl', 'pr', 'x2']] };
/** El zurdo ve todo en espejo, pero el pase a la izquierda sigue a la izquierda: los dos cambian de lugar entre ellos. */
export const lugarDe = (k: string, zurdo: boolean) => (zurdo && k === 'pl' ? 'pr' : zurdo && k === 'pr' ? 'pl' : k);
export function corridoDe(m: Mano, grip: string, k: string): Corrido {
    const q = lugarDe(k, m.zurdo), i = IGUAL[grip];
    return m.btn[grip]?.[q] ?? (i?.[1].includes(q) ? m.btn[i[0]]?.[q] : undefined) ?? [0, 0, 1];
}
/** Guarda el corrimiento de un botón en un momento del partido. */
export function correr(m: Mano, grip: string, k: string, c: Corrido): Mano {
    const q = lugarDe(k, m.zurdo), i = IGUAL[grip], g = i?.[1].includes(q) ? i[0] : grip;
    return { ...m, btn: { ...m.btn, [g]: { ...m.btn[g], [q]: [c[0], c[1], Math.min(GRANDE, Math.max(CHICO, c[2]))] } } };
}
export const tocada = (m: Mano) => m.zurdo || !!m.stick[0] || !!m.stick[1] || Object.values(m.btn).some((g) => Object.keys(g).length > 0);

/** Cuánto hay que correr una caja para que no se salga de la pantalla, ni de la franja de arriba ni de lo que se le pida. */
export function adentro(c: { x: number; y: number; w: number; h: number }, z: { x0: number; y0: number; x1: number; y1: number }): [number, number] {
    const eje = (a: number, l: number, lo: number, hi: number) => (l > hi - lo ? (lo + hi - l) / 2 - a : a < lo ? lo - a : a + l > hi ? hi - a - l : 0);
    return [eje(c.x, c.w, z.x0, z.x1), eje(c.y, c.h, z.y0, z.y1)];
}

const num = (v: unknown, lo: number, hi: number, si: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : si);
/** Lo guardado puede venir de otra versión: lo que no se entiende vuelve a su lugar. */
export function leerMano(v: unknown): Mano {
    const q = (v && typeof v === 'object' ? v : {}) as Partial<Mano>, btn: Mano['btn'] = {};
    for (const [g, l] of Object.entries(q.btn && typeof q.btn === 'object' ? q.btn : {})) {
        if (!l || typeof l !== 'object') continue;
        for (const [k, c] of Object.entries(l)) if (Array.isArray(c)) (btn[g] ??= {})[k] = [num(c[0], -1, 1, 0), num(c[1], -1, 1, 0), num(c[2], CHICO, GRANDE, 1)];
    }
    const t = Array.isArray(q.stick) ? q.stick : [];
    return { zurdo: q.zurdo === true, stick: [num(t[0], -1, 1, 0), num(t[1], -1, 1, 0)], btn };
}
