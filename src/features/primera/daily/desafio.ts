/* El desafío del día: los últimos minutos de un partido real. Puro: el día lo pasa quien llama. */
import { apodos, limar } from '../data/apellidos.ts';
import { findClub, originalClub, ovrIn, SKILL_KEYS, toMatchTeam, type Club, type MatchTeam } from '../data/model.ts';
import type { LateStart, MatchOptions, Side } from '../match/core.ts';
import { HISTORIA } from './historia.ts';

type Tipo = 'fue' | 'cambia' | 'extra';
/** Día del calendario, fecha real, torneo, instancia, local, visitante, minuto, marcador en ese minuto, marcador final, con quién jugás, si hay que ganar (1) o alcanza con empatar (0), tipo y, si lo hubo, el tanto que lo resolvió. */
export type FilaHistoria = [string, string, string, string, string, string, number, number, number, number, number, number, number, Tipo] | [string, string, string, string, string, string, number, number, number, number, number, number, number, Tipo, string, string, number];

export interface Desafio {
    dia: string; fecha: string; torneo: string; home: Club; away: Club; minuto: number; marcador: [number, number]; final: [number, number]; vos: Side; ganar: boolean; tipo: Tipo; heroe: { que: string; quien: string; minuto: number } | null;
}

/** Lo que dura, en segundos reales de juego, lo que falta del partido. Después queda la última jugada. */
export const SEGUNDOS = 90;
/** Todos juegan con equipos del mismo nivel: gana el que juega mejor, no el que tiene mejor plantel. */
const NIVEL = 76;
/** Con el nombre y la camiseta que tiene hoy en este dispositivo: los del complemento o los retocados a mano. El resto es del catálogo, para que todos jueguen el mismo partido. */
const club = (id: string): Club | undefined => { const c = originalClub('rugby', id) ?? originalClub('rugby', `nat-${id}`), hoy = c && findClub('rugby', c.id); return c && hoy ? { ...c, name: hoy.name, short: hoy.short, kit: hoy.kit } : c; };
/** El que lo resolvió, como se leen los jugadores en el juego: con el complemento, el suyo; si no, el del juego. */
const jugador = (q: string) => { const last = q.replace(/^(?:\p{Lu}\.\s*)+/u, ''); return !last || Object.values(apodos()).some((v) => v.slice(v.indexOf('/') + 1) === last) ? q : limar(last); };
const filas = new Map(HISTORIA.map((f) => [f[0], f]));

/** `dia` es "AAAA-MM-DD". */
export function desafioDe(dia: string): Desafio | null {
    const f = filas.get(dia.slice(5)); if (!f) return null;
    const home = club(f[4]), away = club(f[5]); if (!home || !away) return null;
    return {
        dia, fecha: f[1], torneo: f[3] ? `${f[2]}, ${f[3]}` : f[2], home, away, minuto: f[6], marcador: [f[7], f[8]], final: [f[9], f[10]], vos: f[11] as Side, ganar: f[12] === 1, tipo: f[13],
        heroe: f.length > 14 ? { que: f[14]!, quien: jugador(f[15]!), minuto: f[16]! } : null,
    };
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function fechaLarga(f: string): string { const [y, m, d] = f.split('-').map(Number); return m ? `${d} de ${MESES[m - 1]} de ${y}` : String(y); }
const QUE: Record<string, string> = { try: 'un try', tp: 'un try penal', pen: 'un penal', drop: 'un drop', con: 'la conversión' };

/** Qué hay que lograr. */
export function objetivo(d: Desafio): string {
    const yo = d.marcador[d.vos], el = d.marcador[d.vos ? 0 : 1], falta = el - yo, quien = (d.vos ? d.away : d.home).name;
    const como = falta === 0 ? 'Están empatados' : `${quien} pierde por ${falta}`;
    return `${como}. ${d.ganar ? 'Pasá al frente' : 'Empatalo o pasá al frente'} y aguantá hasta el final.`;
}
/** Qué pasó de verdad. */
export function historia(d: Desafio): string {
    const [h, a] = d.final, w = h === a ? null : h > a ? d.home : d.away, res = `${Math.max(h, a)}-${Math.min(h, a)}`;
    if (d.tipo === 'extra') return `${w ? `Lo ganó ${w.name} ${res}` : `Terminó ${res}`}. Acá se juegan unos minutos más.`;
    if (d.tipo === 'cambia') return `En la cancha ${w ? `ganó ${w.name} ${res}` : `terminó ${res}`}. Cambiá la historia.`;
    const fin = w ? `ganó ${w.name} ${res}` : `terminó ${res}`, q = d.heroe;
    return q ? `En la cancha lo resolvió ${QUE[q.que]}${q.quien ? ` de ${q.quien}` : ''} a los ${q.minuto}: ${fin}.` : `En la cancha lo dio vuelta en el final: ${fin}.`;
}

/** Lo que dejó un intento. `dif`: la diferencia al final. `ms`: cuándo lo logró por primera vez. `arriba`: cuánto tiempo lo tuvo logrado, en total. */
export interface Intento { dif: number; ms: number; arriba: number }
export const TOPE_MS = 600_000, PISO_MS = 3_000, TOPE_DIF = 60;
/** Vale lo que dice el marcador cuando termina el partido, no antes. */
export const cumple = (d: Desafio, dif: number) => dif >= (d.ganar ? 1 : 0);
/**
 * Cumplido: 400, hasta 300 más por lo rápido que lo lograste y hasta 300 por la diferencia final. Si se te
 * escapó, suma nada más lo que aguantaste arriba. Sin haberlo logrado nunca, cero.
 */
export function puntos(d: Desafio, r: Intento): number {
    if (!cumple(d, r.dif)) return Math.min(200, Math.round((r.arriba / 1000) * 3));
    return 400 + Math.round(Math.max(0, Math.min(300, 315 - (r.ms / 1000) * 3))) + Math.max(0, Math.min(300, r.dif * 20));
}

/** El plantel de hoy, llevado al mismo nivel para los dos. No usa los retoques hechos a mano. */
function parejo(c: Club): MatchTeam {
    const t = toMatchTeam('rugby', { ...c, squad: undefined }, NIVEL), xv = t.players.slice(0, 15), by = NIVEL - xv.reduce((v, p) => v + ovrIn(p.sk, p.pos), 0) / xv.length;
    return { ...t, players: t.players.map((p) => ({ ...p, energy: 100, inj: 0, sk: Object.fromEntries(SKILL_KEYS.map((k) => [k, Math.max(20, Math.min(97, p.sk[k] + by))])) as typeof p.sk })) as MatchTeam['players'] };
}
/** Todo lo que necesita el partido. La misma fecha da siempre el mismo partido. */
export function armar(d: Desafio): { home: MatchTeam; away: MatchTeam; opt: MatchOptions & { start: LateStart } } {
    let h = 2166136261; for (const ch of d.dia) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const falta = d.marcador[d.vos ? 0 : 1] - d.marcador[d.vos], from = (['ruck', 'line', 'scrum'] as const)[h % 3];
    return {
        home: parejo(d.home), away: parejo(d.away),
        opt: {
            seed: h >>> 1, seconds: (SEGUNDOS * 80) / (80 - d.minuto), difficulty: 'dificil', human: d.vos,
            // Con tres puntos alcanza un penal o un drop: se arranca más lejos.
            start: { minute: d.minuto, score: [...d.marcador], poss: d.vos, from, x: falta <= 3 ? -14 : from === 'scrum' ? -8 : 2, z: (h >>> 4) % 2 ? 9 : -9, need: d.ganar ? 1 : 0 },
        },
    };
}
