/*
 * DESCARGAR POR PARTES: de una base de datos de la Comunidad se puede traer un club solo, la formación de un club o un
 * jugador. Lo que se trae queda como propio, igual que si se hubiera hecho a mano: se cambia y se saca desde Crear. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import type { League } from '../season/custom.ts';
import { esFormato, type Armado, type Base, type Clase, type Pieza } from './base.ts';
import { abrir, creados, esCreado, guardar, paisDe, plantel, ponerJugador } from './creado.ts';
import { OWN_DIVISION, type OwnDivision } from './leagues.ts';
import { moldeDe } from './molde.ts';
import { seNombra, type Nombres } from './nombres.ts';
import { findClub, originalClub, STARTERS, type Club, type Player, type Sport } from './model.ts';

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
/** Todo lo que trae una división o un torneo: lo que coincide con algo de acá queda como llega. */
export function traerTodo(q: Armado, b: Base): Armado {
    const l = [...b.teams, ...b.edits].reduce((n: Listas, c) => traerClub(n, c), { edits: q.edits, teams: q.teams }), put = b.divisions.reduce((n, d) => (n.some((x) => x.id === d.id) ? n.map((x) => (x.id === d.id ? d : x)) : [...n, d]), q.divisions);
    return { ...l, divisions: put };
}

/** Las pirámides armadas enteras, de la primera división a la última. */
export function formatos(l: OwnDivision[]): OwnDivision[][] {
    return l.filter((d) => d.id.startsWith(OWN_DIVISION) && !d.up).map((top) => { const out = [top]; for (let i = 0; i < out.length; i++) out.push(...l.filter((d) => d.up === out[i].id && !out.includes(d))); return out; }).filter(esFormato);
}
/* ---------- publicar de a uno ---------- */
export interface Suelto { clase: Clase; id: string; nombre: string; de: Pick<Club, 'id' | 'name' | 'kit'>; pieza: Pieza }
/** Lo que se puede publicar por separado: cada club, jugador creado, división y torneo, con los clubes que necesita para andar igual. `mio` es lo propio; `q`, todo lo que hay puesto; `lista`, los nombres que se trajeron de un archivo. */
export function sueltos(sport: Sport, mio: Armado, leagues: League[], q: Armado = mio, lista: Nombres = {}): Suelto[] {
    // Los clubes del catálogo que se llaman distinto: los de la lista y los que se cambiaron a mano, que mandan.
    const nombres: Nombres = { ...lista, ...Object.fromEntries(mio.edits.filter((c) => c.name && seNombra(sport, c.id) && c.name !== originalClub(sport, c.id)?.name).map((c) => [c.id, [c.name, c.short]] as const)) }, uno = Object.keys(nombres)[0];
    const mine = [...mio.teams, ...mio.edits], club = (id: string) => [...q.teams, ...q.edits].find((c) => c.id === id) ?? findClub(sport, id), nada = { edits: [] as Club[], teams: [] as Club[], divisions: [] };
    const con = (ids: string[]) => ({ edits: q.edits.filter((c) => ids.includes(c.id)), teams: q.teams.filter((c) => ids.includes(c.id)), divisions: [] }), real = (id: string | null) => (id?.startsWith(OWN_DIVISION) ? null : id);
    const piramides = formatos(mio.divisions), dentro = new Set(piramides.flat().map((d) => d.id));
    return [
        ...mine.map((c): Suelto => ({ clase: 'club', id: c.id, nombre: c.name, de: c, pieza: { ...nada, ...con([c.id]) } })),
        ...creados(mio).map(({ club: c, p }): Suelto => ({ clase: 'jugador', id: p.id, nombre: `${p.first} ${p.last}`.trim(), de: c, pieza: { ...con([c.id]), foco: p.id } })),
        // Si colgaba de otra división armada acá, del otro lado queda como una liga aparte.
        ...piramides.map((l): Suelto => ({ clase: 'formato', id: l[0].id, nombre: l[0].name.split(', ')[0], de: club(l[0].clubs[0])!, pieza: { /* Los cambios hechos a los clubes del juego no viajan: del otro lado siguen como los tiene cada uno. */ ...con(l.flatMap((d) => d.clubs)), edits: [], divisions: l.map((d) => ({ ...d, down: null, ...(d.cup ? { cup: { ...d.cup, with: d.cup.with.filter((id) => real(id) || l.some((x) => x.id === id)) } } : {}) })) } })),
        ...mio.divisions.filter((d) => !dentro.has(d.id)).map((d): Suelto => ({ clase: 'division', id: d.id, nombre: d.name, de: club(d.clubs[0])!, pieza: { ...con(d.clubs), divisions: [{ ...d, up: real(d.up), down: real(d.down), ...(d.cup ? { cup: { ...d.cup, with: d.cup.with.filter(real) } } : {}), ...(d.inter ? { inter: { ...d.inter, with: d.inter.with.filter(real) } } : {}), ...(d.fmt?.cruce && !real(d.fmt.cruce.with) ? { fmt: { ...d.fmt, cruce: undefined } } : {}) }] } })),
        ...leagues.flatMap((l): Suelto[] => { const torneo = l.sport === sport ? moldeDe(l, club) : null; return torneo ? [{ clase: 'torneo', id: l.id, nombre: l.name, de: torneo.teams[0], pieza: { ...con(l.teams), torneo } }] : []; }),
        ...(uno ? [{ clase: 'nombres', id: 'nombres', nombre: '', de: club(uno)!, pieza: { ...nada, nombres } } satisfies Suelto] : []),
    ].filter((x) => x.de);
}
