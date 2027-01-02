/*
 * Las regiones de Mi Club: cada una tiene su pirámide, su copa y su gente, y no comparte clubes con las demás.
 * Solo están las que tienen clubes para armar al menos dos divisiones y dejar cuatro para la liga internacional.
 */
import { CLUBS, rawFor, levelCargado, type Club, type Gender, type Sport } from './model.ts';
import { countryOf } from './names.ts';

export type Region = 'ar' | 'sa' | 'eu' | 'na' | 'as' | 'oc' | 'af';
interface Info { id: Region; label: string; /** Los países de los que son sus clubes. */ lands: string[]; /** De dónde es la gente de un club nuevo. */ folk: string[]; /** La copa de todas las divisiones. */ cup: string }
const info = (id: Region, label: string, lands: string, folk: string, cup = `Copa de ${label}`): Info => ({ id, label, lands: lands.split(' '), folk: folk.split(' '), cup });
export const REGIONS: Info[] = [
    info('ar', 'Argentina', 'ARG', 'ARG', 'Copa Nacional'),
    info('sa', 'Sudamérica', 'URU CHI BRA PAR COL PER BOL ECU VEN', 'URU CHI BRA PAR COL PER'),
    info('eu', 'Europa', 'ENG FRA IRL SCO WAL ITA ESP POR GEO ROU GER NED BEL CZE POL RUS SUI SWE DEN NOR AUT HUN UKR CRO SLO SRB LTU ISR FIN BUL', 'FRA ENG ESP IRL ITA SCO WAL'),
    info('na', 'Norteamérica', 'USA CAN MEX CRC GUA TTO CAY', 'USA MEX CAN'),
    info('as', 'Asia', 'JPN KOR HKG SRI UAE BRN QAT MGL', 'JPN JPN KOR HKG SRI'),
    info('oc', 'Oceanía', 'NZL AUS FIJ TGA SAM PNG', 'AUS NZL AUS NZL FIJ SAM'),
    info('af', 'África', 'RSA KEN UGA NAM ZAM MAD BOT NGR', 'RSA RSA KEN NAM UGA'),
];
export const regionInfo = (id: Region) => REGIONS.find((r) => r.id === id)!;
const BY_LAND = new Map(REGIONS.flatMap((r) => r.lands.map((q): [string, Region] => [q, r.id])));
/** San José es de Asunción, aunque juegue el torneo del Nordeste argentino, y Mulitas, de Paysandú, aunque juegue el del Litoral. */
const MOVED: Record<string, string> = { 'ar-san-jose-de-paraguay': 'PAR', 'af-mulitas-de-paysandu': 'URU' };
export const landOf = (id: string) => MOVED[id] ?? countryOf(id, 'club');
export const regionOf = (id: string): Region => BY_LAND.get(landOf(id)) ?? 'ar';

/** Donde los clubes son amateurs, las franquicias no entran en la pirámide: juegan su propio torneo. */
const APART: Region[] = ['ar', 'sa'];
export const isApart = (c: Club, region: Region) => c.group === 'pro' && APART.includes(region);
/** Los equipos de las universidades tienen su propio circuito. */
const COLLEGE = /^[a-z]{2}f?-u-/;
/** Los clubes de una región, del más fuerte al más flojo. */
export function clubsOf(sport: Sport, gender: Gender, region: Region): Club[] {
    const at = (c: Club) => levelCargado(sport, c.id) ?? c.level;
    return CLUBS[sport].filter((c) => (c.group === 'club' || (c.group === 'pro' && !isApart(c, region))) && c.gender === gender && !COLLEGE.test(c.id) && regionOf(c.id) === region && !/ "?[B-D]"?$/.test(c.name)).sort((a, b) => at(b) - at(a) || a.id.localeCompare(b.id));
}

/** Cuántos clubes por división y desde qué puesto del orden de la región arranca cada una. Donde el orden no
    empieza en 0, los que quedan afuera son mucho mejores que el resto. Los saltos están medidos: ninguno pasa los catorce puntos de nivel. */
interface Shape { size: number; at: number[]; /** Debajo de esas sigue por grupos regionales (`season/grupos.ts`). */ grupos?: true }
const WIDE: Shape = { size: 10, at: [0, 40, 80, 120, 160] };
const SHAPES: Record<Sport, Record<Gender, Partial<Record<Region, Shape>>>> = {
    rugby: {
        m: {
            ar: { size: 10, at: [0, 10, 20, 30, 40], grupos: true }, sa: { size: 10, at: [0, 12, 30, 60, 110] }, eu: { size: 10, at: [0, 30, 80, 150, 240] }, na: { size: 10, at: [0, 15, 35, 58, 80] },
            as: { size: 8, at: [0, 8, 18, 30, 46] }, oc: { size: 8, at: [2, 14, 36, 90, 190] }, af: { size: 8, at: [3, 12, 34, 72, 130] },
        },
        f: { ar: { size: 10, at: [0, 10, 20] }, eu: { size: 10, at: [0, 30, 80, 160, 250] }, na: { size: 8, at: [0, 25, 60, 95] }, as: { size: 8, at: [0, 12, 26] }, oc: { size: 8, at: [0, 10, 24] }, af: { size: 8, at: [0, 12, 26] } },
    },
    hockey: { m: { ar: WIDE }, f: { ar: WIDE } },
};
export const shapeOf = (sport: Sport, gender: Gender, region: Region) => SHAPES[sport][gender][region];
/** Las que se pueden elegir al fundar un club. */
export const regionsFor = (sport: Sport, gender: Gender) => REGIONS.filter((r) => shapeOf(sport, gender, r.id));
/** El orden de las listas de equipos: del más fuerte al más flojo. En rugby los argentinos van primero: en la escala mundial quedarían atrás de cientos de clubes de afuera. */
export const listed = (sport: Sport) => { const far = (c: Club) => Number(sport === 'rugby' && c.group === 'club' && regionOf(c.id) !== 'ar'); return (a: Club, b: Club) => far(a) - far(b) || b.level - a.level || rawFor(sport, b) - rawFor(sport, a) || a.name.localeCompare(b.name); };
/** El rival más parejo: para un club, de su misma región. */
export const evenRival = (sport: Sport, c: Club): Club => { const far = (q: Club) => Number(c.group === 'club' && regionOf(q.id) !== regionOf(c.id)), gap = (q: Club) => Math.abs(rawFor(sport, q) - rawFor(sport, c)); return CLUBS[sport].filter((q) => q.gender === c.gender && q.group === c.group && q.id !== c.id).sort((a, b) => far(a) - far(b) || gap(a) - gap(b) || a.name.localeCompare(b.name))[0]; };
