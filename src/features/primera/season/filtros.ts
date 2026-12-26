/* Los filtros de Traspasos: qué pasa cada uno y cuántos quedan con cada opción, contando los demás filtros puestos. Puro. */
import { findClub, ovr, POS_LABEL, POSITIONS, type Player, type Sport } from '../data/model.ts';
import { nombreDePais } from '../data/paises.ts';
import { playerOf, type Card } from './carta.ts';
import { tierOf, TIERS } from './packs.ts';

export interface EnVenta { id: string; precio: number; fin: number; carta: Card; apodo: string | null; casa?: boolean }
/** Uno en venta con lo que hace falta para mostrarlo y filtrarlo. `v`: su valoración. */
export type Puesto = EnVenta & { p: Player; v: number };
export const puesta = (q: EnVenta): Puesto => { const p = playerOf(q.carta, q.id); return { ...q, p, v: ovr(p) }; };

export const GRUPOS = ['precio', 'nivel', 'pos', 'club', 'pais', 'edad', 'vende'] as const;
export type Grupo = (typeof GRUPOS)[number];
export type Filtros = Partial<Record<Grupo, string>>;
export type Orden = 'mejor' | 'barato' | 'cierra';
export interface Opcion { id: string; label: string; n: number }

const EDAD: [id: string, label: string, a: number, b: number][] = [['20', 'Hasta 20 años', 0, 20], ['24', '21 a 24 años', 21, 24], ['29', '25 a 29 años', 25, 29], ['30', '30 años o más', 30, 99]];
const PRECIO: [id: string, label: string, a: number, b: number][] = [['250', 'Hasta 250', 0, 250], ['500', '251 a 500', 251, 500], ['1000', '501 a 1.000', 501, 1000], ['2000', '1.001 a 2.000', 1001, 2000], ['4000', '2.001 a 4.000', 2001, 4000], ['mas', 'Más de 4.000', 4001, Infinity]];
const VENDE: [string, string][] = [['gente', 'Otros usuarios'], ['juego', 'Clubes del juego']];
const en = (l: typeof EDAD, id: string, v: number) => l.some(([q, , a, b]) => q === id && v >= a && v <= b);

/** Si `q` pasa el filtro `id` de ese grupo. `credits`: lo que hay en la caja. */
function pasa(g: Grupo, id: string, q: Puesto, sport: Sport, credits: number): boolean {
    if (g === 'precio') return id === 'puedo' ? q.precio <= credits : en(PRECIO, id, q.precio);
    if (g === 'nivel') return tierOf(q.v, sport).id === id;
    if (g === 'pos') return q.p.pos === id;
    if (g === 'club') return q.p.club === id;
    if (g === 'pais') return (q.p.from ?? 'ARG') === id;
    if (g === 'edad') return en(EDAD, id, q.p.age);
    return (id === 'juego') === !!q.casa;
}
/** Los que quedan. `menos`: un grupo que no se mira. */
export const filtrar = (l: Puesto[], f: Filtros, sport: Sport, credits: number, menos?: Grupo): Puesto[] => l.filter((q) => GRUPOS.every((g) => g === menos || !f[g] || pasa(g, f[g]!, q, sport, credits)));
const BY: Record<Orden, (a: Puesto, b: Puesto) => number> = { mejor: (a, b) => b.v - a.v || a.precio - b.precio, barato: (a, b) => a.precio - b.precio || b.v - a.v, cierra: (a, b) => a.fin - b.fin || b.v - a.v };
export const ordenar = (l: Puesto[], o: Orden): Puesto[] => l.slice().sort((a, b) => BY[o](a, b) || a.id.localeCompare(b.id));

/** Cómo se llama una opción. */
export function nombreDe(g: Grupo, id: string, sport: Sport): string {
    if (g === 'precio') return id === 'puedo' ? 'Los que puedo pagar' : PRECIO.find(([q]) => q === id)?.[1] ?? '';
    if (g === 'nivel') return TIERS[sport].find((q) => q.id === id)?.label ?? '';
    if (g === 'pos') return POS_LABEL[id as keyof typeof POS_LABEL] ?? '';
    if (g === 'club') return findClub(sport, id)?.name ?? '';
    if (g === 'pais') return nombreDePais(id);
    return (g === 'edad' ? EDAD : VENDE).find(([q]) => q === id)?.[1] ?? '';
}
/** Lo que se puede elegir en un grupo, con cuántos hay. Solo lo que deja a alguien. */
export function opciones(l: Puesto[], f: Filtros, g: Grupo, sport: Sport, credits: number): Opcion[] {
    const rest = filtrar(l, f, sport, credits, g), fijas: Partial<Record<Grupo, string[]>> = { precio: ['puedo', ...PRECIO.map(([q]) => q)], nivel: TIERS[sport].map((q) => q.id), pos: POSITIONS[sport], edad: EDAD.map(([q]) => q), vende: VENDE.map(([q]) => q) };
    const ids = fijas[g] ?? [...new Set(rest.map((q) => (g === 'club' ? q.p.club ?? '' : q.p.from ?? 'ARG')))].filter(Boolean);
    const out = ids.map((id) => ({ id, label: nombreDe(g, id, sport), n: rest.filter((q) => pasa(g, id, q, sport, credits)).length })).filter((q) => q.n);
    return fijas[g] ? out : out.sort((a, b) => a.label.localeCompare(b.label, 'es'));
}
