/*
 * DESCARGAR POR PARTES: de una base de datos de la Comunidad se puede traer un club solo, la formación de un club o un
 * jugador. Lo que se trae queda como propio, igual que si se hubiera hecho a mano: se cambia y se saca desde Crear. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import type { Armado } from './base.ts';
import { abrir, esCreado, guardar, paisDe, plantel, ponerJugador } from './creado.ts';
import { STARTERS, type Club, type Player, type Sport } from './model.ts';

type Listas = Pick<Armado, 'edits' | 'teams'>;
const suelto = (...de: string[]) => `creado-${(createRng(hashSeed(de.join(':'))).state >>> 0).toString(36)}`;
/** Cómo está hoy ese club, si se lo tocó o es propio. */
export const tuyo = (q: Listas, id: string): Club | undefined => [...q.teams, ...q.edits].find((c) => c.id === id);
/** Si trae con qué armar un equipo: una base puede cambiar solo el nombre o la camiseta. */
export const conFormacion = (sport: Sport, c: Club) => (c.squad?.length ?? 0) >= STARTERS[sport];
/** El que viene de otro país lo lleva anotado; en un club del suyo, no hace falta. */
const deAca = (p: Player, de: Club, to: Club): Player => { const land = p.from ?? paisDe(de), { from: _, ...bare } = p; void _; return land === paisDe(to) ? bare : { ...bare, from: land }; };

/** El club entero. Si ya estaba, queda el que llega. */
export function traerClub(q: Listas, c: Club): Listas {
    const put = (l: Club[]) => (l.some((x) => x.id === c.id) ? l.map((x) => (x.id === c.id ? c : x)) : [...l, c]);
    return c.group === 'propio' ? { ...q, teams: put(q.teams) } : { ...q, edits: put(q.edits) };
}
/** Los jugadores de `de` y cómo se paran, en `to`: el nombre y la camiseta siguen siendo los de `to`. Null si no se puede. */
export function traerFormacion(sport: Sport, q: Listas, to: Club, de: Club): Listas | null {
    if (!conFormacion(sport, de) || to.gender !== de.gender) return null;
    const now = abrir(sport, tuyo(q, to.id) ?? to), same = to.id === de.id, squad = de.squad!.map((p) => { const x = deAca(p, de, to); return !same && esCreado(x) ? { ...x, id: suelto(to.id, de.id, x.id) } : x; });
    const out = plantel(sport, now, squad, de.tactics); return guardar(sport, q, same ? { ...out, level: de.level } : out);
}
/** Un jugador, de titular en `to`. Traerlo dos veces no lo repite: cambia de club. Null si en el plantel no entra nadie más. */
export function traerJugador(sport: Sport, q: Listas, to: Club, p: Player, de: Club): Listas | null {
    return to.gender === de.gender ? ponerJugador(sport, q, tuyo(q, to.id) ?? to, { ...p, id: esCreado(p) ? p.id : suelto(de.id, p.id), from: p.from ?? paisDe(de) }) : null;
}
