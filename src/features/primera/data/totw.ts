/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * Los equipos de la semana (TOTW): el quince que elige Salida de 22 después de cada fecha. En Mi Club tienen su carta,
 * negra y dorada, con un punto más que la de siempre. Salen en los sobres de su nivel, con la misma suerte que las otras
 * versiones especiales. Para sumar una semana, otra lista: club, inicial, apellido y puesto, del 1 al 15. Puro.
 */
import { claveOf, exact, ovr, type Player, type Pos } from './model.ts';

export interface Totw { /** Qué semana. */ n: number; club: string; first: string; last: string; pos: Pos }
/** Cuánto suma, y hasta dónde. */
export const TOTW_BY = 1, TOTW_TOP = 97;
const LISTAS: Record<number, string> = {
    // 26 al 28 de diciembre de 2026: URC, Premiership y Top 14.
    1: `
club-asm-clermont|G|Okhaladze|PI
club-harlequins|S|Reley|HO
club-stade-francais|M|Olo-Emile|PI
club-castres-olympique|T|Stoniforth|SL
club-gloucester|A|Clork|SL
club-ulster|D|McConn|TL
club-stade-toulousain|J|Wellis|TL
club-cardiff-rugby|T|Bosham|TL
club-glasgow-warriors|G|Hirne|MS
club-benetton-treviso|J|Imaga|AP
club-ospreys|K|Geles|WI
club-gloucester|M|Llawellyn|CE
club-scarlets|J|Riberts|CE
club-harlequins|R|Esgró|WI
club-montpellier|T|Bonks|FB`,
};
export const TOTW: Totw[] = Object.entries(LISTAS).flatMap(([n, l]) => l.trim().split('\n').map((q) => { const [club, first, last, pos] = q.split('|'); return { n: Number(n), club, first, last, pos: pos as Pos }; }));
const BY = new Map(TOTW.map((q) => [`${q.club}|${claveOf(q)}`, q]));
/** El equipo de la semana de ese jugador en ese club, si está en alguno. */
export const totwOf = (club: string | undefined, p: Pick<Player, 'first' | 'last'>): Totw | undefined => (club ? BY.get(`${club}|${claveOf(p)}`) : undefined);
/** Su carta: la de siempre con un punto más. */
export function semanal(p: Player, q: Totw): Player {
    const up = exact(p, Math.max(ovr(p), Math.min(TOTW_TOP, ovr(p) + TOTW_BY)), Math.round, 99);
    return { ...up, pot: Math.max(ovr(up), p.pot), esp: 'semana', club: q.club };
}
