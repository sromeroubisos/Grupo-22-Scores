/*
 * La carta de un jugador en venta: lo que viaja entre los usuarios y entre qué precios se puede pedir. La usan la
 * pantalla y el servidor, que no confía en lo que le mandan: arma la carta de nuevo con lo que reconoce. Puro.
 */
import { CODES, known, lastNames } from '../data/names.ts';
import { findClub, initialOf, ovr, POSITIONS, SKILL_KEYS, type Gender, type Player, type Pos, type Skills, type Sport } from '../data/model.ts';
import { allSquads } from '../data/squads.ts';

/** Con nombres cortos: es lo único que se baja por cada jugador en venta. `f`: la inicial. */
export interface Card { f: string; l: string; pos: Pos; age: number; /** En el orden de SKILL_KEYS. */ sk: number[]; pot: number; club?: string; from?: string; /** Piel, pelo, peinado y cara. */ look: [string, string, number, number] }

/** Lo que vale uno en el juego. */
export const price = (p: Pick<Player, 'age' | 'pot' | 'sk' | 'pos'>) => { const v = ovr(p as Player); return Math.round((40 * 1.068 ** (v - 35) * (p.age <= 23 ? 1.25 : p.age >= 30 ? 0.65 : 1) * (1 + (p.pot - v) * 0.02)) / 5) * 5; };
export const salePrice = (p: Player) => Math.round((price(p) * 0.6) / 5) * 5;
/** Lo menos y lo más que se puede pedir en un traspaso. */
export const askRange = (p: Pick<Player, 'age' | 'pot' | 'sk' | 'pos'>) => ({ min: Math.max(10, Math.round((price(p) * 0.6) / 5) * 5), max: Math.max(100, Math.round((price(p) * 5) / 5) * 5) });
/** De cada cien créditos de una venta, cinco quedan en el mercado. */
export const FEE = 5;
export const net = (ask: number) => ask - Math.ceil((ask * FEE) / 100);
/** Cuántas horas puede estar en venta, y cuántos a la vez. */
export const HOURS = [1, 6, 24, 72] as const, MAX_LIVE = 8;

let lasts: Set<string> | null = null;
/** Si es un apellido del juego. En el mercado no entra texto escrito por la gente. */
function isLast(l: string): boolean {
    if (!lasts) { lasts = new Set(); for (const code of CODES) for (const g of ['f', 'm'] as const) for (const q of lastNames(code, g)) lasts.add(q); for (const q of allSquads()) lasts.add(q.last); }
    return lasts.has(l);
}
/** La carta de un jugador, con el nombre que tenía en el juego. Null si ese nombre lo escribió alguien. */
export function cardOf(p: Player): Card | null {
    const [first, last] = p.aka ?? [p.first, p.last];
    if (!isLast(last)) return null;
    const f = initialOf({ first });
    return { f: /^\p{L}$/u.test(f) ? f : '', l: last, pos: p.pos, age: p.age, sk: SKILL_KEYS.map((k) => p.sk[k]), pot: p.pot, ...(p.club ? { club: p.club } : {}), ...(p.from ? { from: p.from } : {}), look: [p.look.skin, p.look.hair, p.look.style, p.look.f ?? 0] };
}
const int = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= a && v <= b;
const hex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
/** Una carta que llega de afuera, armada de nuevo con lo que se reconoce; null si algo no es del juego. */
export function readCard(sport: Sport, gender: Gender, raw: unknown): Card | null {
    const c = raw as Partial<Card> | null; if (!c || typeof c !== 'object') return null;
    const sk = c.sk, look = c.look, club = c.club === undefined ? undefined : typeof c.club === 'string' ? findClub(sport, c.club) ?? null : null;
    if (typeof c.f !== 'string' || !/^\p{L}?$/u.test(c.f) || typeof c.l !== 'string' || !isLast(c.l) || !POSITIONS[sport].includes(c.pos as Pos) || !int(c.age, 16, 45) || !int(c.pot, 1, 99)) return null;
    if (!Array.isArray(sk) || sk.length !== SKILL_KEYS.length || !sk.every((v) => int(v, 1, 99)) || club === null || (club && (club.gender !== gender || club.group === 'sel'))) return null;
    if ((c.from !== undefined && !(typeof c.from === 'string' && /^[A-Z]{3,5}$/.test(c.from) && known(c.from))) || !Array.isArray(look) || look.length !== 4 || !hex(look[0]) || !hex(look[1]) || !int(look[2], 0, 3) || !int(look[3], 0, 0xffffffff)) return null;
    const out: Card = { f: c.f, l: c.l, pos: c.pos as Pos, age: c.age, sk: [...sk], pot: c.pot, ...(club ? { club: club.id } : {}), ...(c.from ? { from: c.from } : {}), look: [look[0], look[1], look[2], look[3]] };
    return c.pot >= ovr(playerOf(out, 'x')) ? out : null;
}
/** El jugador de una carta, listo para jugar. */
export function playerOf(c: Card, id: string): Player {
    return { id, first: c.f, last: c.l, pos: c.pos, age: c.age, sk: Object.fromEntries(SKILL_KEYS.map((k, i) => [k, c.sk[i]])) as unknown as Skills, pot: c.pot, energy: 100, inj: 0, pj: 0, goals: 0, look: { skin: c.look[0], hair: c.look[1], style: c.look[2] as Player['look']['style'], f: c.look[3] }, ...(c.club ? { club: c.club } : {}), ...(c.from ? { from: c.from } : {}) };
}
