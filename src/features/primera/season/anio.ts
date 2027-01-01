/*
 * El regalo de Año Nuevo de Mi Club: del 31 de diciembre al 10 de enero, los dos incluidos. Se elige a uno del club favorito: el que ya es de oro
 * sale mejorado y el que no, sale de oro. Uno solo por año en cada partida. No se vende. La fecha la manda la pantalla. Puro.
 */
import { exact, nameOf, ovr, type Club, type Player } from '../data/model.ts';
import { copy, genteDe, join, peorQue, roof, shownIn, squadMax, type Career } from './club.ts';
import { giftClub, YEARS } from './navidad.ts';
import { TIERS } from './packs.ts';

/** Cuánto sube el que ya es de oro, y hasta dónde. */
export const SUBE = 2, TOPE = 97;
/** Desde qué valoración, de las que se ven, una carta es de oro. */
export const oroDesde = (c: Pick<Career, 'sport'>) => TIERS[c.sport].find((t) => t.id === 'oro')!.from;

/** El regalo de qué año es esa fecha ("AAAA-MM-DD"), o null si no hay. El 31 de diciembre ya es el del que viene. */
export function anioOf(date: string): number | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date); if (!m) return null;
    const y = Number(m[1]), at = Number(m[2]) * 100 + Number(m[3]);
    return at === 1231 ? y + 1 : at >= 101 && at <= 110 ? y : null;
}
/** Hay un regalo sin abrir. Atrasar el reloj no da otro. */
export function anioReady(c: Career, date: string): boolean { const y = anioOf(date); return !!c.ut && y !== null && (c.anio ?? 0) < y; }
/** Por qué no se puede sumar todavía, o null. */
export function anioBlock(c: Career, date: string): string | null {
    if (!c.ut) return 'El regalo es de Mi Club';
    if (anioOf(date) === null) return 'El regalo llega en Año Nuevo';
    if (!anioReady(c, date)) return 'Ya abriste el de este año';
    return c.squad.length >= squadMax(c) ? 'El plantel está completo: vendé a uno' : null;
}
export interface Opcion { /** La carta que sale. Su `id` dice a quién se eligió. */ p: Player; /** Lo que vale en su club y lo que vale la carta, de las que se ven. */ antes: number; ahora: number; /** Ya tenés una versión igual o mejor. */ tiene: boolean }
/** A quiénes se puede elegir, del mejor al peor. */
export function anioOpciones(c: Career, date: string, fav?: string): { club: Club; l: Opcion[] } | null {
    if (!anioReady(c, date)) return null;
    const club = giftClub(c, fav), see = shownIn(c), oro = oroDesde(c);
    return { club, l: genteDe(c, club.id).filter((p) => p.age >= 18).map((q) => {
        const antes = see(ovr(q)), up = exact(q, antes >= oro ? Math.max(antes, Math.min(TOPE, antes + SUBE)) : oro, see, roof(c)), p: Player = { ...up, pot: Math.max(ovr(up), q.pot), energy: 100, inj: 0, pj: 0, goals: 0, club: q.club ?? club.id, esp: 'anio', ...(c.gender === 'f' ? { look: { ...up.look, style: 3 } } : {}) };
        return { p, antes, ahora: see(ovr(p)), tiene: peorQue(c, p) };
    }) };
}
/** El elegido firma por tres temporadas. Va a la reserva o, si ya había otra versión suya, a su lugar. */
export function takeAnio(prev: Career, date: string, id: string, fav?: string): Career {
    const q = anioOpciones(prev, date, fav)?.l.find((o) => o.p.id === id); if (!q || q.tiene || anioBlock(prev, date)) return prev;
    const c = copy(prev); c.news = []; const at = join(c, { ...q.p, id: `yo-${c.nextId++}` }), b = c.files[at]; b.end = Math.max(b.end, c.season + (c.closed ? 1 : 0) + YEARS - 1); c.anio = anioOf(date)!;
    c.news.unshift(`${nameOf(q.p)} es tu regalo de Año Nuevo. ${at === `yo-${c.nextId - 1}` ? 'Está en la reserva.' : 'Entra por la versión que tenías.'}`);
    return c;
}
