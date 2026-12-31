/*
 * Los sobres de Mi Club: cinco jugadores de clubes reales, y son todos tuyos: al que no te sirve lo vendés, de a uno. Se ganan
 * jugando o se pagan con los créditos del juego; nunca con plata. Las chances de las cartas raras viven acá y no se anuncian. Puro.
 */
import { regionOf } from '../data/regions.ts';
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { countryOf } from '../data/names.ts';
import { COMODIN, sinMejoras } from './mejoras.ts';
import { clamp, CLUBS, makePlayer, ovr, POSITIONS, type Club, type Gender, type Player, type Sport, claveOf } from '../data/model.ts';

/** Un sobre por nivel. Se llaman igual que el color de la carta. */
export type Tier = 'basico' | 'bronce' | 'plata' | 'oro' | 'platino' | 'leyenda' | 'figura' | 'mejor' | 'semana' | 'navidad' | 'tots';
export type Pack = Exclude<Tier, 'leyenda' | 'figura' | 'mejor' | 'semana' | 'navidad'>;
export interface TierInfo {
    id: Tier; label: string; /** Como se lo nombra en una frase. */ name: string; from: number; to: number;
    /** Desde dónde sale en un sobre. */ low: number; /** Cuánto más raro es cada punto de más. */ fade: number;
    /** De cada diez mil cartas de su sobre, cuántas caen en cada tramo. Sin esto, todas en el suyo. */ bands?: [from: number, to: number, n: number][];
    /** Lo que cuesta el sobre. En rugby sale de lo que vale uno de `mid`. */ cost?: number; mid?: number;
}
/*
 * Los niveles, del más bajo al más alto: bronce hasta 60; en rugby, plata hasta 71, oro hasta 84 y platino de 85 para
 * arriba; en hockey, plata hasta 75, oro hasta 90 y platino de 91. En rugby hay clubes de barrio muy por debajo del bronce: para ellos está el básico.
 * El platino solo sale del sobre de oro, casi nunca. Cada sobre trae solo gente de su nivel: el que quiere uno de oro abre
 * uno de oro.
 */
/** El sobre de oro: casi siempre de 76 a 79. En uno de cada dos sobres viene al menos uno de 80 o más. */
const GOLD: TierInfo['bands'] = [[76, 79, 8000], [80, 82, 1650], [83, 84, 300], [85, 97, 50]], GOLD_HOCKEY: TierInfo['bands'] = [[76, 79, 8000], [80, 83, 1700], [84, 89, 284], [90, 90, 8], [91, 97, 8]];
export const TIERS: Record<Sport, TierInfo[]> = {
    rugby: [
        { id: 'basico', label: 'Básico', name: 'básico', from: 0, to: 49, low: 25, fade: 0.93, mid: 33 },
        { id: 'bronce', label: 'Bronce', name: 'de bronce', from: 50, to: 60, low: 50, fade: 0.97, mid: 55 },
        { id: 'plata', label: 'Plata', name: 'de plata', from: 61, to: 71, low: 61, fade: 0.88, mid: 66 },
        { id: 'oro', label: 'Oro', name: 'de oro', from: 72, to: 84, low: 76, fade: 0.75, bands: GOLD, mid: 78.5 },
        { id: 'platino', label: 'Platino', name: 'de platino', from: 85, to: 97, low: 85, fade: 0.6 },
    ],
    hockey: [
        { id: 'bronce', label: 'Bronce', name: 'de bronce', from: 0, to: 60, low: 52, fade: 0.9, cost: 200 },
        { id: 'plata', label: 'Plata', name: 'de plata', from: 61, to: 75, low: 61, fade: 0.85, cost: 500 },
        { id: 'oro', label: 'Oro', name: 'de oro', from: 76, to: 90, low: 76, fade: 0.75, bands: GOLD_HOCKEY, cost: 1500 },
        { id: 'platino', label: 'Platino', name: 'de platino', from: 91, to: 97, low: 91, fade: 0.6 },
    ],
};
/** El nivel de una valoración de las que se ven: da el color de la carta. */
export const tierOf = (v: number, sport: Sport): TierInfo => TIERS[sport].findLast((t) => Math.round(v) >= t.from) ?? TIERS[sport][0];
/** La carta de una leyenda, valga lo que valga. */
export const LEGEND: TierInfo = { id: 'leyenda', label: 'Leyenda', name: 'de leyenda', from: 87, to: 98, low: 87, fade: 1 };
/** La carta de la figura del club y la de lo mejor del año. El regalo de Navidad lleva el color de su valoración. */
export const FIGURE: TierInfo = { id: 'figura', label: 'Figura', name: 'de figura', from: 0, to: 99, low: 0, fade: 1 };
/** El del equipo de la semana y el regalo de Navidad: llevan su color, valgan lo que valgan. */
export const WEEKLY: TierInfo = { id: 'semana', label: 'Equipo de la semana', name: 'del equipo de la semana', from: 0, to: 99, low: 0, fade: 1 };
export const XMAS: TierInfo = { id: 'navidad', label: 'Navidad', name: 'de Navidad', from: 0, to: 99, low: 0, fade: 1 };
export const BEST: TierInfo = { id: 'mejor', label: 'Lo mejor de 2026', name: 'de lo mejor de 2026', from: 87, to: 97, low: 87, fade: 1 };
export const SEASON: TierInfo = { id: 'tots', label: 'Equipo de la temporada', name: 'TOTS', from: 0, to: 99, low: 80, fade: 0.75, bands: [[80, 82, 7600], [83, 85, 2200], [86, 97, 200]] };
/** El sobre TOTS: caro. Trae siempre a uno de los equipos de la temporada, de 85 o más, y los otros cuatro de 80 para arriba. */
export const TOTS_PACK = { ...SEASON, id: 'tots' as const, label: 'Sobre TOTS', cost: 15_000 };
/** El seguro del sobre TOTS: desde qué valoración, y cuánto pesa cada tramo. Los de 95 no salen todos los días. */
const SEGURO: [from: number, w: number][] = [[95, 8], [91, 22], [85, 70]];
export const TOTS_FLOOR = 85;
/** De cada diez mil cartas de cada sobre, cuántas son del equipo de la temporada. En los comunes solo salen las de su nivel. */
export const TOTS_RATE: Partial<Record<Tier, number>> = { tots: 81, oro: 5, plata: 5, bronce: 5 };
/** Y cuando sale una, de qué valoración. */
const TOTS_BANDS: [from: number, w: number][] = [[91, 75], [76, 279], [0, 646]];
/** El color de la carta de un jugador. `v`: su valoración, de las que se ven. */
export const cardTier = (p: Pick<Player, 'leg' | 'esp'>, v: number, sport: Sport): TierInfo => (p.leg ? LEGEND : p.esp === 'figura' ? FIGURE : p.esp === 'mejor' ? BEST : p.esp === 'semana' ? WEEKLY : p.esp === 'navidad' ? XMAS : p.esp === 'tots' ? SEASON : tierOf(v, sport));
/** De cada diez mil cartas de un sobre de oro, cuántas son de una leyenda o de uno de lo mejor de 2026: comparten la misma suerte. Queda una cada 150 sobres. */
export const LEGEND_RATE = 13;
/** Y cuántas son la versión especial de uno que se destacó en el año. Va aparte: no le quita lugar a las leyendas. */
export const LOGRO_RATE = 50;
/** Cada cuántos sobres de oro sale una. */
export const LEGEND_EVERY = Math.round(1 / (1 - (1 - LEGEND_RATE / 10000) ** 5) / 10) * 10;
/** Las mejores son más raras: cuánto pesa cada punto de más. */
export const legendWeight = (v: number) => 0.8 ** (v - 87);
/** Los que se venden en sobre. */
export const packsFor = (sport: Sport, even?: boolean): (TierInfo & { id: Pack })[] => TIERS[sport].filter((q): q is TierInfo & { id: Pack } => !!(q.cost || q.mid) && !(even && q.id === 'basico'));
/** Con las regiones a la par, un sobre bueno es el ahorro de más de un año en la última división y de medio en Primera. El básico no hace falta: nadie vale tan poco. */
const EVEN_COST: Partial<Record<Pack, number>> = { bronce: 500, plata: 1600, oro: 4500 };
/** El sobre de rugby en el que cae una valoración de las que se ven. */
export const bandOf = (v: number, even?: boolean): Pack => { const l = packsFor('rugby', even); return (l.find((q) => Math.round(v) <= q.to) ?? l[l.length - 1]).id; };

/** `REPEAT`: de cada cien cartas, cuántas son de uno que ya tenés, si tenés a alguien de ese nivel. */
export const REPEAT = 6, MAX_REPEAT = 2, CARDS = 5, ALBUM_STEP = 20;
/** Lo que guarda Mi Club de sus sobres. */
export interface Ut { /** Sin abrir. */ own: Partial<Record<Pack, number>>; /** Comprados en la temporada. */ bought: number; /** Abierto y sin elegir. `rep`: los repetidos, que ya pasaron a la lista de traspasos. */ open: { pack: Pack; cards: Player[]; rep?: string[]; /** La mejora que trajo. */ mej?: string } | null; /** Clubes de los que ya tuviste a alguien. */ album: string[]; /** Cuántos se abrieron de cada uno: de ahí sale lo que trae el que sigue. */ seen?: Partial<Record<Pack, number>>; /** Las mejoras sin usar. */ mej?: string[]; /** Los sobres van por valoración. Falta en las partidas de rugby de antes; con 1, eran siete franjas. */ abs?: 1 | 2 }
export const NEW_UT = (): Ut => ({ own: { bronce: 1, plata: 0, oro: 0 }, bought: 0, open: null, album: [], mej: [COMODIN, COMODIN] });
/** Lo que hace falta de la partida para los sobres: el paso de lo que se ve a cómo se guarda, y al revés. */
export interface Shop { sport: Sport; gender: Gender; into: (shown: number) => number; see: (v: number) => number; /** Mi Club con las regiones a la par. */ even?: boolean }
const infoOf = (w: Shop, id: Pack) => id === 'tots' ? TOTS_PACK : TIERS[w.sport].find((q) => q.id === id) ?? TIERS[w.sport][0];
const bandsOf = (t: TierInfo) => t.bands ?? [[t.low, t.to, 10000] as [number, number, number]];
/** Lo que cuesta. En rugby, lo que vale un jugador del medio del sobre y un poco más. */
export const packCost = (id: Pack, w: Shop) => { const q = infoOf(w, id); return (w.even ? EVEN_COST[id] : undefined) ?? q.cost ?? Math.max(40, Math.round((40 * 1.068 ** (w.into(q.mid!) - 35) * 1.56) / 10) * 10); };
/** Entre qué valoraciones salen casi todas las cartas de un sobre. */
export const packRange = (id: Pack, w: Shop) => { const t = infoOf(w, id); return { from: t.low, to: t.to }; };
/** Una valoración al azar, de las que se ven: primero el tramo, después el punto. Cuanto mejor, más raro. */
export function draw(rng: Rng, pack: Pack, w: Shop): number {
    let n = rng.int(1, 10000);
    const t = infoOf(w, pack), bands = bandsOf(t), [from, to] = bands.find(([, , k]) => (n -= k) <= 0) ?? bands[0];
    return rng.weighted(Array.from({ length: to - from + 1 }, (_, i) => from + i), (v) => t.fade ** (v - from));
}
/** De cada cien sobres, en cuántos viene al menos uno de esa valoración o más. `from` es donde empieza un tramo. */
export const packChance = (id: Pack, from: number, w: Shop) => (1 - (1 - bandsOf(infoOf(w, id)).reduce((a, [f, , n]) => a + (f >= from ? n : 0), 0) / 10000) ** CARDS) * 100;
/** Lo que devuelven por una carta. Casi siempre las cinco juntas son menos de lo que costó el sobre: para salir ganando tiene que tocar uno de los rarísimos. */
export function cardSale(pack: Pack, p: Player, w: Shop): number {
    // Una del equipo de la temporada paga por lo que vale, salga de donde salga. Las otras de ese sobre, como las de uno de oro.
    if (p.esp === 'tots') return Math.round((packCost('oro', w) * 0.08 * 1.07 ** (w.see(ovr(p)) - 61)) / 5) * 5;
    if (pack === 'tots') return cardSale('oro', p, w);
    // Un sobre abierto antes puede traer a alguien de otro nivel: ahí cuenta como lo mejor del suyo.
    const { from, to } = packRange(pack, w), v = w.see(ovr(p)), k = clamp((v - from) / (to - from), 0, 1) ** 2, rare = pack === 'oro' && v > to;
    return Math.max(5, Math.round((packCost(pack, w) * (rare ? 1.2 : 0.04 + 0.16 * k)) / 5) * 5);
}

/** Lo que hace falta saber de la partida: el nivel de hoy de cada club como se ve, su plantel (si uno trae `club`, la carta dice ese), el tope de una habilidad, los nombres que ya están en el tuyo y los que pueden repetirse. */
export interface Where extends Shop { level: (c: Club) => number; squad: (c: Club) => Player[]; top: number; lasts: Set<string>; fulls: Set<string>; /** Los tuyos que llegaron de un club real. */ mine?: Player[]; /** Las leyendas que pueden salir. */ legends?: Player[]; /** Los de lo mejor de 2026 que pueden salir: comparten la chance de las leyendas. */ bests?: Player[]; /** Las versiones especiales que pueden salir. */ logros?: Player[]; /** Las del equipo de la temporada que pueden salir. */ tots?: Player[] }
/** Las versiones especiales del nivel de ese sobre: en uno de plata no sale una de oro, ni al revés. */
export const logrosIn = (pack: Pack, w: Pick<Where, 'sport' | 'see' | 'logros'>): Player[] => (w.logros ?? []).filter((p) => { const t = tierOf(w.see(ovr(p)), w.sport).id; return (t === 'platino' ? 'oro' : t) === pack; });
/** Las del equipo de la temporada que pueden salir en ese sobre: en el suyo, todas; en los comunes, las de su nivel. */
export const totsIn = (pack: Pack, w: Pick<Where, 'sport' | 'see' | 'tots'>): Player[] => (w.tots ?? []).filter((p) => { if (pack === 'tots') return w.see(ovr(p)) >= 80; const t = tierOf(w.see(ovr(p)), w.sport).id; return (t === 'platino' ? 'oro' : t) === pack; });
/** De qué valoraciones pueden salir y con qué peso, según las que quedan. */
const totsBands = (l: Player[], see: (v: number) => number, bands = TOTS_BANDS) => bands.map(([from, k], i) => { const to = i ? bands[i - 1][0] : 100; return { from, k, l: l.filter((p) => { const v = see(ovr(p)); return v >= from && v < to; }) }; }).filter((q) => q.l.length);
/** Cada cuántos sobres sale una del equipo de la temporada de `from` puntos o más. Cero: no sale. */
export function totsEvery(pack: Pack, from: number, w: Pick<Where, 'sport' | 'see' | 'tots'>): number {
    if (pack === 'tots' && totsIn(pack, w).some((p) => w.see(ovr(p)) >= Math.max(from, TOTS_FLOOR)) && from <= TOTS_FLOOR) return 1;
    const l = totsBands(totsIn(pack, w), w.see), all = l.reduce((a, q) => a + q.k, 0), k = l.reduce((a, q) => a + (q.from >= from ? q.k : 0), 0); if (!k) return 0;
    const n = 1 / (1 - (1 - ((TOTS_RATE[pack] ?? 0) / 10000) * (k / all)) ** CARDS); return n < 20 ? Math.round(n) : Math.round(n / 10) * 10;
}
/** Cinco de los planteles de verdad: cada uno juega hoy en el club que dice la carta. */
export function cards(rng: Rng, pack: Pack, nextId: () => string, w: Where): { cards: Player[]; rep: string[] } {
    const { sport, gender } = w, lasts = new Set(w.lasts), fulls = new Set(w.fulls), rep: string[] = [], own = (w.mine ?? []).filter((p) => !p.esp).map(sinMejoras).sort((a, b) => a.id.localeCompare(b.id)), worth = (p: Player) => w.see(ovr(p));
    const pool = CLUBS[sport].filter((c) => (c.group === 'club' || c.group === 'pro') && c.gender === gender).map((club) => ({ club, at: w.level(club) })).sort((a, b) => a.club.id.localeCompare(b.club.id));
    const lands = w.even ? [...new Set(pool.map((q) => regionOf(q.club.id)))].sort().map((r) => pool.filter((q) => regionOf(q.club.id) === r)) : [];
    const greats = pack === 'oro' ? [...(w.legends ?? []), ...(w.bests ?? [])].sort((a, b) => a.id.localeCompare(b.id)) : [];
    const stars = logrosIn(pack, w).sort((a, b) => a.id.localeCompare(b.id));
    const season = totsIn(pack, w).sort((a, b) => a.id.localeCompare(b.id));
    let seguro = pack === 'tots';
    const out = Array.from({ length: CARDS }, () => {
        // La primera del sobre TOTS es de los equipos de la temporada, de 85 o más.
        if (seguro) { seguro = false; const b = totsBands(season, w.see, SEGURO); if (b.length) { const q = rng.pick(rng.weighted(b, (x) => x.k).l); season.splice(season.indexOf(q), 1); lasts.add(q.last); fulls.add(claveOf(q)); return { ...q, sk: { ...q.sk }, look: { ...q.look }, id: nextId() }; } }
        // Lo más raro: una del equipo de la temporada. Vale aunque tengas la de siempre.
        if (season.length && rng.int(1, 10000) <= (TOTS_RATE[pack] ?? 0)) { const l = season.filter((p) => !fulls.has(claveOf(p)) || w.fulls.has(claveOf(p))); if (l.length) { const q = rng.pick(rng.weighted(totsBands(l, w.see), (b) => b.k).l); season.splice(season.indexOf(q), 1); lasts.add(q.last); fulls.add(claveOf(q)); return { ...q, sk: { ...q.sk }, look: { ...q.look }, id: nextId() }; } }
        // Más raro todavía: la versión especial. Vale aunque tengas la de siempre, pero no las dos en el mismo sobre.
        if (stars.length && rng.int(1, 10000) <= LOGRO_RATE) { const l = stars.filter((p) => !fulls.has(claveOf(p)) || w.fulls.has(claveOf(p))); if (l.length) { const q = rng.pick(l); stars.splice(stars.indexOf(q), 1); lasts.add(q.last); fulls.add(claveOf(q)); return { ...q, id: nextId() }; } }
        // Muy de vez en cuando, una leyenda o uno de lo mejor de 2026, si no salió ya en este sobre con su carta de siempre.
        if (greats.length && rng.int(1, 10000) <= LEGEND_RATE) { const l = greats.filter((p) => !p.esp || !fulls.has(claveOf(p))); if (l.length) { const q = rng.weighted(l, (p) => legendWeight(worth(p))); greats.splice(greats.indexOf(q), 1); lasts.add(q.last); fulls.add(claveOf(q)); return { ...q, id: nextId() }; } }
        const level = draw(rng, pack, w), [lo, hi] = bandsOf(infoOf(w, pack)).find(([a, b]) => level >= a && level <= b)!, fits = (v: number) => Math.round(v) >= lo && Math.round(v) <= hi, again = own.filter((p) => fits(worth(p)));
        // A veces sale uno que ya tenés.
        if (rep.length < MAX_REPEAT && again.length && rng.chance(REPEAT / 100)) {
            const was = rng.pick(again), p = fresh(was, nextId()); if (was.club) p.club = was.club; if (was.from) p.from = was.from;
            own.splice(own.indexOf(was), 1); rep.push(p.id); return p;
        }
        // Cada uno viene de un club de su nivel. Se busca al que tenga justo esa valoración; si no aparece, el más parecido. Los mejores son pocos: ahí se mira en más clubes.
        // Con las regiones a la par, primero se sortea de cuál viene: si no, la que tiene más clubes llenaría los sobres.
        const near4 = lands.filter((l) => l.some((q) => Math.abs(q.at - level) <= 4)), some = near4.length ? rng.pick(near4) : pool;
        const rest = some.slice().sort((a, b) => Math.abs(a.at - level) - Math.abs(b.at - level) || a.club.id.localeCompare(b.club.id)), near = rest.splice(0, 24), home = near[0].club, tries = level >= 70 ? 24 : 8;
        let best: { p: Player; club: Club; off: number } | null = null;
        // En rugby no se le cambia la valoración a nadie: si ninguno entra en el tramo, se sigue buscando más lejos.
        for (let n = 0; near.length + rest.length && best?.off !== 0 && (n < tries || (sport === 'rugby' && !(best && fits(worth(best.p))))); n++) {
            const { club } = near.length ? near.splice(rng.int(0, near.length - 1), 1)[0] : rest.shift()!, all = w.squad(club).filter((p) => !fulls.has(claveOf(p))), other = all.filter((p) => !lasts.has(p.last)), l = other.length ? other : all;
            if (!l.length) continue;
            const off = Math.min(...l.map((p) => Math.abs(worth(p) - level)));
            if (!best || off < best.off) best = { p: rng.pick(l.filter((p) => Math.abs(worth(p) - level) === off)), club, off };
        }
        const { p: was, club: seen } = best ?? { p: makePlayer(rng, 'x', rng.pick(POSITIONS[sport]), Math.round(w.into(level)), gender), club: home }, club = (was.club && CLUBS[sport].find((q) => q.id === was.club)) || seen, from = was.from ?? countryOf(club.id, club.group);
        const same = fresh(was, nextId());
        // En rugby vale lo que vale en su club. En hockey, o si nadie entra en el tramo, se lo lleva a la valoración que tocó.
        const p = sport === 'rugby' && fits(worth(was)) ? same : atLevel(same, Math.round(w.into(level)), w.top);
        if (from !== 'ARG') p.from = from;
        p.club = club.id; lasts.add(p.last); fulls.add(claveOf(p));
        return p;
    });
    return { cards: out, rep };
}
/** Un jugador recién llegado: sin lo que traía de su club ni el nombre que le hayan puesto. */
export function fresh(was: Player, id: string): Player {
    const base = sinMejoras(was), p = { ...base, sk: { ...base.sk }, look: { ...was.look }, id, energy: 100, inj: 0, pj: 0, goals: 0 };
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
/** Un plantel sin los que se fueron con un sobre: en el lugar de cada uno hay otro del mismo puesto y la misma valoración, o `less` puntos menos. */
export function without(squad: Player[], gone: string[], club: string, gender: Gender, land: string, less = 0): Player[] {
    if (!gone.length) return squad;
    const names = new Set(squad.map((p) => `${p.first} ${p.last}`));
    return squad.map((p) => {
        let q = p;
        // Si el que entró también se fue, llega otro más.
        for (let n = 0; n <= gone.length && gone.includes(`${q.first} ${q.last}`); n++) {
            const rng = createRng(hashSeed(`reemplazo:${club}:${q.first} ${q.last}:${n}`)); let r = makePlayer(rng, p.id, p.pos, ovr(p), gender, undefined, land);
            for (let k = 0; k < 40 && (names.has(`${r.first} ${r.last}`) || gone.includes(`${r.first} ${r.last}`)); k++) r = makePlayer(rng, p.id, p.pos, ovr(p), gender, undefined, land);
            names.add(`${r.first} ${r.last}`); q = atLevel(r, ovr(p) - less, Math.max(99, ...Object.values(p.sk))); if (land !== 'ARG') q.from = land;
        }
        return q;
    });
}
