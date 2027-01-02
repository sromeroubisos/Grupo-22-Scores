/*
 * Las divisiones de abajo de los otros países, en el Modo carrera. La carrera juega las más altas (`others`, en club.ts),
 * que son las que le importan; estas se juegan solo para mirarlas, a la misma altura del año. No se guarda nada: con la
 * misma semilla salen siempre igual, también los campeones de los años de antes. Puro.
 */
import { hashSeed } from '../../career/engine/random.ts';
import { leagueById, type RealLeague } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { debajo, elsewhere, playTour, relegated, type Around } from './around.ts';
import { cuna, yearOf, type Career } from './club.ts';
import { torneo } from './yo-mundo.ts';

/** Los clubes de esa liga en esta carrera: con los cambios hechos desde «Cambiar equipos». */
function clubesDe(c: Career, l: RealLeague): string[] {
    const aj = c.real?.ajenos; if (!aj) return l.clubs; const mio = aj[l.id], fuera = new Set(Object.keys(aj).filter((k) => k !== l.id).flatMap((k) => aj[k].add));
    return [...l.clubs.filter((id) => !mio?.out.includes(id) && !fuera.has(id)), ...(mio?.add ?? [])];
}
function jugar(c: Career, l: RealLeague, season: number, done: number): Around {
    let n = 0; for (let q: RealLeague | null | undefined = l; q?.up && n < 12; n++) q = leagueById(c.sport, q.up);
    const t = torneo({ ...l, clubs: clubesDe(c, l) }, false, c.sport), arriba = l.up ? leagueById(c.sport, l.up) : null;
    return { ...playTour(c.sport, { ...t, up: arriba ? Math.min(l.swap, t.ids.length - 1) : 0, ...(arriba ? { to: arriba.name } : {}), down: relegated(c.sport, l.id, t.ids.length) }, hashSeed(`abajo:${cuna(c)}:${season}`), (id) => findClub(c.sport, id)?.level ?? 50, done), tier: n };
}
/** Las que no están en la pirámide del club, de las más altas a las más bajas. También las que cuelgan de la propia y se sumaron al juego con la carrera ya empezada. En Mi Club el mundo son las regiones: no hay. */
export function inferioresDelMundo(c: Career): RealLeague[] {
    if (!c.real) return []; const mias = new Set(c.real.tiers.map((t) => t.id)), clubes = new Set(c.divs.flat());
    return debajo(c.sport, [...elsewhere(c.sport, c.gender, [...mias]), ...c.real.tiers]).filter((l) => l.gender === c.gender && !mias.has(l.id) && l.clubs.length > 2 && !l.clubs.some((id) => clubes.has(id) || id === c.from));
}
export const abajo = (c: Career): Around[] => { const done = yearOf(c).done; return inferioresDelMundo(c).map((l) => jugar(c, l, c.season, done)).filter((t) => t.ids.length > 2); };
/** Si es una de esas, quién la ganó cada año, del último al primero. Si no, null. */
export function campeonesAbajo(c: Career, t: Around): { year: number; id: string }[] | null {
    const l = inferioresDelMundo(c).find((q) => q.id === t.id); if (!l) return null;
    const out = t.champion ? [{ year: c.season - 1, id: t.champion }] : []; for (let s = c.season - 1; s > 0; s--) { const id = jugar(c, l, s, 1).champion; if (id) out.push({ year: s - 1, id }); } return out;
}
