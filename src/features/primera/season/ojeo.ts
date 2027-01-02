/*
 * El ojeo, en el Modo carrera: seguir a un jugador de cualquier club, preguntar cuánto piden por él y, cuando llega la
 * respuesta, ficharlo o regatear. Entran cinco a la vez. La respuesta tarda unas fechas y sale de la semilla: la misma
 * pregunta, el mismo día, contesta siempre igual. En Mi Club no va: ahí se ficha con sobres y entre usuarios. Puro.
 */
import { pasesBlock, ventana } from './ventanas.ts';
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { CLUBS, nameOf, ovr, STARTERS, type Player } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { price } from './carta.ts';
import { charla, clubOf, copy, hasMarket, leagueOf, levelOf, MAX_SIGN, maxYears, ME, rivalLevel, shownIn, squadMax, teamFor, type Career } from './club.ts';
import { acepta, pactado, pasaTope, type Terminos } from './firma.ts';
import { fresh } from './packs.ts';
import { cinco, conAnios, responder, type Trato } from './trato.ts';
import { conocido, descubrir, tarda } from './velo.ts';

/** `w`: fechas que faltan para la respuesta. `ask`: lo que piden, y `till`, cuántas fechas vale. `no`: por qué no viene. `cut`: hay una oferta en camino, de las partidas de antes. `t`: lo que se va negociando. */
export interface Ojeado { id: string; club: string; f: string; l: string; w?: number; ask?: number; till?: number; no?: string; cut?: true; t?: Trato; /** El mail no se abrió. */ mail?: true; /** Fechas que faltan para tener el informe: cuánto vale y hasta dónde llega. */ d?: number }
export const EYES = 5, ASK_DAYS = 4;
/** Cuánto por encima de tu nivel acepta venir uno. */
export const REACH = 6;
export const eyeId = (club: string, p: Pick<Player, 'first' | 'last'>) => `${club}|${p.first}|${p.last}`;
const who = (c: Career, q: Ojeado): { p: Player; at: number } | null => { const l = teamFor(c, q.club).players, at = l.findIndex((p) => p.first === q.f && p.last === q.l); return at < 0 ? null : { p: l[at], at }; };
export interface Seguido { q: Ojeado; p: Player; /** Es titular en su club. */ first: boolean }
/** Los que se siguen, con sus datos de hoy. El que ya no está en su club se cae solo. */
export const eyesOf = (c: Career): Seguido[] => (c.eyes ?? []).flatMap((q) => { const x = who(c, q); return x ? [{ q, p: x.p, first: x.at < STARTERS[c.sport] }] : []; });
/** Por qué no se puede seguir a uno, o null. */
export function eyeBlock(c: Career, club: string): string | null {
    const k = CLUBS[c.sport].find((q) => q.id === club);
    return !hasMarket(c) ? 'En Mi Club se ficha con sobres y traspasos' : c.am ? 'En un club amateur no se ficha' : club === ME ? 'Ya es tuyo' : k?.group === 'sel' ? 'Está con su selección: buscalo en su club' : eyesOf(c).length >= EYES ? `Ya seguís a ${EYES}` : null;
}
export function follow(prev: Career, club: string, p: Pick<Player, 'first' | 'last'>): Career {
    const id = eyeId(club, p); if (eyeBlock(prev, club) || prev.eyes?.some((q) => q.id === id)) return prev;
    const c = copy(prev), x = who(prev, { id, club, f: p.first, l: p.last }); c.eyes = [...eyesOf(prev).map((e) => e.q), { id, club, f: p.first, l: p.last, ...(x && !conocido(prev, club, x.p) ? { d: tarda(prev) } : {}) }]; return c;
}
export function unfollow(prev: Career, id: string): Career { if (!prev.eyes?.some((q) => q.id === id)) return prev; const c = copy(prev); c.eyes = c.eyes!.filter((q) => q.id !== id); return c; }
const edit = (prev: Career, id: string, f: (q: Ojeado, c: Career) => void): Career => { if (!prev.eyes?.some((q) => q.id === id)) return prev; const c = copy(prev); f(c.eyes!.find((q) => q.id === id)!, c); return c; };
const lot = (c: Career, q: Ojeado, key: string) => createRng(hashSeed(`ojeo:${c.open?.seed ?? c.season}:${key}:${c.day}:${q.id}`));
/** Se puede preguntar: no hay una respuesta en camino ni una oferta en pie. */
export const canAsk = (c: Career, q: Ojeado) => !c.closed && !c.am && !q.w && !q.ask && !q.no;
/** Pregunta cuánto piden. Con un buen ojeador contestan antes. */
export const tantear = (prev: Career, id: string): Career => edit(prev, id, (q, c) => { if (canAsk(prev, q)) q.w = Math.max(1, lot(c, q, 'espera').int(1, 3) - Math.floor(c.staff.ojeador / 2)); });
export const tratoOjo = (q: Ojeado): Trato => q.t ?? { n: 0, pide: q.ask ?? 0, base: q.ask ?? 0, ...(q.cut ? { fin: true as const } : {}) };
/** Ofrece menos. Contestan en el momento: aceptan, se acercan o cortan la charla. */
export const regatear = (prev: Career, id: string, monto: number): Career => {
    const q = prev.eyes?.find((x) => x.id === id), t = q?.ask && !q.w && !prev.closed ? tratoOjo(q) : null; if (!t || t.fin || !(monto > 0) || monto >= t.pide) return prev;
    return edit(prev, id, (x, c) => { const r = responder(t, cinco(monto), Math.round(t.base * charla(c, `${id}:limite`).float(0.8, 1)), charla(c, `${id}:${t.n}:${cinco(monto)}`)); if (r) { x.t = r; x.ask = r.pide; } else { delete x.ask; delete x.till; delete x.t; x.no = 'Cortaron la charla: no les gustó la oferta.'; } });
};
const five = (v: number) => Math.max(5, Math.round(v / 5) * 5);
/** Pasa una fecha: llegan las respuestas y vencen los precios. Va desde `advance`. */
export function stepEyes(c: Career): void {
    if (!c.eyes?.length || c.am) return; // en un club amateur no se ficha: la lista queda guardada
    c.eyes = eyesOf(c).map(({ q: was, p, first }) => {
        const q = { ...was }, name = nameOf(p), club = clubOf(c, q.club).name;
        // Las partidas de antes ya seguían a algunos: esos también tienen su informe.
        if (q.d || !conocido(c, q.club, p)) { q.d = (q.d ?? 1) - 1; if (q.d <= 0) { delete q.d; descubrir(c, q.id); const see = shownIn(c); c.news.push(`Llegó el informe de ${name}: vale ${see(ovr(p))} y puede llegar a ${see(p.pot)}.`); } }
        if (q.w) {
            if (--q.w > 0) return q;
            delete q.w; q.mail = true; const rng = lot(c, q, q.ask ? 'regateo' : 'precio');
            if (q.ask) { const v = rng.next(); if (v < 0.45) { q.ask = five(q.ask * 0.85); q.till = ASK_DAYS; } else if (v < 0.85) q.till = ASK_DAYS; else { delete q.ask; q.no = 'Cortaron la charla: no les gustó la oferta.'; } }
            else if (ovr(p) > Math.max(levelOf(c, ME), rivalLevel(c)) + REACH) q.no = 'No quiere venir: hoy tu club le queda chico.';
            else if (rng.chance(0.15)) q.no = 'El club no lo vende este año.';
            else { q.ask = five(price(p) * (first ? 1.3 : 1.1) * (leagueOf(c).includes(q.club) ? 1.2 : 1) * (0.9 + rng.next() * 0.3)); q.till = ASK_DAYS; }
            c.news.push(`Te llegó un mail de ${club} por ${name}.`);
        } else if (q.till && ventana(c).abierta && --q.till <= 0) { delete q.ask; delete q.till; delete q.cut; delete q.t; delete q.mail; c.news.push(`Venció el precio de ${name}. Podés volver a preguntar.`); }
        return q;
    });
}
/** Año nuevo: se sigue a los mismos, sin respuestas viejas. */
export const newEyes = (l: Ojeado[] | undefined) => l?.map(({ id, club, f, l: last, d }) => ({ id, club, f, l: last, ...(d ? { d } : {}) }));
export const mails = (c: Career) => (c.am ? [] : eyesOf(c)).filter((x) => x.q.mail);
export const openMail = (prev: Career, id: string): Career => (prev.eyes?.find((q) => q.id === id)?.mail ? edit(prev, id, (q) => { delete q.mail; }) : prev);
/** Por qué no se puede firmar, o null. */
export const signBlock = (c: Career, q: Ojeado, anios = 1): string | null => (c.am ? 'En un club amateur no se ficha' : !q.ask || q.w ? 'Todavía no hay precio' : c.closed ? 'Terminó la temporada' : pasesBlock(c) ?? (c.squad.length >= squadMax(c) ? 'Plantel completo' : c.signed >= MAX_SIGN ? 'Sin fichajes este año' : conAnios(q.ask, anios) > c.credits ? `Faltan ${conAnios(q.ask, anios) - c.credits} créditos` : null));
export function fichar(prev: Career, id: string, anios = 1, t?: Terminos): Career {
    const x = eyesOf(prev).find((q) => q.q.id === id); if (!x || anios < 1 || anios > maxYears(x.p) || signBlock(prev, x.q, anios) || (t && (pasaTope(prev, x.p, t) || !acepta(prev, x.p, x.q.club, t).ok))) return prev;
    const c = copy(prev), { q, p: was } = x, p = fresh(was, `yo-${c.nextId++}`), from = was.from ?? countryOf(q.club, CLUBS[c.sport].find((k) => k.id === q.club)?.group ?? 'club');
    if (from !== 'ARG') p.from = from;
    c.credits -= conAnios(q.ask!, anios); c.signed++; c.squad.push(p); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + anios, ...(t ? pactado(prev, x.p, t) : {}) };
    c.gone = { ...c.gone, [q.club]: [...(c.gone?.[q.club] ?? []), `${was.first} ${was.last}`] }; c.eyes = c.eyes!.filter((e) => e.id !== id);
    return c;
}
/** Si viene bien en una copia de seguridad. */
export const soundEyes = (l: unknown) => l === undefined || (Array.isArray(l) && l.length <= EYES && l.every((q: Ojeado) => q && [q.id, q.club, q.f, q.l].every((v) => typeof v === 'string' && v.length < 200) && [q.w, q.ask, q.till, q.d].every((v) => v === undefined || (Number.isFinite(v) && v! >= 0)) && (q.no === undefined || typeof q.no === 'string')));
