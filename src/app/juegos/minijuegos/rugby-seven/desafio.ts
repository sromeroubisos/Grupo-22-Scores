/*
 * El desafío del día: un partido con equipos, dificultad y objetivo ya puestos, el mismo para todos.
 *
 * Sale de la fecha del dispositivo, sin pedirle nada al servidor: anda sin conexión. Se puede intentar
 * las veces que haga falta; cuenta una sola vez por día y la racha se corta si se saltea uno. La racha
 * vive en el dispositivo.
 */

import { CLASICOS } from './clasicos';
import { NATIONS } from './nations';
import { objective, seededRand, type Objective } from './objetivos';
import type { Difficulty, Duration } from './teams';

export interface Desafio {
    day: string;
    /** Con quién juega el usuario y contra quién (ids). */
    me: string;
    rival: string;
    difficulty: Difficulty;
    minutes: Duration;
    objective: Objective;
    /** Qué clase de partido es, para la tarjeta. */
    label: string;
}

export interface DesafioRecord {
    v: 1;
    /** Último día cumplido (AAAA-MM-DD). */
    last: string | null;
    streak: number;
    best: number;
    total: number;
}

const KEY = 'g22-rugby-seven-desafio';
const EMPTY: DesafioRecord = { v: 1, last: null, streak: 0, best: 0, total: 0 };

/** La fecha local como AAAA-MM-DD; `back` días atrás. */
export function dayKey(back = 0): string {
    const d = new Date();
    d.setDate(d.getDate() - back);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function desafioOf(day: string): Desafio {
    const rand = seededRand(`desafio:${day}`);
    const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)];
    const kind = pick(['clasico', 'potencias', 'batacazo', 'potencias'] as const);
    // Estable: por nivel y, a igual nivel, por id.
    const ranked = [...NATIONS].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.id.localeCompare(b.id));
    if (kind === 'clasico') {
        const c = pick(CLASICOS);
        const flip = rand() < 0.5;
        return {
            day, me: flip ? c.b : c.a, rival: flip ? c.a : c.b, difficulty: pick(['normal', 'dificil'] as const), minutes: 3,
            objective: pick([objective('win'), objective('winBy', 7), objective('tries', 3), objective('conv', 2), objective('first')]), label: c.name ?? 'Clásico',
        };
    }
    if (kind === 'batacazo') {
        // Una selección de mitad de tabla contra una potencia.
        const me = ranked[14 + Math.floor(rand() * 10)];
        const rival = ranked[Math.floor(rand() * 8)];
        return { day, me: me.id, rival: rival.id, difficulty: 'normal', minutes: 3, objective: pick([objective('win'), objective('loseBy', 8), objective('tries', 2), objective('against', 2)]), label: 'Batacazo' };
    }
    const me = Math.floor(rand() * 10);
    const other = (me + 1 + Math.floor(rand() * 9)) % 10;
    return {
        day, me: ranked[me].id, rival: ranked[other].id, difficulty: pick(['normal', 'dificil', 'leyenda'] as const), minutes: 3,
        objective: pick([objective('win'), objective('winBy', 5), objective('tries', 3), objective('against', 1), objective('drop'), objective('tackles', 8)]), label: 'Duelo de potencias',
    };
}

export function loadDesafio(): DesafioRecord {
    try {
        const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as DesafioRecord | null;
        return v && v.v === 1 && typeof v.streak === 'number' ? { ...EMPTY, ...v } : EMPTY;
    } catch {
        return EMPTY;
    }
}

/** La racha de hoy: si ayer no se cumplió (ni hoy), arranca de cero. */
export const liveStreak = (r: DesafioRecord) => (r.last === dayKey() || r.last === dayKey(1) ? r.streak : 0);

/** Anota el desafío cumplido. Una sola vez por día. */
export function winDesafio(day: string): DesafioRecord {
    const r = loadDesafio();
    if (r.last === day) return r;
    const streak = liveStreak(r) + 1;
    const next: DesafioRecord = { v: 1, last: day, streak, best: Math.max(r.best, streak), total: r.total + 1 };
    try {
        localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
        // Sin localStorage: vale para esta visita.
    }
    return next;
}
