/*
 * La otra rama: las ligas, las copas y las selecciones femeninas mientras se dirige un club masculino, y al revés. Va a la
 * altura del año en la que está la carrera. No se guarda nada: todo sale de la semilla, también los campeones de antes. Puro.
 */
import { enModalidad, modalidadDe } from '../data/modalidad.ts';
import { hashSeed } from '../../career/engine/random.ts';
import { LEAGUES, leagueById, type RealLeague } from '../data/leagues.ts';
import { findClub, toMatchTeam, type Gender, type MatchTeam, type Sport } from '../data/model.ts';
import { elsewhere, playTour } from './around.ts';
import { copasDe, seleccionesDe, type Copa } from './copas.ts';
import { M20, youthLevel, youthSquad } from './m20.ts';
import { torneo } from './yo-mundo.ts';

export interface Rama { sport: Sport; gender: Gender; /** La temporada en curso, desde 1. */ season: number; /** Cuánto pasó del año, de 0 a 1. */ done: number; /** De qué carrera es: con la misma, sale siempre lo mismo. */ key: string; /** Las ligas de la pirámide propia: de su país se siguen también los circuitos de adentro. */ casa: string[] }

export const otroGenero = (g: Gender): Gender => (g === 'm' ? 'f' : 'm');
const semilla = (r: Rama, season: number) => hashSeed(`rama:${r.key}:${r.gender}:${season}`), nivel = (sport: Sport) => (id: string) => findClub(sport, id)?.level ?? 50;
/** Qué ligas se siguen. Las femeninas de rugby van todas, también los circuitos de una sola ciudad: no hay tantas como para dejar alguna afuera. */
function ligas(r: Rama): RealLeague[] {
    const arriba = elsewhere(r.sport, r.gender, r.casa); if (r.gender === 'm') return arriba;
    const van = new Set(arriba.map((l) => l.id)); for (let n = 0; n < 6; n++) for (const l of LEAGUES[r.sport]) if (l.up && !l.own && van.has(l.up)) van.add(l.id);
    if (r.sport === 'rugby') for (const l of LEAGUES.rugby) if (l.gender === 'f' && !l.own && !l.id.startsWith('af-')) van.add(l.id);
    return LEAGUES[r.sport].filter((l) => van.has(l.id));
}
/** Dos ligas de seven tienen planteles de un solo género: se ven nada más que en su rama. */
const copas = (r: Rama, season: number, done: number) => copasDe({ sport: r.sport, gender: r.gender, season, seed: semilla(r, season), done, level: nivel(r.sport) }).filter((t) => t.ids.every((id) => findClub(r.sport, id)?.gender === r.gender));
const hondo = (sport: Sport, l: RealLeague) => { let n = 0; for (let q: RealLeague | null | undefined = l; q?.up && n < 8; n++) q = leagueById(sport, q.up); return n; };
const juega = (r: Rama, l: RealLeague, season: number, done: number): Copa => ({ ...playTour(r.sport, torneo(l, false, r.sport), semilla(r, season), nivel(r.sport), done), tier: hondo(r.sport, l) });
/** Todo lo que se juega este año en la otra rama. */
export const deLaRama = (r: Rama): Copa[] => [...ligas(r).map((l) => juega(r, l, r.season, r.done)).filter((t) => t.ids.length > 2), ...copas(r, r.season, r.done)];
/** Solo los de selecciones, de cualquier año. */
export const seleccionesRama = (r: Rama, season: number, done: number): Copa[] => seleccionesDe({ sport: r.sport, gender: r.gender, season, seed: semilla(r, season), done, level: nivel(r.sport) });
/** Quién ganó ese torneo cada año, del último al primero. `year`, desde cero. */
export function campeonesRama(r: Rama, t: Copa): { year: number; id: string }[] {
    const l = leagueById(r.sport, t.id), out = t.champion ? [{ year: r.season - 1, id: t.champion }] : [];
    for (let s = r.season - 1; s > 0; s--) { const id = l ? juega(r, l, s, 1).champion : copas(r, s, 1).find((q) => q.id === t.id)?.champion; if (id) out.push({ year: s - 1, id }); }
    return out;
}
/** El plantel de cualquiera en ese torneo. */
export function plantelRama(r: Rama, t: Copa, id: string): MatchTeam {
    const c = findClub(r.sport, id)!, base = enModalidad(toMatchTeam(r.sport, c), modalidadDe(t.id)); return t.juv && c.group === 'sel' ? { ...base, players: youthSquad(M20, r.sport, c.gender, id, 2025 + r.season, youthLevel(id), base.tactics.formation) } : base;
}
