/*
 * Lo que queda de cada temporada cuando termina: quién salió campeón de la liga y de cada copa, contra quién fue la
 * final y cómo le fue al club. Chico y en JSON puro: se guardan los nombres del momento, no los planteles. No sabe de
 * la carrera: recibe lo que necesita. Puro y determinista.
 */
import { roundName, winnerOf, type Result } from './league.ts';

/** Un club como se llamaba ese año. */
export type Who = [id: string, name: string];
/** Un partido propio de una copa: la ronda, el rival, el resultado visto desde el club y si lo pasó. */
export interface Step { r: string; vs: Who; s: string; ok: 0 | 1 }
export interface CupRec { /** El torneo. */ t: string; /** El campeón. */ w: Who; /** Con quién jugó la final y cómo salió, visto desde el campeón. */ r?: Who; s?: string; /** El recorrido propio. */ me?: Step[]; /** Lo ganó el club. */ won?: 1; /** Se sabe recién cuando pasaron tantas fechas de liga: la final todavía no llegó. */ at?: number }
/** `top`: los primeros de la tabla, y el club propio aunque haya terminado abajo. */
export interface LeagueRec extends CupRec { top: [pos: number, id: string, name: string, pts: number][] }
export interface YearRec { liga: LeagueRec; copas: CupRec[]; /** Los campeones de los torneos que el club no jugó. */ otros: [t: string, w: string][] }
/** De cuántas temporadas se guarda el detalle. De las anteriores queda hasta dónde llegó el club. */
export const KEEP_YEARS = 20;

export const scoreOf = (r: Result, id: string) => { const [a, b] = r.h === id ? [r.hs, r.as] : [r.as, r.hs]; return `${a}-${b}${a === b ? ' y desempate' : ''}`; };
const foe = (r: Result, id: string) => (r.h === id ? r.a : r.h);
/** Las rondas jugadas, con su nombre. `first`: cómo se llama la primera cuando no la juegan todos. */
export const roundsOf = (ko: Result[][], first?: string) => ko.map((day, i) => ({ name: !i && first ? first : i && day.length === 16 ? 'Ronda de 32' : roundName(day.length * 2), day }));
export const stepOf = (r: Result, me: string, round: string, who: (id: string) => Who): Step => ({ r: round, vs: who(foe(r, me)), s: scoreOf(r, me), ok: winnerOf(r) === me ? 1 : 0 });
/** Una copa a eliminación. Null si todavía no se jugó la final. */
export function cupRec(t: string, ko: Result[][], me: string, who: (id: string) => Who, first?: string): CupRec | null {
    const last = ko.at(-1); if (last?.length !== 1) return null;
    const end = last[0], w = winnerOf(end), mine = roundsOf(ko, first).flatMap((q) => q.day.filter((r) => r.h === me || r.a === me).map((r) => stepOf(r, me, q.name, who)));
    return { t, w: who(w), r: who(foe(end, w)), s: scoreOf(end, w), ...(mine.length ? { me: mine } : {}), ...(w === me ? { won: 1 } : {}) };
}
/** Hasta dónde llegó el club en esa copa; vacío si no la jugó. */
export const reached = (q: CupRec) => (q.won ? 'Campeón' : q.me?.length ? q.me[q.me.length - 1].r : '');
const who = (q: unknown) => Array.isArray(q) && q.length === 2 && q.every((v) => typeof v === 'string' && v.length < 200);
const okCup = (q: CupRec) => !!q && typeof q.t === 'string' && q.t.length < 200 && who(q.w) && (q.r === undefined || who(q.r)) && (q.s === undefined || typeof q.s === 'string') && (q.me === undefined || (Array.isArray(q.me) && q.me.every((p) => typeof p?.r === 'string' && typeof p.s === 'string' && who(p.vs))));
/** Si lo guardado se puede mostrar: lo usa la copia de seguridad. */
export const soundCups = (l: unknown) => l === undefined || (Array.isArray(l) && l.every(okCup));
export const soundYear = (q: YearRec | undefined) => q === undefined || (!!q && okCup(q.liga) && Array.isArray(q.liga.top) && q.liga.top.every((r) => Array.isArray(r) && r.length === 4) && soundCups(q.copas) && Array.isArray(q.otros) && q.otros.every(who));
