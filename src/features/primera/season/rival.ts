/*
 * El rival de la semana de Mi Club: un equipo famoso, el mismo para todos, con su valoración de verdad. Es un partido
 * aparte: no toca la liga, la energía, las lesiones, los créditos ni la suerte de la partida. Se juega a mano y se repite
 * cuantas veces se quiera; la primera vez que le ganás en la semana, elegís a uno de tres jugadores. La semana llega de la
 * pantalla (`weekOf`). Puro.
 */
import { hashSeed } from '../../career/engine/random.ts';
import { especial, LEYENDAS, MUNDO, NORTE, SUR } from '../data/especiales.ts';
import { originalClub, ovr, type Gender, type MatchTeam, type Player, type Sport, nameOf, claveOf } from '../data/model.ts';
import { toLocal } from '../data/scale.ts';
import { amateurs, clubOf, copy, gift, levelOf, ME, onPitch, openPack, squadMax, welcome, type Career } from './club.ts';
import { winnerOf, type Result } from './league.ts';
import type { Pack } from './packs.ts';

/** Lo último que se le ganó. */
export interface Riv { /** La semana más nueva que se ganó. */ week: number; /** Contra quién y cómo salió, primero lo tuyo. */ vs: string; r: [number, number]; /** Los premios de la temporada `n`. */ n: number; paid: number; /** Los tres para elegir, mientras no se eligió, y de qué sobre son. */ p?: Player[]; pack?: Pack; /** El que firmó. */ got?: string; /** Semanas seguidas ganándole. */ racha?: number; /** A quiénes les ganó alguna vez. */ won?: string[] }

/** Cada cuántas semanas seguidas hay un sobre. */
export const RACHA = 3;

/** Cuántas semanas por temporada dejan un jugador: entre todas, menos gente que un sobre. Las demás se juegan por gusto. */
export const RIVAL_PRIZES = 4;

/** En el orden en que pasan: primero uno, después otro de distinta clase. Con la lista fija, la semana alcanza para saber a quién le toca. */
const LISTS: Record<`${Sport}-${Gender}`, string[]> = {
    'rugby-m': [LEYENDAS, 'nat-nzl', 'club-stade-toulousain', 'nat-arg', 'club-crusaders', NORTE, 'nat-rsa', 'club-leinster', 'nat-fra', 'club-saracens', SUR, 'nat-irl', 'club-bulls', 'nat-aus', 'club-rc-toulon', MUNDO, 'nat-eng', 'club-saitama-wild-knights', 'nat-fij', 'club-munster', 'nat-sco', 'club-blues', 'nat-wal', 'club-leicester-tigers'],
    'rugby-f': ['natf-nzl', 'fen-gloucester-hartpury', 'natf-arg', 'ffr-stade-toulousain', 'natf-eng', 'nzf-blues', 'natf-can', 'fen-saracens', 'natf-fra', 'auf-waratahs', 'natf-aus', 'nzf-matatu', 'natf-usa', 'fen-harlequins', 'natf-irl', 'nzf-hurricanes-poua'],
    'hockey-m': ['nc-arg', 'c-met-san-fernando', 'nc-ned', 'c-met-banco-provincia', 'nc-ger', 'c-met-mitre', 'nc-bel', 'c-met-ciudad', 'nc-aus', 'c-met-geba', 'nc-ind', 'c-ctr-jockey-club-rosario', 'nc-esp', 'c-met-ducilo', 'nc-eng', 'c-tuc-huirapuca'],
    'hockey-f': ['nd-ned', 'd-met-lomas-athletic', 'nd-arg', 'd-met-santa-barbara', 'nd-ger', 'd-met-geba', 'nd-aus', 'd-met-club-italiano', 'nd-bel', 'd-met-san-fernando', 'nd-eng', 'd-met-belgrano-athletic', 'nd-chn', 'd-lit-duendes', 'nd-esp', 'd-met-river-plate'],
};
export const rivalsFor = (sport: Sport, gender: Gender): readonly string[] => LISTS[`${sport}-${gender}`];
/** El de esa semana: pasan todos antes de repetir. */
export function rivalOf(sport: Sport, gender: Gender, week: number): string { const l = rivalsFor(sport, gender), n = l.length; return l[((Math.trunc(week) % n) + n) % n]; }

/** Solo en Mi Club. */
export const rivalOn = (c: Career): boolean => !!c.ut && !c.real;
export const rivalId = (c: Career, week: number): string => rivalOf(c.sport, c.gender, week);
/** Con cuánto juega, como se guarda en esta partida: lo mismo que vale en el partido rápido, sin mirar cómo anda tu club ni lo que cambió el mundo de la partida. */
export function rivalStrength(c: Career, week: number): number { const id = rivalId(c, week), v = (especial(id) ?? originalClub(c.sport, id) ?? clubOf(c, id)).level; return amateurs(c) ? toLocal(v) : v; }
/** Los dos equipos como entran a la cancha: el rival con lo suyo y tu gente descansada, porque la energía de la liga no cuenta. Nada de esto se guarda. */
export function rivalPitch(c: Career, week: number): { home: MatchTeam; away: MatchTeam; see: (v: number) => number } {
    const id = rivalId(c, week), squad = c.squad.map((p) => ({ ...p, energy: 100 }));
    // Sin el handicap de la liga: no lo acerca a tu nivel.
    return onPitch({ ...c, squad, par: true, adj: { ...c.adj, [id]: (c.adj[id] ?? 0) + rivalStrength(c, week) - levelOf(c, id) } }, ME, id);
}
/** La semilla del partido. `n`: el intento. No gasta la de la partida. */
export const rivalSeed = (c: Career, week: number, n: number): number => hashSeed(`rival:${c.open?.seed ?? c.season}:${week}:${n}`);

const paidIn = (c: Career) => (c.riv?.n === c.season ? c.riv.paid : 0);
/** Cuántos premios quedan en la temporada. */
export const rivalLeft = (c: Career): number => Math.max(0, RIVAL_PRIZES - paidIn(c));
/** Por qué ganarle esta semana no deja un jugador, o null. Una semana anterior a la última ganada no vuelve a dar premio. */
export function prizeBlock(c: Career, week: number): string | null {
    if (c.riv && week <= c.riv.week) return week === c.riv.week ? 'Ya le ganaste esta semana' : 'El premio vuelve en una semana nueva';
    return rivalLeft(c) ? null : 'Ya sumaste los jugadores de esta temporada';
}
/** Tres del sobre de la división. Es un sobre abierto en una copia de la partida: la semana dice cuál. Con el plantel en la lista de traspasos, no salen repetidos ni falta lugar. */
function trio(c: Career, week: number): { p: Player[]; pack: Pack } {
    const d = copy(c), ut = d.ut!; ut.open = null; ut.own = {}; gift(d, 'bronce', '');
    const pack = Object.keys(ut.own)[0] as Pack; ut.seen = { [pack]: 1_000_000 + week };
    d.tr = { ...(d.tr ?? { buy: null }), list: [...(d.tr?.list ?? []), ...d.squad.map((p) => ({ p, cap: 0 }))] }; d.squad = [];
    // Si se puede, de distinto puesto. Una leyenda no: esas salen de los sobres de oro.
    const l = openPack(d, pack).ut!.open!.cards.filter((p) => !p.leg), p = l.filter((q, i) => l.findIndex((x) => x.pos === q.pos) === i);
    return { pack, p: [...p, ...l.filter((q) => !p.includes(q))].slice(0, 3).map((q, i) => ({ ...q, id: `riv-${i}` })) };
}
/** Cuántas semanas seguidas lleva. Se corta si pasa una semana entera sin ganarle. */
export const rachaDe = (c: Career, week: number): number => (c.riv && week - c.riv.week <= 1 ? c.riv.racha ?? 1 : 0);
/** Si ganarle esta semana dejó el sobre de la racha. */
export const rachaPaga = (c: Career, week: number): boolean => c.riv?.week === week && rachaDe(c, week) % RACHA === 0;
/** A cuántos distintos les ganó, y cuántos hay. Las partidas de antes solo recuerdan al último. */
const vencidos = (c: Career): string[] => c.riv?.won ?? (c.riv ? [rivalId(c, c.riv.week)] : []);
export const rivalTally = (c: Career): [number, number] => [vencidos(c).length, rivalsFor(c.sport, c.gender).length];
/** Terminó el partido, jugado a mano. Perder o repetirlo no cambia nada. */
export function endRival(prev: Career, week: number, r: Result): Career {
    if (!rivalOn(prev) || winnerOf(r) !== ME || rivalPending(prev) || (prev.riv && week <= prev.riv.week)) return prev;
    const c = copy(prev), mine = r.h === ME, free = !prizeBlock(prev, week);
    c.riv = { week, vs: clubOf(prev, rivalId(prev, week)).name, r: mine ? [r.hs, r.as] : [r.as, r.hs], n: c.season, paid: paidIn(prev) + Number(free), racha: (prev.riv && week === prev.riv.week + 1 ? prev.riv.racha ?? 1 : 0) + 1, won: [...new Set([...vencidos(prev), rivalId(prev, week)])], ...(free ? trio(prev, week) : {}) };
    if (rachaPaga(c, week)) gift(c, 'oro', 'por ganarle tres semanas seguidas al Rival de la semana');
    return c;
}
/** Los que se ofrecen: quedan fijos hasta elegir, salvo que uno haya llegado por otro lado. */
export function rivalPicks(c: Career): Player[] {
    const mine = new Set([...c.squad, ...(c.tr?.list ?? []).map((q) => q.p), ...(c.ut?.open?.cards ?? [])].map(claveOf));
    return (c.riv?.p ?? []).filter((p) => !mine.has(claveOf(p))).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id));
}
/** Le ganaste y falta elegir. No vence. */
export const rivalPending = (c: Career): boolean => rivalOn(c) && rivalPicks(c).length > 0;
/** Por qué no puede firmar todavía, o null. */
export const rivalBlock = (c: Career): string | null => (c.squad.length >= squadMax(c) ? 'El plantel está completo: vendé a uno' : null);
/** Firma uno de los tres, con el tope de venta de los que salen de un sobre. */
export function takeRival(prev: Career, id: string): Career {
    const p = rivalOn(prev) ? rivalPicks(prev).find((q) => q.id === id) : undefined; if (!p || rivalBlock(prev)) return prev;
    const c = copy(prev), pack = c.riv!.pack!; c.news = []; delete c.riv!.p; delete c.riv!.pack; c.riv!.got = nameOf(p);
    welcome(c, { ...p, id: `yo-${c.nextId++}` }, pack);
    c.news.unshift(`${nameOf(p)} se suma al plantel. Está en la reserva.`);
    return c;
}
/** La línea de Inicio, o null si no va. `soft`: no hay un jugador esperando que lo elijan. */
export function rivalLabel(c: Career, week: number | null): { title: string; sub: string; soft: boolean } | null {
    if (!rivalOn(c) || (week === null && !rivalPending(c))) return null;
    if (rivalPending(c)) return { title: 'Elegí a tu jugador', sub: `Le ganaste a ${c.riv!.vs}`, soft: false };
    const name = clubOf(c, rivalId(c, week!)).name, why = prizeBlock(c, week!);
    return { title: 'Rival de la semana', sub: why ?? name, soft: true };
}
