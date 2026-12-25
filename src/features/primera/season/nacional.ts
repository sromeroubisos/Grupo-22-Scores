/*
 * Las universidades de Estados Unidos: cada circuito tiene un ranking de todos sus clubes, que se mueve en cada fecha, y
 * cuando terminan las ligas se juega un nacional a un partido. Entran los campeones de las conferencias y, hasta completar
 * el cuadro, los mejores del ranking. Se juega con el año cerrado, como los sevens; si no se juega, se simula. Puro.
 */
import { hashSeed } from '../../career/engine/random.ts';
import { findClub, worldly, type Club, type Player } from '../data/model.ts';
import { circuitOf, type Circuit } from './clubcups.ts';
import { clubOf, copy, crownless, divisionName, finalOrder, gift, leagueOf, levelOf, ME, others, purse, rounds, shownIn, standings, type Career } from './club.ts';
import { fate, newLeague, nextGame, playGame, type League } from './custom.ts';
import { loserOf } from './formato.ts';
import { winnerOf, type Result } from './league.ts';
import { scoreOf, type CupRec } from './memory.ts';

/** El de este año: `n` es la temporada. */
export interface Nat { n: number; l: League; /** Ya se cobró. */ paid?: boolean }
/** El club, como entra al nacional. */
export const YOU = 'us-yo';
/** El circuito de la liga propia, si tiene ranking y nacional. */
export function circuitIn(c: Career): Circuit | null { return c.sport === 'rugby' && c.gender === 'm' && c.real && c.div >= 0 ? circuitOf(c.real.tiers[c.div].id) ?? null : null; }

/** Una conferencia: sus clubes, lo jugado fecha por fecha y quién va primero o ya ganó. */
interface Field { name: string; ids: string[]; days: Result[][]; first: string | null; done: boolean }
function daysOf(rs: [string, string][][], l: Result[]): Result[][] {
    const out: Result[][] = []; let at = 0;
    for (const r of rs) { if (at >= l.length) break; out.push(l.slice(at, at + r.length)); at += r.length; }
    return out;
}
function fields(c: Career, q: Circuit): Field[] {
    const played = c.results.length > 0, ko = c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : []);
    const own: Field = { name: divisionName(c.div, c), ids: leagueOf(c).slice(), days: [...daysOf(rounds(c), c.results), ...ko], first: c.closed ? finalOrder(c)[0] : played ? standings(c)[0].id : null, done: !!c.closed };
    const rest = others(c, false, (t) => t.zone === q.zone && t.group !== 'tuya').map((t): Field => ({ name: t.name, ids: t.ids, days: [...daysOf(t.rounds, t.results), ...t.ko], first: t.champion ?? (t.results.length ? t.rows[0].id : null), done: !!t.champion }));
    return [own, ...rest];
}
export interface Rank { id: string; /** De qué conferencia es. */ at: string; w: number; l: number; /** Puestos que ganó en la última fecha, o que perdió. */ up: number }
const STEP = 20, MOVE = 44;
/** Los puntos de cada uno: arranca de su nivel, y cada partido suma según a quién se le ganó. */
function rate(c: Career, F: Field[], drop: number): Map<string, number> {
    const pts = new Map(F.flatMap((f) => f.ids).map((id) => [id, levelOf(c, id) * STEP]));
    for (const f of F) for (const r of f.days.slice(0, f.days.length - drop).flat()) {
        const h = pts.get(r.h), a = pts.get(r.a); if (h === undefined || a === undefined) continue;
        const real = r.hs === r.as ? 0.5 : r.hs > r.as ? 1 : 0, by = MOVE * (real - 1 / (1 + 10 ** ((a - h) / 400)));
        pts.set(r.h, h + by); pts.set(r.a, a - by);
    }
    return pts;
}
export interface National { circuit: Circuit; /** Todo el circuito, del primero al último. */ rank: Rank[]; /** Los que entran, por orden de ranking. Antes del final, los que entrarían hoy. */ inn: string[]; /** Los campeones, o los que van primeros. */ champs: string[]; /** Terminaron todas las ligas. */ done: boolean }
/** El ranking y quiénes entran, a la altura del año en la que está la carrera. */
export function nationalOf(c: Career): National | null {
    const circuit = circuitIn(c); if (!circuit) return null;
    const F = fields(c, circuit), order = (drop: number) => { const p = rate(c, F, drop); return [...p.keys()].sort((a, b) => p.get(b)! - p.get(a)! || a.localeCompare(b)); };
    const now = order(0), was = F.some((f) => f.days.length) ? order(1) : now, best = (ids: string[]) => now.find((id) => ids.includes(id))!;
    const rank = now.map((id, i): Rank => { const f = F.find((q) => q.ids.includes(id))!, l = f.days.flat().filter((r) => r.h === id || r.a === id), w = l.filter((r) => winnerOf(r) === id).length; return { id, at: f.name, w, l: l.length - w, up: was.indexOf(id) - i }; });
    const champs = F.map((f) => f.first ?? best(f.ids)), open = Math.max(0, circuit.size - champs.length), extra = new Set([...champs, ...now.filter((id) => !champs.includes(id)).slice(0, open)]);
    return { circuit, rank, champs, inn: now.filter((id) => extra.has(id)).slice(0, circuit.size), done: F.every((f) => f.done) };
}

/** Hay nacional para jugar o para mirar: la temporada terminó. */
export const nationalOn = (c: Career): boolean => !!c.closed && !!circuitIn(c);
export const nationalNow = (c: Career): Nat | null => (nationalOn(c) && c.nat?.n === c.closed!.n ? c.nat : null);
/** El club entró al nacional de este año. */
export const qualified = (c: Career): boolean => { const q = nationalNow(c); return q ? q.l.humans.length > 0 : nationalOn(c) && !!nationalOf(c)?.inn.includes(ME); };
const fresh = (p: Player): Player => { const q = { ...worldly(p), energy: 100, inj: 0 }; delete q.ban; delete q.sel; return q; };
/** Arma el cuadro: el primero del ranking contra el último que entró. */
export function openNational(prev: Career, prefs: Pick<League, 'difficulty' | 'seconds'>): Career {
    const q = nationalOn(prev) && !nationalNow(prev) ? nationalOf(prev) : null; if (!q) return prev;
    const c = copy(prev), see = shownIn(c), mine = q.inn.includes(ME), teams = q.inn.map((id) => (id === ME ? YOU : id));
    const you: Club = { ...c.you, id: YOU, level: see(levelOf(c, ME)), tactics: c.tactics, squad: c.squad.slice(0, 26).map(fresh) };
    // Los clubes agregados a mano a la liga no están en el catálogo: van con el torneo.
    const guests = teams.flatMap((id) => (id === YOU ? [you] : findClub('rugby', id) ? [] : [clubOf(c, id)]));
    const l = newLeague({ id: `nacional-${c.closed!.n}`, name: q.circuit.name, sport: 'rugby', gender: 'm', teams, humans: mine ? [YOU] : [], legs: 0, playoff: 4, ...prefs, guests, shape: { lv: Object.fromEntries(teams.map((id) => [id, id === YOU ? you.level : see(levelOf(c, id))])) } }, hashSeed(`${c.open?.seed ?? c.season}:${c.closed!.n}:nacional`));
    c.nat = { n: c.closed!.n, l };
    return c;
}
const PAY: Record<string, number> = { Campeón: 12, Subcampeón: 8, Semifinal: 5, 'Cuartos de final': 3 };
/** Lo que paga cómo terminó. */
export const nationalPay = (c: Career, l: League): number => { const end = l.humans.length ? fate(l, l.humans[0]) : null; return end ? (PAY[end] ?? 1) * purse(c) : 0; };
/** Guarda cómo va. Cuando termina, paga, suma el título y queda entre los campeones del año. */
export function setNational(prev: Career, l: League): Career {
    if (!nationalNow(prev)) return prev;
    const c = copy(prev), s = c.nat!; s.l = l;
    if (!l.champion || s.paid) return c;
    s.paid = true;
    const inn = l.humans.length > 0, won = l.champion === YOU, f = l.ko.at(-1)!.results[0], who = (id: string): [string, string] => (id === YOU ? [ME, c.you.name] : [id, clubOf(c, id).name]), pay = nationalPay(c, l);
    const rec: CupRec = { t: l.name, w: who(l.champion), r: who(loserOf(f)), s: scoreOf(f, winnerOf(f)), ...(won ? { won: 1 } : {}) };
    if (c.closed!.rec) { if (inn) c.closed!.rec.copas.push(rec); else c.closed!.rec.otros.unshift([l.name, rec.w[1]]); }
    if (!inn) return c;
    c.credits += pay; c.done = [...(c.done ?? []), rec]; c.news = [`${l.name}: ${won ? 'campeón' : fate(l, YOU)!.toLowerCase()}. Cobraste ${pay} créditos.`];
    if (won) { crownless(c, l.name); gift(c, 'oro', 'por el nacional'); }
    return c;
}
/** Antes de empezar otro año, el nacional que quedó sin jugar se simula entero. */
export function sealNational(prev: Career): Career {
    if (!nationalOn(prev)) return prev;
    const c = openNational(prev, { difficulty: 'normal', seconds: 240 }); let l = nationalNow(c)!.l;
    while (nextGame(l)) l = playGame(l, []);
    return setNational(c, l);
}
