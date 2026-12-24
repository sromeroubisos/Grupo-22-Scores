/*
 * Los sobres de Mi Club: cinco jugadores de clubes reales y te quedás con uno, o vendés el sobre entero. Se ganan
 * jugando o se pagan con los créditos del juego; nunca con plata. Las chances se muestran antes de abrir. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { countryOf } from '../data/names.ts';
import { clamp, CLUBS, makePlayer, nameOf, ovr, POSITIONS, type Club, type Gender, type Player, type Sport } from '../data/model.ts';

/** El color de la carta según la valoración: es el mismo para los sobres y para el mercado. */
export type Tier = 'bronce' | 'plata' | 'oro' | 'platino';
export const TIERS: { id: Tier; label: string; from: number; to: number; /** Desde dónde sale en un sobre. */ low: number; /** Cuánto más raro es cada punto de más. */ fade: number }[] = [
    { id: 'platino', label: 'Platino', from: 91, to: 97, low: 91, fade: 0.6 }, { id: 'oro', label: 'Oro', from: 76, to: 90, low: 76, fade: 0.8 },
    { id: 'plata', label: 'Plata', from: 61, to: 75, low: 61, fade: 0.85 }, { id: 'bronce', label: 'Bronce', from: 0, to: 60, low: 52, fade: 0.9 },
];
export const tierOf = (v: number) => TIERS.find((t) => v >= t.from) ?? TIERS[TIERS.length - 1];
const tier = (id: Tier) => TIERS.find((t) => t.id === id)!;

export type Pack = 'bronce' | 'plata' | 'oro';
/** `odds`: de cada mil cartas, cuántas son de un nivel más alto que el sobre. */
export const PACKS: { id: Pack; label: string; cost: number; odds: [Tier, number][] }[] = [
    { id: 'bronce', label: 'Bronce', cost: 200, odds: [['oro', 5], ['plata', 70]] },
    { id: 'plata', label: 'Plata', cost: 500, odds: [['platino', 2], ['oro', 65]] },
    { id: 'oro', label: 'Oro', cost: 1500, odds: [['platino', 15]] },
];
/** `REPEAT`: de cada cien cartas, cuántas son de uno que ya tenés, si tenés a alguien de ese nivel. Los comprados tienen tope por temporada. */
export const REPEAT = 6, MAX_REPEAT = 2, MAX_PACKS = 4, CARDS = 5, ALBUM_STEP = 10;
/** Lo que guarda Mi Club de sus sobres. */
export interface Ut { /** Sin abrir. */ own: Record<Pack, number>; /** Comprados en la temporada. */ bought: number; /** Abierto y sin elegir. `rep`: los repetidos, que ya pasaron a la lista de traspasos. */ open: { pack: Pack; cards: Player[]; rep?: string[] } | null; /** Clubes de los que ya tuviste a alguien. */ album: string[] }
export const NEW_UT = (): Ut => ({ own: { bronce: 1, plata: 0, oro: 0 }, bought: 0, open: null, album: [] });
export const packOf = (id: Pack) => PACKS.find((q) => q.id === id)!;
export const packCost = (id: Pack) => packOf(id).cost;
/** Entre qué valoraciones salen casi todas las cartas de un sobre. */
export const packRange = (id: Pack) => { const t = tier(id); return { from: t.low, to: t.to }; };
/** De cada cien sobres, en cuántos viene al menos una carta de un nivel más alto. */
export const luckyPacks = (id: Pack) => Math.round((1 - (1 - packOf(id).odds.reduce((a, [, n]) => a + n, 0) / 1000) ** CARDS) * 100);
/** Una valoración al azar: primero el nivel, después el punto. Cuanto mejor, más raro. */
export function draw(rng: Rng, pack: Pack): number {
    let n = rng.int(1, 1000), id: Tier = pack;
    for (const [t, k] of packOf(pack).odds) { if (n <= k) { id = t; break; } n -= k; }
    const t = tier(id);
    return rng.weighted(Array.from({ length: t.to - t.low + 1 }, (_, i) => t.low + i), (v) => t.fade ** (v - t.low));
}
/** Lo que devuelven por el sobre entero, en lugar de quedarse con uno. Casi siempre es menos de lo que costó: para salir ganando tiene que tocar alguien de un nivel más alto. */
export function packSale(pack: Pack, l: Player[]): number {
    const cost = packCost(pack), order: Tier[] = ['bronce', 'plata', 'oro', 'platino'], base = order.indexOf(pack);
    const share = l.reduce((a, p) => { const v = ovr(p), t = tierOf(v), up = order.indexOf(t.id) - base, k = clamp((v - t.low) / (t.to - t.low), 0, 1) ** 2; return a + (up < 0 ? 0.03 : up === 0 ? 0.05 + 0.12 * k : t.id === 'platino' ? 1 + k : up === 1 ? 0.25 + 0.2 * k : 1.1 + 0.5 * k); }, 0);
    return Math.max(5, Math.round((cost * share) / 5) * 5);
}

/** Lo que hace falta saber de la partida: el nivel y el plantel de hoy de cada club, los nombres que ya están en el tuyo y los que pueden repetirse. */
export interface Where { level: (c: Club) => number; squad: (c: Club) => Player[]; lasts: Set<string>; fulls: Set<string>; /** Los tuyos que llegaron de un club real. */ mine?: Player[] }
/** Cinco de los planteles de verdad: cada uno juega hoy en el club que dice la carta. */
export function cards(rng: Rng, sport: Sport, gender: Gender, pack: Pack, nextId: () => string, w: Where): { cards: Player[]; rep: string[] } {
    const lasts = new Set(w.lasts), fulls = new Set(w.fulls), rep: string[] = [], own = (w.mine ?? []).slice().sort((a, b) => a.id.localeCompare(b.id));
    const pool = CLUBS[sport].filter((c) => (c.group === 'club' || c.group === 'pro') && c.gender === gender).map((club) => ({ club, at: w.level(club) })).sort((a, b) => a.club.id.localeCompare(b.club.id));
    const out = Array.from({ length: CARDS }, () => {
        const level = draw(rng, pack), again = own.filter((p) => tierOf(ovr(p)).id === tierOf(level).id);
        // A veces sale uno que ya tenés.
        if (rep.length < MAX_REPEAT && again.length && rng.chance(REPEAT / 100)) {
            const was = rng.pick(again), p = fresh(was, nextId()); if (was.club) p.club = was.club; if (was.from) p.from = was.from;
            own.splice(own.indexOf(was), 1); rep.push(p.id); return p;
        }
        // Cada uno viene de un club de su nivel. Se busca al que tenga justo esa valoración; si no aparece, el más parecido. Los mejores son pocos: ahí se mira en más clubes.
        const near = pool.slice().sort((a, b) => Math.abs(a.at - level) - Math.abs(b.at - level) || a.club.id.localeCompare(b.club.id)).slice(0, 24), tries = level >= 76 ? 24 : 8;
        let best: { p: Player; club: Club; off: number } | null = null;
        for (let n = 0; n < tries && near.length && best?.off !== 0; n++) {
            const { club } = near.splice(rng.int(0, near.length - 1), 1)[0], all = w.squad(club).filter((p) => !fulls.has(nameOf(p))), other = all.filter((p) => !lasts.has(p.last)), l = other.length ? other : all;
            if (!l.length) continue;
            const off = Math.min(...l.map((p) => Math.abs(ovr(p) - level)));
            if (!best || off < best.off) best = { p: rng.pick(l.filter((p) => Math.abs(ovr(p) - level) === off)), club, off };
        }
        const { p: was, club } = best ?? { p: makePlayer(rng, 'x', rng.pick(POSITIONS[sport]), level, gender), club: pool[0].club }, from = was.from ?? countryOf(club.id, club.group);
        const p = atLevel(fresh(was, nextId()), level);
        if (from !== 'ARG') p.from = from;
        p.club = club.id; lasts.add(p.last); fulls.add(nameOf(p));
        return p;
    });
    return { cards: out, rep };
}
/** Un jugador recién llegado: sin lo que traía de su club ni el nombre que le hayan puesto. */
export function fresh(was: Player, id: string): Player {
    const p = { ...was, sk: { ...was.sk }, look: { ...was.look }, id, energy: 100, inj: 0, pj: 0, goals: 0 };
    if (p.aka) [p.first, p.last] = p.aka;
    delete p.aka; delete p.min; delete p.sel; delete p.caps; delete p.ban; delete p.from; delete p.club;
    return p;
}
/** El mismo jugador, con la valoración justa. */
function atLevel(p: Player, level: number): Player {
    const sk = { ...p.sk }, now = ovr(p);
    for (let n = 0; n < 4; n++) { const by = level - ovr({ ...p, sk }); if (!by) break; for (const k of Object.keys(sk).sort() as (keyof typeof sk)[]) sk[k] = clamp(sk[k] + by, 12, 99); }
    const out = { ...p, sk }, v = ovr(out); return { ...out, pot: clamp(Math.max(p.pot + v - now, v), 0, 99) };
}
/** Un plantel sin los que se fueron con un sobre: en el lugar de cada uno hay otro del mismo puesto y la misma valoración. */
export function without(squad: Player[], gone: string[], club: string, gender: Gender, land: string): Player[] {
    if (!gone.length) return squad;
    const names = new Set(squad.map((p) => `${p.first} ${p.last}`));
    return squad.map((p) => {
        let q = p;
        // Si el que entró también se fue, llega otro más.
        for (let n = 0; n <= gone.length && gone.includes(`${q.first} ${q.last}`); n++) {
            const rng = createRng(hashSeed(`reemplazo:${club}:${q.first} ${q.last}:${n}`)); let r = makePlayer(rng, p.id, p.pos, ovr(p), gender, undefined, land);
            for (let k = 0; k < 40 && (names.has(`${r.first} ${r.last}`) || gone.includes(`${r.first} ${r.last}`)); k++) r = makePlayer(rng, p.id, p.pos, ovr(p), gender, undefined, land);
            names.add(`${r.first} ${r.last}`); q = atLevel(r, ovr(p)); if (land !== 'ARG') q.from = land;
        }
        return q;
    });
}
