/*
 * La carta de un jugador en venta: lo que viaja entre los usuarios y entre qué precios se puede pedir. La usan la
 * pantalla y el servidor, que no confía en lo que le mandan: arma la carta de nuevo con lo que reconoce. Puro.
 */
import { CODES, known, moreLasts } from '../data/names.ts';
import { limar } from '../data/apellidos.ts';
import { bajo, subo } from './parejo.ts';
import { sinMejoras } from './mejoras.ts';
import { COMPLEMENTOS, exact, findClub, initialOf, ovr, POSITIONS, SKILL_KEYS, worldly, type Gender, type Player, type Pos, type Skills, type Sport } from '../data/model.ts';
import { toLocal } from '../data/scale.ts';
import { allSquads } from '../data/squads.ts';
import { todosLosDeAbajo } from '../data/bajo.ts';
import { totOf } from '../data/tots.ts';
import { homeOf, isFranchise } from '../data/origen.ts';

/** Las cartas van siempre en la valoración que se ve, venga de la liga que venga (`data/scale.ts`). Es la segunda forma: la primera las mandaba como estaban guardadas. */
export const MARKET = 2;
/** Con nombres cortos: es lo único que se baja por cada jugador en venta. `f`: la inicial. */
export interface Card { f: string; l: string; pos: Pos; age: number; /** En el orden de SKILL_KEYS. */ sk: number[]; pot: number; club?: string; from?: string; /** Piel, pelo, peinado y cara. */ look: [string, string, number, number]; /** Es la carta del equipo de la temporada. */ t?: 1; /** En la vara de hoy (`parejo.ts`). Sin el dato, en la de antes. */ s?: 2; /** Los puestos que aprendió. */ p2?: Pos; p3?: Pos }

type Priced = Pick<Player, 'age' | 'pot' | 'sk' | 'pos' | 'esp'>;
const five = (v: number) => Math.round(v / 5) * 5;
const cost = (v: number, pot: number, age: number) => 40 * 1.068 ** (v - 35) * (age <= 23 ? 1.25 : age >= 30 ? 0.65 : 1) * (1 + (pot - v) * 0.02);
/** Lo que vale uno en el juego. */
export const price = (p: Priced) => five(cost(ovr(p as Player), p.pot, p.age));
export const salePrice = (p: Player) => Math.round((price(p) * 0.3) / 5) * 5;
/** Lo mismo en Mi Club, donde un jugador es una carta: nadie crece ni envejece, así que la edad y el techo no cuentan. */
export const cartaPrice = (p: Priced) => { const v = ovr(p as Player); return five(cost(v, v, 26)); };
export const cartaSale = (p: Player) => Math.max(5, Math.floor((cartaPrice(p) * 0.25) / 5) * 5);
/** Lo que vale en el mercado, sin redondear. Solo cuenta lo que dice la carta: en Mi Club nadie crece ni envejece, así que la edad y el techo no pesan. En rugby, lo mismo que en una liga amateur de América, que es donde empieza casi todo el mundo. */
const fair = (sport: Sport, p: Priced) => { const v = sport === 'rugby' ? toLocal(ovr(p as Player)) : ovr(p as Player); return cost(v, v, 26); };
/** Lo que vale en el mercado, en créditos de ahí. */
export const worthOf = (sport: Sport, p: Priced) => five(fair(sport, p));
/** Lo menos y lo más que se puede pedir en un traspaso, en créditos del mercado. El jugador, como en su carta. De 80 para arriba hay pocos: se puede pedir más, y por una del equipo de la temporada, el doble, sin pasar lo que se puede gastar en un día. */
export const askRange = (sport: Sport, p: Priced) => { const v = five(fair(sport, p)); return { min: Math.max(10, five(v * 0.35)), max: Math.min(p.esp === 'tots' ? SPEND : 100_000, Math.max(100, v * (p.esp === 'tots' ? 10 : ovr(p as Player) >= 80 ? 5 : 2))) }; };
/** En una liga profesional de rugby el mismo jugador vale menos créditos: cuántos de esos son uno del mercado. */
export const proRate = (p: Priced) => cost(ovr(p as Player), ovr(p as Player), 26) / fair('rugby', p);
/** De cada cien créditos de una venta, diez quedan en el mercado. */
export const FEE = 10;
export const net = (ask: number) => ask - Math.ceil((ask * FEE) / 100);
/** Cuántas horas puede estar en venta, y cuántos a la vez. */
export const HOURS = [1, 6, 24, 72] as const, MAX_LIVE = 8;
/** Cuántas pujas se pueden tener en pie a la vez. */
export const MAX_BIDS = 5;
/** Lo que hay que poner para superar una puja: un cinco por ciento más. La misma cuenta la hace la base. */
export const nextBid = (bid: number) => bid + Math.max(5, Math.ceil(bid * 0.05));

let lasts: Set<string> | null = null;
/** Si es un apellido del juego. En el mercado no entra texto escrito por la gente. */
function isLast(l: string): boolean {
    if (!lasts) { lasts = new Set(); for (const code of CODES) for (const g of ['f', 'm'] as const) for (const q of moreLasts(code, g)) lasts.add(q); for (const q of allSquads()) lasts.add(q.last); }
    return lasts.has(l);
}
let gente: Set<string> | null = null;
/** Si la carta es de uno de los planteles. De la inicial, el número no viaja. El que no está ahí lo inventó el juego. */
function dePlantel(f: string, l: string): boolean {
    if (!gente) { gente = new Set(); for (const q of allSquads()) gente.add(`${initialOf(q)}/${q.last}`); for (const [first, last] of todosLosDeAbajo()) gente.add(`${initialOf({ first })}/${last}`); }
    return gente.has(`${f}/${l}`);
}
/** La carta de un jugador, con el nombre que tenía en el juego. Null si ese nombre lo escribió alguien. `local`: viene de una partida guardada en la escala de los clubes amateurs. */
export function cardOf(was: Player, local = false): Card | null {
    // Las mejoras no se venden: la carta sale como vino en el sobre. Si viajaran, pasándola de mano en mano no tendría techo.
    const p = sinMejoras(local ? worldly(was) : was), [first, last] = p.aka ?? [p.first, p.last];
    const f = initialOf({ first }), tot = p.esp === 'tots' ? totOf(p.club, { first, last }) : undefined;
    if (p.leg || (p.esp ? !tot : !isLast(last))) return null;
    return { f: /^\p{L}$/u.test(f) ? f : '', l: last, pos: p.pos, age: p.age, sk: SKILL_KEYS.map((k) => p.sk[k]), pot: p.pot, ...(p.club ? { club: p.club } : {}), ...(p.from ? { from: p.from } : {}), look: [p.look.skin, p.look.hair, p.look.style, p.look.f ?? 0], ...(tot ? { t: 1 as const } : {}), ...aprendidos(p) };
}
/** Los puestos que se le agregaron: viajan con la carta solo si se complementan con el suyo. */
function aprendidos(p: Pick<Player, 'pos' | 'pos2' | 'pos3'>): Pick<Card, 'p2' | 'p3'> { const va = (q?: Pos | null): q is Pos => !!q && COMPLEMENTOS[p.pos].includes(q), a = va(p.pos2) ? p.pos2 : undefined, b = va(p.pos3) && p.pos3 !== a ? p.pos3 : undefined; return { ...(a ? { p2: a } : {}), ...(b ? { p3: b } : {}) }; }
const int = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= a && v <= b;
const hex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
/** Una carta que llega de afuera, armada de nuevo con lo que se reconoce; null si algo no es del juego. */
export function readCard(sport: Sport, gender: Gender, raw: unknown): Card | null {
    let c = raw as Partial<Card> | null; if (!c || typeof c !== 'object') return null;
    // Una del equipo de la temporada tiene que ser de las que hay, y no valer menos que recién salida.
    const tot = c.t === undefined ? undefined : c.t === 1 && sport === 'rugby' && gender === 'm' && typeof c.club === 'string' && typeof c.f === 'string' && typeof c.l === 'string' ? totOf(c.club, { first: c.f, last: c.l }) ?? null : null;
    if (tot === null || (tot && tot.p.pos !== c.pos)) return null;
    // Una carta publicada cuando ese apellido se escribía de otra forma.
    if (!tot && typeof c.l === 'string' && c.l.length < 60 && !isLast(c.l) && isLast(limar(c.l))) c = { ...c, l: limar(c.l) };
    const sk = c.sk, look = c.look, club = c.club === undefined ? undefined : typeof c.club === 'string' ? findClub(sport, c.club) ?? null : null;
    if (typeof c.f !== 'string' || !/^\p{L}?$/u.test(c.f) || typeof c.l !== 'string' || (!tot && !isLast(c.l)) || !POSITIONS[sport].includes(c.pos as Pos) || !int(c.age, 16, 45) || !int(c.pot, 1, 99)) return null;
    if (!Array.isArray(sk) || sk.length !== SKILL_KEYS.length || !sk.every((v) => int(v, 1, 99)) || club === null || (club && (club.gender !== gender || club.group === 'sel'))) return null;
    if ((c.from !== undefined && !(typeof c.from === 'string' && /^[A-Z]{3,5}$/.test(c.from) && known(c.from))) || !Array.isArray(look) || look.length !== 4 || !hex(look[0]) || !hex(look[1]) || !int(look[2], 0, 3) || !int(look[3], 0, 0xffffffff)) return null;
    const out: Card = { f: c.f, l: c.l, pos: c.pos as Pos, age: c.age, sk: [...sk], pot: c.pot, ...(club ? { club: club.id } : {}), ...(c.from ? { from: c.from } : {}), look: [look[0], look[1], look[2], look[3]], ...(tot ? { t: 1 as const } : c.s === 2 && sport === 'rugby' ? { s: 2 as const } : {}), ...aprendidos({ pos: c.pos as Pos, pos2: c.p2, pos3: c.p3 }) };
    return c.pot >= ovr(playerOf(out, 'x')) ? out : null;
}
/** El jugador de una carta, listo para jugar. */
export function playerOf(c: Card, id: string): Player {
    // Una carta puesta en venta cuando el Super Rugby Américas estaba en Mi Club dice la franquicia: se lee con el club del que viene.
    const club = c.club && isFranchise(c.club) ? homeOf(c.club, `${c.f} ${c.l}`) : c.club;
    return { id, first: c.f, last: c.l, ...(c.f && !c.t && !dePlantel(c.f, c.l) ? { ini: 1 as const } : {}), pos: c.pos, age: c.age, sk: Object.fromEntries(SKILL_KEYS.map((k, i) => [k, c.sk[i]])) as unknown as Skills, pot: c.pot, energy: 100, inj: 0, pj: 0, goals: 0, look: { skin: c.look[0], hair: c.look[1], style: c.look[2] as Player['look']['style'], f: c.look[3] }, ...(club ? { club } : {}), ...(c.from ? { from: c.from } : {}), ...(c.t ? { esp: 'tots' as const } : {}), ...(c.p2 ? { pos2: c.p2 } : {}), ...(c.p3 ? { pos3: c.p3 } : {}) };
}

/** La misma carta, medida con la vara de la partida que la mira. `hoy`: si esa partida ya está en la de hoy. */
export function enVara(c: Card, hoy: boolean): Card {
    if (c.t || (c.s === 2) === hoy) return c;
    const p = playerOf(c, 'x'), como = hoy ? bajo : subo, q = exact(p, Math.round(Math.min(97, como(ovr(p)))), Math.round, 99), out: Card = { ...c, sk: SKILL_KEYS.map((k) => q.sk[k]), pot: Math.max(ovr(q), Math.round(Math.min(99, como(c.pot)))) };
    if (hoy) out.s = 2; else delete out.s;
    return out;
}

/* ---------- los topes por persona: los aplica el servidor ---------- */
/** Compras por día, créditos por día, operaciones con la misma persona por mes, días que tiene que tener la cuenta, la valoración más alta que se vende y desde cuál va una por semana. */
export const BUYS = 10, SPEND = 15_000, PAIR = 3, WAIT = 3, TOP = 97, STAR = 91;
const DAY = 86_400_000;
export interface Deal { seller: string; buyer: string | null; price: number; /** En milisegundos. */ at: number }
/** Por qué no se puede comprar, o null. `deals`: lo que compró y lo que le vendió a esa persona en los últimos treinta días. `born`: cuándo abrió la cuenta. */
export function buyStop(me: string, seller: string, price: number, born: number, deals: Deal[], now: number): string | null {
    const today = deals.filter((d) => d.buyer === me && now - d.at < DAY), pair = deals.filter((d) => now - d.at < 30 * DAY && ((d.buyer === me && d.seller === seller) || (d.buyer === seller && d.seller === me)));
    if (now - born < WAIT * DAY) return `Con una cuenta nueva se puede comprar después de ${WAIT} días.`;
    if (today.length >= BUYS || today.reduce((v, d) => v + d.price, 0) + price > SPEND) return 'Llegaste al tope de compras de hoy. Probá mañana.';
    return pair.length >= PAIR ? 'Ya hiciste muchos traspasos con esa persona este mes.' : null;
}
/** La misma persona, aunque haya entrenado o cumplido años. */
export const sameMan = (a: Card, b: Card) => a.f === b.f && a.l === b.l && a.pos === b.pos && String(a.look) === String(b.look);
/** Por qué no se puede poner en venta, o null. `sold` y `bought`: lo que vendió y compró en el mes. `stars`: los de más de 90 que vendió en la semana o tiene en venta. */
export function sellStop(card: Card, sold: Card[], bought: Card[], stars: number): string | null {
    const v = ovr(playerOf(card, 'x')), times = (l: Card[]) => l.filter((q) => sameMan(q, card)).length;
    if (v > TOP) return 'Ese jugador no entra en el mercado.';
    // Uno repetido puede tocar dos veces. Más que eso es una partida copiada.
    if (times(sold) - times(bought) >= 2) return 'Ya vendiste dos veces a ese jugador este mes.';
    return v >= STAR && stars > 0 ? 'De más de 90 se vende uno por semana.' : null;
}
