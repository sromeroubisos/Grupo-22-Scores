/*
 * Los sobres de Mi Club: cinco jugadores de clubes reales y te quedás con uno. Se ganan jugando o se pagan con los
 * créditos del juego; nunca con plata. Las chances se muestran antes de abrir. Puro.
 */
import type { Rng } from '../../career/engine/random.ts';
import { countryOf } from '../data/names.ts';
import { clamp, CLUBS, makePlayer, ovr, POSITIONS, realLevel, type Club, type Gender, type Player, type Sport } from '../data/model.ts';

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

export function cards(rng: Rng, sport: Sport, gender: Gender, pack: Pack, base: number, nextId: () => string): Player[] {
    const r = packRange(pack, base), star = rng.chance(STAR / 100) ? rng.int(0, CARDS - 1) : -1, P = POSITIONS[sport];
    const pool = CLUBS[sport].filter((c) => (c.group === 'club' || c.group === 'pro') && c.gender === gender).sort((a, b) => a.id.localeCompare(b.id));
    const at = (c: Club) => realLevel(sport, c.id) ?? c.level;
    return Array.from({ length: CARDS }, (_, i) => {
        const level = i === star ? rng.int(r.to + 1, r.star) : rng.int(r.from, r.to);
        // Cada uno viene de un club de su nivel.
        const near = pool.slice().sort((a, b) => Math.abs(at(a) - level) - Math.abs(at(b) - level) || a.id.localeCompare(b.id)).slice(0, 24), club = rng.pick(near), from = countryOf(club.id, club.group);
        const p = makePlayer(rng, nextId(), rng.pick(P), level, gender, undefined, from), by = level - ovr(p);
        for (const k of Object.keys(p.sk).sort() as (keyof typeof p.sk)[]) p.sk[k] = clamp(p.sk[k] + by, 12, 99);
        p.pot = Math.max(p.pot + by, level); p.club = club.id; if (from !== 'ARG') p.from = from;
        return p;
    });
}
