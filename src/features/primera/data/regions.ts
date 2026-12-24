/*
 * Las regiones de Mi Club: cada una tiene su pirámide, su copa y su gente, y no comparte clubes con las demás.
 * Solo están las que tienen clubes para armar al menos dos divisiones y dejar cuatro para la liga internacional.
 */
import { CLUBS, realLevel, type Club, type Gender, type Sport } from './model.ts';
import { countryOf } from './names.ts';

export type Region = 'ar' | 'sa' | 'eu' | 'na' | 'as' | 'oc' | 'af';
interface Info { id: Region; label: string; /** Los países de los que son sus clubes. */ lands: string[]; /** De dónde es la gente de un club nuevo. */ folk: string[]; /** La copa de todas las divisiones. */ cup: string }
const info = (id: Region, label: string, lands: string, folk: string, cup = `Copa de ${label}`): Info => ({ id, label, lands: lands.split(' '), folk: folk.split(' '), cup });
export const REGIONS: Info[] = [
    info('ar', 'Argentina', 'ARG', 'ARG', 'Copa Nacional'),
    info('sa', 'Sudamérica', 'URU CHI BRA PAR COL PER BOL ECU VEN', 'URU CHI BRA PAR COL PER'),
    info('eu', 'Europa', 'ENG FRA IRL SCO WAL ITA ESP POR GEO ROU GER NED BEL CZE POL RUS', 'FRA ENG ESP IRL ITA SCO WAL'),
    info('na', 'Norteamérica', 'USA CAN MEX CRC', 'USA MEX CAN'),
    info('as', 'Asia', 'JPN', 'JPN'),
    info('oc', 'Oceanía', 'NZL AUS FIJ TGA SAM', 'AUS NZL AUS NZL FIJ SAM'),
    info('af', 'África', 'RSA', 'RSA'),
];
export const regionInfo = (id: Region) => REGIONS.find((r) => r.id === id)!;
const BY_LAND = new Map(REGIONS.flatMap((r) => r.lands.map((q): [string, Region] => [q, r.id])));
/** San José es de Asunción, aunque juegue el torneo del Nordeste argentino. */
const MOVED: Record<string, string> = { 'ar-san-jose-de-paraguay': 'PAR' };
export const landOf = (id: string) => MOVED[id] ?? countryOf(id, 'club');
export const regionOf = (id: string): Region => BY_LAND.get(landOf(id)) ?? 'ar';

/** Los clubes de una región, del más fuerte al más flojo. En la Argentina no entran las franquicias: juegan su propio torneo. */
export function clubsOf(sport: Sport, gender: Gender, region: Region): Club[] {
    const at = (c: Club) => realLevel(sport, c.id) ?? c.level;
    return CLUBS[sport].filter((c) => (c.group === 'club' || (c.group === 'pro' && region !== 'ar')) && c.gender === gender && regionOf(c.id) === region && !/ "?[B-D]"?$/.test(c.name)).sort((a, b) => at(b) - at(a) || a.id.localeCompare(b.id));
}

/** Cuántos clubes por división y desde qué puesto del orden de la región arranca cada una. Donde el orden empieza en 2
    o en 4, los mejores arrancan en la liga internacional. Los saltos están medidos: ninguno pasa los trece puntos de nivel. */
interface Shape { size: number; at: number[] }
const WIDE: Shape = { size: 10, at: [0, 40, 80, 120, 160] };
const SHAPES: Record<Sport, Record<Gender, Partial<Record<Region, Shape>>>> = {
    rugby: {
        m: {
            ar: WIDE, sa: { size: 10, at: [4, 20, 36, 56, 90] }, eu: { size: 10, at: [4, 34, 80, 130, 190] }, na: { size: 10, at: [2, 14] },
            as: { size: 8, at: [4, 12] }, oc: { size: 8, at: [4, 12, 20] }, af: { size: 8, at: [4, 12] },
        },
        f: { ar: { size: 10, at: [4, 14, 24] }, eu: { size: 10, at: [4, 14, 24, 34] } },
    },
    hockey: { m: { ar: WIDE }, f: { ar: WIDE } },
};
export const shapeOf = (sport: Sport, gender: Gender, region: Region) => SHAPES[sport][gender][region];
/** Las que se pueden elegir al fundar un club. */
export const regionsFor = (sport: Sport, gender: Gender) => REGIONS.filter((r) => shapeOf(sport, gender, r.id));
