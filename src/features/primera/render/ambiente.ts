/*
 * El pulso de la tribuna: cuánto se mueve y cuánto se oye según el partido. Se calla cuando se patea algo que puede
 * decidirlo, crece cuando el local se acerca, y en un clásico no para. No dibuja nada: son dos números por cuadro. Puro.
 */
import type { Side } from '../match/core.ts';

export interface Momento {
    /** Festejan un try o un gol, en vivo o en la repetición. */ fiesta: boolean; /** De quién fue. */ goza: Side | -1;
    /** Local menos visitante. */ dif: number; minuto: number; /** En juego, qué tan cerca del ingoal está la pelota, de 0 a 1, y quién ataca. */ avance: number; ataca: Side; /** Cuántos tantos van. */ tantos: number;
    /** La patada a los palos, mientras se prepara y mientras vuela. */ patea: { team: Side; vale: number } | null;
}
/** Lo que se ve y lo que se oye. `voz` por debajo de cero es silencio. */
export interface Pulso { hype: number; voz: number }
export const CALMA = 0.18, SILENCIO = -0.4;
const TARDE = 70;

/** Si esa patada empata o da vuelta el partido, y queda poco. */
export const decide = (m: Pick<Momento, 'dif' | 'minuto' | 'patea'>): boolean => { if (!m.patea || m.minuto < TARDE) return false; const d = m.patea.team ? -m.dif : m.dif; return d <= 0 && d + m.patea.vale >= 0; };

export function tribuna(clasico: boolean): (m: Momento, dt: number) => Pulso {
    let tantos = -1, dura = 0, de: Side | -1 = -1, decidia = false;
    return (m, dt) => {
        if (tantos < 0 || m.tantos < tantos) tantos = m.tantos;
        // Entró una patada: si era la que decidía, estalla como un try.
        if (m.tantos > tantos) { tantos = m.tantos; dura = decidia ? 4 : 1.4; de = m.goza; }
        if (m.patea) decidia = decide(m); else if (dura <= 0) decidia = false;
        dura -= dt;
        if (m.fiesta || dura > 0) { const quien = m.fiesta ? m.goza : de, k = m.fiesta || decidia ? 1 : 0.6; return { hype: k, voz: quien === 1 ? 0.45 * k : k }; }
        if (m.patea) return decidia ? { hype: 0, voz: SILENCIO } : { hype: 0.08, voz: -0.12 };
        const cerca = Math.max(0, Math.min(1, (m.avance - 0.55) / 0.4)), final = m.minuto >= TARDE && Math.abs(m.dif) <= 7 ? 0.12 : 0, v = CALMA + (clasico ? 0.16 : 0) + final + cerca * (m.ataca ? 0.1 : 0.3);
        return { hype: Math.min(0.75, v), voz: Math.min(0.8, v) };
    };
}
