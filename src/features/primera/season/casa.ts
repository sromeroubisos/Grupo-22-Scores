/*
 * Los jugadores que vende el juego en Traspasos, para que siempre haya a quién comprar: gente de bronce y de plata de los
 * planteles del catálogo, con el club que la vende inventado. No son usuarios ni se hacen pasar por uno: la pantalla dice
 * que los vende el juego. Van por tandas que se renuevan de a una; salen de la fecha, así que no se guarda nada y son los
 * mismos en todos los dispositivos. Puro: la hora llega de afuera.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { CLUBS, ovr, type Player, claveOf } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { regionOf } from '../data/regions.ts';
import { DE, QUIENES } from '../data/vendedores.ts';
import { askRange, cardOf, playerOf, worthOf, type Card } from './carta.ts';
import { amateurs, paraVender, shownIn, taken, type Career } from './club.ts';
import { tierOf, type Tier } from './packs.ts';
import { fromMarket, varaHoy } from './traspasos.ts';

/** Cuántas tandas hay a la vez, cuántos trae cada una y cuánto dura. */
export const TANDAS = 16, POR_TANDA = 120, DURA = 8 * 3600_000;
/** Uno en venta. `precio`: en los créditos de esta partida. `fin`: cuándo se va, en milisegundos. */
export interface DeCasa { id: string; precio: number; fin: number; carta: Card; apodo: string; casa: true }

/** Qué vuelta de la tanda `b` está en venta. Cada una arranca corrida, para que no se vayan todos juntos. */
export const vueltaDe = (b: number, now: number) => Math.floor(now / DURA + b / TANDAS);
const finDe = (b: number, vuelta: number) => Math.round((vuelta + 1 - b / TANDAS) * DURA);

const vendedor = (rng: Rng) => `${rng.pick(QUIENES)} ${rng.pick(DE)}`;
/** Cuántas veces entra la Argentina en el sorteo de regiones: es de donde juega casi todo el mundo. Las otras, una. */
const LOCALES = 3;
/** De qué nivel es, y qué clubes tienen gente así. */
const NIVELES: { id: Tier; desde: number; hasta: number }[] = [{ id: 'plata', desde: 52, hasta: 84 }, { id: 'bronce', desde: 42, hasta: 68 }];

/** Los de una tanda. */
export function tanda(c: Career, b: number, vuelta: number): DeCasa[] {
    const { sport, gender } = c, rng = createRng(hashSeed(`casa:${sport}:${gender}:${b}:${vuelta}`)), { nivel, plantel } = paraVender(c), see = shownIn(c), fin = finDe(b, vuelta), out: DeCasa[] = [], ya = new Set<string>();
    const clubs = CLUBS[sport].filter((q) => (q.group === 'club' || q.group === 'pro') && q.gender === gender).map((q) => ({ q, at: nivel(q.id), land: regionOf(q.id) })).sort((x, y) => x.q.id.localeCompare(y.q.id));
    // Primero se sortea la región: si no, la que tiene más clubes llenaría el mercado.
    const pools = NIVELES.map((n) => { const l = clubs.filter((x) => x.at >= n.desde && x.at <= n.hasta), by = new Map<string, typeof l>(); for (const x of l) by.set(x.land, [...(by.get(x.land) ?? []), x]); return [...by].sort(([x], [y]) => x.localeCompare(y)).flatMap(([land, v]) => Array.from({ length: land === 'ar' ? LOCALES : 1 }, () => v)); });
    for (let i = 0; i < POR_TANDA; i++) {
        const n = i % NIVELES.length; if (!pools[n].length) continue;
        for (let k = 0; k < 40; k++) {
            const { q } = rng.pick(rng.pick(pools[n])), l = plantel(q.id).filter((p) => tierOf(see(ovr(p)), sport).id === NIVELES[n].id); if (!l.length) continue;
            const was = rng.pick(l), club = was.club ?? q.id, from = was.from ?? countryOf(q.id, q.group), key = `${claveOf(was)}|${club}`; if (ya.has(key)) continue;
            const carta = cardOf({ ...was, club, from: from === 'ARG' ? undefined : from }, amateurs(c)); if (!carta) continue; if (varaHoy(c)) carta.s = 2;
            const p = playerOf(carta, 'x'), r = askRange(sport, p), ask = Math.min(r.max, Math.max(r.min, Math.round((worthOf(sport, p) * rng.int(85, 140)) / 500) * 5));
            ya.add(key); out.push({ id: `casa-${b}-${vuelta}-${i}`, precio: fromMarket(c, carta, ask), fin, carta, apodo: vendedor(rng), casa: true }); break;
        }
    }
    return out;
}
/** Las tandas juntas, sin los que ya tenés ni el mismo dos veces. */
export function sinRepetir(c: Career, l: DeCasa[]): DeCasa[] {
    const { fulls } = taken(c), ya = new Set<string>();
    return l.filter(({ carta }) => { const name = claveOf(playerOf(carta, 'x') as Player), key = `${name}|${carta.club}`; if (fulls.has(name) || ya.has(key)) return false; ya.add(key); return true; });
}
