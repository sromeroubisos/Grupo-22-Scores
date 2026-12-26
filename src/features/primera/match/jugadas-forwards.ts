/*
 * Las jugadas preparadas de los forwards: el ocho que sale del scrum con el nueve al lado, el grupo de tres que choca desde el
 * ruck y el que se desprende por el costado del maul. Se piden con el botón de siempre y el stick a un costado: sin stick, o
 * hacia adelante, ese botón hace lo mismo que antes. Funciones puras: sin sorteos ni reloj. El partido las llama desde `rugby.ts`.
 */
import { clamp } from '../data/model.ts';
import type { Crash } from './choque.ts';
import type { Body, Input, Side } from './core.ts';

export type Jugada = 'ocho' | 'grupo' | 'costado';
/** Una jugada en curso. Mientras `va` es falso se está armando alrededor del ruck. */
export interface Preparada {
    cual: Jugada; team: Side; /** Para qué lado de la cancha, en z. */ lado: number;
    /** El que la lleva, y los que van pegados a él. */ quien: number; con: number[];
    /** Cuánto la esperaba la defensa, de 0 a 3: la misma escala que el pick and go repetido. */ leida: number;
    va: boolean; /** El ruck desde donde se pidió: si ya es otro, no vale. */ de: unknown;
}
/** Lo que un equipo ya mostró: cuántas veces y cuántos tackles llevaba hechos el rival en ese momento. */
export interface Vista { n: number; al: number }
export type Vistas = Partial<Record<Jugada, Vista>>;

/** Qué parte se acuerda la defensa por cada tackle que hace después. Al ruck se vuelve enseguida; scrums y mauls hay pocos, y se recuerdan más. */
const MEMORIA: Record<Jugada, number> = { ocho: 0.96, grupo: 0.72, costado: 0.96 };
/** Cuánto la esperan ahora, de 0 (nunca la vieron, o ya se olvidaron) a 3. */
export function leida(v: Vistas, j: Jugada, tackles: number): number {
    const q = v[j]; return q ? clamp(q.n * MEMORIA[j] ** Math.max(0, tackles - q.al), 0, 3) : 0;
}
/** La memoria después de pedirla una vez más. */
export const mostrada = (v: Vistas, j: Jugada, tackles: number): Vistas => ({ ...v, [j]: { n: leida(v, j, tackles) + 1, al: tackles } });

/** Para qué costado se pide: el stick tiene que ir bien de lado. En diagonal, derecho o suelto, nada (0). */
export const costado = (i: Pick<Input, 'mx' | 'mz'>): number => (Math.abs(i.mz) > 0.45 && Math.abs(i.mz) > Math.abs(i.mx) * 1.2 ? Math.sign(i.mz) : 0);

/** Segundos libres que le quedan al que sale, de los `todo` que tiene la primera vez, y nunca menos de `piso`. */
export const libre = (todo: number, piso: number, sabe: number) => Math.max(piso, todo - 0.4 * sabe);

/* ---------- el grupo de tres ---------- */
/** Dónde se paran, en metros desde el ruck: al costado y para atrás. La punta adelante y los otros dos a los hombros, el de adentro primero. */
const LUGAR: [number, number][] = [[6.4, 3], [5.4, 3.7], [7.4, 3.7]];
/** Lo más lejos que puede estar uno para llegar a armarlo, lo que tiene que quedar de cancha de ese lado y cuánto los espera el nueve. */
const GRUPO = { lejos: 15, raya: 9.5, espera: 1.1 };
/** El grupo que se puede armar para un lado, con los forwards libres que haya: primero la punta, el más fuerte. Null si no llegan tres. */
export function grupo(l: Body[], b: { x: number; z: number }, lado: number, at: number, W: number): Body[] | null {
    if (W - b.z * lado < GRUPO.raya) return null;
    const x = b.x - at * LUGAR[0][1], z = b.z + lado * LUGAR[0][0], far = (q: Body) => Math.hypot(q.x - x, q.z - z);
    const tres = l.filter((q) => far(q) < GRUPO.lejos).sort((p, q) => far(p) - far(q) || p.i - q.i).slice(0, 3); if (tres.length < 3) return null;
    const punta = tres.slice().sort((p, q) => q.fue * 0.8 + q.res * 0.2 - p.fue * 0.8 - p.res * 0.2 || p.i - q.i)[0];
    return [punta, ...tres.filter((q) => q !== punta).sort((p, q) => (p.z - q.z) * lado || p.i - q.i)];
}
/** El lugar del `n`-ésimo del grupo: al costado y para atrás del ruck. */
export const lugar = (n: number, lado: number): [number, number] => [LUGAR[n][0] * lado, LUGAR[n][1]];
/** Ya están parados, o el nueve no espera más. `d` es cuánto le falta a cada uno. */
export const listos = (d: number[], pt: number) => pt > GRUPO.espera || d.every((v, n) => v < (n ? 2.2 : 1.3));

/* ---------- los que van pegados ---------- */
/** Segundos libres del ocho que sale con el nueve abierto: menos que solo, porque son dos los que se mueven y se ve antes. */
export const OCHO = { libre: 0.7 };
/** Dónde corren los que acompañan al que la lleva: metros para atrás y al costado. El nueve del ocho va abierto, listo para el pase; el resto, a los hombros. */
export function hombro(j: Jugada, n: number, lado: number): [number, number] {
    if (j === 'grupo') return [1.05, lado * (n ? 0.8 : -0.8)];
    if (j === 'ocho') return n ? [1.3, -lado * 0.9] : [1.7, lado * 3];
    return [1.2, -lado * 0.9];
}
/** Cuánto se adelantan al que la lleva para no quedarse atrás corriendo, en segundos, y con qué velocidad arrancan. */
export const PAR = 0.42, PIQUE = 2.6;
/** Metros que suma cada uno que empuja desde atrás en el choque, y lo más que se puede avanzar en uno. Cuenta el que llega con él, a `cerca` metros. */
const EMPUJE = 0.5, TOPE = 2.4;
export const JUNTO = { cerca: 2.6 };
/** El choque con `juntos` compañeros agarrados al que la lleva: caen más adelante y se cae menos la pelota. Si ya lo esperaban, casi no suma. */
export function empujar(h: Crash, at: number, juntos: number, sabe: number): Crash {
    if (!juntos) return h;
    const ahead = h.mx * at, mas = Math.max(ahead, Math.min(TOPE, ahead + juntos * EMPUJE * Math.max(0, 1 - 0.4 * sabe)));
    return { ...h, mx: mas * at, kind: h.kind === 'atras' && mas > 0 ? 'frena' : h.kind, spill: h.spill * 0.8 ** juntos };
}

/* ---------- por el costado del maul ---------- */
/** Segundos que lo dejan salir y que tardan en soltarse los que estaban empujando. Y lo que tiene que quedar de cancha de ese lado. */
export const MAUL = { libre: 0.55, piso: 0.3, atados: 0.75, raya: 5 };
