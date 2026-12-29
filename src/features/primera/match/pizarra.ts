/*
 * Tus jugadas: cuáles salen con el botón en el ruck, en el scrum y en el line. Se eligen en Táctica, de a tres por lugar.
 * Acá está la lista y nada más; quién corre y qué cree la defensa está en `jugadas-backs.ts` y `jugadas-forwards.ts`.
 */
import type { Tactics } from '../data/model.ts';
import { propiasDe, type IdPropia } from './dibujadas.ts';

export type Sitio = 'ruck' | 'scrum' | 'line';
export const SITIOS: Sitio[] = ['ruck', 'scrum', 'line'];
export type Id = IdPropia | 'cruz' | 'redoble' | 'salteo' | 'grupo' | 'ocho' | 'globo' | 'cruzada' | '0' | '1' | '2' | 'torre' | 'afuera';
/** Cuántas entran en cada lugar: una por botón. */
export const CUPO = 3;
/** Todas las que hay para cada lugar. Las tres primeras son las de siempre. */
export const POOL: Record<Sitio, Id[]> = {
    ruck: ['cruz', 'redoble', 'salteo', 'grupo', 'globo', 'cruzada'],
    scrum: ['cruz', 'redoble', 'salteo', 'ocho', 'globo', 'cruzada'],
    line: ['0', '1', '2', 'torre', 'afuera'],
};
/** Cómo se llama cada una y qué hace, para el menú corto. */
export const DICE: Record<Exclude<Id, IdPropia>, [string, string]> = {
    cruz: ['La cruz', 'Vuelve para adentro'], redoble: ['El redoble', 'La da y la recibe afuera'], salteo: ['El salteo', 'Señuelo y pase largo'],
    grupo: ['El grupo', 'Tres forwards juntos'], ocho: ['Sale el ocho', 'Con el nueve abierto'],
    globo: ['El globo', 'Alta, para ir a buscarla'], cruzada: ['La cruzada', 'Con el pie, al wing'],
    0: ['Adelante', 'La más segura'], 1: ['Al medio', 'Punto intermedio'], 2: ['Al fondo', 'Más riesgo'],
    torre: ['Maul directo', 'Adelante y empujan todos'], afuera: ['Rápida afuera', 'Al medio y a los backs'],
};
/** A qué lugar del line se tira cada una. */
export const TIRO: Partial<Record<Id, 0 | 1 | 2>> = { 0: 0, 1: 1, 2: 2, torre: 0, afuera: 1 };

type Mias = Pick<Tactics, 'jugadas' | 'propias'>;
/** Todas las que puede elegir para un lugar: las que hay y, en el ruck y en el scrum, las que dibujó. */
export const todasDe = (t: Mias | undefined, sitio: Sitio): Id[] => (sitio === 'line' ? POOL.line : [...POOL[sitio], ...propiasDe(t).map((q) => q.id)]);
/** Cómo se llama y qué hace una, sea de las que hay o dibujada. */
export const dice = (t: Mias | undefined, id: Id): [string, string] => (id === 'd1' || id === 'd2' || id === 'd3' ? [propiasDe(t).find((q) => q.id === id)?.n ?? '', 'La dibujaste vos'] : DICE[id]);

/** Las tres de un lugar. Lo que falte o no exista se completa con las de siempre. */
export function lasDe(t: Mias | undefined, sitio: Sitio): Id[] {
    const mias = t?.jugadas?.[sitio], ok = Array.isArray(mias) ? todasDe(t, sitio).filter((id) => mias.includes(id)) : [];
    return [...ok, ...POOL[sitio].filter((id) => !ok.includes(id))].slice(0, CUPO);
}
/** Sumar una saca a la que estaba hace más: siempre quedan tres. Las que ya están no se tocan. */
export function sumar(t: Tactics, sitio: Sitio, id: Id): Tactics {
    const antes = t.jugadas?.[sitio], hoy = lasDe(t, sitio); if (hoy.includes(id) || !todasDe(t, sitio).includes(id)) return t;
    // El orden en que se eligieron está en lo guardado; el del menú es siempre el mismo.
    const fila = [...(Array.isArray(antes) ? antes.filter((q) => hoy.includes(q as Id)) : []), ...hoy.filter((q) => !antes?.includes(q))];
    return { ...t, jugadas: { ...t.jugadas, [sitio]: [...fila.slice(fila.length - CUPO + 1), id] } };
}
