/* Las líneas de un equipo, para presentarlo: quiénes salen juntos y con qué número. Puro. */
import { SEVEN, slotsOf, type Pos, type Sport } from './model.ts';

export interface Line { name: string; /** Lugares en la formación, de izquierda a derecha como se los mira. */ slots: number[]; nums: number[] }
const XV: [string, number[]][] = [['Primera línea', [0, 1, 2]], ['Segunda línea', [3, 4]], ['Tercera línea', [5, 7, 6]], ['Medios', [8, 9]], ['Tres cuartos', [10, 11, 12, 13]], ['Fullback', [14]]];
const VII: [string, number[]][] = [['Forwards', [0, 1, 2]], ['Medios', [3, 4]], ['Backs', [5, 6]]];
const HOCKEY: [string, Pos][] = [['Arco', 'AR'], ['Defensa', 'DF'], ['Mediocampo', 'VO'], ['Delantera', 'DL']];
export function linesOf(sport: Sport, formation: string): Line[] {
    const make = ([name, slots]: [string, number[]]): Line => ({ name, slots, nums: slots.map((j) => j + 1) });
    if (sport === 'rugby') return (formation === SEVEN ? VII : XV).map(make);
    const l = slotsOf(sport, formation);
    return HOCKEY.map(([name, pos]) => make([name, l.flatMap((q, j) => (q.pos === pos ? [j] : [])).sort((a, b) => l[a].z - l[b].z || a - b)])).filter((q) => q.slots.length);
}
