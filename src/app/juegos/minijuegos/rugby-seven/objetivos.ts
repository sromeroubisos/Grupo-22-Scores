/*
 * El objetivo del partido: algo concreto para cumplir además del resultado.
 *
 * Sale del nivel de los dos equipos y de la duración (contra uno mucho más fuerte no se pide ganar por
 * quince) y se controla con el relato del partido, el mismo que alimenta a los goleadores. Con la misma
 * semilla sale siempre el mismo: recargar la página no lo cambia.
 */

import type { MatchEvent } from './engine';

export type ObjectiveKind = 'win' | 'winBy' | 'loseBy' | 'tries' | 'against' | 'conv' | 'drop' | 'first' | 'tackles';

export interface Objective {
    kind: ObjectiveKind;
    n: number;
    text: string;
}

export interface ObjectiveState {
    status: 'live' | 'ok' | 'fail';
    /** El avance, en corto ("2/3"). */
    progress?: string;
}

/** Azar con semilla: mismo texto, mismos números. */
export function seededRand(seed: string): () => number {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    let a = h >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const TEXT: Record<ObjectiveKind, (n: number) => string> = {
    win: () => 'Ganá el partido',
    winBy: (n) => `Ganá por ${n} puntos o más`,
    loseBy: (n) => `Ganá, empatá o perdé por menos de ${n}`,
    tries: (n) => (n === 1 ? 'Apoyá un try' : `Apoyá ${n} tries`),
    against: (n) => (n === 0 ? 'Que no te apoyen tries' : n === 1 ? 'Que te apoyen un try como mucho' : `Que te apoyen ${n} tries como mucho`),
    conv: (n) => (n === 1 ? 'Convertí un try' : `Convertí ${n} tries`),
    drop: () => 'Meté un drop',
    first: () => 'Apoyá el primer try del partido',
    tackles: (n) => `Hacé ${n} tackles`,
};

export const objective = (kind: ObjectiveKind, n = 0): Objective => ({ kind, n, text: TEXT[kind](n) });

/** Un objetivo para este cruce. `gap`: cuánto más fuerte es el rival (negativo: el fuerte sos vos). */
export function pickObjective(seed: string, minutes: number, gap: number): Objective {
    const rand = seededRand(`objetivo:${seed}`);
    const big = minutes >= 7 ? 2 : minutes >= 5 ? 1 : 0;
    const pool: Objective[] =
        gap > 14
            ? [objective('loseBy', 15), objective('tries', 1 + Math.min(1, big)), objective('tackles', 6 + big * 3), objective('conv', 1), objective('against', 3 + big)]
            : gap < -14
              ? [objective('winBy', 12 + big * 3), objective('tries', 3 + big), objective('against', 1), objective('conv', 2 + Math.min(1, big)), objective('drop')]
              : [objective('win'), objective('winBy', 7), objective('tries', 2 + big), objective('against', 1 + big), objective('conv', 1 + Math.min(1, big)), objective('first'), objective('tackles', 7 + big * 3), objective('drop')];
    return pool[Math.floor(rand() * pool.length)];
}

/** Cómo va el objetivo con lo jugado hasta acá. El lado 0 es siempre el del usuario. */
export function objectiveState(o: Objective, log: MatchEvent[], score: [number, number], ended: boolean): ObjectiveState {
    const count = (side: 0 | 1, kind: string) => log.filter((e) => e.side === side && e.stat?.kind === kind).length;
    const atEnd = (ok: boolean): ObjectiveState => ({ status: ended ? (ok ? 'ok' : 'fail') : 'live' });
    const reach = (have: number): ObjectiveState => ({ status: have >= o.n ? 'ok' : ended ? 'fail' : 'live', progress: `${Math.min(have, o.n)}/${o.n}` });
    const diff = score[0] - score[1];
    switch (o.kind) {
        case 'win':
            return atEnd(diff > 0);
        case 'winBy':
            return { ...atEnd(diff >= o.n), progress: `${diff > 0 ? '+' : ''}${diff}` };
        case 'loseBy':
            return { ...atEnd(diff > -o.n), progress: `${diff > 0 ? '+' : ''}${diff}` };
        case 'tries':
            return reach(count(0, 'try'));
        case 'conv':
            return reach(count(0, 'conv'));
        case 'tackles':
            return reach(count(0, 'tackle'));
        case 'drop':
            return { status: count(0, 'drop') > 0 ? 'ok' : ended ? 'fail' : 'live' };
        case 'against': {
            const got = count(1, 'try');
            return { status: got > o.n ? 'fail' : ended ? 'ok' : 'live', progress: `${got}/${o.n}` };
        }
        case 'first': {
            const first = log.find((e) => e.stat?.kind === 'try');
            return { status: first ? (first.side === 0 ? 'ok' : 'fail') : ended ? 'fail' : 'live' };
        }
    }
}
