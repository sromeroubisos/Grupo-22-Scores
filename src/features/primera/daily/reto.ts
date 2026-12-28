/*
 * Desafiar a un amigo: el enlace lleva adentro el partido y el resultado que hay que superar. No pasa por ningún
 * servidor. Los dos juegan con los mismos equipos, sin retoques, y con el mismo sorteo. Puro.
 */
import { CLUBS, findClub, originalClub, toMatchTeam, toSevenTeam, type Club, type MatchTeam, type Sport } from '../data/model.ts';
import { difficultiesOf, type Difficulty } from '../match/core.ts';
import { limpio, valido } from './nombre.ts';

export interface Reto {
    sport: Sport; seven: boolean; home: string; away: string; /** Con quién se juega. */ side: 0 | 1; seed: number; difficulty: Difficulty; seconds: number; lluvia: boolean;
    /** Lo que hizo el que desafía, local y visitante. */ score: [number, number]; /** Cómo se llama. Vacío si no puso nombre. */ de: string;
}
const V = '1', TOPE = 200;
/** En el enlace cada club va con una clave, no con su nombre interno. Es fija: cambiarla rompe los enlaces ya mandados. */
export const clave = (id: string): string => { let h = 2166136261; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
const deClave = (sport: Sport, q: string): string => CLUBS[sport].find((c) => clave(c.id) === q)?.id ?? '';
/** El club como viene en el juego, con el nombre y la camiseta de este dispositivo. */
const club = (sport: Sport, id: string): Club | undefined => { const c = originalClub(sport, id), hoy = c && findClub(sport, id); return c && hoy ? { ...c, name: hoy.name, short: hoy.short, kit: hoy.kit } : c; };
/** Si el otro va a tener el mismo club: los armados o retocados a mano no viajan en el enlace. */
export function viaja(sport: Sport, c: Club): boolean { const o = originalClub(sport, c.id); return !!o && !c.squad && c.level === o.level && JSON.stringify(c.tactics) === JSON.stringify(o.tactics); }

export const codificar = (r: Reto): string => [V, r.sport === 'rugby' ? 'r' : 'h', r.seven ? 1 : 0, clave(r.home), clave(r.away), r.side, r.seed.toString(36), r.difficulty, r.seconds, r.lluvia ? 1 : 0, r.score[0], r.score[1], encodeURIComponent(valido(r.de) ? limpio(r.de) : '')].join('~');
/** Lo que trae el enlace, o null si no se entiende. Llega de afuera: se revisa todo. */
export function leerReto(code: string): Reto | null {
    const l = code.split('~'); if (l.length !== 13 || l[0] !== V) return null;
    const sport: Sport | null = l[1] === 'r' ? 'rugby' : l[1] === 'h' ? 'hockey' : null, ent = (q: string, a: number, b: number) => (/^\d{1,4}$/.test(q) && Number(q) >= a && Number(q) <= b ? Number(q) : null); if (!sport) return null;
    const [seven, side, lluvia] = [l[2], l[5], l[9]].map((q) => ent(q, 0, 1)), seconds = ent(l[8], 60, 3600), a = ent(l[10], 0, TOPE), b = ent(l[11], 0, TOPE), seed = /^[0-9a-z]{1,7}$/.test(l[6]) ? parseInt(l[6], 36) : NaN, difficulty = difficultiesOf(sport).find((q) => q.id === l[7])?.id as Difficulty | undefined;
    if (seven === null || side === null || lluvia === null || seconds === null || a === null || b === null || !difficulty || !(seed < 2 ** 31) || (seven && sport !== 'rugby')) return null;
    const h = club(sport, deClave(sport, l[3])), v = club(sport, deClave(sport, l[4])); if (!h || !v || h.id === v.id || h.gender !== v.gender) return null;
    let de = ''; try { de = limpio(decodeURIComponent(l[12])); } catch { /* sin nombre */ }
    return { sport, seven: !!seven, home: h.id, away: v.id, side: side as 0 | 1, seed, difficulty, seconds, lluvia: !!lluvia, score: [a, b], de: valido(de) ? de : '' };
}
export function equipos(r: Reto): { clubes: [Club, Club]; home: MatchTeam; away: MatchTeam } {
    const clubes = [club(r.sport, r.home)!, club(r.sport, r.away)!] as [Club, Club], [home, away] = clubes.map((c) => (r.seven ? toSevenTeam(c) : toMatchTeam(r.sport, c)));
    return { clubes, home, away };
}
/** La diferencia a favor del que juega. */
export const difDe = (r: Pick<Reto, 'side'>, s: [number, number]) => s[r.side] - s[r.side ? 0 : 1];
/** Quién lo hizo mejor: primero la diferencia, después lo que se anotó. Mayor que cero, el que contesta. */
export const compara = (r: Reto, s: [number, number]) => Math.sign(difDe(r, s) - difDe(r, r.score) || s[r.side] - r.score[r.side]);
export function hizo(r: Reto, quien: string, con: string): string { const d = difDe(r, r.score); return d > 0 ? `${quien} ganó por ${d} con ${con}.` : d < 0 ? `${quien} perdió por ${-d} con ${con}.` : `${quien} empató con ${con}.`; }
