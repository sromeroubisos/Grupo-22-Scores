/*
 * El choque de un tackle, con las cuentas de un choque de verdad: dos cuerpos con su peso y su velocidad que quedan pegados.
 * De acá sale para dónde caen, cuántos metros corren juntos, quién ganó el golpe y qué clase de tackle fue. Funciones puras: sin sorteos ni reloj.
 */
import { clamp } from '../data/model.ts';

/** Lo que importa de cada uno en el momento del golpe. */
export interface Hitter { x: number; z: number; vx: number; vz: number; dir: number; num: number; fue: number; st: number }
/**
 * atras: lo frena y lo lleva para atrás · frena: cae donde lo agarraron · adelante: cae para adelante y gana metros ·
 * costado: le pega de costado y se van los dos para donde iban · cintura: lo alcanza de atrás y se le cuelga · tobillos: apenas le agarra los pies.
 */
export type Kind = 'atras' | 'frena' | 'adelante' | 'costado' | 'cintura' | 'tobillos';
export interface Crash {
    kind: Kind;
    /** Lo que corre el que la lleva desde el golpe hasta quedar quieto, en metros de cancha. */
    mx: number; mz: number;
    /** Quién ganó el golpe: 1 el que tacklea lo llevó puesto, -1 el que la lleva pasó por arriba. */
    won: number;
    /** De dónde vino el que tacklea, en grados desde donde corría el otro: 0 de frente, 90 de costado, 180 de atrás. */
    from: number;
    /** Cuánto cambia, contra un tackle común (1), la chance de pasarla cayendo y la de que se le caiga. */
    offload: number; spill: number;
}
/** Kilos, por puesto y por físico: un pilar pesa como un pilar aunque sea flojo. */
const KG = [112, 106, 114, 111, 110, 102, 100, 106, 79, 84, 86, 95, 93, 86, 86];
export const kilos = (num: number, fue: number) => (KG[num] ?? 95) * (0.86 + 0.22 * clamp(fue, 0, 1));
/** Segundos que siguen de largo, juntos, hasta terminar en el piso. */
const TRIP = 0.44;
/** Lo más que corren desde el golpe hasta quedar quietos, en metros. */
export const LEJOS = 1.5;
/** A cuánto queda del otro el que tacklea cuando terminan de caer, de centro a centro. */
export const PEGADO = 1.05;
/** Cuánto empuja cada uno con las piernas mientras dura el golpe, en m/s. */
const LEGS = { carry: 1.6, hit: 0.85 };

/** `at` es para dónde ataca el que la lleva (1 o -1), `pals` cuántos más lo agarran, `spent` cuánto lo tienen leído (0 a 4) y `crash` si venía a chocar. */
export function crash(c: Hitter, d: Hitter, o: { at: number; pals?: number; spent?: number; crash?: boolean }): Crash {
    const dx = c.x - d.x, dz = c.z - d.z, gap = Math.hypot(dx, dz) || 1, nx = dx / gap, nz = dz / gap, sc = Math.hypot(c.vx, c.vz), sd = Math.hypot(d.vx, d.vz);
    const ux = sc > 0.8 ? c.vx / sc : Math.cos(c.dir), uz = sc > 0.8 ? c.vz / sc : Math.sin(c.dir);
    const from = (Math.acos(clamp(-(nx * ux + nz * uz), -1, 1)) * 180) / Math.PI, mc = kilos(c.num, c.fue), md = kilos(d.num, d.fue) * (1 + 0.55 * (o.pals ?? 0)), M = mc + md;
    // Los pies: viene de atrás, corre menos que el otro y se tira porque se le va.
    const ankle = from > 105 && sd < sc - 0.4 && gap > 0.85, hold = ankle ? 0.35 : 1;
    // El que llega lanzado y derecho mete el cuerpo entero; el que espera parado, la mitad.
    const into = clamp((d.vx * nx + d.vz * nz) / 5, 0, 1), set = 0.45 + 0.55 * into;
    const push = LEGS.hit * (0.45 + d.fue) * set * (0.6 + 0.4 * d.st) * (1 + 0.35 * (o.pals ?? 0)) * hold, run = LEGS.carry * (0.45 + c.fue) * (0.6 + 0.4 * c.st) * (1 + (o.crash ? 0.35 : 0)) * (ankle ? 0.4 : 1);
    let vx = (mc * c.vx + md * hold * d.vx) / (mc + md * hold) + nx * push * (md / M) * 2 + o.at * run * (mc / M) * 2 * Math.max(0.35, ux * o.at);
    let vz = (mc * c.vz + md * hold * d.vz) / (mc + md * hold) + nz * push * (md / M) * 2;
    // Si chocan siempre igual, ya lo están esperando: cada vez gana menos, y a la cuarta no gana nada.
    if (o.spent) { if (vx * o.at > 0) vx *= Math.max(0, 1 - 0.24 * o.spent); vx -= o.at * 0.12 * o.spent; }
    // Más de esto no resbala nadie, por más lanzados que vengan.
    const v = Math.hypot(vx, vz), top = 5.4; if (v > top) { vx *= top / v; vz *= top / v; }
    const on = vx * ux + vz * uz, won = clamp((1.6 - on) / 3.2, -1, 1);
    const kind: Kind = ankle ? 'tobillos' : from > 118 ? 'cintura' : from > 52 ? 'costado' : on < -0.1 ? 'atras' : on < 1.7 ? 'frena' : 'adelante';
    const [offload, spill] = ({ atras: [0.35, 1.7], frena: [0.8, 1.2], adelante: [1.35, 0.75], costado: [1.2, 0.95], cintura: [1.25, 0.7], tobillos: [1.6, 0.6] } as const)[kind], two = o.pals ? 0.7 : 1;
    // Caen donde los agarran: un golpe flojo corre lo suyo y uno fuerte se frena contra el pasto, nunca más de `LEJOS`.
    const run0 = Math.hypot(vx, vz) * TRIP, para = (1 + (run0 / LEJOS) ** 6) ** (-1 / 6);
    return { kind, mx: vx * TRIP * para, mz: vz * TRIP * para, won, from, offload: offload * two, spill: spill * (o.pals ? 1.15 : 1) };
}

/** Cómo se le escapa: se zafa (ni lo toca), lo sacude y sigue más lento, o le agarra un pie y trastabilla. `side` es la finta que hizo (0 si fue a chocar). */
export type Miss = 'zafa' | 'sacude' | 'tropieza';
export function missed(c: Hitter, d: Hitter, trick: boolean): Miss {
    if (trick) return 'zafa';
    const dx = c.x - d.x, dz = c.z - d.z, gap = Math.hypot(dx, dz) || 1, sc = Math.hypot(c.vx, c.vz) || 1, along = -(dx * c.vx + dz * c.vz) / (gap * sc);
    return along < 0.1 ? 'tropieza' : along > 0.82 ? 'sacude' : 'zafa';
}
/** Lo que le queda de velocidad después de cada una. */
export const AFTER: Record<Miss, number> = { zafa: 0.93, sacude: 0.8, tropieza: 0.7 };

/** Qué tan bien llega a tacklear, de 0 a 1: a tiempo, de frente al que la lleva, con envión pero sin pasarse. */
export function shape(c: Hitter, d: Hitter): { v: number; why: 'bien' | 'lejos' | 'pasado' | 'parado' | 'cruzado' } {
    const dx = c.x - d.x, dz = c.z - d.z, gap = Math.hypot(dx, dz) || 1, sd = Math.hypot(d.vx, d.vz), face = (Math.cos(d.dir) * dx + Math.sin(d.dir) * dz) / gap;
    const near = 1 - clamp((gap - 1.35) / 0.95, 0, 1), square = clamp((face - 0.2) / 0.65, 0, 1), pace = sd < 2 ? 0.45 + sd * 0.27 : 1 - clamp((sd - 6.2) / 2.4, 0, 0.6), v = near * 0.4 + square * 0.35 + pace * 0.25;
    const why = v > 0.8 ? 'bien' : near < 0.55 ? 'lejos' : square < 0.55 ? 'cruzado' : sd < 1.4 ? 'parado' : sd > 7.2 ? 'pasado' : near < square ? 'lejos' : 'cruzado';
    return { v, why };
}
