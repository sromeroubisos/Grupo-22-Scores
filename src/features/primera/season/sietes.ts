/*
 * El seven de selecciones: cuánto rinde cada una de a siete, que no es lo mismo que de a quince, los tres niveles del
 * circuito mundial con sus etapas, los torneos de cada zona con sus divisiones y los sueltos. Solo datos y cuentas: los
 * partidos se juegan en cups.ts. Puro.
 */
import { clamp, type Gender } from '../data/model.ts';
import { continentOf } from '../data/names.ts';

type Lv = Record<string, number>;
const table = (s: string): Lv => Object.fromEntries(s.split(' ').map((q) => [q.slice(0, 3), Number(q.slice(3))]));
/** Por lo que hicieron en el circuito y en sus continentes entre 2025 y 2026. */
const LEVELS: Record<Gender, Lv> = {
    m: table('RSA91 FIJ90 NZL90 ARG90 AUS89 FRA88 ESP85 USA81 ENG79 GER79 KEN78 URU77 SAM76 HKG74 CAN73 BEL73 CHI73 POR72 JPN72 IRL75 UGA69 ZIM69 ITA70 MAD69 TGA68 BRA69 COL66 DOM66 VEN64 PER62 MEX67 JAM65 GUY62 TTO59 BAR56 BER54 PAR60 ECU56 GUA50 HON46 KOR65 CHN65 SRI62 PNG64 TUN63 NGR61'),
    f: table('NZL94 AUS92 USA85 FRA86 CAN86 FIJ81 JPN80 ESP78 ARG79 BRA79 RSA76 CHN77 ENG75 POL73 IRL74 KEN71 UGA68 COL68 SAM64 MEX60 CZE62 THA62 HKG62 PAR61 PER58 CHI60 URU58 DOM50 GUA46 ECU44 JAM56 TTO54 GUY50 MAD66 TUN60 KAZ62 PNG60 GER62 GEO50'),
};
/** Cuánto vale una selección de a siete. La que no está en la lista sale de su nivel de a quince, sin tanta distancia. */
export const sevenLevel = (gender: Gender, code: string, xv: number): number => LEVELS[gender][code] ?? Math.round(clamp(28 + xv * 0.5, 34, 70));

/* ---------- el circuito ---------- */
/** Los tres niveles de la temporada 2026-27. El tercero es uno por zona, después del ascenso de Samoa y Hong Kong, y de China y Polonia. Donde juega Gran Bretaña va Inglaterra: el juego no tiene un equipo de las tres uniones. */
export const LEVEL_TEAMS: Record<Gender, string[][]> = {
    m: ['ARG AUS FIJ FRA NZL RSA ESP USA', 'GER ENG HKG KEN SAM URU', 'CAN CHI ITA ZIM JPN TGA'].map((q) => q.split(' ')),
    f: ['AUS CAN FIJ FRA JPN NZL ESP USA', 'ARG BRA CHN ENG POL RSA', 'COL MEX SAM UGA IRL THA'].map((q) => q.split(' ')),
};
export const LEVEL_NAME = ['Circuito mundial', 'Circuito mundial 2', 'Circuito mundial 3'];
export const WORLD_SEVEN = 'Mundial de seven';
/** Dónde se juega cada nivel, en orden, y las tres etapas del Mundial, que cierra el año. */
export const STAGES = [['Dubái', 'Ciudad del Cabo', 'Singapur', 'Perth', 'Vancouver', 'Nueva York'], ['Nairobi', 'Montevideo', 'San Pablo'], ['Dubái']];
export const FINALS = ['Hong Kong', 'Valladolid', 'Burdeos'];
/** El calendario de antes, para los circuitos que ya estaban empezados. */
export const OLD_STAGES = ['Dubái', 'Ciudad del Cabo', 'Mar del Plata', 'Vancouver', 'Hong Kong', 'Singapur'];
/** Cuántos del segundo nivel van al Mundial, cuántos de ahí juegan el primero el año que viene y cuántos suben del tercero. Los demás del tercero se ganan el lugar de nuevo en su zona. */
export const TO_WORLD = 4, STAY = 8, RISE = 2;
/** Lo que suma cada puesto de una etapa. */
export const TOUR_POINTS = [20, 18, 16, 14, 12, 10, 8, 6, 4, 3, 2, 1];

/** Cómo se juega una etapa según cuántos son. */
export function shapeFor(n: number): { groups: number; advance: number; thirds?: number } {
    return n >= 12 ? { groups: 3, advance: 2, thirds: 2 } : n >= 7 ? { groups: 2, advance: 2 } : { groups: 1, advance: 0 };
}

/* ---------- las zonas ---------- */
export interface SevenTier { id: string; name: string; teams: string[]; /** Dónde se juega, etapa por etapa. */ stages: string[] }
/** Una zona: de ahí sale una selección por año para el tercer nivel del circuito. `swap`: cuántas suben y bajan entre sus divisiones. */
export interface SevenZone { id: string; name: string; swap: number; tiers: SevenTier[] }
const zone = (id: string, name: string, swap: number, ...tiers: [string, string, string][]): SevenZone => ({ id, name, swap, tiers: tiers.map(([title, teams, stages], i) => ({ id: `s-${id}${i ? i + 1 : ''}`, name: title, teams: teams.split(' '), stages: stages.split('|') })) });
/** Como quedaron después de los torneos de 2026, con los ascensos y descensos hechos donde se publicaron. */
export const SEVEN_ZONES: Record<Gender, SevenZone[]> = {
    m: [
        zone('sudamerica', 'Sudamérica', 0, ['Seven Sudamericano', 'ARG CHI URU COL BRA VEN PAR PER DOM ECU GUA HON', 'Villa Carlos Paz']),
        zone('norte', 'Norteamérica', 1, ['Seven de Norteamérica', 'USA CAN MEX TTO BAR JAM GUY BER', 'Puerto España'], ['Seven del Caribe', 'CUW BAH LCA SVG', 'Puerto España']),
        zone('europa', 'Europa', 2, ['Seven de Europa', 'FRA ITA BEL GER POR ESP ENG GEO CZE UKR SUI ROU', 'Hamburgo|Split'], ['Seven de Europa Trophy', 'TUR MON SWE CRO HUN DEN MDA LAT LTU POL ISR AUT', 'Makarska|Chisináu'], ['Seven de Europa Conference', 'CYP LUX AND BUL SRB SLO NOR MLT SVK FIN EST MNE', 'Andorra']),
        zone('africa', 'África', 0, ['Seven de África', 'RSA KEN ZIM UGA MAD ZAM GHA TUN NGR BFA MAR SEN', 'Kampala|Mauricio']),
        zone('asia', 'Asia', 2, ['Seven de Asia', 'HKG JPN CHN KOR THA UAE SRI MAS KAZ SGP IND UZB', 'Suzhou|Colombo'], ['Seven de Asia Trophy', 'BRN PHI JOR TPE PAK AFG LBN BAN', 'Taipéi']),
        zone('oceania', 'Oceanía', 0, ['Seven de Oceanía', 'FIJ SAM TGA AUS NZL COK TUV NIU SOL VAN NCL TAH', 'Honiara']),
    ],
    f: [
        zone('sudamerica', 'Sudamérica', 0, ['Seven Sudamericano', 'ARG BRA COL PAR PER URU CHI DOM GUA ECU', 'Villa Carlos Paz']),
        zone('norte', 'Norteamérica', 0, ['Seven de Norteamérica', 'USA CAN MEX JAM TTO GUY BAR BER', 'Puerto España']),
        zone('europa', 'Europa', 2, ['Seven de Europa', 'POL FRA IRL ESP BEL GER POR CZE ENG DEN UKR ITA', 'Hamburgo|Split'], ['Seven de Europa Trophy', 'SWE TUR GEO HUN NOR AUT ROU SUI FIN LAT', 'Makarska|Chisináu'], ['Seven de Europa Conference', 'CRO ISR BUL LUX LTU BIH', 'Andorra']),
        zone('africa', 'África', 0, ['Seven de África', 'RSA KEN UGA ZIM MAD TUN NGR ZAM GHA CIV BFA EGY', 'Nairobi']),
        zone('asia', 'Asia', 2, ['Seven de Asia', 'JPN CHN THA HKG KAZ IND SGP UAE MAS SRI UZB IRN', 'Suzhou|Colombo'], ['Seven de Asia Trophy', 'PHI KOR GUM TPE JOR IDN', 'Taipéi']),
        zone('oceania', 'Oceanía', 0, ['Seven de Oceanía', 'FIJ SAM NZL AUS PNG SOL COK NIU', 'Honiara']),
    ],
};
/** Las de América que juegan con Sudamérica. */
const SOUTH = new Set('ARG BOL BRA CHI COL CRC DOM ECU ESA GUA HON NCA PAN PAR PER URU VEN'.split(' '));
/** La zona de una selección, esté o no en la lista de sus torneos. */
export function zoneOf(gender: Gender, code: string): SevenZone {
    const l = SEVEN_ZONES[gender], in_ = l.find((z) => z.tiers.some((t) => t.teams.includes(code))); if (in_) return in_;
    const land = continentOf(code), id = land === 'América' ? (SOUTH.has(code) ? 'sudamerica' : 'norte') : ({ Europa: 'europa', África: 'africa', Asia: 'asia', Oceanía: 'oceania' } as Record<string, string>)[land];
    return l.find((z) => z.id === id)!;
}
/** Las divisiones de su zona, con ella adentro. La que no está en ninguna entra a la primera en la que da el nivel, en lugar de la más floja. */
export function zoneTiers(gender: Gender, code: string, level: (code: string) => number): string[][] {
    const l = zoneOf(gender, code).tiers.map((t) => t.teams.slice()); if (l.some((t) => t.includes(code))) return l;
    const weak = (t: string[]) => t.slice().sort((a, b) => level(a) - level(b) || a.localeCompare(b))[0], i = l.findIndex((t) => level(code) >= level(weak(t))), t = l[i < 0 ? l.length - 1 : i];
    t[t.indexOf(weak(t))] = code; return l;
}
/** Las divisiones del año que viene, según cómo terminó cada una. */
export function swapTiers(end: string[][], swap: number): string[][] {
    return end.map((t, i) => [...(i ? end[i - 1].slice(-swap) : []), ...t.slice(i ? swap : 0, i < end.length - 1 ? -swap : undefined), ...(end[i + 1]?.slice(0, swap) ?? [])]);
}
/**
 * Los niveles del año que viene. `end`: cómo terminó el Mundial, con sus doce; `third`: la tabla del tercer nivel; `zones`:
 * las de cada zona, de mejor a peor. La mejor de cada zona que no está más arriba juega el tercero.
 */
export function turnLevels(end: string[], third: string[], zones: string[][]): string[][] {
    const first = end.slice(0, STAY), second = [...end.slice(STAY), ...third.slice(0, RISE)], up = new Set([...first, ...second]);
    return [first, second, zones.flatMap((l) => l.filter((id) => !up.has(id)).slice(0, 1))];
}

/* ---------- los sueltos ---------- */
export interface SevenCup { id: string; /** De qué zona es; vacía si es del mundo. */ zone: string; name: string; hint: string; gender: Gender; teams: string[]; /** Solo entran las de la lista. */ closed: boolean; /** Cada cuántos años, y el primero. */ every: number; from: number }
/** Los grupos de un torneo suelto: con diez, dos de cinco. */
export const cupShape = (n: number) => (n >= 12 ? { groups: 3, advance: 2, thirds: 2 } : { groups: n > 5 ? 2 : 1, advance: 2 });
const hintOf = (n: number) => `${n} selecciones. ${n >= 12 ? 'Pasan las dos primeras de cada grupo y las dos mejores terceras.' : n > 5 ? 'Pasan las dos primeras de cada grupo.' : 'Todas contra todas y final entre las dos primeras.'}`;
const games = (gender: Gender, teams: string): SevenCup => ({ id: 's-juegos', zone: '', name: 'Seven de los Juegos', hint: `${hintOf(12)} Se juega cada cuatro años.`, gender, teams: teams.split(' '), closed: false, every: 4, from: 2028 });
export const SEVEN_CUPS: SevenCup[] = [
    games('m', 'USA ARG AUS FIJ FRA NZL RSA ESP KEN JPN ENG URU'), games('f', 'USA AUS CAN FIJ FRA JPN NZL ESP BRA CHN RSA ENG'),
    ...(['m', 'f'] as const).flatMap((gender) => SEVEN_ZONES[gender].flatMap((z) => z.tiers.map((t): SevenCup => ({ id: t.id, zone: z.name, name: t.name, hint: hintOf(t.teams.length), gender, teams: t.teams, closed: true, every: 1, from: 2027 })))),
];
export const sevenCup = (id: string | undefined, gender: Gender) => SEVEN_CUPS.find((q) => q.id === id && q.gender === gender);
export const sevenCups = (gender: Gender) => SEVEN_CUPS.filter((q) => q.gender === gender);
/** Con qué nivel arranca una selección: 0, 1 o 2 si está en el circuito, y 3 si primero tiene que ganarse el lugar en su zona. */
export const startLevel = (gender: Gender, code: string): number => { const i = LEVEL_TEAMS[gender].findIndex((l) => l.includes(code)); return i < 0 ? 3 : i; };
const START = [
    'Arrancás en el primer nivel: seis etapas entre ocho y después el Mundial de seven.',
    'Arrancás en el segundo nivel: tres etapas entre seis. Las cuatro primeras van al Mundial de seven.',
    'Arrancás en el tercer nivel: una sola etapa entre seis. Suben las dos primeras.',
];
/** Lo que le espera a cada una, al elegirla. */
export function startHint(gender: Gender, code: string, level: (code: string) => number): string {
    const i = startLevel(gender, code); if (i < 3) return START[i];
    const z = zoneOf(gender, code), k = zoneTiers(gender, code, level).findIndex((t) => t.includes(code));
    return `Arrancás en el ${z.tiers[k].name}. ${k ? 'De ahí se sube a la primera división de tu zona, que da un lugar en el circuito.' : 'La mejor que no esté en el circuito entra al Circuito mundial 3.'}`;
}
