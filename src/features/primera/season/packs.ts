/*
 * Los sobres de Mi Club: cinco jugadores de clubes reales y te quedás con uno, o vendés el sobre entero. Se ganan
 * jugando o se pagan con los créditos del juego; nunca con plata. Las chances se muestran antes de abrir. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { countryOf } from '../data/names.ts';
import { clamp, CLUBS, makePlayer, nameOf, ovr, POSITIONS, rawLevel, type Club, type Gender, type Player, type Sport } from '../data/model.ts';
import { isAmateur, toWorld } from '../data/scale.ts';

/** Un sobre por nivel. Se llaman igual que el color de la carta. */
export type Tier = 'basico' | 'bronce' | 'plata' | 'oro' | 'platino' | 'esmeralda' | 'leyenda';
export type Pack = Tier;
export interface TierInfo {
    id: Tier; label: string; /** Como se lo nombra en una frase. */ name: string; from: number; to: number;
    /** Desde dónde sale en un sobre. */ low: number; /** Cuánto más raro es cada punto de más. */ fade: number;
    /** De cada mil cartas de su sobre, cuántas son de un nivel más alto. */ odds: [Tier, number][];
    /** Lo que cuesta el sobre. En rugby sale de lo que vale uno de `mid`. */ cost?: number; mid?: number;
}
/*
 * Los niveles, del más bajo al más alto. En rugby la valoración es la que se ve, y los sobres van de los clubes de
 * barrio a las figuras del mundo. En hockey todos los clubes están en la misma escala y alcanza con tres: el platino solo
 * sale de arriba.
 */
export const TIERS: Record<Sport, TierInfo[]> = {
    rugby: [
        { id: 'basico', label: 'Básico', name: 'básico', from: 0, to: 39, low: 25, fade: 0.92, odds: [['plata', 5], ['bronce', 70]], mid: 32 },
        { id: 'bronce', label: 'Bronce', name: 'de bronce', from: 40, to: 49, low: 40, fade: 0.88, odds: [['oro', 5], ['plata', 70]], mid: 44.5 },
        { id: 'plata', label: 'Plata', name: 'de plata', from: 50, to: 59, low: 50, fade: 0.88, odds: [['platino', 4], ['oro', 65]], mid: 54.5 },
        { id: 'oro', label: 'Oro', name: 'de oro', from: 60, to: 69, low: 60, fade: 0.86, odds: [['esmeralda', 3], ['platino', 60]], mid: 64.5 },
        { id: 'platino', label: 'Platino', name: 'de platino', from: 70, to: 79, low: 70, fade: 0.85, odds: [['leyenda', 2], ['esmeralda', 45]], mid: 74.5 },
        { id: 'esmeralda', label: 'Esmeralda', name: 'de esmeralda', from: 80, to: 87, low: 80, fade: 0.8, odds: [['leyenda', 15]], mid: 83.5 },
        { id: 'leyenda', label: 'Leyenda', name: 'leyenda', from: 88, to: 97, low: 88, fade: 0.65, odds: [], mid: 90 },
    ],
    hockey: [
        { id: 'bronce', label: 'Bronce', name: 'de bronce', from: 0, to: 60, low: 52, fade: 0.9, odds: [['oro', 5], ['plata', 70]], cost: 200 },
        { id: 'plata', label: 'Plata', name: 'de plata', from: 61, to: 75, low: 61, fade: 0.85, odds: [['platino', 2], ['oro', 65]], cost: 500 },
        { id: 'oro', label: 'Oro', name: 'de oro', from: 76, to: 90, low: 76, fade: 0.8, odds: [['platino', 15]], cost: 1500 },
        { id: 'platino', label: 'Platino', name: 'de platino', from: 91, to: 97, low: 91, fade: 0.6, odds: [] },
    ],
};
/** El nivel de una valoración de las que se ven: da el color de la carta. */
export const tierOf = (v: number, sport: Sport): TierInfo => TIERS[sport].findLast((t) => Math.round(v) >= t.from) ?? TIERS[sport][0];
/** Hasta dónde llegan los clubes de verdad: no se vende un sobre que no se puede llenar con gente que existe. */
const PEAK: Partial<Record<Gender, number>> = {};
const peak = (gender: Gender) => (PEAK[gender] ??= Math.max(...CLUBS.rugby.filter((c) => (c.group === 'club' || c.group === 'pro') && c.gender === gender).map((c) => { const raw = rawLevel('rugby', c.id)!; return isAmateur('rugby', c.id) ? toWorld(raw) : raw; })));
/** Los niveles que hay en un deporte. */
export const tiersFor = (sport: Sport, gender: Gender): TierInfo[] => (sport === 'hockey' ? TIERS.hockey : TIERS.rugby.filter((q) => q.from <= peak(gender)));
/** Los que se venden en sobre. */
export const packsFor = (sport: Sport, gender: Gender): TierInfo[] => tiersFor(sport, gender).filter((q) => q.cost || q.mid);
/** El sobre de rugby en el que cae una valoración de las que se ven. */
export const bandOf = (gender: Gender, v: number): Pack => { const l = packsFor('rugby', gender); return (l.find((q) => Math.round(v) <= q.to) ?? l[l.length - 1]).id; };

/** `REPEAT`: de cada cien cartas, cuántas son de uno que ya tenés, si tenés a alguien de ese nivel. Los comprados tienen tope por temporada. */
export const REPEAT = 6, MAX_REPEAT = 2, MAX_PACKS = 4, CARDS = 5, ALBUM_STEP = 10;
/** Lo que guarda Mi Club de sus sobres. */
export interface Ut { /** Sin abrir. */ own: Partial<Record<Pack, number>>; /** Comprados en la temporada. */ bought: number; /** Abierto y sin elegir. `rep`: los repetidos, que ya pasaron a la lista de traspasos. */ open: { pack: Pack; cards: Player[]; rep?: string[] } | null; /** Clubes de los que ya tuviste a alguien. */ album: string[]; /** Los sobres van por valoración. Falta en las partidas de rugby de antes. */ abs?: 1 }
export const NEW_UT = (): Ut => ({ own: { bronce: 1, plata: 0, oro: 0 }, bought: 0, open: null, album: [] });
/** Lo que hace falta de la partida para los sobres: el paso de lo que se ve a cómo se guarda, y al revés. */
export interface Shop { sport: Sport; gender: Gender; into: (shown: number) => number; see: (v: number) => number }
const infoOf = (w: Shop, id: Pack) => { const l = tiersFor(w.sport, w.gender); return l.find((q) => q.id === id) ?? l[l.length - 1]; };
const oddsOf = (w: Shop, id: Pack) => { const l = tiersFor(w.sport, w.gender); return infoOf(w, id).odds.filter(([t]) => l.some((q) => q.id === t)); };
/** Lo que cuesta. En rugby, lo que vale un jugador del medio del sobre y un poco más. */
export const packCost = (id: Pack, w: Shop) => { const q = infoOf(w, id); return q.cost ?? Math.max(40, Math.round((40 * 1.068 ** (w.into(q.mid!) - 35) * 1.56) / 10) * 10); };
/** Entre qué valoraciones salen casi todas las cartas de un sobre. */
export const packRange = (id: Pack, w: Shop) => { const t = infoOf(w, id); return { from: t.low, to: t.to }; };
/** De cada cien sobres, en cuántos viene al menos una carta de un nivel más alto. */
export const luckyPacks = (id: Pack, w: Shop) => Math.round((1 - (1 - oddsOf(w, id).reduce((a, [, n]) => a + n, 0) / 1000) ** CARDS) * 100);
/** Una valoración al azar, de las que se ven: primero el nivel, después el punto. Cuanto mejor, más raro. */
export function draw(rng: Rng, pack: Pack, w: Shop): number {
    let n = rng.int(1, 1000), t = infoOf(w, pack);
    for (const [id, k] of oddsOf(w, pack)) { if (n <= k) { t = infoOf(w, id); break; } n -= k; }
    return rng.weighted(Array.from({ length: t.to - t.low + 1 }, (_, i) => t.low + i), (v) => t.fade ** (v - t.low));
}
/** Lo que devuelven por el sobre entero, en lugar de quedarse con uno. Casi siempre es menos de lo que costó: para salir ganando tiene que tocar alguien de un nivel más alto. */
export function packSale(pack: Pack, l: Player[], w: Shop): number {
    const all = TIERS[w.sport], base = all.findIndex((q) => q.id === pack);
    const share = l.reduce((a, p) => { const v = w.see(ovr(p)), t = tierOf(v, w.sport), up = all.indexOf(t) - base, k = clamp((v - t.low) / (t.to - t.low), 0, 1) ** 2; return a + (up < 0 ? 0.03 : up === 0 ? 0.05 + 0.12 * k : up === all.length - 1 - base ? 1 + k : up === 1 ? 0.25 + 0.2 * k : 1.1 + 0.5 * k); }, 0);
    return Math.max(5, Math.round((packCost(pack, w) * share) / 5) * 5);
}

/** Lo que hace falta saber de la partida: el nivel de hoy de cada club como se ve, su plantel, el tope de una habilidad, los nombres que ya están en el tuyo y los que pueden repetirse. */
export interface Where extends Shop { level: (c: Club) => number; squad: (c: Club) => Player[]; top: number; lasts: Set<string>; fulls: Set<string>; /** Los tuyos que llegaron de un club real. */ mine?: Player[] }
/** Cinco de los planteles de verdad: cada uno juega hoy en el club que dice la carta. */
export function cards(rng: Rng, pack: Pack, nextId: () => string, w: Where): { cards: Player[]; rep: string[] } {
    const { sport, gender } = w, lasts = new Set(w.lasts), fulls = new Set(w.fulls), rep: string[] = [], own = (w.mine ?? []).slice().sort((a, b) => a.id.localeCompare(b.id)), worth = (p: Player) => w.see(ovr(p));
    const pool = CLUBS[sport].filter((c) => (c.group === 'club' || c.group === 'pro') && c.gender === gender).map((club) => ({ club, at: w.level(club) })).sort((a, b) => a.club.id.localeCompare(b.club.id));
    const out = Array.from({ length: CARDS }, () => {
        const level = draw(rng, pack, w), t = tierOf(level, sport), again = own.filter((p) => tierOf(worth(p), sport) === t);
        // A veces sale uno que ya tenés.
        if (rep.length < MAX_REPEAT && again.length && rng.chance(REPEAT / 100)) {
            const was = rng.pick(again), p = fresh(was, nextId()); if (was.club) p.club = was.club; if (was.from) p.from = was.from;
            own.splice(own.indexOf(was), 1); rep.push(p.id); return p;
        }
        // Cada uno viene de un club de su nivel. Se busca al que tenga justo esa valoración; si no aparece, el más parecido. Los mejores son pocos: ahí se mira en más clubes.
        const near = pool.slice().sort((a, b) => Math.abs(a.at - level) - Math.abs(b.at - level) || a.club.id.localeCompare(b.club.id)).slice(0, 24), home = near[0].club, tries = level >= 70 ? 24 : 8;
        let best: { p: Player; club: Club; off: number } | null = null;
        for (let n = 0; n < tries && near.length && best?.off !== 0; n++) {
            const { club } = near.splice(rng.int(0, near.length - 1), 1)[0], all = w.squad(club).filter((p) => !fulls.has(nameOf(p))), other = all.filter((p) => !lasts.has(p.last)), l = other.length ? other : all;
            if (!l.length) continue;
            const off = Math.min(...l.map((p) => Math.abs(worth(p) - level)));
            if (!best || off < best.off) best = { p: rng.pick(l.filter((p) => Math.abs(worth(p) - level) === off)), club, off };
        }
        const { p: was, club } = best ?? { p: makePlayer(rng, 'x', rng.pick(POSITIONS[sport]), Math.round(w.into(level)), gender), club: home }, from = was.from ?? countryOf(club.id, club.group);
        const same = fresh(was, nextId()), v = worth(was);
        // En rugby vale lo que vale en su club. En hockey, o si nadie entra en el nivel, se lo lleva a la valoración que tocó.
        const p = sport === 'rugby' && v >= t.low && v <= t.to ? same : atLevel(same, Math.round(w.into(level)), w.top);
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
function atLevel(p: Player, level: number, top = 99): Player {
    const sk = { ...p.sk }, now = ovr(p);
    for (let n = 0; n < 4; n++) { const by = level - ovr({ ...p, sk }); if (!by) break; for (const k of Object.keys(sk).sort() as (keyof typeof sk)[]) sk[k] = clamp(sk[k] + by, 12, top); }
    const out = { ...p, sk }, v = ovr(out); return { ...out, pot: clamp(Math.max(p.pot + v - now, v), 0, top) };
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
