/*
 * El regalo de Navidad de Mi Club: del 20 de diciembre al 7 de enero, los dos incluidos, uno del club favorito firma con 85 de valoración.
 * Uno solo por Navidad en cada partida. No se vende ni va al mercado (ver `tied` en club.ts). La fecha la manda la pantalla. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { CLUBS, clamp, findClub, locally, makePlayer, ovr, POSITIONS, starPlayer, type Club, type Gender, type Player, type Pos, type Sport, exact, nameOf, claveOf } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { regionOf } from '../data/regions.ts';
import { isAmateur, LOCAL_TOP, shownLocal } from '../data/scale.ts';
import { squadOf, type Known } from '../data/squads.ts';
import { amateurs, copy, cuna, join, roof, shownIn, squadMax, type Career } from './club.ts';

/** La valoración del regalo, de las que se ven, y las edades con las que llega. */
export const GIFT = 85, AGES = [24, 27] as const;
/** Cuántas temporadas firma, contando la que se juega. */
export const YEARS = 3;
/** De entre cuántos de los mejores del club sale. */
const BEST = 5;

/** De qué Navidad es esa fecha ("AAAA-MM-DD"), o null si no hay regalo. Hasta el 7 de enero es la del año anterior. */
export function xmasOf(date: string): number | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date); if (!m) return null;
    const y = Number(m[1]), at = Number(m[2]) * 100 + Number(m[3]);
    return at >= 1220 && at <= 1231 ? y : at >= 101 && at <= 107 ? y - 1 : null;
}
/** Hay un regalo sin abrir. Atrasar el reloj no da otro. */
export function giftReady(c: Career, date: string): boolean { const y = xmasOf(date); return !!c.ut && y !== null && (c.nav ?? 0) < y; }
/** Por qué no se puede sumar todavía, o null. */
export function giftBlock(c: Career, date: string): string | null {
    if (!c.ut) return 'El regalo es de Mi Club';
    if (xmasOf(date) === null) return 'El regalo llega en Navidad';
    if (!giftReady(c, date)) return 'Ya abriste el de esta Navidad';
    return c.squad.length >= squadMax(c) ? 'El plantel está completo: vendé a uno' : null;
}

const plays = (q: Club | undefined, gender: Gender): q is Club => !!q && q.gender === gender && (q.group === 'club' || q.group === 'pro');
/** El club del regalo: el favorito o, si no hay o es de otra rama, Crusaders. En hockey y en la rama femenina, el mejor de la región. */
export function giftClub(c: Pick<Career, 'sport' | 'gender' | 'region'>, fav?: string): Club {
    const q = fav ? findClub(c.sport, fav) : undefined; if (plays(q, c.gender) && CLUBS[c.sport].includes(q)) return q;
    if (c.sport === 'rugby' && c.gender === 'm') return findClub('rugby', 'club-crusaders')!;
    const all = CLUBS[c.sport].filter((x) => plays(x, c.gender)).sort((a, b) => b.level - a.level || a.id.localeCompare(b.id));
    return all.find((x) => regionOf(x.id) === (c.region ?? 'ar')) ?? all[0];
}
/** Los que ya tiene o tuvo: el plantel, la lista de traspasos, el sobre abierto, los que se fueron y el mercado. */
function known(c: Career, club: string): Set<string> {
    const l = [...c.squad, ...(c.tr?.list ?? []).map((q) => q.p), ...(c.ut?.open?.cards ?? []), ...c.ex.map((q) => q.p), ...c.market];
    return new Set([...l.flatMap((p) => [claveOf(p), ...(p.aka ? [claveOf({ first: p.aka[0], last: p.aka[1] })] : [])]), ...(c.gone?.[club] ?? []).map((q) => claveOf({ first: q.slice(0, 1), last: q.slice(q.indexOf(' ') + 1) }))]);
}
type Real = Known & { pos: Pos };
/** Uno de los mejores del plantel de verdad. Si el que toca ya vale 85 o más, el mejor de los que no llegan. */
function pick(rng: Rng, sport: Sport, club: string, has: Set<string>): Real | undefined {
    const shown = (v: number) => (isAmateur(sport, club) ? shownLocal(v) : v), squad = sport === 'rugby' ? squadOf(club) : undefined;
    const l = POSITIONS[sport].flatMap((pos) => (squad?.[pos] ?? []).filter((q) => q.age >= 18 && !has.has(claveOf(q))).map((q): Real => ({ ...q, pos, ovr: shown(q.ovr) }))).sort((a, b) => b.ovr - a.ovr || `${a.last}/${a.first}/${a.pos}`.localeCompare(`${b.last}/${b.first}/${b.pos}`));
    if (!l.length) return undefined;
    const q = rng.pick(l.slice(0, BEST)); return q.ovr < GIFT ? q : l.find((x) => x.ovr < GIFT) ?? q;
}
export interface Gift { /** Como se guarda en esta partida. */ p: Player; club: Club; /** El club no tiene plantel cargado: el jugador es inventado. */ made: boolean }
/** Quién viene en el regalo, o null si no hay. Volver a entrar no lo cambia. */
export function giftOf(c: Career, date: string, fav?: string): Gift | null {
    if (!giftReady(c, date)) return null;
    const club = giftClub(c, fav), rng = createRng(hashSeed(`navidad:${c.open?.seed ?? c.season}:${cuna(c)}:${xmasOf(date)}:${club.id}`)), land = countryOf(club.id, club.group), id = `yo-${c.nextId}`, has = known(c, club.id), real = pick(rng, c.sport, club.id, has);
    let q = real;
    if (!q) {
        const pos = rng.pick(POSITIONS[c.sport]); let was = makePlayer(rng, id, pos, GIFT, c.gender, undefined, land);
        for (let n = 0; has.has(claveOf(was)) && n < 20; n++) was = makePlayer(rng, id, pos, GIFT, c.gender, undefined, land);
        q = { first: was.first, last: was.last, pos, age: rng.int(...AGES), ovr: GIFT };
    }
    const from = q.from ?? land, one = starPlayer(id, q.pos, { ...q, ovr: Math.max(GIFT, q.ovr), age: clamp(q.age, ...AGES) }, land), p = exact(amateurs(c) ? locally(one, LOCAL_TOP) : one, Math.max(GIFT, q.ovr), shownIn(c), roof(c));
    // Llega hecho: su techo es lo que vale.
    return { p: { ...p, pot: ovr(p), look: c.gender === 'f' ? { ...p.look, style: 3 } : p.look, club: club.id, esp: 'navidad', ...(from !== 'ARG' ? { from } : {}) }, club, made: !real };
}
/** Firma por tres temporadas y va a la reserva. */
export function takeGift(prev: Career, date: string, fav?: string): Career {
    const g = giftOf(prev, date, fav); if (!g || giftBlock(prev, date)) return prev;
    const c = copy(prev); c.nextId++; c.news = []; join(c, g.p); const b = c.files[g.p.id]; b.end = b.since + YEARS - 1; c.nav = xmasOf(date)!;
    c.news.unshift(`${nameOf(g.p)} es tu regalo de Navidad. Está en la reserva.`);
    return c;
}
