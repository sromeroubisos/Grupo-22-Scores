/*
 * Jugadas preparadas de los backs: cruz, redoble y salteo. Acá está la pizarra —quién hace qué, por dónde corre y cuánto le cree la
 * defensa— y nada más: funciones puras, sin sorteos ni reloj. El que tira los dados y mueve los cuerpos es el partido.
 */
import { clamp } from '../data/model.ts';
import { corre, rumbo, type Plan } from './dibujadas.ts';
import { DICE, type Id } from './pizarra.ts';

export type Jugada = 'cruz' | 'redoble' | 'salteo';
export const JUGADAS: Jugada[] = ['cruz', 'redoble', 'salteo'];
/** Lo que la pizarra mira de cada uno. */
interface Uno { i: number; num: number; x: number; z: number; vx: number; vz: number; lock: number }
/** Cuánto recuerda la defensa de cada una: sube uno al jugarla, baja al jugar otra y también ruck a ruck. */
export type Memoria = Record<Jugada, number> & Partial<Record<string, number>>;
export const sinMemoria = (): Memoria => ({ cruz: 0, redoble: 0, salteo: 0 });
/**
 * `s` es para qué costado va. `uno` recibe del nueve; `dos` es el que cruza, el que devuelve o el señuelo; `tres`, el que recibe el salteo.
 * `paso` 0 es todavía en la formación, 1 la tiene (o le llega a) `uno`, y 2, solo en el redoble, la tiene `dos`.
 */
/** Con `plan` es una dibujada: el paso es cuántos ya la recibieron, y `id` no cuenta. */
export interface Llamada { id: Jugada; plan?: Plan; team: 0 | 1; s: number; uno: number; dos: number; tres: number; paso: number; t: number; leida: number; /** Pidió el pase antes de que el otro terminara de pasar por atrás: sale apenas aparece. */ ya?: boolean }

/** Dónde espera cada uno, en metros desde la pelota: al costado y para atrás. Primero `uno`, después `dos` y `tres`. */
const LUGAR: Record<Jugada, [number, number][]> = {
    cruz: [[6.5, 5], [11.5, 4.8]],
    redoble: [[6.5, 5.8], [10.5, 7.4]],
    salteo: [[6.5, 5.2], [12.5, 6], [16.5, 8.4]],
};
/** Lo más que dura cada paso, en segundos: si no se soltó, ya es una corrida común. */
const VENCE = 2.4;
export const vencida = (j: Llamada) => j.paso > 0 && j.t > VENCE;

/**
 * Los que la juegan, del más cercano a la pelota al más abierto. Null si de ese lado no hay lugar o no alcanzan los backs. Si el costado
 * lo eligió el que juega (`pedido`), también cruzan los que estaban del otro. Al salteo, si falta uno, se suma el fullback.
 */
export function reparto(id: Jugada, backs: Uno[], b: { x: number; z: number }, s: number, at: number, room: number, pedido = false): [number, number, number] | null {
    const n = LUGAR[id].length, l = elige(n, LUGAR[id][n - 1][0], backs, b, s, at, room, pedido); return l && [l[0], l[1], l[2] ?? -1];
}
/** Los `n` que la juegan, con lugar para el que se para a `need` metros. */
export function elige(n: number, need: number, backs: Uno[], b: { x: number; z: number }, s: number, at: number, room: number, pedido = false): number[] | null {
    if (room < need * 0.72 + 2) return null;
    const l = backs.filter((q) => q.num !== 14 && (q.z - b.z) * s > (pedido ? -10 : -3) && Math.abs(q.z - b.z) < 34 && (b.x - q.x) * at > -1).sort((p, q) => Number(q.num === 9) - Number(p.num === 9) || Math.abs(p.z - b.z) - Math.abs(q.z - b.z) || p.i - q.i);
    const last = n > 2 && l.length === n - 1 && backs.find((q) => q.num === 14); if (last) l.push(last);
    return l.length < n ? null : l.slice(0, n).map((q) => q.i);
}
/** Lugar en la formación, al costado y para atrás. Con poca cancha se aprietan. */
export function lugar(j: Llamada, i: number, room: number): [number, number] | null {
    if (j.plan) { const n = j.plan.trio.indexOf(i), q = j.plan.d.de[n]; return i < 0 || !q ? null : [j.s * q[0] * j.plan.k, q[1]]; }
    const k = [j.uno, j.dos, j.tres].indexOf(i), l = LUGAR[j.id]; if (i < 0 || k < 0 || !l[k]) return null;
    return [j.s * l[k][0] * clamp((room - 2) / l[l.length - 1][0], 0.6, 1), l[k][1]];
}
/** A quién le toca ahora. */
export const sigue = (j: Llamada) => (j.plan ? j.plan.trio[j.plan.d.pases[j.paso]] : j.paso === 0 ? j.uno : j.id === 'salteo' ? j.tres : j.paso === 2 ? j.uno : j.dos);
/** En la cruz da igual qué lado se pida, porque el otro está pasando por atrás. En las demás, para el lado contrario es otro pase. */
export const pideJugada = (j: Llamada, side: number) => j.id === 'cruz' || !side || side === j.s;

/** El que sigue ya la tuvo: tiene que darle la vuelta al que la lleva. */
const vuelve = (j: Llamada) => !!j.plan && j.plan.d.pases.indexOf(j.plan.d.pases[j.paso]) < j.paso;
/** Si el que sigue ya la puede recibir: cuántos metros por atrás de la pelota y cuántos por afuera. En la vuelta del redoble, y en una dibujada al que ya la tuvo, alcanza con que esté pasando. */
export const listo = (j: Llamada, atras: number, afuera: number) => (j.plan ? atras > (vuelve(j) ? -0.7 : 0.1) : j.paso === 2 ? atras > -0.7 && afuera > -0.7 : atras > 0.1);

/** Hacia dónde corre el que la lleva si no se toca el stick: [adelante, para el costado de la jugada, a cuánto]. */
export function linea(j: Llamada, c?: Uno): [number, number, number] {
    // Si la tiene que devolver, afloja para que el otro alcance a pasarle por atrás.
    if (j.plan && c) { const r = rumbo(j.plan, j.s, c); return vuelve(j) ? [r[0], r[1], 0.5] : r; }
    if (j.id === 'cruz') return [0.62, 0.78, 0.85];
    if (j.id === 'redoble') return j.paso === 2 ? [1, 0, 0.5] : [0.4, 0.88, 0.8];
    return [0.94, 0.34, 0.85];
}
/** Por dónde corre cada uno de los otros mientras la lleva `c`: metros para atrás de la pelota y punto a lo ancho. Null: hace lo de siempre. */
export function carrera(j: Llamada, q: Uno, c: Uno): { back: number; z: number } | null {
    if (j.plan) return corre(j.plan, j.s, j.paso, q, c);
    const out = (q.z - c.z) * j.s, z = c.z + c.vz * 0.3;
    if (j.id === 'cruz' && j.paso === 1 && q.i === j.dos) return { back: out > 0.5 ? 0.8 : 0.5, z: z - j.s * (out > 0.5 ? 4 : 3) };
    // El que la dio pasa por atrás del que la tiene y aparece afuera.
    if (j.id === 'redoble' && j.paso === 1 && q.i === j.dos) return { back: 1.8, z: c.z + j.s * 3.6 };
    if (j.id === 'redoble' && j.paso === 2 && q.i === j.uno) return { back: out < 0 ? 2.8 : 1.2, z: z + j.s * (out < 0 ? 4.5 : 8) };
    // El señuelo entra derecho y pegado a la línea; el otro llega lanzado por afuera.
    if (j.id === 'salteo' && j.paso === 1 && q.i === j.dos) return { back: 0.3, z: c.z + j.s * 5.2 };
    if (j.id === 'salteo' && j.paso === 1 && q.i === j.tres) return { back: 3, z: c.z + j.s * 10 };
    return null;
}

/** Qué tan a tiempo salió, de 0 a 1: la marca del que la suelta tiene que estar encima pero no agarrándolo, y el que recibe, en su lugar. */
export function justo(j: Llamada, c: Uno, to: Uno, marca: number): number {
    const press = clamp((7.5 - marca) / 3.5, 0, 1) * clamp((marca - 0.6) / 0.9, 0, 1), lat = (to.z - c.z) * j.s;
    const lugar = j.id === 'cruz' ? 1 - clamp((Math.abs(lat) - 2) / 4, 0, 1) : j.id === 'redoble' && j.paso === 2 ? clamp(lat / 3, 0, 1) : 1;
    return press * 0.55 + lugar * 0.45;
}
/** A quién engaña cada pase: al que sigue al que la suelta en la cruz y en el redoble; al que mira al señuelo en el salteo. */
export const engano = (j: Llamada) => (j.id === 'salteo' ? j.dos : -1);
const CREE: Record<Jugada, number> = { cruz: 0.45, redoble: 0.68, salteo: 0.66 };
/** Cuántos segundos queda clavado el que la creyó. */
export const CLAVADO: Record<Jugada, number> = { cruz: 0.7, redoble: 0.65, salteo: 0.6 };
/** Hasta qué distancia del que engaña hay alguien para engañar, en metros. */
export const ALCANCE: Record<Jugada, number> = { cruz: 8, redoble: 6.5, salteo: 7 };
/**
 * Cuánto cree la jugada un defensor: manos contra marca, el momento, y lo que ya la vieron. `corre` es a cuánto va él para el costado de
 * la jugada: la cruz agarra a contrapié al que viene corriendo para afuera, y al que espera parado casi no le hace nada.
 */
export function cree(j: Llamada, man: number, def: number, tiempo: number, corre: number): number {
    return clamp(CREE[j.id] + (j.id === 'cruz' ? clamp((corre - 0.5) / 3, 0, 1) * 0.45 : 0) + (man - def) * 0.8 + (tiempo - 0.6) * 0.6 - j.leida * 0.22, 0.02, 0.85);
}
/** Lo que ya la conocen se paga también en el tackle al que la recibe, igual que chocar siempre: de 0 a 3. */
export const calcada = (leida: number) => clamp((leida - 0.4) * 0.9, 0, 3);
/** Cuántos segundos antes sale la defensa cuando ya la conoce. */
export const adelanto = (leida: number) => clamp(leida * 0.16, 0, 0.5);

/** La jugaron: esa queda más vista y las otras se van olvidando. */
export function anota(m: Memoria, id: string) { m[id] ??= 0; for (const k of Object.keys(m).sort()) m[k] = k === id ? Math.min(4, m[k]! + 1) : Math.max(0, m[k]! - 0.25); }
/** Pasó un ruck propio sin jugada: se van olvidando de a poco. */
export function olvida(m: Memoria) { for (const k of Object.keys(m).sort()) m[k] = Math.max(0, m[k]! - 0.1); }

/** Las tres, para elegir. La que ya usaste mucho lo dice. `vista` es cuánto recuerda la defensa de las que no son de los backs. */
export const opciones = (m: Memoria, ids: Id[] = JUGADAS, vista: (id: Id) => number = () => 0, dice: (id: Id) => [string, string] = (id) => DICE[id as Jugada]) => ids.map((id, i) => { const v = m[id as Jugada] ?? vista(id); return { id, label: dice(id)[0], hint: v >= 1.6 ? 'Ya la esperan' : v >= 0.7 ? 'Recién la vieron' : dice(id)[1], key: (['a', 'b', 'c'] as const)[i] }; });
