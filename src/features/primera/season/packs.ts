/*
 * Los sobres de Mi Club: cinco jugadores de clubes reales y te quedás con uno. Se ganan jugando o se pagan con los
 * créditos del juego; nunca con plata. Las chances se muestran antes de abrir. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { countryOf } from '../data/names.ts';
import { clamp, CLUBS, makePlayer, nameOf, ovr, POSITIONS, type Club, type Gender, type Player, type Sport } from '../data/model.ts';

export type Pack = 'bronce' | 'plata' | 'oro';
export const PACKS: { id: Pack; label: string; /** Contra el nivel de los rivales. */ from: number; to: number; /** Cuánto más llega la figura. */ star: number; k: number }[] = [
    { id: 'bronce', label: 'Bronce', from: -5, to: 1, star: 4, k: 0.9 },
    { id: 'plata', label: 'Plata', from: -2, to: 4, star: 5, k: 1.05 },
    { id: 'oro', label: 'Oro', from: 2, to: 8, star: 6, k: 1.2 },
];
/** De cada cien sobres, en cuántos viene una figura. Los comprados tienen tope por temporada. */
export const STAR = 20, MAX_PACKS = 4, CARDS = 5, ALBUM_STEP = 10;
/** Lo que guarda Mi Club de sus sobres. */
export interface Ut { /** Sin abrir. */ own: Record<Pack, number>; /** Comprados en la temporada. */ bought: number; /** Abierto y sin elegir. */ open: { pack: Pack; cards: Player[] } | null; /** Clubes de los que ya tuviste a alguien. */ album: string[] }
export const NEW_UT = (): Ut => ({ own: { bronce: 1, plata: 0, oro: 0 }, bought: 0, open: null, album: [] });
export const packOf = (id: Pack) => PACKS.find((q) => q.id === id)!;
export const packCost = (id: Pack, base: number) => { const q = packOf(id); return Math.max(40, Math.round((40 * 1.068 ** (base + (q.from + q.to) / 2 - 35) * q.k * 1.3) / 10) * 10); };
/** Entre qué valoraciones salen, y hasta dónde llega la figura. */
export const packRange = (id: Pack, base: number) => { const q = packOf(id), v = (n: number) => clamp(Math.round(base + n), 25, 97); return { from: v(q.from), to: v(q.to), star: v(q.to + q.star) }; };

/** El color de la carta según la valoración. */
export type Tier = 'bronce' | 'plata' | 'oro' | 'esmeralda' | 'leyenda';
export const TIERS: { id: Tier; label: string; from: number }[] = [
    { id: 'leyenda', label: 'Leyenda', from: 90 }, { id: 'esmeralda', label: 'Esmeralda', from: 82 }, { id: 'oro', label: 'Oro', from: 72 }, { id: 'plata', label: 'Plata', from: 60 }, { id: 'bronce', label: 'Bronce', from: 0 },
];
export const tierOf = (v: number) => TIERS.find((t) => v >= t.from)!;

/** Lo que hace falta saber de la partida: el nivel y el plantel de hoy de cada club, y los nombres que ya están en el tuyo. */
export interface Where { level: (c: Club) => number; squad: (c: Club) => Player[]; lasts: Set<string>; fulls: Set<string> }
/** Cinco de los planteles de verdad: cada uno juega hoy en el club que dice la carta. */
export function cards(rng: Rng, sport: Sport, gender: Gender, pack: Pack, base: number, nextId: () => string, w: Where): Player[] {
    const r = packRange(pack, base), star = rng.chance(STAR / 100) ? rng.int(0, CARDS - 1) : -1, lasts = new Set(w.lasts), fulls = new Set(w.fulls);
    const pool = CLUBS[sport].filter((c) => (c.group === 'club' || c.group === 'pro') && c.gender === gender).map((club) => ({ club, at: w.level(club) })).sort((a, b) => a.club.id.localeCompare(b.club.id));
    return Array.from({ length: CARDS }, (_, i) => {
        const level = i === star ? rng.int(r.to + 1, Math.max(r.to + 1, r.star)) : rng.int(r.from, r.to);
        // Cada uno viene de un club de su nivel. Se busca al que tenga justo esa valoración; si no aparece, el más parecido.
        const near = pool.slice().sort((a, b) => Math.abs(a.at - level) - Math.abs(b.at - level) || a.club.id.localeCompare(b.club.id)).slice(0, 24);
        let best: { p: Player; club: Club; off: number } | null = null;
        for (let n = 0; n < 8 && best?.off !== 0; n++) {
            const { club } = near.splice(rng.int(0, near.length - 1), 1)[0] ?? pool[0], all = w.squad(club).filter((p) => !fulls.has(nameOf(p))), fresh = all.filter((p) => !lasts.has(p.last)), l = fresh.length ? fresh : all;
            if (!l.length) continue;
            const off = Math.min(...l.map((p) => Math.abs(ovr(p) - level)));
            if (!best || off < best.off) best = { p: rng.pick(l.filter((p) => Math.abs(ovr(p) - level) === off)), club, off };
        }
        const { p: was, club } = best ?? { p: makePlayer(rng, 'x', rng.pick(POSITIONS[sport]), level, gender), club: near[0].club }, from = was.from ?? countryOf(club.id, club.group);
        const p = atLevel({ ...was, id: nextId(), energy: 100, inj: 0, pj: 0, goals: 0 }, level);
        delete p.min; delete p.sel; delete p.caps; delete p.ban; delete p.from; if (from !== 'ARG') p.from = from;
        p.club = club.id; lasts.add(p.last); fulls.add(nameOf(p));
        return p;
    });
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
