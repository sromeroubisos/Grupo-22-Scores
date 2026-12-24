/*
 * Las ligas reales: qué clubes juegan en cada una y a cuál se asciende. Los renglones los genera
 * scripts/gen-primera-clubs.ts; acá se leen y se arman las pirámides. Puro.
 */
import { HOCKEY_LEAGUES, RUGBY_LEAGUES } from './leagues.generated.ts';
import type { Gender, Sport } from './model.ts';
import type { Region } from './regions.ts';

export interface RealLeague {
    id: string; name: string; zone: string; gender: Gender;
    /** A cuál asciende, o null si es la más alta. */ up: string | null; /** Cuántos suben. */ swap: number;
    /** El orden de fuerza de los clubes es aproximado: esa liga no publica tablas completas. */ est: boolean;
    /** Lugares en el Torneo del Interior A y B. */ a: number; b: number;
    /** Del más fuerte al más flojo. */ clubs: string[];
}
const parse = (rows: string[]): RealLeague[] => rows.map((r) => {
    const [id, name, zone, gender, up, swap, est, a, b, clubs] = r.split('|');
    return { id, name: name.replace('Rugby Americas', 'Rugby Américas'), zone, gender: gender as Gender, up: up || null, swap: Number(swap), est: est === '1', a: Number(a), b: Number(b), clubs: clubs.split(',') };
});
export const LEAGUES: Record<Sport, RealLeague[]> = { rugby: parse(RUGBY_LEAGUES), hockey: parse(HOCKEY_LEAGUES) };
export const leagueById = (sport: Sport, id: string) => LEAGUES[sport].find((l) => l.id === id);
const ZONE: Record<string, string> = Object.fromEntries(Object.values(LEAGUES).flat().flatMap((l) => l.clubs.map((c) => [c, l.zone])));
/** De qué zona es un club, o vacío si no juega ninguna liga del catálogo. */
export const zoneOf = (id: string) => ZONE[id] ?? '';
/** Las más altas de cada zona, en el orden del catálogo. */
export const tops = (sport: Sport, gender: Gender) => LEAGUES[sport].filter((l) => !l.up && l.gender === gender);
/** En qué parte del mundo se juega, para no buscar entre cuarenta ligas juntas. */
export const PARTS = ['Argentina', 'América', 'Europa', 'Resto del mundo'] as const;
export type Part = (typeof PARTS)[number];
const AMERICA = ['Uruguay', 'Chile', 'Brasil', 'Paraguay', 'Colombia', 'Bogotá', 'Perú', 'Bolivia', 'Ecuador', 'Venezuela', 'Costa Rica', 'México', 'Estados Unidos', 'Sudamérica'], EUROPE = ['Francia', 'Inglaterra', 'España', 'Portugal', 'Italia', 'Irlanda', 'Gales', 'Escocia', 'Alemania', 'Polonia', 'Georgia', 'Rusia', 'Rumania', 'Bélgica', 'Países Bajos', 'Chequia', 'Europa', 'Europa y Sudáfrica'], REST = ['Sudáfrica', 'Oceanía', 'Japón', 'Sídney', 'Queensland'];
export const partOf = (zone: string): Part => (AMERICA.includes(zone) ? 'América' : EUROPE.includes(zone) ? 'Europa' : REST.includes(zone) ? 'Resto del mundo' : 'Argentina');
/** La región de una liga, con las mismas que Mi Club. */
const AREAS: [Region, string[]][] = [
    ['na', ['Norteamérica', 'Costa Rica', 'México', 'Estados Unidos']], ['sa', AMERICA], ['eu', EUROPE], ['as', ['Asia', 'Japón']], ['af', ['África', 'Sudáfrica']], ['oc', ['Oceanía', 'Sídney', 'Queensland']],
];
export const areaOf = (zone: string): Region => AREAS.find(([, l]) => l.includes(zone))?.[0] ?? 'ar';
/** La pirámide entera de una liga: primero la más alta y después las que cuelgan de ella, por escalón. */
export function systemOf(sport: Sport, id: string): RealLeague[] {
    let top = leagueById(sport, id);
    while (top?.up) top = leagueById(sport, top.up);
    if (!top) return [];
    const out = [top];
    for (let i = 0; i < out.length; i++) out.push(...LEAGUES[sport].filter((l) => l.up === out[i].id));
    return out;
}
/** A qué liga vuelve cada club si desciende, donde de una misma cuelgan varias. */
export const HOME_LEAGUE: Record<string, string> = Object.fromEntries(([
    ['ar-patagonia-austral', 'ar-trelew-r-c ar-bigornia-r-c ar-chenque-r-c ar-deportivo-portugues'],
    ['ar-patagonia-alto-valle', 'ar-neuquen-r-c ar-roca-r-c ar-marabunta-r-c'],
    ['ar-patagonia-tdf', 'ar-club-las-aguilas'],
    ['ar-centro-desarrollo-1', 'ar-baguales-r-c ar-cordoba-rugby-club ar-alta-gracia-r-c ar-san-francisco-r-c ar-santa-rosa-de-cordoba'],
    ['ar-centro-desarrollo-2', 'ar-los-cuervos-r-c ar-aero-club-rio-iv ar-rio-tercero-r-c ar-c-s-la-carlota'],
] as const).flatMap(([l, ids]) => ids.split(' ').map((q) => [q, l])));
