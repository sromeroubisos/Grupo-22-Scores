/*
 * Lo que se sabe de los jugadores de otros clubes, en el Modo carrera. De los famosos y de las figuras de la liga
 * propia se sabe todo. Del resto hay una estimación, y para descubrir cuánto valen y hasta dónde llegan hay que
 * ojearlos unas fechas. Lo descubierto queda. Un buen ojeador estima mejor y termina antes. Puro y determinista.
 */
import { hashSeed } from '../../career/engine/random.ts';
import { CLUBS, ovr, type Player } from '../data/model.ts';
import { toWorld } from '../data/scale.ts';
import { amateurs, hasMarket, leagueOf, ligaMia, ME, teamFor, type Career } from './club.ts';

type Quien = Pick<Player, 'first' | 'last'>;
/** Desde cuánto, en la escala mundial, lo conoce todo el mundo. */
export const FAMOSO = 88;
/** Cuántas figuras se conocen de cada club de la liga propia, y cuántos informes se guardan. */
const FIGURAS = 3, INFORMES = 200;
export const claveDe = (club: string, p: Quien) => `${club}|${p.first}|${p.last}`;
/** Si en esta carrera hay que descubrir jugadores: solo donde se puede ojear. */
export const hayVelo = (c: Career): boolean => !!ligaMia(c) && hasMarket(c) && !c.am;
const figuras = new WeakMap<Career, Map<string, Set<string>>>();
function figurasDe(c: Career, club: string): Set<string> {
    let m = figuras.get(c); if (!m) figuras.set(c, (m = new Map())); let l = m.get(club);
    if (!l) m.set(club, (l = new Set(teamFor(c, club).players.slice().sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)).slice(0, FIGURAS).map((p) => claveDe(club, p))))); return l;
}
/** Si se sabe cuánto vale. Los de las selecciones se conocen siempre. */
export function conocido(c: Career, club: string, p: Player): boolean {
    if (!hayVelo(c) || club === ME || club.startsWith('camp-') || (amateurs(c) ? toWorld(ovr(p)) : ovr(p)) >= FAMOSO) return true;
    const k = claveDe(club, p); return !!c.vistos?.includes(k) || CLUBS[c.sport].find((q) => q.id === club)?.group === 'sel' || (leagueOf(c).includes(club) && figurasDe(c, club).has(k));
}
/** Entre cuánto y cuánto se estima que vale. Siempre la misma estimación para el mismo jugador. */
export function estimado(c: Career, club: string, p: Player): [number, number] { const w = 8 - c.staff.ojeador * 2, v = ovr(p), lo = v - (hashSeed(`velo:${claveDe(club, p)}`) % (w + 1)); return [lo, lo + w]; }
/** Cómo se muestra la valoración de uno: el número, si se conoce, o la estimación. */
export const valeDe = (c: Career, club: string, p: Player, see: (v: number) => number): string => (conocido(c, club, p) ? `${see(ovr(p))}` : estimado(c, club, p).map((v) => see(Math.min(99, v))).join('-'));
/** Cuántas fechas tarda el informe. */
export const tarda = (c: Career) => (c.staff.ojeador >= 2 ? 1 : 2);
export const descubrir = (c: Career, k: string): void => { if (!c.vistos?.includes(k)) c.vistos = [...(c.vistos ?? []), k].slice(-INFORMES); };
export const soundVistos = (l: unknown) => l === undefined || (Array.isArray(l) && l.length <= INFORMES && l.every((q) => typeof q === 'string' && q.length < 200));
