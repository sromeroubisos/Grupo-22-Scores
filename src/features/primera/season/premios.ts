/*
 * Los premios de fin de temporada: el mejor, el que más anotó, el que más tackleó, la revelación y el equipo ideal de la liga.
 * Sale de las mismas cuentas que las tablas de estadísticas, así que no puede decir otra cosa que ellas. Puro y sin sorteos.
 */
import { FORMATIONS, juegaDe, nameOf, ovr, slotsOf, type MatchTeam, type Player, type Pos, type Sport } from '../data/model.ts';
import { lineas, scorers, works, type Linea } from './scorers.ts';
import type { Result } from './league.ts';

/** Uno premiado: id, nombre, club y, si va, su número (tries, tackles). */
export type Premiado = [id: string, name: string, team: string, n?: number];
export interface Premios { mvp: Premiado; gol?: Premiado; tac?: Premiado; rev?: Premiado; /** El equipo ideal, en el orden de la formación. Solo queda guardado hasta que empieza el año siguiente. */ xv?: Premiado[] }

/** Lo que aportó en un partido, en una sola cuenta. Se compara siempre contra los de su puesto. */
export const aporte = (sport: Sport, q: Linea) => (sport === 'rugby'
    ? q.n * 4 + Math.max(0, q.pts - q.n * 5) * 0.25 + q.asistencias * 3 - (q.tiros - q.palos) * 0.6 + q.tackles + q.metros * 0.06 + q.quiebres * 1.5 + q.robos * 3 + q.pases * 0.15 - q.errados * 0.7 - q.perdidas - q.penales * 1.2
    : q.n * 5 + q.asistencias * 3 + q.robos * 1.2 + q.quiebres + q.metros * 0.04 + q.pases * 0.15 + q.tackles - q.perdidas * 0.5 - q.penales * 0.6) / Math.max(1, q.in);
/** Cuánto pesa haber terminado arriba, y cuántos puntos de valoración hacen lo mismo que destacarse. */
const TABLA = 1, VALOR = 12;
/** Hasta qué edad puede ser revelación. */
export const JOVEN = 21;

/** `orden`: los clubes, del primero al último. Null si todavía no hay con qué. */
export function premiosDe(sport: Sport, results: Result[], squad: (id: string) => MatchTeam, seed: number, orden: string[]): Premios | null {
    const l = notas(sport, results, squad, seed, orden, 0.5); if (!l.length) return null;
    const mas = (k: 'n' | 'tackles' | 'robos') => { const x = l.filter((y) => y.q[k] > 0).sort((a, b) => b.q[k] - a.q[k] || a.q.in - b.q.in || b.nota - a.nota)[0]; return da(x, x?.q[k]); };
    const xv = elegir(sport, [l]), gol = mas('n'), tac = mas(sport === 'rugby' ? 'tackles' : 'robos'), rev = da(l.slice(1).find((x) => x.p.age <= JOVEN));
    return { mvp: da(l[0])!, ...(gol ? { gol } : {}), ...(tac ? { tac } : {}), ...(rev ? { rev } : {}), ...(xv.every(Boolean) ? { xv: xv as Premiado[] } : {}) };
}
interface Notado { q: Linea; p: Player; v: number; nota: number }
const da = (x: Notado | undefined, n?: number): Premiado | undefined => x && (n === undefined ? [x.p.id, nameOf(x.p), x.q.team] : [x.p.id, nameOf(x.p), x.q.team, n]);
/** El mejor de cada lugar de la formación. Cada lista completa lo que la anterior dejó vacío; al final vale el que rinde ahí sin ser su puesto. */
function elegir(sport: Sport, listas: Notado[][], otros = false): (Premiado | undefined)[] {
    const usados = new Set<string>(), slots = slotsOf(sport, FORMATIONS[sport][0].id), out: (Premiado | undefined)[] = slots.map(() => undefined);
    const pasada = (l: Notado[], va: (p: Player, pos: Pos) => boolean) => slots.forEach((s, i) => { if (out[i]) return; const x = l.find((y) => va(y.p, s.pos) && !usados.has(`${y.q.team}|${y.q.id}`)); if (x) { usados.add(`${x.q.team}|${x.q.id}`); out[i] = da(x); } });
    for (const l of listas) pasada(l, (p, pos) => p.pos === pos);
    if (otros) pasada(listas.at(-1)!, juegaDe);
    return out;
}
export type Quienes = 'liga' | 'club' | 'sub21';
/** El equipo ideal de lo que va del torneo: de todos, de un club o de los sub 21. Un lugar sin nadie queda vacío. Null si todavía no se jugó. */
export function idealDe(sport: Sport, results: Result[], squad: (id: string) => MatchTeam, seed: number, orden: string[], de: Quienes, club?: string): (Premiado | undefined)[] | null {
    const l = notas(sport, results, squad, seed, orden, 0).filter((x) => de === 'liga' || (de === 'club' ? x.q.team === club : x.p.age <= JOVEN)); if (!l.length) return null;
    // Primero los que jugaron seguido: uno que entró una vez y la rompió no saca al que estuvo siempre.
    const jugo = Math.max(...l.map((x) => x.q.in));
    return elegir(sport, [l.filter((x) => x.q.in >= jugo * 0.5), l], de !== 'liga');
}
/** Todos los que jugaron al menos esa parte de los partidos, del mejor al peor. Cada uno se compara con los de su puesto. */
function notas(sport: Sport, results: Result[], squad: (id: string) => MatchTeam, seed: number, orden: string[], parte: number): Notado[] {
    if (!results.length) return [];
    const teams = new Map<string, MatchTeam>(), of = (id: string) => { let t = teams.get(id); if (!t) { t = squad(id); teams.set(id, t); } return t; };
    const all = lineas(scorers(sport, results, of, seed), works(sport, results, of, seed)), jugo = Math.max(...all.map((q) => q.in));
    const l = all.filter((q) => q.in >= jugo * parte).flatMap((q) => { const p = of(q.team).players.find((x) => x.id === q.id); return p ? [{ q, p, v: aporte(sport, q), nota: 0 }] : []; });
    if (!l.length) return [];
    const media = l.reduce((v, x) => v + ovr(x.p), 0) / l.length;
    for (const pos of new Set(l.map((x) => x.p.pos))) {
        const g = l.filter((x) => x.p.pos === pos), m = g.reduce((v, x) => v + x.v, 0) / g.length, sd = Math.sqrt(g.reduce((v, x) => v + (x.v - m) ** 2, 0) / g.length) || 1;
        for (const x of g) { const k = orden.indexOf(x.q.team); x.nota = (x.v - m) / sd + (k < 0 ? 0 : TABLA * (1 - k / Math.max(1, orden.length - 1))) + (ovr(x.p) - media) / VALOR; }
    }
    l.sort((a, b) => b.nota - a.nota || `${a.q.team}${a.q.id}`.localeCompare(`${b.q.team}${b.q.id}`));
    return l;
}
/** Cómo se llama cada premio. */
export const NOMBRE: Record<Sport, Record<'mvp' | 'gol' | 'tac' | 'rev', string>> = {
    rugby: { mvp: 'La figura de la liga', gol: 'Más tries', tac: 'Más tackles', rev: 'La revelación' },
    hockey: { mvp: 'La figura de la liga', gol: 'Más goles', tac: 'Más recuperaciones', rev: 'La revelación' },
};
/** Cómo se llama el equipo ideal. */
export const IDEAL: Record<Sport, string> = { rugby: 'XV ideal', hockey: 'Equipo ideal' };
/** Los premios que ganó un club: los que tienen nombre y cuántos puso en el equipo ideal. */
export const propios = (p: Premios, team: string) => ({ ganados: (['mvp', 'gol', 'tac', 'rev'] as const).filter((k) => p[k]?.[2] === team), xv: p.xv?.filter((q) => q[2] === team).length ?? 0 });
