/*
 * Los préstamos, en el Modo carrera: un club cede por una o dos temporadas a un joven que no usa. Acá se entrena y
 * juega; cuando termina, se lo puede comprar a lo que vale en ese momento o devolver como quedó. Quién presta y a quién
 * sale de la semilla, sin mover el azar de la partida. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { CLUBS, nameOf, ovr, STARTERS, type Player } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { price } from './carta.ts';
import { clubOf, conContrato, copy, drop, hasMarket, isAny, leagueOf, levelOf, maxYears, ME, rivalLevel, squadMax, teamFor, type Career } from './club.ts';
import { acepta, pactado, type Terminos } from './firma.ts';
import { fresh } from './packs.ts';
import { cinco, conAnios } from './trato.ts';
import { pasesBlock } from './ventanas.ts';

/** De quién es, con qué nombre figura allá, hasta qué temporada se queda y cuánto valía al llegar. `va`: ya se decidió devolverlo. */
export interface Prestado { club: string; n: string; hasta: number; de: number; va?: 1; /** Vino como joker médico por este lesionado, y se va cuando él vuelva (`joker.ts`). */ jk?: string }
export interface Cedido { p: Player; club: string }
export const MAX_PREST = 3, EDAD_PREST = 24, OFRECE = 8;
/** Cuánto por encima de tu nivel acepta venir uno, y cada cuántas fechas cambia la lista. */
const REACH = 5, CADA = 5;
export const prestados = (c: Career): Player[] => c.squad.filter((p) => c.files[p.id]?.pr && !c.files[p.id].pr!.jk);
export const vaPrestamo = (c: Career): boolean => hasMarket(c) && !c.am && conContrato(c);
const suerte = (c: Career, key: string) => createRng(hashSeed(`prestamo:${c.open?.seed ?? 0}:${c.season}:${key}`));
/** Por qué hoy no se puede pedir a nadie, o null. */
export const cupoBlock = (c: Career): string | null => (!vaPrestamo(c) ? 'En tu división no hay préstamos' : c.closed ? 'Terminó la temporada' : pasesBlock(c) ? pasesBlock(c) : prestados(c).length >= MAX_PREST ? `Ya tenés ${MAX_PREST} a préstamo` : c.squad.length >= squadMax(c) ? 'Plantel completo' : null);
/** Por qué el club no presta a ese, o null. `at`: su lugar en el plantel. */
function noPresta(c: Career, club: string, p: Player, at: number): string | null {
    return club === ME ? 'Ya es tuyo' : CLUBS[c.sport].find((k) => k.id === club)?.group === 'sel' ? 'Está con su selección' : at < 0 ? 'Ya no está en ese club' : at < STARTERS[c.sport] ? 'Es titular: no lo prestan' : p.age < 18 ? 'Prestan desde los 18 años' : p.age > EDAD_PREST ? `Prestan hasta los ${EDAD_PREST} años` : ovr(p) > Math.max(levelOf(c, ME), rivalLevel(c)) + REACH ? 'Hoy tu club le queda chico' : suerte(c, `${club}|${nameOf(p)}`).chance(0.25) ? 'Este año no lo prestan' : null;
}
const lugar = (l: Player[], p: Pick<Player, 'first' | 'last'>) => l.findIndex((q) => q.first === p.first && q.last === p.last);
export const prestBlock = (c: Career, club: string, p: Player): string | null => cupoBlock(c) ?? noPresta(c, club, p, lugar(teamFor(c, club).players, p));
/** Los que se ofrecen hoy: uno por club, de los que tienen algo para crecer. */
export function ofrecidos(c: Career): Cedido[] {
    if (!vaPrestamo(c) || c.closed) return [];
    const rng = suerte(c, `lista:${Math.floor(c.day / CADA)}`), mine = levelOf(c, ME), out: Cedido[] = [];
    const clubs = [...new Set([...c.divs.flat(), ...c.cont])].filter((id) => id !== ME && levelOf(c, id) >= mine - 4).sort().map((id) => ({ id, at: rng.next() })).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
    for (const { id } of clubs.slice(0, 24)) {
        const l = teamFor(c, id).players, p = l.filter((q, i) => i >= STARTERS[c.sport] && q.pot >= ovr(q) + 2 && ovr(q) >= rivalLevel(c) - 9 && !noPresta(c, id, q, i)).sort((a, b) => b.pot - a.pot || ovr(b) - ovr(a) || a.id.localeCompare(b.id))[0];
        if (p) out.push({ p, club: id }); if (out.length >= OFRECE) break;
    }
    return out.sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id));
}
/** Lo que se paga por tenerlo. El sueldo va aparte, como el de cualquiera. */
export const cargo = (p: Player, anios: number) => cinco(price(p) * 0.1 * anios);
/** Con lo que se agrega para ganarle a otro club. */
export const cargoCon = (p: Player, anios: number, t?: Terminos) => cinco(cargo(p, anios) * (t?.x ?? 1));
export function pedir(prev: Career, club: string, p: Player, anios: number, t?: Terminos): Career {
    if (![1, 2].includes(anios) || prestBlock(prev, club, p) || cargoCon(p, anios, t) > prev.credits || (t && !acepta(prev, p, club, t, true).ok)) return prev;
    const c = copy(prev), l = teamFor(prev, club).players, was = l[lugar(l, p)], q = fresh(was, `yo-${c.nextId++}`), from = was.from ?? countryOf(club, CLUBS[c.sport].find((k) => k.id === club)?.group ?? 'club'), n = `${was.first} ${was.last}`, hasta = c.season + anios - 1;
    if (from !== 'ARG') q.from = from;
    c.credits -= cargoCon(was, anios, t); c.squad.push(q); c.files[q.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: hasta, was: ovr(q), pr: { club, n, hasta, de: ovr(q) }, ...(t ? pactado(prev, p, t, true, cargoCon(p, anios, t)) : {}) };
    c.gone = { ...c.gone, [club]: [...(c.gone?.[club] ?? []), n] };
    // Si ya había pasado por acá, allá jugaba como había quedado: sale de esa lista.
    c.ex = c.ex.filter((x) => !(x.club === club && x.p.first === was.first && x.p.last === was.last));
    return c;
}
/** A los que se les termina el préstamo y todavía no se decidió qué hacer. Solo con el año cerrado. */
export const vencen = (c: Career): Player[] => (c.closed && !c.dt?.fuera ? prestados(c).filter((p) => { const q = c.files[p.id].pr!; return !q.va && q.hasta <= c.season; }) : []);
/** Lo que cuesta quedárselo hoy: lo que vale como está ahora. */
export const compra = (p: Player, anios: number) => conAnios(price(p), anios);
export function comprar(prev: Career, id: string, anios: number): Career {
    const p = vencen(prev).find((q) => q.id === id); if (!p || anios < 1 || anios > maxYears(p) || compra(p, anios) > prev.credits) return prev;
    const c = copy(prev); c.credits -= compra(p, anios); delete c.files[id].pr; c.files[id].end = c.season + anios; return c;
}
export function devolver(prev: Career, id: string): Career { if (!vencen(prev).some((q) => q.id === id)) return prev; const c = copy(prev); c.files[id].pr!.va = 1; return c; }
/** Empieza otro año: vuelven a su club los que terminaron, como quedaron. Si el club pasó a ser amateur, vuelven todos. */
export function vuelven(c: Career): void {
    for (const p of c.squad.filter((x) => c.files[x.id]?.pr)) {
        const q = c.files[p.id].pr!; if (q.hasta >= c.season && vaPrestamo(c) && !q.jk) continue;
        seVuelve(c, p); c.news.push(`Terminó el préstamo de ${nameOf(p)}. Volvió a ${clubOf(c, c.ex[c.ex.length - 1].club).name}.`);
    }
}
/** El lesionado volvió, o ya no está en el club: su joker vuelve al suyo. */
export function cierraJokers(c: Career): void {
    for (const p of c.squad.filter((x) => c.files[x.id]?.pr?.jk)) {
        const roto = c.squad.find((q) => q.id === c.files[p.id].pr!.jk); if (roto && roto.inj > 0) continue;
        seVuelve(c, p); const club = clubOf(c, c.ex[c.ex.length - 1].club).name; c.news.push(roto ? `${nameOf(roto)} se recuperó: ${nameOf(p)}, el joker médico, volvió a ${club}.` : `${nameOf(p)}, el joker médico, volvió a ${club}.`);
    }
}
/** Vuelve a su club como quedó. */
function seVuelve(c: Career, p: Player): void {
    const q = c.files[p.id].pr!, b = c.files[p.id], club = q.jk || isAny(c, q.club) ? q.club : leagueOf(c).filter((id) => id !== ME).sort()[0];
    drop(c, c.squad.indexOf(p)); delete c.files[p.id];
    c.ex = [...c.ex, { p: { ...p, energy: 100, inj: 0, pj: 0, goals: 0 }, club, season: q.jk && !c.closed && c.day > 0 ? c.season : c.season - 1, pr: 1 as const, bio: { yrs: b.yrs, pj: b.pj, g: b.g, ...(b.st ? { st: b.st } : {}) } }].slice(-10);
}
export const soundPrest = (q: unknown): boolean => { const v = q as Prestado | undefined; return v === undefined || (!!v && typeof v.club === 'string' && typeof v.n === 'string' && Number.isFinite(v.hasta) && Number.isFinite(v.de) && (v.va === undefined || v.va === 1) && (v.jk === undefined || (typeof v.jk === 'string' && v.jk.length < 80))); };
