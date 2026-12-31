/*
 * La lista de traspasos de Mi Club y las compras a otros usuarios. Es la única parte en línea, y la partida nunca
 * depende de la respuesta: antes de cada pedido queda anotado qué se estaba haciendo, así un corte de señal no duplica
 * ni pierde a nadie. Al volver, se le pregunta al servidor cómo terminó. Acá no se llama a nadie: puro.
 *
 * Cada partida guarda a sus jugadores en la escala de su liga; en el mercado van siempre como se ven. Y el que juega en
 * una liga profesional de rugby lee los precios en sus créditos, que rinden más.
 */
import { clamp, locally, worldly, type Player, nameOf, claveOf } from '../data/model.ts';
import { LOCAL_TOP } from '../data/scale.ts';
import { askRange, cardOf, cartaPrice, enVara, HOURS, MAX_BIDS, MAX_LIVE, net, playerOf, proRate, worthOf, type Card } from './carta.ts';
import { alAlbum, amateurs, CAP_GAMES, copy, drop, enElAlbum, freshCards, igualDe, join, releva, shopOf, legendOf, salaryOf, saleValue, sellBlock, sellCard, squadMax, welcome, type Career } from './club.ts';
import { remember, worth, type Bio } from './legacy.ts';
import { cardSale } from './packs.ts';

/** Una publicación. `live`: el servidor ya la tiene. */
export interface Sale { id: string; /** El de compra rápida. */ price: number; hours: number; live?: boolean; /** Desde cuánto se puja, si va con pujas. */ start?: number }
/** Uno de la lista. `bio`: su contrato y su historial, si salió del plantel. `rep`: un repetido, que no puede entrar al plantel. `cap`: lo que pagan por él, si vino en un sobre. */
export interface Offer { p: Player; bio?: Bio; rep?: boolean; cap?: number; net?: Sale }
/** `buy`: la compra que se pidió y todavía no tiene respuesta. Los créditos ya se apartaron. */
export interface Tr { list: Offer[]; buy: { id: string; price: number } | null; /** Tus pujas en pie. Los créditos ya se apartaron. */ pujas?: Puja[] }
/** `price`: en los créditos de esta partida; `m`: en los del mercado. `live`: el servidor ya la tiene. */
export interface Puja { id: string; price: number; m: number; name: string; live?: boolean }
/** Cómo está una publicación según el servidor. `no`: no la tiene. `ajeno`: se hizo con otra cuenta, y se resuelve entrando con esa. */
export type State = 'activo' | 'vendido' | 'vencido' | 'retirado' | 'no' | 'ajeno';
/** Cuántos entran en la lista. Los repetidos y los que se compran con el plantel completo entran igual. */
export const LIST = 12;

export const trOf = (c: Career): Tr => c.tr ?? { list: [], buy: null };
const open = (prev: Career) => { const c = copy(prev); return { c, tr: (c.tr ??= { list: [], buy: null }) }; };
const find = (c: Career, pid: string) => trOf(c).list.findIndex((q) => q.p.id === pid);
export const liveOf = (c: Career) => trOf(c).list.filter((q) => q.net);

const NO_LEGEND = 'Las leyendas no van al mercado', SPECIAL = 'Las cartas especiales no van al mercado';
/** De las cartas especiales, la única que se vende es la del equipo de la temporada. */
const especial = (p?: Pick<Player, 'esp'>) => !!p?.esp && p.esp !== 'tots';
/** Por qué uno del plantel no puede pasar a la lista, o null. */
export const listBlock = (c: Career, pid: string): string | null => (!c.ut ? 'Los traspasos son de Mi Club' : trOf(c).list.length >= LIST ? 'La lista está completa' : c.squad.find((q) => q.id === pid)?.leg ? NO_LEGEND : especial(c.squad.find((q) => q.id === pid)) ? SPECIAL : sellBlock(c, pid));
export function toList(prev: Career, pid: string): Career {
    if (listBlock(prev, pid)) return prev;
    const { c, tr } = open(prev), bio = c.files[pid], p = drop(c, c.squad.findIndex((q) => q.id === pid));
    delete c.files[pid]; tr.list.push({ p, bio });
    return c;
}
/** Por qué uno de la lista no puede ir al plantel, o null. */
export const backBlock = (c: Career, q: Offer): string | null => (q.net ? 'Está en venta' : q.rep && igualDe(c, q.p) >= 0 ? 'Ya lo tenés' : c.squad.length >= squadMax(c) ? 'El plantel está completo' : null);
export function fromList(prev: Career, pid: string): Career {
    const q = trOf(prev).list[find(prev, pid)]; if (!q || backBlock(prev, q)) return prev;
    const { c, tr } = open(prev); tr.list.splice(find(c, pid), 1); const id = join(c, q.p, q.bio);
    // Un repetido que se queda porque el otro ya se fue sigue a precio de sobre.
    if (!q.bio && q.cap !== undefined) Object.assign(c.files[id], { cap: q.cap, hold: CAP_GAMES });
    return c;
}
/** Dos versiones del mismo jugador: entra al plantel la de la lista y la que estaba queda en la lista. Se puede volver atrás. */
export function cambiar(prev: Career, pid: string): Career {
    const q = trOf(prev).list[find(prev, pid)]; if (!q?.rep || q.net || igualDe(prev, q.p) < 0) return prev;
    const { c, tr } = open(prev); tr.list.splice(find(c, pid), 1); releva(c, igualDe(c, q.p), q.p, q.cap); c.news = [`Te quedaste con la otra versión de ${nameOf(q.p)}.`];
    return c;
}
/** Se va del club para siempre: queda en la historia y, si era ídolo, a la hinchada no le gusta. */
function bye(c: Career, q: Offer) {
    if (!q.bio) return;
    const l = legendOf({ ...c, files: { ...c.files, [q.p.id]: q.bio } }, q.p, 'venta');
    if (worth(l)) c.legends = remember(c.legends, l);
    if (l.idol) { const d = { ...c, files: { ...c.files, [q.p.id]: q.bio } }; alAlbum(d, q.p, 'idolo'); c.album = d.album; c.fans = clamp(c.fans - 6, 0, 100); }
}
/** Lo que entra por la venta rápida. */
export const quickValue = (q: Offer) => Math.min(q.cap ?? Infinity, saleValue(q.p, q.bio, true));
/** Venta rápida: se paga menos, pero en el momento y sin conexión. */
export function quick(prev: Career, pid: string): Career {
    const q = trOf(prev).list[find(prev, pid)]; if (!q || q.net) return prev;
    const { c, tr } = open(prev); tr.list.splice(find(c, pid), 1); c.credits += quickValue(q); bye(c, q);
    return c;
}

/* ---------- los del sobre abierto ---------- */
/** Por qué uno del sobre no puede ir a la lista, o null. */
export const cardBlock = (c: Career, p?: Pick<Player, 'leg' | 'esp'>): string | null => (p?.leg ? NO_LEGEND : especial(p) ? SPECIAL : trOf(c).list.length >= LIST ? 'La lista está completa' : null);
/** Del sobre a la lista de traspasos, sin pasar por el plantel. Los repetidos ya están ahí. */
export function listCard(prev: Career, pid: string): Career {
    if (cardBlock(prev, freshCards(prev).find((q) => q.id === pid)) || !freshCards(prev).some((q) => q.id === pid)) return prev;
    const { c, tr } = open(prev), o = c.ut!.open!, card = o.cards.find((q) => q.id === pid)!; c.news = [];
    // Otra versión de uno que ya tenés va a la lista como repetida, sin tocar al del plantel.
    if (igualDe(c, card) >= 0) { enElAlbum(c, card); tr.list.push({ p: card, rep: true, cap: cardSale(o.pack, card, shopOf(c)) }); }
    // Firma y sale en el mismo momento: así su club pone a otro, y si vuelve al plantel sigue a precio de sobre.
    else { welcome(c, card, o.pack); const bio = c.files[pid], q = drop(c, c.squad.length - 1); delete c.files[pid]; tr.list.push({ p: q, bio }); }
    o.cards = o.cards.filter((q) => q.id !== pid); if (!freshCards(c).length) c.ut!.open = null;
    c.news.unshift(`${nameOf(card)} está en tu lista de traspasos.`);
    return c;
}
/** Venta rápida de uno del sobre, también si es repetido. */
export function quickCard(prev: Career, pid: string): Career {
    if (!prev.ut?.open?.rep?.includes(pid)) return sellCard(prev, pid);
    const c = quick(prev, pid), o = c.ut!.open!; if (c === prev) return prev;
    c.news = [`Vendiste a ${nameOf(o.cards.find((q) => q.id === pid)!)} por ${(c.credits - prev.credits).toLocaleString('es-AR')} créditos.`];
    o.cards = o.cards.filter((q) => q.id !== pid); o.rep = o.rep!.filter((q) => q !== pid); if (!o.cards.length) c.ut!.open = null;
    return c;
}

/* ---------- de la partida al mercado y al revés ---------- */
const shown = (c: Career, p: Player) => (amateurs(c) ? worldly(p) : p);
/** Cuántos créditos de esta partida son uno del mercado, para ese jugador como se ve. */
const rate = (c: Career, p: Player) => (c.sport === 'rugby' && !amateurs(c) && !c.even ? proRate(p) : 1);
/** Lo que va a cobrar uno del mercado, si juega y en la reserva. */
export const salaryIn = (c: Career, p: Player) => salaryOf(c, amateurs(c) ? locally(p, LOCAL_TOP) : p);
/** Si las cartas de esta partida van en la vara de hoy. */
export const varaHoy = (c: Career) => !!c.even && c.vara === 2;
export const cardIn = (c: Career, p: Player): Card | null => { const q = cardOf(p, amateurs(c)); return q && !q.t && varaHoy(c) ? { ...q, s: 2 } : q; };
/** Lo menos y lo más que se puede pedir por uno tuyo, en los créditos de esta partida. */
export function rangeOf(c: Career, p: Player): { min: number; max: number } {
    const q = shown(c, p), r = askRange(c.sport, q), k = rate(c, q);
    return k === 1 ? r : { min: Math.max(5, Math.ceil((r.min * k) / 5) * 5), max: Math.max(10, Math.floor((r.max * k) / 5) * 5) };
}
/** Lo que se sugiere pedir por uno tuyo, siempre entre los límites. */
export function askFor(c: Career, p: Player): number { const r = rangeOf(c, p); return Math.min(r.max, Math.max(r.min, (c.even ? worthOf(c.sport, p) : cartaPrice(p)) * (p.esp === 'tots' ? 4 : 1))); }
/** Un precio tuyo, en créditos del mercado. */
export function toMarket(c: Career, p: Player, ask: number): number { const q = shown(c, p), r = askRange(c.sport, q); return Math.min(r.max, Math.max(r.min, Math.round(ask / rate(c, q)))); }
/** Un precio del mercado, en los créditos de esta partida. */
export const fromMarket = (c: Career, card: Card, ask: number) => Math.max(1, Math.round(ask * rate(c, playerOf(card, 'x'))));

/* ---------- vender a otro usuario ---------- */
/** Anota la publicación antes de pedirla. `id` es nuevo cada vez: con ese número el servidor no la carga dos veces. */
export function publish(prev: Career, pid: string, id: string, ask: number, hours: number, /** Desde cuánto se puja. */ start?: number): Career {
    const q = trOf(prev).list[find(prev, pid)]; if (!q || q.net || liveOf(prev).length >= MAX_LIVE) return prev;
    const r = rangeOf(prev, q.p); if (!(ask >= r.min && ask <= r.max) || !(HOURS as readonly number[]).includes(hours) || (start !== undefined && !(start >= r.min && start < ask))) return prev;
    const { c, tr } = open(prev); tr.list[find(c, pid)].net = { id, price: Math.round(ask), hours, ...(start !== undefined ? { start: Math.round(start) } : {}) };
    return c;
}
/** El servidor la tomó (`ok`) o la rechazó: ahí vuelve a la lista. */
export function published(prev: Career, id: string, ok: boolean): Career {
    if (!trOf(prev).list.some((q) => q.net?.id === id)) return prev;
    const { c, tr } = open(prev), q = tr.list.find((x) => x.net?.id === id)!; if (ok) q.net!.live = true; else delete q.net;
    return c;
}
/** Pone la lista al día con lo que contestó el servidor. Lo vendido se cobra una sola vez: al cobrarlo sale de la lista. `paid`: lo que se pagó por cada uno, en créditos del mercado; en una puja no es lo que se pidió. */
export function settleSales(prev: Career, state: Record<string, State>, paid: Record<string, number> = {}): { c: Career; said: string[] } {
    const over = (q: Offer) => { const s = q.net && Object.hasOwn(state, q.net.id) ? state[q.net.id] : 'activo'; return s === 'activo' || s === 'ajeno' || (s === 'vendido' && q.net!.start !== undefined && !(paid[q.net!.id] > 0)) ? null : s; };
    if (!trOf(prev).list.some(over)) return { c: prev, said: [] };
    const { c, tr } = open(prev), said: string[] = [];
    tr.list = tr.list.filter((q) => {
        const s = over(q); if (!s) return true;
        if (s === 'vendido') { const got = net(q.net!.start === undefined || paid[q.net!.id] === toMarket(prev, q.p, q.net!.price) ? q.net!.price : Math.max(1, Math.round(paid[q.net!.id] * rate(prev, shown(prev, q.p))))); c.credits += got; bye(c, q); said.push(`Vendiste a ${nameOf(q.p)}: ${got} créditos.`); return false; }
        if (s === 'vencido') said.push(`Nadie compró a ${nameOf(q.p)}. Volvió a tu lista.`);
        delete q.net; return true;
    });
    c.news.push(...said);
    return { c, said };
}

/* ---------- comprarle a otro usuario ---------- */
/** Desde qué fecha de la primera temporada se le puede comprar a otro: un club recién fundado no es una billetera. */
export const FIRST_BUY = 10;
export const buyBlock = (c: Career, ask: number, /** Lo vende el juego y no otro usuario: se puede desde el primer día. */ casa = false): string | null => (!casa && c.season === 1 && c.day < FIRST_BUY ? `Podés comprar desde la fecha ${FIRST_BUY + 1}` : trOf(c).buy ? 'Hay una compra en curso' : c.squad.length >= squadMax(c) ? 'El plantel está completo' : ask > c.credits ? `Faltan ${ask - c.credits} créditos` : null);
/** Aparta los créditos y anota la compra antes de pedirla. */
export function startBuy(prev: Career, id: string, ask: number): Career {
    if (buyBlock(prev, ask) || !(ask > 0)) return prev;
    const { c, tr } = open(prev); c.credits -= ask; tr.buy = { id, price: ask };
    return c;
}
/** Le compra al juego: no hay a quién preguntarle, así que paga y firma en el mismo momento, también sin conexión. */
export function buyCasa(prev: Career, id: string, ask: number, card: Card): Career {
    if (buyBlock(prev, ask, true) || !(ask > 0)) return prev;
    const { c, tr } = open(prev); c.credits -= ask; tr.buy = { id, price: ask };
    return endBuy(c, id, card);
}
/** Llegó la respuesta: el jugador firma o, si no se pudo, vuelven los créditos. */
export function endBuy(prev: Career, id: string, card: Card | null): Career {
    if (trOf(prev).buy?.id !== id) return prev;
    const { c, tr } = open(prev), ask = tr.buy!.price; tr.buy = null;
    if (!card) { c.credits += ask; return c; }
    // Si además tenía una puja por ese jugador, vuelve lo apartado.
    const mia = tr.pujas?.find((q) => q.id === id); if (mia) { c.credits += mia.price; tr.pujas = tr.pujas!.filter((q) => q !== mia); }
    return llega(c, tr, ask, card);
}
/** El jugador comprado o ganado firma. Si no entra en el plantel o ya está, va a la lista. */
function llega(c: Career, tr: Tr, ask: number, card: Card): Career {
    const got = playerOf(enVara(card, varaHoy(c)), `yo-${c.nextId++}`), p = amateurs(c) ? locally(got, LOCAL_TOP) : got, have = c.squad.some((q) => claveOf(q) === claveOf(p) && q.club === p.club);
    if (have || c.squad.length >= squadMax(c)) tr.list.push({ p, ...(have ? { rep: true } : {}) }); else join(c, p);
    c.news.push(`Compraste a ${nameOf(p)} por ${ask} créditos.`);
    return c;
}

/* ---------- pujar ---------- */
/** Por qué no se puede pujar `ask`, o null. El lugar en el plantel no hace falta: el que gana sin lugar lo recibe en su lista. */
export const bidBlock = (c: Career, ask: number): string | null => (c.season === 1 && c.day < FIRST_BUY ? `Podés comprar desde la fecha ${FIRST_BUY + 1}` : (trOf(c).pujas?.length ?? 0) >= MAX_BIDS ? `Ya tenés ${MAX_BIDS} pujas en pie` : ask > c.credits ? `Faltan ${ask - c.credits} créditos` : null);
/** Aparta los créditos y anota la puja antes de pedirla. */
export function startBid(prev: Career, id: string, ask: number, m: number, name: string): Career {
    if (bidBlock(prev, ask) || !(ask > 0) || trOf(prev).pujas?.some((q) => q.id === id)) return prev;
    const { c, tr } = open(prev); c.credits -= ask; tr.pujas = [...(tr.pujas ?? []), { id, price: ask, m, name }];
    return c;
}
/** El servidor la tomó o la rechazó: ahí vuelven los créditos. */
export function bidded(prev: Career, id: string, ok: boolean): Career {
    if (!trOf(prev).pujas?.some((q) => q.id === id)) return prev;
    const { c, tr } = open(prev), q = tr.pujas!.find((x) => x.id === id)!; if (ok) q.live = true; else { c.credits += q.price; tr.pujas = tr.pujas!.filter((x) => x !== q); }
    return c;
}
/** Cómo va una puja según el servidor. */
export interface BidState { estado: 'ganando' | 'superado' | 'ganado' | 'perdido' | 'no'; precio: number | null; carta: Card | null }
/** Pone las pujas al día: la que ganó trae al jugador; la superada o perdida devuelve los créditos. Cada una se resuelve una sola vez. */
export function settleBids(prev: Career, state: Record<string, BidState>): { c: Career; said: string[] } {
    const over = (q: Puja) => { const s = Object.hasOwn(state, q.id) ? state[q.id] : null; return s && s.estado !== 'ganando' ? s : null; };
    if (!trOf(prev).pujas?.some(over)) return { c: prev, said: [] };
    const { c, tr } = open(prev), said: string[] = [], was = tr.pujas!; tr.pujas = was.filter((q) => !over(q));
    for (const q of was) {
        const s = over(q); if (!s) continue;
        // Con otro precio, ese jugador llegó por la compra rápida y no por la puja.
        if (s.estado === 'ganado' && s.carta && s.precio === q.m) { llega(c, tr, q.price, s.carta); said.push(`Ganaste la puja por ${q.name}: ${q.price} créditos.`); continue; }
        c.credits += q.price; if (s.estado !== 'ganado') said.push(s.estado === 'superado' ? `Te superaron en la puja por ${q.name}. Volvieron ${q.price} créditos.` : `Perdiste la puja por ${q.name}. Volvieron ${q.price} créditos.`);
    }
    c.news.push(...said);
    return { c, said };
}
