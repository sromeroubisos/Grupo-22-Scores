/*
 * Los equipos como se buscan: primero el país y adentro sus ligas. Una liga de varios países (el Super Rugby
 * Américas, el URC) figura en cada uno de ellos, con todos sus equipos. Puro.
 */
import { LEAGUES, partOf, systemOf, type RealLeague } from './leagues.ts';
import { CLUBS, type Club, type Gender, type Sport } from './model.ts';
import { countryOf } from './names.ts';
import { landOf } from './regions.ts';

/** Una carta de adentro de un país. Las argentinas van por zona, con sus divisiones juntas; las demás, una por liga. */
export interface Carta { id: string; porZona: boolean; ligas: RealLeague[] }
export interface Pais { code: string; name: string; cartas: Carta[]; /** Los que no juegan ninguna liga del catálogo. */ sueltos: Club[] }

/** Un nombre para buscar: sin tildes y en minúscula. */
export const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const HOME = 'ARG';
const propio = (id: string) => id.startsWith('propio-');
/** De qué países es una liga: los de sus clubes. Una armada solo con equipos propios es del país de su zona. */
function landsIn(sport: Sport, l: RealLeague): string[] {
    const of = (q: RealLeague) => [...new Set(q.clubs.filter((id) => !propio(id)).map(landOf))];
    const own = of(l); if (own.length) return own;
    const near = LEAGUES[sport].find((q) => q !== l && q.zone === l.zone && of(q).length); return near ? of(near) : [HOME];
}

/** Los países con clubes: la Argentina primero y después en el orden de sus selecciones, el mismo de la carta Internacional. */
export function paisesDe(sport: Sport, gender: Gender, all: readonly Club[]): Pais[] {
    const clubs = all.filter((c) => c.gender === gender && (c.group === 'club' || c.group === 'pro')), level = new Map(all.map((c) => [c.id, c.level]));
    const leagues = LEAGUES[sport].filter((l) => l.gender === gender && l.clubs.some((id) => level.has(id))), busy = new Set(leagues.flatMap((l) => l.clubs)), lands = new Map(leagues.map((l) => [l.id, landsIn(sport, l)]));
    const force = (l: RealLeague) => { const v = l.clubs.flatMap((id) => level.get(id) ?? []); return v.reduce((a, b) => a + b, 0) / v.length; };
    const sels = CLUBS[sport].filter((c) => c.group === 'sel'), names = new Map(sels.map((c) => [countryOf(c.id, 'sel'), c.name])), rank = new Map(sels.filter((c) => c.gender === gender).map((c) => [countryOf(c.id, 'sel'), c.level]));
    return [...new Set([...clubs.map((c) => landOf(c.id)), ...[...lands.values()].flat()])]
        .map((code) => ({ code, at: code === HOME ? Infinity : rank.get(code) ?? 0 })).sort((a, b) => b.at - a.at || a.code.localeCompare(b.code))
        .map(({ code }) => {
            const l = leagues.filter((q) => lands.get(q.id)!.includes(code)), here = (q: RealLeague) => partOf(q.zone) === 'Argentina', zonas = new Map<string, RealLeague[]>();
            for (const q of l.filter(here)) { const top = systemOf(sport, q.id)[0]?.id ?? q.id; zonas.set(top, [...(zonas.get(top) ?? []), q]); }
            const juntas = [...zonas].map(([top, ligas]): Carta => { const order = systemOf(sport, top).map((q) => q.id); return { id: top, porZona: true, ligas: ligas.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) }; });
            const solas = l.filter((q) => !here(q)).sort((a, b) => force(b) - force(a) || a.name.localeCompare(b.name)).map((q): Carta => ({ id: q.id, porZona: false, ligas: [q] }));
            return { code, name: names.get(code) ?? code, cartas: [...solas, ...juntas], sueltos: clubs.filter((c) => landOf(c.id) === code && !busy.has(c.id)) };
        });
}
