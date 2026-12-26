/*
 * Lo mejor de 2026: el primero de cada puesto en la lista de los cien (`top.ts`), con un punto más que su valoración de
 * siempre. Es un equipo del partido rápido y, en Mi Club, cartas que comparten la suerte de las leyendas. Si cambia la
 * lista, cambian. Puro.
 */
import { countryOf } from './names.ts';
import { CLUBS, starPlayer, type Player, type Pos } from './model.ts';
import { squadOf, type Known } from './squads.ts';
import { TOP_100, topOf, type Top } from './top.ts';

/** Cuántos juegan en cada puesto. */
const ROOM: [Pos, number][] = [['PI', 2], ['HO', 1], ['SL', 2], ['TL', 3], ['MS', 1], ['AP', 1], ['CE', 2], ['WI', 2], ['FB', 1]];
/** El tope de los que juegan hoy: más arriba, solo las leyendas. */
const MOST = 97;
export interface Mejor { id: string; top: Top; /** Con el punto de más. */ ovr: number; age: number; tag?: Known['tag']; /** El club donde juega hoy, si está en el juego. */ club?: string }
/** La edad, lo que hace bien y el club salen de los planteles: primero la selección. Si está en dos clubes, en el que juega de lo suyo. */
function known(t: Top): Pick<Mejor, 'age' | 'tag' | 'club'> {
    const at = CLUBS.rugby.filter((c) => c.gender === 'm' && (c.group === 'sel' || c.group === 'pro')).sort((a, b) => a.id.localeCompare(b.id)).flatMap((c) => (Object.entries(squadOf(c.id) ?? {}) as [Pos, Known[]][]).flatMap(([pos, l]) => l.filter((p) => topOf(c.id, p.first, p.last) === t).map((p) => ({ c, pos, p }))));
    const own = at.filter((q) => q.pos === t.pos), nat = at.find((q) => q.c.group === 'sel' && countryOf(q.c.id, 'sel') === t.land) ?? at[0], club = (own.find((q) => q.c.group === 'pro') ?? at.find((q) => q.c.group === 'pro'))?.c.id;
    return { age: nat?.p.age ?? 28, ...(nat?.p.tag ? { tag: nat.p.tag } : {}), ...(club ? { club } : {}) };
}
let made: Mejor[] | null = null;
/** Los quince. Se buscan recién cuando alguien los pide. */
export const mejores = (): Mejor[] => (made ??= ROOM.flatMap(([pos, n]) => TOP_100.filter((t) => t.pos === pos).slice(0, n)).map((t) => ({ id: `mej-${t.pos}-${t.first}-${t.last}`.toLowerCase().normalize('NFD').replace(/[^a-z\d-]/g, ''), top: t, ovr: Math.min(MOST, t.ovr + 1), ...known(t) })));
const star = (id: string, t: Top, ovr: number, k: Pick<Mejor, 'age' | 'tag'>): Player => { const p = starPlayer(id, t.pos, { first: t.first, last: t.last, ovr, age: k.age, ...(k.tag ? { tag: k.tag } : {}) }, t.land); return { ...p, pot: Math.min(MOST, p.pot), ...(t.land !== 'ARG' ? { from: t.land } : {}) }; };
/** Su carta, en la escala mundial. */
export const mejorPlayer = (q: Mejor, id = q.id): Player => ({ ...star(id, q.top, q.ovr, q), esp: 'mejor', ...(q.club ? { club: q.club } : {}) });
/** Los que no están en esa lista de nombres. */
export const mejoresLeft = (has: (first: string, last: string) => boolean): Mejor[] => mejores().filter((q) => !has(q.top.first, q.top.last));
/** Los que siguen en la lista en cada puesto, con su valoración de siempre: el banco del equipo. */
export const siguientes = (): Player[] => ROOM.flatMap(([pos, n]) => TOP_100.filter((t) => t.pos === pos).slice(n, n + 3)).map((t) => star(`sig-${t.n}`, t, t.ovr, known(t)));
