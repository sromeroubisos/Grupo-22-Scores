/*
 * Las Leyendas desafían al campeón del mundo. El año que tu club de Mi Club gana el Mundial de Clubes, con la temporada ya
 * cerrada, puede jugar un partido contra ellas: uno solo. No cambia ascensos ni descensos. Ganarlo da un título, créditos y
 * una leyenda a elegir entre tres, que firma para el club. Puro.
 */
import { createRng, hashSeed, rngFromState } from '../../career/engine/random.ts';
import { LEYENDAS } from '../data/especiales.ts';
import { nameOf, ovr, type Player } from '../data/model.ts';
import { copy, crownless, facing, join, legendsFor, levelOf, ME, purse, shownIn, squadMax, WORLD_CUP, type Career } from './club.ts';
import { quick, winnerOf, type Result } from './league.ts';
import { scoreOf, type CupRec } from './memory.ts';
import { legendWeight } from './packs.ts';

export { LEYENDAS } from '../data/especiales.ts';
export const ICONS_CUP = 'Partido de las Leyendas';
/** El de este año: `n` es la temporada. */
export interface Ico { n: number; /** Hay un partido empezado a mano: si la partida se abre así, se perdió. */ live?: boolean; /** Cómo terminó, primero lo tuyo. */ r?: [number, number]; won?: boolean; pay?: number; /** La que firmó. */ got?: string }

/** Se puede jugar: tu club ganó el Mundial de Clubes en la temporada que terminó. */
export const iconsOn = (c: Career): boolean => c.sport === 'rugby' && c.gender === 'm' && !!c.ut && c.closed?.champs === 'Campeón' && (c.closed.extra ?? WORLD_CUP) === WORLD_CUP;
export const iconsNow = (c: Career): Ico | null => (iconsOn(c) && c.ico?.n === c.closed!.n ? c.ico : null);
/** Todavía no se jugó. */
export const iconsReady = (c: Career): boolean => iconsOn(c) && !iconsNow(c)?.r;
export function startIcons(prev: Career): Career { return iconsReady(prev) ? { ...prev, ico: { n: prev.closed!.n, live: true } } : prev; }
/** Terminó. Sin resultado, se lo abandonó. */
export function endIcons(prev: Career, r: Result | null): Career {
    if (!iconsReady(prev)) return prev;
    const c = copy(prev), end: Result = r ?? { h: ME, a: LEYENDAS, hs: 0, as: 28, ht: 0, at: 4, w: 1 }, won = winnerOf(end) === ME, mine = end.h === ME, pay = won ? purse(c) * 12 : r ? purse(c) * 2 : 0;
    c.ico = { n: c.closed!.n, r: mine ? [end.hs, end.as] : [end.as, end.hs], won, pay }; c.credits += pay;
    const me: [string, string] = [ME, c.you.name], they: [string, string] = [LEYENDAS, 'Leyendas'], rec: CupRec = { t: ICONS_CUP, w: won ? me : they, r: won ? they : me, s: scoreOf(end, winnerOf(end)), ...(won ? { won: 1 } : {}) };
    c.done = [...(c.done ?? []), rec]; c.closed!.rec?.copas.push(rec);
    if (won) crownless(c, ICONS_CUP);
    c.news = [won ? `Le ganaste a las Leyendas. Cobraste ${pay} créditos.` : r ? `Perdiste con las Leyendas. Cobraste ${pay} créditos.` : 'Dejaste el partido con las Leyendas sin terminar.'];
    return c;
}
/** Lo juega la máquina. */
export function simulateIcons(prev: Career): Career {
    if (!iconsReady(prev)) return prev;
    const rng = rngFromState(prev.rng), r = quick('rugby', ME, LEYENDAS, levelOf(prev, ME), facing(prev, LEYENDAS), rng, true);
    return endIcons({ ...prev, rng: rng.state }, r);
}
/** Ganaste y falta elegir quién firma. */
export const iconPending = (c: Career): boolean => { const q = iconsNow(c); return !!q?.won && !q.got && iconPicks(c).length > 0; };
/** Las tres que se ofrecen, de distinto puesto. Son siempre las mismas para ese año: volver a entrar no las cambia. */
export function iconPicks(c: Career): Player[] {
    if (!iconsNow(c)?.won || c.ico!.got) return [];
    const rng = createRng(hashSeed(`${c.open?.seed ?? c.season}:${c.closed!.n}:leyendas`)), pool = legendsFor(c).sort((a, b) => a.id.localeCompare(b.id)), out: Player[] = [], see = shownIn(c);
    while (out.length < 3 && pool.length) { const q = rng.weighted(pool, (p) => legendWeight(see(ovr(p)))); pool.splice(pool.indexOf(q), 1); if (!out.some((p) => p.pos === q.pos)) out.push(q); }
    return out.sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id));
}
/** Por qué no puede firmar todavía, o null. */
export const iconBlock = (c: Career): string | null => (c.squad.length >= squadMax(c) ? 'El plantel está completo: vendé a uno' : null);
/** Firma una de las tres. */
export function takeIcon(prev: Career, id: string): Career {
    const p = iconPicks(prev).find((q) => q.id === id); if (!p || iconBlock(prev)) return prev;
    const c = copy(prev); c.news = []; join(c, { ...p, id: `yo-${c.nextId++}` }); c.ico = { ...c.ico!, got: nameOf(p) };
    c.news.unshift(`${nameOf(p)} firmó para tu club. Está en la reserva.`);
    return c;
}
/** Cómo se llama el botón que lleva a este partido. */
export const iconsLabel = (c: Career): string => (iconsReady(c) ? 'Jugar contra las Leyendas' : iconPending(c) ? 'Elegir tu leyenda' : 'Ver el partido de las Leyendas');
