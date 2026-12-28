/*
 * Copas y selecciones: copa relámpago, torneos sueltos, la carrera internacional (año tras año con la misma
 * selección) y el camino al Mundial. Todo es el mismo torneo: grupos opcionales y después un cuadro.
 * En la carrera el mundo entero sigue vivo: cada fecha hay amistosos en otros lados, cada año se juegan todas las
 * divisiones, y hay que ganarse el lugar en el Mundial.
 * Puro, determinista y serializable: el azar sale de `rng`.
 */
import { clubCup } from './clubcups.ts';
import { closeYear as closeCopas, drawLands, field as copaField, landOf, lift, openCupos, playCopa, SIDE_CUP, SIDE_NAME, sideOf, type Cupos, type Side } from './cupos.ts';
import { createRng, hashSeed, rngFromState, type Rng } from '../../career/engine/random.ts';
import { CLASICO_PLUS, esClasico } from '../data/clasicos.ts';
import { isAmateur, LOCAL_STEP, toLocal, toWorld } from '../data/scale.ts';
import { clamp, CLUBS, findClub, rawFor, teamLevel, toMatchTeam, toSevenTeam, type Club, type Gender, type MatchTeam, type Player, type Sport } from '../data/model.ts';
import type { Difficulty } from '../match/core.ts';
import { afterGame, calledUp, callSize, MATCH_DAY, NEW_CALL, poolOf, switched, type Call } from './callup.ts';
import { FORFEIT } from './club.ts';
import { fixture, quick, roundName, seeded, table, winnerOf, type Result, type Row } from './league.ts';
import { scoreOf } from './memory.ts';
import { CONTINENTS, type Continent } from '../data/names.ts';
import { isYouth, levelInYouth, M20, M20_TEAMS, youthSquad } from './m20.ts';
import { cupShape, FINALS, LEVEL_NAME, LEVEL_TEAMS, OLD_STAGES, sevenCup, SEVEN_ZONES, sevenLevel, shapeFor, STAGES, swapTiers, TO_WORLD, TOUR_POINTS, turnLevels, WORLD_SEVEN, zoneOf, zoneTiers, type SevenCup, type SevenTier } from './sietes.ts';
import { allot, buildLadders, codeOf, CYCLE, divName, placeOf, previa, promote, regionOf, retier, type Ladders, type Region } from './world.ts';

export const CUP_VERSION = 4;
export type CupMode = 'relampago' | 'siete' | 'torneo' | 'carrera' | 'camino';
export interface Comp {
    id: string; name: string; hint: string; sport: Sport; gender: Gender | 'x';
    /** Siglas de las selecciones. Vacío: se arma con las mejores del ranking. */
    teams: string[]; size: number; groups: number; legs: 1 | 2;
    /** Cuántos pasan por grupo al cuadro. Cero: gana la tabla. */
    advance: number; thirds?: number;
    /** Los dos grupos se cruzan: cada uno juega contra los del otro. */
    cross?: boolean;
    /** Está siempre completo: solo lo juegan las que figuran. */
    closed?: boolean;
    /** De dónde es, para elegirlo. */ zone?: Continent;
    /** Lo juegan las juveniles. */ juv?: true; /** Cada cuántos años, y cuál: el año dividido por el primero da ese resto. */ cada?: [number, number];
}
/** La clasificación real del rugby masculino, mientras se juega. `region`: la tuya, o vacío si este año no la jugás. */
interface Road { slots: string[]; repAA: string[]; repPS: string[]; fqt: string[]; stage: 'regional' | 'repechaje' | 'final' | 'mundial'; region: string }
export interface Edition { year: number; title: string; finish: string; champion: string; pos?: number }
/** La clasificación en curso: `slots` son las que ya están; `next`, las que quedaron a un paso en otros continentes. */
interface Qual { places: number; slots: string[]; next: string[]; seeds: string[] }
interface World {
    /** El nivel de cada selección se mueve con los años. */
    power: Record<string, number>; ladders: Ladders;
    /** Cómo terminó tu división, para los ascensos de fin de año. */
    mine: string[];
    /** Ya clasificadas al próximo Mundial por el anterior, y el cuadro completo cuando se define. */
    direct: string[]; slots: string[]; qual: Qual | null;
    /** Cómo se preparó el año, y cuánto creció la selección por encima de su historia. */
    focus: Focus | null; grown: number;
    /** Lo que falta jugar este año. */
    plan: string[]; note: string;
    /** Cómo terminan este año los torneos en los que no estás, para no jugarlos dos veces. */
    done?: Record<string, string[]>;
    /** Los que van en paralelo con el tuyo: ya están resueltos y se muestran a tu ritmo. */
    around?: Log[];
    /** El partido por el ascenso: la última de arriba y la campeona de abajo. `hold`: ganó la de arriba y nadie se mueve. */
    duel?: [string, string]; hold?: boolean;
    news: { title: string; champion: string }[]; best: number;
}
/** Una decisión por año: ahora o después. */
export type Focus = 'juntos' | 'gira' | 'juveniles';
export const FOCUS: Record<Focus, { label: string; hint: string }> = {
    juntos: { label: 'Concentrar más tiempo', hint: 'Dos puntos más este año. El que viene, todo como antes.' },
    gira: { label: 'Salir de gira', hint: 'Sale bien el 60% de las veces: un punto y medio que queda para siempre. Si sale mal, arrancás el próximo con un punto menos.' },
    juveniles: { label: 'Apostar a los juveniles', hint: 'Un punto menos este año. Desde el que viene, un poco más de medio punto que queda.' },
};
/** Lo más que una selección puede crecer sobre su historia con las preparaciones. */
export const MAX_GROWN = 15;
/**
 * Un torneo del mundo, con siglas para que ocupe poco. `r`: los resultados, con local, visitante, tantos y tries de cada
 * uno, y quién pasó si empataron. Los de antes no guardaban ni los tries ni los grupos: se ven como partidos sueltos.
 */
export interface Log {
    y: number; t: string; r: string;
    /** Los grupos. */ g?: string; /** Ruedas, si los grupos se cruzan, cuántas pasan por grupo y cuántas terceras. */ f?: [number, number, number, number];
    /** Es el que jugaste. */ me?: 1;
    /** De qué continente es, si reparte lugares del Mundial, y las que ya tenían el suyo. */ q?: string; d?: string;
    /** Cuántos partidos se jugaron, mientras va en paralelo con el tuyo. */ n?: number;
}
/** El circuito de seven. Los que empezaron antes de que hubiera tres niveles no tienen `divs`: terminan su año como estaban. */
interface Tour7 {
    stop: number; points: Record<string, number>;
    /** En qué nivel jugás, con 3 si estás en tu zona, y quiénes están en cada uno. */ div?: number; divs?: string[][];
    /** Las divisiones de tu zona y en cuál estás, mientras no juegues el circuito. */ zona?: string[][]; tier?: number;
    /** Las doce del Mundial, si ya se está jugando. */ final?: string[];
    /** Cómo terminó cada nivel este año. */ done?: string[][];
    /** Lo que cambió al empezar el año. */ note?: string;
}
export interface Cup {
    v: number; id: string; mode: CupMode; sport: Sport; gender: Gender; me: string; difficulty: Difficulty; seconds: number;
    /** El equipo armado a mano, si se juega con uno: viaja con la copa aunque después se borre. */
    own: Club | null;
    comp: string; title: string; year: number; rng: number;
    groups: string[][]; legs: 1 | 2; cross: boolean; advance: number; thirds: number;
    results: Result[]; ko: { pairs: [string, string][]; results: Result[] }[]; champion: string | null;
    /** Puntos del ranking, en la escala de la valoración. Vacío en la copa relámpago. */
    rank: Record<string, number>;
    /** El ranking antes de la última fecha, y lo que se jugó en otros lados. */
    was: Record<string, number>; abroad: Result[]; world: World | null;
    /** Todo lo que se jugó en el mundo, lo último primero. Los resultados van con siglas para que ocupen poco. */
    log?: Log[];
    history: Edition[]; road: Road | null;
    /** Hay un partido empezado: si no se termina, se pierde. */
    live: boolean;
    /** El circuito de seven: por qué etapa va y los puntos de las que ya pasaron. */
    tour?: Tour7;
    /** La convocatoria. Sin tocarla no está: la arma el cuerpo técnico. */
    call?: Call;
    /** Los lugares de cada país, en la Libertadores y la Sudamericana. */
    cupos?: Cupos;
    /** El último título que se festejó. */ cheered?: string;
    /** La reválida: se juega antes de los grupos y los que ganan se suman a `fijos`. */
    rev?: { pairs: [string, string][]; results: Result[]; fijos: string[] };
    /** El club que se eligió para que deje su lugar, si el propio no estaba clasificado. */ sale?: string;
}

/* ---------- torneos ---------- */
const WC24 = ['ARG', 'AUS', 'CAN', 'CHI', 'ENG', 'FIJ', 'FRA', 'GEO', 'HKG', 'IRL', 'ITA', 'JPN', 'NZL', 'POR', 'ROU', 'SAM', 'SCO', 'RSA', 'ESP', 'TGA', 'URU', 'USA', 'WAL', 'ZIM'];
const SIX = ['ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL'];
export const COMPS: Comp[] = [
    { id: 'r-mundial', name: 'Mundial', hint: '24 selecciones en seis grupos. Pasan las dos primeras y las cuatro mejores terceras.', sport: 'rugby', gender: 'm', teams: WC24, size: 24, groups: 6, legs: 1, advance: 2, thirds: 4 },
    { id: 'r-championship', name: 'Rugby Championship', hint: 'Argentina, Australia, Nueva Zelanda y Sudáfrica, ida y vuelta.', sport: 'rugby', gender: 'm', teams: ['ARG', 'AUS', 'NZL', 'RSA'], size: 4, groups: 1, legs: 2, advance: 0, closed: true },
    { id: 'r-seis', name: 'Seis Naciones', hint: 'Las seis del norte, todas contra todas.', sport: 'rugby', gender: 'm', teams: SIX, size: 6, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Europa' },
    { id: 'r-naciones', name: 'Nations Championship', hint: 'El norte contra el sur: seis fechas y final entre las primeras.', sport: 'rugby', gender: 'm', teams: [...SIX, 'ARG', 'AUS', 'NZL', 'RSA', 'FIJ', 'JPN'], size: 12, groups: 2, legs: 1, advance: 1, cross: true, closed: true, cada: [2, 0] },
    { id: 'r-copa', name: 'Nations Cup', hint: 'Doce selecciones en dos grupos: cada una juega contra las seis del otro. No hay final: gana la que más puntos suma.', sport: 'rugby', gender: 'm', teams: ['CAN', 'CHI', 'SAM', 'TGA', 'USA', 'URU', 'GEO', 'HKG', 'POR', 'ROU', 'ESP', 'ZIM'], size: 12, groups: 2, legs: 1, advance: 0, cross: true, closed: true, cada: [2, 0] },
    { id: M20, name: 'Mundial M20', hint: '16 selecciones juveniles en cuatro grupos. La primera de cada uno va a semifinales.', sport: 'rugby', gender: 'm', teams: M20_TEAMS, size: 16, groups: 4, legs: 1, advance: 1, closed: true, juv: true },
    { id: 'r-m20b', name: 'Challenger M20', hint: 'La segunda división del Mundial M20: ocho selecciones en dos grupos. Las primeras juegan la final.', sport: 'rugby', gender: 'm', teams: ['BRA', 'CHI', 'ROU', 'HKG', 'POR', 'CAN', 'NAM', 'BEL'], size: 8, groups: 2, legs: 1, advance: 1, closed: true, juv: true },
    { id: 'r-m20seis', name: 'Seis Naciones M20', hint: 'Las juveniles de las seis del norte, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL'], size: 6, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Europa', juv: true },
    { id: 'r-m20cuatro', name: 'Rugby Championship M20', hint: 'Las juveniles de Argentina, Australia, Nueva Zelanda y Sudáfrica, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['ARG', 'AUS', 'NZL', 'RSA'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, juv: true },
    { id: 'r-m20europa', name: 'Europeo M20', hint: 'Las ocho que siguen en Europa, a un solo partido desde cuartos.', sport: 'rugby', gender: 'm', teams: ['NED', 'POR', 'BEL', 'CZE', 'GER', 'ROU', 'SUI', 'POL'], size: 8, groups: 0, legs: 1, advance: 0, closed: true, zone: 'Europa', juv: true },
    { id: 'r-m18europa', name: 'Europeo M18', hint: 'Ocho selecciones de menores de 18, a un solo partido desde cuartos.', sport: 'rugby', gender: 'm', teams: ['ESP', 'GEO', 'NED', 'CZE', 'GER', 'POR', 'BEL', 'POL'], size: 8, groups: 0, legs: 1, advance: 0, closed: true, zone: 'Europa', juv: true },
    { id: 'r-m20sud', name: 'Sudamericano M20', hint: 'Uruguay, Chile, Paraguay y Brasil, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['URU', 'CHI', 'PAR', 'BRA'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'América', juv: true },
    { id: 'r-m18sud', name: 'Sudamericano M18', hint: 'Argentina, Uruguay, Chile, Paraguay y Brasil, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['ARG', 'URU', 'CHI', 'PAR', 'BRA'], size: 5, groups: 1, legs: 1, advance: 0, closed: true, zone: 'América', juv: true },
    { id: 'r-m20africa', name: 'Copa de África M20', hint: 'Cuatro selecciones: semifinales y final.', sport: 'rugby', gender: 'm', teams: ['KEN', 'NAM', 'ZIM', 'TUN'], size: 4, groups: 0, legs: 1, advance: 0, closed: true, zone: 'África', juv: true },
    { id: 'r-m20asia', name: 'Asiático M20', hint: 'Hong Kong, Corea, Sri Lanka y Taiwán, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['HKG', 'KOR', 'SRI', 'TPE'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Asia', juv: true },
    { id: 'r-pacifico', name: 'Pacific Nations Cup', hint: 'El Pacífico, Japón y Norteamérica. Dos grupos, semis y final.', sport: 'rugby', gender: 'm', teams: ['CAN', 'FIJ', 'JPN', 'SAM', 'TGA', 'USA'], size: 6, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Oceanía' },
    { id: 'r-europa', name: 'Rugby Europe Championship', hint: 'Georgia y las que la persiguen. Dos grupos, semis y final.', sport: 'rugby', gender: 'm', teams: ['GEO', 'ESP', 'POR', 'ROU', 'BEL', 'NED', 'POL', 'SUI'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Europa' },
    { id: 'r-sudamerica', name: 'Sudamericano', hint: 'Uruguay, Chile, Paraguay y Brasil, ida y vuelta.', sport: 'rugby', gender: 'm', teams: ['URU', 'CHI', 'PAR', 'BRA'], size: 4, groups: 1, legs: 2, advance: 0, closed: true, zone: 'América' },
    { id: 'r-africa', name: 'Copa de África', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'rugby', gender: 'm', teams: ['ZIM', 'NAM', 'KEN', 'ALG', 'UGA', 'CIV', 'SEN', 'MAR'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'África' },
    { id: 'r-asia', name: 'Campeonato de Asia', hint: 'Hong Kong, Corea, Emiratos y Sri Lanka, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['HKG', 'KOR', 'UAE', 'SRI'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Asia' },
    // Las segundas, como quedaron para 2027. En la carrera se sube y se baja.
    { id: 'r-trophy', name: 'Rugby Europe Trophy', hint: 'La segunda de Europa: seis, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['CZE', 'SWE', 'GER', 'MLT', 'DEN', 'LTU'], size: 6, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Europa' },
    { id: 'r-conference', name: 'Rugby Europe Conference', hint: 'La tercera de Europa: dieciocho en cuatro grupos. La primera de cada uno va a semifinales.', sport: 'rugby', gender: 'm', teams: ['AND', 'AUT', 'BUL', 'CYP', 'CRO', 'SLO', 'EST', 'FIN', 'GRE', 'ISR', 'LUX', 'LAT', 'MDA', 'MNE', 'NOR', 'SRB', 'TUR', 'UKR'], size: 18, groups: 4, legs: 1, advance: 1, closed: true, zone: 'Europa' },
    { id: 'r-sudb', name: 'Sudamericano B', hint: 'Las que siguen en Sudamérica, con Costa Rica y Guatemala. Todas contra todas.', sport: 'rugby', gender: 'm', teams: ['COL', 'VEN', 'PER', 'ECU', 'CRC', 'GUA'], size: 6, groups: 1, legs: 1, advance: 0, closed: true, zone: 'América' },
    { id: 'r-norte', name: 'Copa de Norteamérica', hint: 'México y el Caribe. Dos grupos, semis y final.', sport: 'rugby', gender: 'm', teams: ['MEX', 'TTO', 'CAY', 'GUY', 'BER', 'BAH', 'JAM', 'LCA', 'SVG'], size: 9, groups: 2, legs: 1, advance: 2, closed: true, zone: 'América' },
    { id: 'r-africa2', name: 'África · 2.ª división', hint: 'Las ocho que siguen en el ranking. Dos grupos, semis y final.', sport: 'rugby', gender: 'm', teams: ['TUN', 'MAD', 'ZAM', 'BOT', 'COD', 'NGR', 'GHA', 'EGY'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'África' },
    { id: 'r-asia1', name: 'Asia · División 1', hint: 'Catar, Kazajistán, India y Malasia, todas contra todas.', sport: 'rugby', gender: 'm', teams: ['QAT', 'KAZ', 'IND', 'MAS'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Asia' },
    { id: 'r-oceania', name: 'Copa de Oceanía', hint: 'Las islas que no juegan la Pacific Nations Cup. Dos grupos, semis y final.', sport: 'rugby', gender: 'm', teams: ['PNG', 'SOL', 'VAN', 'COK', 'NIU', 'TAH', 'ASA', 'NCL'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Oceanía' },
    { id: 'rf-mundial', name: 'Mundial', hint: '16 selecciones en cuatro grupos. Las dos primeras van a cuartos.', sport: 'rugby', gender: 'f', teams: ['ENG', 'USA', 'SAM', 'AUS', 'CAN', 'SCO', 'WAL', 'FIJ', 'NZL', 'IRL', 'JPN', 'ESP', 'FRA', 'ITA', 'RSA', 'BRA'], size: 16, groups: 4, legs: 1, advance: 2 },
    { id: 'rf-seis', name: 'Seis Naciones', hint: 'Las seis del norte, todas contra todas.', sport: 'rugby', gender: 'f', teams: SIX, size: 6, groups: 1, legs: 1, advance: 0, closed: true },
    { id: 'rf-cuatro', name: 'Pacific Four', hint: 'Nueva Zelanda, Australia, Canadá y Estados Unidos, ida y vuelta.', sport: 'rugby', gender: 'f', teams: ['NZL', 'AUS', 'CAN', 'USA'], size: 4, groups: 1, legs: 2, advance: 0, closed: true },
    { id: 'rf-wxv', name: 'WXV Global Series', hint: 'Las doce mejores: las seis del norte contra las otras seis. No hay final: gana la que más puntos suma.', sport: 'rugby', gender: 'f', teams: ['ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL', 'AUS', 'CAN', 'JPN', 'NZL', 'RSA', 'USA'], size: 12, groups: 2, legs: 1, advance: 0, cross: true, closed: true },
    { id: 'rf-retador', name: 'WXV Challenger', hint: 'Seis que quieren entrar entre las doce, todas contra todas.', sport: 'rugby', gender: 'f', teams: ['ESP', 'FIJ', 'SAM', 'BRA', 'HKG', 'NED'], size: 6, groups: 1, legs: 1, advance: 0, closed: true },
    { id: 'rf-europa', name: 'Rugby Europe Championship', hint: 'España, Países Bajos, Bélgica y Portugal, todas contra todas.', sport: 'rugby', gender: 'f', teams: ['ESP', 'NED', 'BEL', 'POR'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Europa' },
    { id: 'rf-africa', name: 'Copa de África', hint: 'Sudáfrica, Kenia, Uganda y Madagascar, todas contra todas.', sport: 'rugby', gender: 'f', teams: ['RSA', 'KEN', 'UGA', 'MAD'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'África' },
    { id: 'rf-asia', name: 'Campeonato de Asia', hint: 'Japón, Hong Kong y Kazajistán, todas contra todas.', sport: 'rugby', gender: 'f', teams: ['JPN', 'HKG', 'KAZ'], size: 3, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Asia' },
    { id: 'rf-oceania', name: 'Copa de Oceanía', hint: 'Fiyi, Samoa, Papúa Nueva Guinea e Islas Cook, todas contra todas.', sport: 'rugby', gender: 'f', teams: ['FIJ', 'SAM', 'PNG', 'COK'], size: 4, groups: 1, legs: 1, advance: 0, closed: true, zone: 'Oceanía' },
    { id: 'h-mundial', name: 'Mundial', hint: '16 selecciones en cuatro grupos. Las dos primeras van a cuartos.', sport: 'hockey', gender: 'x', teams: [], size: 16, groups: 4, legs: 1, advance: 2 },
    { id: 'h-pro', name: 'Pro League', hint: 'Nueve selecciones, todas contra todas. No hay final: gana la que más puntos suma.', sport: 'hockey', gender: 'x', teams: [], size: 9, groups: 1, legs: 1, advance: 0 },
    { id: 'hm-naciones', name: 'Nations Cup', hint: 'Nueve selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'm', teams: ['NZL', 'JPN', 'MAS', 'SCO', 'KOR', 'FRA', 'RSA', 'IRL', 'USA'], size: 9, groups: 2, legs: 1, advance: 2, closed: true },
    { id: 'hf-naciones', name: 'Nations Cup', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'f', teams: ['IND', 'USA', 'JPN', 'URU', 'NZL', 'CHI', 'KOR', 'FRA'], size: 8, groups: 2, legs: 1, advance: 2, closed: true },
    { id: 'hm-europa', name: 'EuroHockey', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'm', teams: ['NED', 'ESP', 'BEL', 'AUT', 'GER', 'FRA', 'ENG', 'POL'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Europa', cada: [2, 1] },
    { id: 'hf-europa', name: 'EuroHockey', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'f', teams: ['NED', 'GER', 'FRA', 'IRL', 'BEL', 'ESP', 'ENG', 'SCO'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Europa', cada: [2, 1] },
    { id: 'hm-america', name: 'Copa Panamericana', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'm', teams: ['ARG', 'USA', 'BRA', 'URU', 'CHI', 'CAN', 'MEX', 'TTO'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'América', cada: [2, 1] },
    { id: 'hf-america', name: 'Copa Panamericana', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'f', teams: ['ARG', 'URU', 'CAN', 'PAR', 'USA', 'CHI', 'MEX', 'TTO'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'América', cada: [2, 1] },
    { id: 'hm-asia', name: 'Copa de Asia', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'm', teams: ['IND', 'CHN', 'JPN', 'KAZ', 'MAS', 'KOR', 'BAN', 'TPE'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Asia', cada: [2, 1] },
    { id: 'hf-asia', name: 'Copa de Asia', hint: 'Ocho selecciones en dos grupos, semis y final.', sport: 'hockey', gender: 'f', teams: ['CHN', 'KOR', 'MAS', 'TPE', 'IND', 'JPN', 'SGP', 'THA'], size: 8, groups: 2, legs: 1, advance: 2, closed: true, zone: 'Asia', cada: [2, 1] },
    { id: 'hm-africa', name: 'Copa de África', hint: 'Todas contra todas y final entre las dos primeras.', sport: 'hockey', gender: 'm', teams: ['RSA', 'EGY', 'KEN', 'NGR', 'GHA', 'ZAM'], size: 6, groups: 1, legs: 1, advance: 2, closed: true, zone: 'África', cada: [2, 1] },
    { id: 'hf-africa', name: 'Copa de África', hint: 'Todas contra todas y final entre las dos primeras.', sport: 'hockey', gender: 'f', teams: ['RSA', 'GHA', 'KEN', 'NGR', 'EGY'], size: 5, groups: 1, legs: 1, advance: 2, closed: true, zone: 'África', cada: [2, 1] },
    { id: 'hm-junior', name: 'Mundial Junior', hint: '24 selecciones juveniles en seis grupos. Pasan las primeras y las dos mejores segundas.', sport: 'hockey', gender: 'm', teams: ['GER', 'RSA', 'IRL', 'CAN', 'IND', 'SUI', 'CHI', 'OMA', 'ARG', 'NZL', 'JPN', 'CHN', 'ESP', 'BEL', 'NAM', 'EGY', 'NED', 'ENG', 'MAS', 'AUT', 'FRA', 'AUS', 'BAN', 'KOR'], size: 24, groups: 6, legs: 1, advance: 1, thirds: 2, closed: true, juv: true, cada: [2, 1] },
    { id: 'hf-junior', name: 'Mundial Junior', hint: '24 selecciones juveniles en seis grupos. Pasan las primeras y las dos mejores segundas.', sport: 'hockey', gender: 'f', teams: ['NED', 'JPN', 'CHI', 'MAS', 'BEL', 'ARG', 'WAL', 'ZIM', 'GER', 'IND', 'IRL', 'NAM', 'CHN', 'ENG', 'RSA', 'AUT', 'AUS', 'ESP', 'SCO', 'CAN', 'USA', 'URU', 'KOR', 'NZL'], size: 24, groups: 6, legs: 1, advance: 1, thirds: 2, closed: true, juv: true, cada: [2, 1] },
];
/** Para la que no tiene torneo regional: un seis con las de su nivel. */
const NEAR = (sport: Sport, gender: Gender): Comp => ({ id: 'ascenso', name: 'Copa Desafío', hint: 'Seis selecciones de nivel parecido.', sport, gender, teams: [], size: 6, groups: 1, legs: 1, advance: 2 });

export const compsFor = (sport: Sport, gender: Gender) => COMPS.filter((c) => c.sport === sport && (c.gender === 'x' || c.gender === gender));
const compOf = (id: string, sport: Sport, gender: Gender) => compsFor(sport, gender).find((c) => c.id === id) ?? NEAR(sport, gender);
export const nations = (sport: Sport, gender: Gender) => CLUBS[sport].filter((c) => c.group === 'sel' && c.gender === gender).sort((a, b) => b.level - a.level || a.id.localeCompare(b.id));
const idOf = (sport: Sport, gender: Gender, short: string) => nations(sport, gender).find((c) => codeOf(c.id) === short)!.id;
export const canPlay = (c: Comp, id: string) => !c.closed || c.teams.includes(codeOf(id));

/* ---------- circuito de seven ---------- */
const SEVENS: Comp = { id: 'siete', name: 'Seven', hint: '', sport: 'rugby', gender: 'x', teams: [], size: 12, groups: 3, legs: 1, advance: 2, thirds: 2 };
/** Las etapas de lo que se está jugando: el nivel propio o el Mundial. */
export const tourStages = (c: Cup): string[] => (!c.tour ? [] : !c.tour.divs ? OLD_STAGES : c.tour.final ? FINALS : myTier(c)?.stages ?? STAGES[c.tour.div ?? 0]);
export const tourName = (c: Cup): string => (!c.tour?.divs ? 'Circuito de seven' : c.tour.final ? WORLD_SEVEN : myTier(c)?.name ?? LEVEL_NAME[c.tour.div ?? 0]);
/** El torneo de la zona que se está jugando, si todavía no entraste al circuito. */
const myTier = (c: Cup): SevenTier | undefined => (c.tour?.zona ? zoneOf(c.gender, codeOf(c.tour.zona[0][0])).tiers[c.tour.tier ?? 0] : undefined);
/** Las divisiones de la zona de `id`, con ella adentro. */
const homeTiers = (c: Cup, id: string): string[][] => zoneTiers(c.gender, codeOf(id), (q) => cupLevel(c, idOf('rugby', c.gender, q))).map((l) => l.map((q) => idOf('rugby', c.gender, q)));
/** Las que ya están en el circuito: en los torneos de zona juegan, pero no ocupan el lugar que se reparte. */
export const inCircuit = (c: Cup, id: string): boolean => !!c.tour?.zona && c.tour.divs!.some((l) => l.includes(id));
function startStop(c: Cup, rng: Rng) {
    const t = c.tour!, at = tourStages(c)[t.stop], ids = t.final ?? t.zona?.[t.tier ?? 0] ?? t.divs?.[t.div ?? 0];
    if (!ids) { setup(c, { ...SEVENS, name: `Seven de ${at}` }, field(c, SEVENS), rng); return; }
    setup(c, { ...SEVENS, thirds: 0, ...shapeFor(ids.length), size: ids.length, name: t.final ? `${WORLD_SEVEN}: ${at}` : `Seven de ${at}` }, ids, rng);
}
/** Quiénes arrancan en cada nivel. La que no está en ninguno empieza en su zona. `place`: su puesto en el circuito de antes. */
function openLevels(c: Cup, place = 99): Pick<Tour7, 'div' | 'divs' | 'zona' | 'tier'> {
    const divs = LEVEL_TEAMS[c.gender].map((l) => l.map((q) => idOf('rugby', c.gender, q)));
    const div = divs.findIndex((l) => l.includes(c.me)); if (div >= 0) return { div, divs };
    // En el circuito de antes entraba cualquiera: la que terminó entre las ocho primeras sigue adentro.
    if (place < 8) { divs[1].sort(byLevel(c)); divs[1][divs[1].length - 1] = c.me; return { div: 1, divs }; }
    const zona = homeTiers(c, c.me); return { div: 3, divs, zona, tier: zona.findIndex((l) => l.includes(c.me)) };
}
/** Un nivel, una división de tu zona o el Mundial, jugados sin vos: cómo termina la tabla. */
function solveTour(c: Cup, rng: Rng, on: Pick<Tour7, 'div' | 'final' | 'zona' | 'tier'>): string[] {
    const q = clone({ ...c, me: '', log: undefined, history: [] }); q.tour = { stop: 0, points: {}, divs: c.tour!.divs, ...on };
    for (;;) {
        startStop(q, rng); while (cupGame(q)) put(q, rng);
        const t = tourTable(q); if (tourOver(q)) return t.map((r) => r.id);
        q.tour = { ...q.tour, stop: q.tour.stop + 1, points: Object.fromEntries(t.map((r) => [r.id, r.points])) };
    }
}
/** Si después de tu nivel jugás el Mundial: van todas las del primero y las mejores del segundo. */
const toWorld7 = (c: Cup, o = tourTable(c).map((q) => q.id)) => !!c.tour?.divs && !c.tour.final && (c.tour.div === 0 || (c.tour.div === 1 && o.indexOf(c.me) < TO_WORLD));
/** Terminó tu nivel o el Mundial. `o`: cómo quedó la tabla. Después del último empieza otro año, con los ascensos. */
function turnTour(c: Cup, o: string[], rng: Rng) {
    const t = c.tour!, div = t.div ?? 0;
    if (!t.divs) { c.year++; c.tour = { stop: 0, points: {}, ...openLevels({ ...c, tour: undefined }, o.indexOf(c.me)) }; return; }
    let end = o; const done = t.done ?? t.divs.map((_, i) => (i === div ? o : solveTour(c, rng, { div: i })));
    if (!t.final) {
        const final = [...t.divs[0], ...done[1].slice(0, TO_WORLD)];
        if (toWorld7(c, o)) { c.tour = { stop: 0, points: {}, div, divs: t.divs, final, done }; return; }
        end = solveTour(c, rng, { div: 0, final });
    }
    // De cada zona, la mejor que no está más arriba. En la tuya manda lo que pasó; si venís del circuito, primero hay que jugarla.
    const home = zoneOf(c.gender, codeOf(c.me)), own = t.zona?.map((_, i) => (i === t.tier ? o : solveTour(c, rng, { div: 3, zona: t.zona, tier: i })));
    const zones = SEVEN_ZONES[c.gender].map((z) => (z.id === home.id && own ? own.flat() : z.tiers.flatMap((k) => k.teams.map((q) => idOf('rugby', c.gender, q)).filter((id) => id !== c.me).sort(byLevel(c)))));
    const divs = turnLevels(end, done[2], zones), to = divs.findIndex((l) => l.includes(c.me)), was = tourName(c);
    c.year++;
    const zona = to < 0 ? (own ? swapTiers(own, home.swap) : homeTiers({ ...c, tour: undefined }, c.me)) : undefined, tier = zona?.findIndex((l) => l.includes(c.me));
    c.tour = { stop: 0, points: {}, div: zona ? 3 : to, divs, ...(zona ? { zona, tier } : {}) };
    const up = zona ? !!t.zona && tier! < t.tier! : !!t.zona || to < div, now = tourName(c);
    c.tour.note = [now === was ? '' : zona && div === 2 ? `Para volver al circuito hay que ganarse el lugar en el ${now}.` : `${up ? 'Ascendiste' : 'Descendiste'}: jugás el ${now}.`, t.final ? '' : `${cupClub(c, end[0]).name} ganó el ${WORLD_SEVEN}.`].filter(Boolean).join(' ');
}
/** Cómo se juega la etapa y qué reparte, en una línea. */
export function tourHint(c: Cup): string {
    const t = c.tour; if (!t) return '';
    const n = tourStages(c).length, at = n > 1 ? `Etapa ${t.stop + 1} de ${n}. ` : 'Una sola etapa. ';
    if (!t.divs) return `${at}Pasan los dos primeros de cada grupo y los dos mejores terceros.`;
    if (t.zona) {
        const last = (t.tier ?? 0) === t.zona.length - 1, one = zoneOf(c.gender, codeOf(t.zona[0][0])).swap === 1, down = last ? '' : one ? ' Baja la última.' : ' Bajan las dos últimas.';
        return `${at}${t.tier ? (one ? 'Sube la primera.' : 'Suben las dos primeras.') : 'La mejor que no está en el circuito juega el Circuito mundial 3 el año que viene.'}${down}`;
    }
    return `${at}${t.final ? 'Las ocho primeras juegan el Circuito mundial el año que viene.' : t.div === 0 ? 'Después, las ocho juegan el Mundial de seven.' : t.div === 1 ? 'Las cuatro primeras van al Mundial de seven. Las dos últimas vuelven a su zona.' : 'Suben las dos primeras. Las otras vuelven a su zona.'}`;
}
/** Un torneo de seven suelto, puesto como los demás. */
const sevenComp = (q: SevenCup): Comp => ({ id: q.id, name: q.name, hint: q.hint, sport: 'rugby', gender: q.gender, teams: q.teams, size: q.teams.length, legs: 1, ...cupShape(q.teams.length), closed: q.closed });
/** La tabla del circuito, con la etapa que se acaba de jugar ya sumada. */
export function tourTable(c: Cup): { id: string; points: number }[] {
    if (!c.tour) return [];
    const p = { ...c.tour.points };
    if (c.champion) order(c).forEach((id, i) => { p[id] = (p[id] ?? 0) + (TOUR_POINTS[i] ?? 0); });
    return c.groups.flat().map((id) => ({ id, points: p[id] ?? 0 })).sort((a, b) => b.points - a.points || a.id.localeCompare(b.id));
}
/** Quién salió campeón. Con varios grupos y sin cuadro no hay: pasan varios, y el mejor primero no ganó ningún título. Si los grupos se cruzan es una sola tabla partida en dos. */
export const titled = (c: Cup): string | null => (c.groups.length > 1 && !c.advance && !c.cross ? null : c.champion);
/** El título que falta festejar, o null. Un repechaje o una clasificación se ganan, pero no son un título. */
export function cupWin(c: Cup): { key: string; title: string; rival?: string; score?: string } | null {
    const all = tourOver(c) && tourTable(c)[0].id === c.me, key = `${c.year}:${c.comp}:${c.tour?.stop ?? ''}`;
    if (!c.champion || (titled(c) !== c.me && !all) || c.cheered === key || c.world?.duel || ['repechaje', 'previa', 'repesca', 'clasif'].includes(c.comp)) return null;
    const last = c.ko.at(-1), end = last?.pairs.length === 1 && c.champion === c.me ? last.results[0] : undefined;
    return { key, title: all ? tourName(c) : c.title, ...(end ? { rival: cupClub(c, end.h === c.me ? end.a : end.h).name, score: scoreOf(end, c.me) } : {}) };
}
/** Se jugó la última etapa: el circuito, o el Mundial, ya tiene campeón. */
export const tourOver = (c: Cup) => !!c.tour && !!c.champion && c.tour.stop === tourStages(c).length - 1;

/* ---------- camino al Mundial ---------- */
/** Los tres primeros de cada grupo de 2023: ya tienen su lugar. */
export const QUALIFIED = ['RSA', 'ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL', 'AUS', 'FIJ', 'JPN', 'NZL', 'ARG'];
type Dest = 'wc' | 'aa' | 'ps' | 'fqt';
interface RoadRegion { id: string; comp: string; ladder: Region | null; advance: number; groups: number; places: Dest[]; hint: string }
/** El formato de 2027. El de 2031 todavía no se anunció: se repite, con las que estén ese año en cada torneo. */
const REGIONS: RoadRegion[] = [
    { id: 'Europa', comp: 'r-europa', ladder: 'Europa', groups: 2, advance: 0, places: ['wc', 'wc', 'wc', 'wc', 'fqt'], hint: 'Los dos primeros de cada grupo van al Mundial. El mejor tercero, al clasificatorio final.' },
    { id: 'África', comp: 'r-africa', ladder: 'África', groups: 2, advance: 2, places: ['wc', 'aa'], hint: 'El campeón va al Mundial. El finalista, al repechaje con Asia.' },
    { id: 'Asia', comp: 'r-asia', ladder: 'Asia', groups: 1, advance: 0, places: ['wc', 'aa'], hint: 'El primero va al Mundial. El segundo, al repechaje con África.' },
    { id: 'Pacífico', comp: 'r-pacifico', ladder: null, groups: 1, advance: 0, places: ['wc', 'wc', 'wc', 'ps'], hint: 'Tres lugares para las que todavía no están. La que sigue va al repechaje con Sudamérica.' },
    { id: 'Sudamérica', comp: 'r-sudamerica', ladder: 'América', groups: 1, advance: 0, places: ['wc', 'ps', 'fqt'], hint: 'El primero va al Mundial. El segundo, al repechaje con el Pacífico. El tercero, al clasificatorio final.' },
];
/** Las islas que no están en la Pacific Nations Cup: la campeona juega el clasificatorio final. En 2027 no tuvieron camino. */
const ISLANDS: RoadRegion = { id: 'Oceanía', comp: '', ladder: 'Oceanía', groups: 1, advance: 0, places: ['fqt'], hint: 'La campeona juega el clasificatorio final.' };
const FINAL_HINT = 'Clasificatorio final: todas contra todas, y la primera se queda con el último lugar.';
/** El rugby masculino tiene la clasificación de verdad. Las otras ramas, una por continente. */
const tiered = (c: { sport: Sport; gender: Gender }) => c.sport === 'rugby' && c.gender === 'm';
const teamsOfRegion = (r: RoadRegion) => COMPS.find((c) => c.id === r.comp)?.teams ?? [];
const regionsOf = (year: number) => (year === 2027 ? REGIONS : [...REGIONS, ISLANDS]);
const topOf = (c: Cup, r: RoadRegion): string[] => (r.ladder ? c.world?.ladders[r.ladder]?.[0] ?? [] : teamsOfRegion(r).map((q) => idOf('rugby', 'm', q)));
const myRegion = (c: Cup) => regionsOf(c.year).find((r) => topOf(c, r).includes(c.me));
/** Las que jugaron el clasificatorio real de 2027. El resto arranca ese año en su división. */
const real = (sport: Sport, gender: Gender, id: string) => tiered({ sport, gender }) && REGIONS.some((r) => teamsOfRegion(r).includes(codeOf(id)));
const WOMEN8 = ['ENG', 'CAN', 'FRA', 'NZL', 'SCO', 'IRL', 'RSA', 'AUS'];
/** Las que ya tienen lugar en el primer Mundial: por el anterior en rugby, por ranking en hockey. */
function direct0(sport: Sport, gender: Gender): string[] {
    const l = sport === 'hockey' ? null : gender === 'm' ? QUALIFIED : WOMEN8;
    return l ? l.map((q) => idOf(sport, gender, q)) : nations(sport, gender).slice(0, CYCLE.hockey[gender].direct).map((q) => q.id);
}
/** Las que tienen que ganarse el lugar. */
export function roadTeams(sport: Sport, gender: Gender) { const d = new Set(direct0(sport, gender)); return nations(sport, gender).filter((c) => !d.has(c.id)); }
export const mundialOf = (sport: Sport, gender: Gender) => compsFor(sport, gender).find((k) => k.id.endsWith('mundial'))!;
const wcYear = (sport: Sport, gender: Gender, from: number) => { let y = from; while (y % 4 !== CYCLE[sport][gender].mod) y++; return y; };
/** El año en que arranca el camino. En rugby masculino, siempre en 2027: con la clasificación o desde abajo. */
export const roadYear = (sport: Sport, gender: Gender) => (tiered({ sport, gender }) ? 2027 : wcYear(sport, gender, 2028) - 1);

/* ---------- niveles y ranking ---------- */
export const cupClub = (c: Cup, id: string): Club => (id === c.me && c.own ? c.own : findClub(c.sport, id)!);
/** El país por el que juega un club: los armados a mano van por Argentina. */
export const landIn = (c: Cup, id: string) => (id === c.me && c.own ? 'ARG' : landOf(id));
/** El nivel del año, con un empujón del ranking: el que viene ganando juega un poco mejor. */
export const cupLevel = (c: Cup, id: string): number => Math.round(levelIn(c, id));
/** Lo mismo para ordenar y simular: entre los amateurs de América, sin redondear, que en la escala mundial quedan muy juntos. */
const sharp = (c: Cup, id: string) => (isAmateur(c.sport, id) ? levelIn(c, id) : cupLevel(c, id));
/** Los niveles con los que se simula un partido: entre dos amateurs, en la escala local. */
const versus = (c: Cup, h: string, a: string, at = cupLevel): [number, number] => (isAmateur(c.sport, h) && isAmateur(c.sport, a) ? [toLocal(levelIn(c, h)), toLocal(levelIn(c, a))] : [at(c, h), at(c, a)]);
/** En la Libertadores y la Sudamericana son todos amateurs: se juegan en la escala local. */
const copaLevel = (c: Cup) => (id: string) => toLocal(levelIn(c, id));
function levelIn(c: Cup, id: string): number {
    const q = cupClub(c, id);
    // De a siete rinden distinto que de a quince, y cada año un poco más o un poco menos.
    if (c.mode === 'siete' && q?.group === 'sel' && (!c.tour || c.tour.divs)) return clamp(sevenLevel(c.gender, codeOf(id), q.level) + (c.year > 2028 || (c.tour && c.year > 2027) ? (hashSeed(`${c.id}:${id}:${c.year}`) % 7) - 3 : 0), 25, 97);
    const own = !q ? 50 : isYouth(c.comp) ? levelInYouth(c.comp, c.sport, id, q.level) : isAmateur(c.sport, id) ? toWorld(rawFor(c.sport, q)) : q.level;
    const base = (c.world?.power[id] ?? own) + (c.cupos ? lift(c.cupos, id, landIn(c, id)) * LOCAL_STEP : 0), r = c.rank[id];
    const prep = id !== c.me ? 0 : c.world?.focus === 'juntos' ? 2 : c.world?.focus === 'juveniles' ? -1 : 0;
    return clamp(prep + (r === undefined ? base : base + clamp((r - base) * 0.3, -5, 5)), isAmateur(c.sport, id) ? 10 : 25, 97);
}
/** Si en esta copa se convoca: selecciones mayores de rugby de quince, sin plantel armado a mano. */
export const canCall = (c: Cup) => c.sport === 'rugby' && !isYouth(c.comp) && c.mode !== 'siete' && c.mode !== 'relampago' && cupClub(c, c.me).group === 'sel' && !cupClub(c, c.me).squad;
/** Los que se pueden convocar este año, y los convocados con su estado. */
export const callPool = (c: Cup): Player[] => poolOf(cupClub(c, c.me), cupLevel(c, c.me), c.year);
export const callSquad = (c: Cup): Player[] => calledUp(c.call ?? NEW_CALL(), callPool(c), callSize(c.comp));
const myGames = (c: Cup) => [...(c.rev?.results ?? []), ...c.results, ...c.ko.flatMap((k) => k.results)].filter((r) => r && (r.h === c.me || r.a === c.me)).length;
/** Con el torneo empezado la lista está cerrada: solo entra alguien por un lesionado. */
export const callClosed = (c: Cup) => myGames(c) > 0;
/** Presenta la lista, en el orden del equipo. */
export const setCall = (c: Cup, list: string[]): Cup => (canCall(c) && !c.live ? { ...c, call: { ...(c.call ?? NEW_CALL()), list, seen: true } } : c);
/** Cambia a un lesionado por alguien de afuera de la lista. El que se va no vuelve en este torneo. */
export function replaceCall(c: Cup, out: string, into: string): Cup {
    const l = callSquad(c), p = l.find((q) => q.id === out);
    if (!c.call || c.live || !p?.inj || p.ban || l.some((q) => q.id === into) || c.call.gone.includes(into) || !callPool(c).some((q) => q.id === into)) return c;
    const rest = Object.fromEntries(Object.entries(c.call.out).filter(([id]) => id !== out));
    return { ...c, call: { ...c.call, list: switched(c.call, l, out, into), out: rest, gone: [...c.call.gone, out] } };
}
/** Cuánto cambia el equipo por los que faltan o por a quién se puso. */
function fieldLevel(c: Cup, id: string): number {
    const v = cupLevel(c, id);
    if (id !== c.me || !c.call || !canCall(c)) return v;
    const pool = callPool(c), at = (l: Player[]) => teamLevel('rugby', l, 'xv');
    return v + clamp(at(calledUp(c.call, pool, callSize(c.comp))) - at(pool.slice(0, 15)), -8, 3);
}
export const cupTeam = (c: Cup, id: string): MatchTeam => id === c.me && c.call && canCall(c) ? { ...toMatchTeam('rugby', cupClub(c, id), cupLevel(c, id), c.year), players: callSquad(c).slice(0, MATCH_DAY) } : c.mode === 'siete' ? toSevenTeam(cupClub(c, id), cupLevel(c, id)) : isYouth(c.comp) ? youths(c, id) : toMatchTeam(c.sport, cupClub(c, id), cupLevel(c, id), c.mode === 'relampago' ? undefined : c.year);
const youths = (c: Cup, id: string): MatchTeam => { const t = toMatchTeam(c.sport, cupClub(c, id), cupLevel(c, id), c.year); return { ...t, players: youthSquad(c.comp, c.sport, c.gender, id, c.year, cupLevel(c, id), t.tactics.formation) }; };
export const ranking = (c: Cup) => Object.keys(c.rank).sort((a, b) => c.rank[b] - c.rank[a] || a.localeCompare(b));
export const rankOf = (c: Cup, id: string) => ranking(c).indexOf(id) + 1;
/** Cuántos puestos subió (o bajó) cada selección en la última fecha. */
export function moves(c: Cup): Record<string, number> {
    const old = Object.keys(c.was).sort((a, b) => c.was[b] - c.was[a] || a.localeCompare(b)), at = new Map(old.map((id, i) => [id, i]));
    return Object.fromEntries(ranking(c).map((id, i) => [id, (at.get(id) ?? i) - i]));
}
const round2 = (v: number) => Math.round(v * 100) / 100;
function exchange(c: Cup, r: Result) {
    if (c.rank[r.h] === undefined || c.rank[r.a] === undefined) return;
    const gap = clamp((c.rank[r.h] - c.rank[r.a]) / 10, -1, 1), s = r.hs > r.as ? 1 : r.hs < r.as ? -1 : 0;
    const big = Math.abs(r.hs - r.as) > (c.sport === 'rugby' ? 15 : 3) ? 1.5 : 1, wc = c.comp.endsWith('mundial') ? 1.5 : 1;
    // Abajo hay muchas con casi los mismos puntos: ahí cada partido mueve menos, para no saltar treinta puestos por una copa.
    const calm = 0.5 + 0.5 * clamp(((c.rank[r.h] + c.rank[r.a]) / 2 - 45) / 25, 0, 1), d = (s - gap) * 0.8 * big * wc * calm;
    c.rank[r.h] = round2(c.rank[r.h] + d); c.rank[r.a] = round2(c.rank[r.a] - d);
}

const LOG_MAX = 900;
/** El equipo armado a mano no tiene sigla propia: va con un asterisco. */
const sign = (c: Cup, id: string) => (id === c.me && c.own ? '*' : codeOf(id));
const readers = new Map<string, Map<string, string>>();
const reader = (c: Cup) => { const k = `${c.sport}${c.gender}`; let m = readers.get(k); if (!m) readers.set(k, m = new Map(nations(c.sport, c.gender).map((q) => [codeOf(q.id), q.id]))); return (q: string) => (q === '*' ? c.me : m.get(q) ?? ''); };
const packed = (c: Cup, R: Result[]) => R.map((q) => [sign(c, q.h), sign(c, q.a), q.hs, q.as, q.ht, q.at, ...(q.w !== undefined && q.hs === q.as ? [q.w] : [])].join(' ')).join(',');
/** Anota lo que se jugó. Guarda lo último: lo viejo se va cayendo. */
function note(c: Cup, l: Log) {
    if (!l.r || c.mode === 'relampago') return;
    let n = 0; c.log = [l, ...(c.log ?? [])].filter((q) => (n += q.r.split(',').length) <= LOG_MAX || n === q.r.split(',').length);
}
/** Un torneo terminado, para anotar. `zone`: el continente, si reparte lugares del Mundial. */
function pack(c: Cup, q: Cup, zone?: string): Log {
    const all = q.groups.flat(), had = zone ? all.filter((id) => c.world!.direct.includes(id)) : [];
    return {
        y: q.year, t: q.title, r: packed(q, [...q.results, ...q.ko.flatMap((k) => k.results)]), ...(all.length ? { g: q.groups.map((g) => g.map((id) => sign(q, id)).join(' ')).join('|') } : {}),
        f: [q.legs, Number(q.cross), q.advance, q.thirds], ...(zone ? { q: zone } : {}), ...(had.length ? { d: had.map((id) => sign(q, id)).join(' ') } : {}),
    };
}
/** Los resultados anotados, listos para mostrar. De uno que está en juego, hasta donde va. */
export function logOf(c: Cup, l: Log, all = false): Result[] {
    const by = reader(c), R = l.r.split(',').map((q): Result => { const [h, a, hs, as, ht = '0', at = '0', w] = q.split(' '); return { h: by(h), a: by(a), hs: Number(hs), as: Number(as), ht: Number(ht), at: Number(at), ...(w ? { w: Number(w) as 0 | 1 } : {}) }; });
    return (all || l.n === undefined ? R : R.slice(0, l.n)).filter((q) => q.h && q.a);
}
/** Cuántas rondas de mata-mata tiene un torneo. */
const koRounds = (c: Cup) => (c.advance ? Math.log2(c.advance * c.groups.length + c.thirds) : c.groups.length ? 0 : Math.log2((c.ko[0]?.pairs.length ?? 1) * 2));
/** Un torneo anotado, puesto como una copa: se mira con las mismas tablas y el mismo cuadro que el tuyo. Null si son partidos sueltos. */
export function cupOf(c: Cup, l: Log): Cup | null {
    if (!l.f) return null;
    const by = reader(c), R = logOf(c, l), [legs, cross, advance, thirds] = l.f;
    const q: Cup = { ...c, comp: l.t.startsWith('Mundial') && !l.t.startsWith(WORLD_SEVEN) ? 'x-mundial' : 'x', title: l.t, year: l.y, groups: (l.g ?? '').split('|').filter(Boolean).map((g) => g.split(' ').map(by)), legs: legs === 2 ? 2 : 1, cross: !!cross, advance, thirds, results: [], ko: [], champion: null, log: undefined, world: null, road: null, tour: undefined, cupos: undefined, live: false };
    const n = cupRounds(q).reduce((v, r) => v + r.length, 0); q.results = R.slice(0, n);
    if (q.results.length < n) return q;
    if (q.groups.length && !advance) { q.champion = order(q)[0]; return q; }
    let pairs: [string, string][] = q.groups.length ? qualify(q) : R.slice(0, 1).map((r) => [r.h, r.a]);
    for (let at = n; pairs.length;) {
        const results = R.slice(at, at + pairs.length); q.ko.push({ pairs, results });
        if (results.length < pairs.length) break;
        const w = results.map(winnerOf); at += pairs.length;
        if (w.length === 1) { q.champion = w[0]; break; }
        pairs = Array.from({ length: w.length / 2 }, (_, i) => [w[i * 2], w[i * 2 + 1]]);
    }
    return q;
}
/** Quiénes de un torneo que reparte lugares van al Mundial y quiénes al repechaje, con la tabla como está. */
export function logPlaces(c: Cup, l: Log): Map<string, 'mundial' | 'repechaje'> {
    const out = new Map<string, 'mundial' | 'repechaje'>(), r = REGIONS.concat(ISLANDS).find((q) => q.id === l.q), q = r && cupOf(c, l);
    if (!r || !q || (r.advance && !q.champion)) return out;
    const by = reader(c), had = (l.d ?? '').split(' ').filter(Boolean).map(by), road: Road = { slots: [], repAA: [], repPS: [], fqt: [], stage: 'regional', region: r.id };
    settle(road, r, order(q), had);
    for (const id of road.slots) out.set(id, 'mundial');
    for (const id of [...road.repAA, ...road.repPS, ...road.fqt]) out.set(id, 'repechaje');
    return out;
}
export const logHint = (l: Log) => REGIONS.concat(ISLANDS).find((q) => q.id === l.q)?.hint ?? '';
/** Mientras jugás, el resto también: amistosos entre selecciones de ranking parecido que no están en tu torneo. */
function abroad(c: Cup, rng: Rng) {
    const busy = new Set([...c.groups.flat(), ...c.ko.flatMap((k) => k.pairs.flat())]), l = ranking(c).filter((id) => !busy.has(id)), out: Result[] = [];
    for (let i = 0; i + 1 < l.length; i++) {
        if (!rng.chance(0.3)) continue;
        const j = Math.min(l.length - 1, i + rng.int(1, 4)), [h, a] = rng.chance(0.5) ? [l[i], l[j]] : [l[j], l[i]];
        const r = quick(c.sport, h, a, ...versus(c, h, a), rng); exchange(c, r); out.push(r); i = j;
    }
    note(c, { y: c.year, t: FRIENDLY, r: packed(c, out) });
}
export const FRIENDLY = 'Amistosos';

/* ---------- lo que se juega mientras tanto ---------- */
/** Qué parte de tu torneo ya pasó, contando las fechas y las rondas del cuadro. */
function pace(c: Cup): number {
    if (c.champion) return 1;
    const R = cupRounds(c); let n = c.results.length, r = 0; while (r < R.length && n >= R[r].length) n -= R[r++].length;
    return (r + Math.max(0, c.ko.length - 1)) / (R.length + koRounds(c));
}
/** Pone los otros torneos a la altura del tuyo. Cada partido mueve el ranking cuando se conoce, no antes. */
function keepUp(c: Cup) {
    const l = c.world?.around; if (!l) return;
    const p = pace(c);
    for (const o of l) {
        const q = cupOf(c, { ...o, n: 0 })!, sizes = cupRounds(q).map((r) => r.length); for (let k = 2 ** koRounds(q) / 2; k >= 1; k /= 2) sizes.push(k);
        const upto = sizes.slice(0, p === 1 ? sizes.length : Math.floor(p * sizes.length)).reduce((v, k) => v + k, 0), was = o.n ?? 0;
        if (upto > was) { for (const r of logOf(c, o, true).slice(was, upto)) exchange(c, r); o.n = upto; }
    }
    if (p < 1) return;
    for (const o of l.slice().reverse()) { const done = { ...o }; delete done.n; note(c, done); }
    delete c.world!.around;
}
/** Arranca el torneo del año: todos los demás arrancan con él. */
function startAround(c: Cup, rng: Rng) {
    const w = c.world!, out: Log[] = [], code = codeOf(c.me), at = placeOf(w.ladders, c.me), done = (w.done ??= {});
    const play = (key: string, build: (q: Cup) => void, zone?: string) => { if (done[key]) return; const q = solve(c, rng, build); done[key] = order(q); out.push({ ...pack(c, q, zone), n: 0 }); };
    if (c.road) for (const r of regionsOf(c.year)) if (r.id !== c.road.region) play(roadKey(r), (q) => region(q, r, rng), r.id);
    for (const k of elite(c.sport, c.gender)) if (!k.teams.includes(code)) play(k.id, (q) => setup(q, k, k.teams.map((t) => idOf(c.sport, c.gender, t)), rng));
    for (const k of (Object.keys(w.ladders) as Region[]).sort()) w.ladders[k]!.forEach((_, i) => { if (at?.region !== k || at.div !== i) play(`${k}/${i}`, (q) => { const d = divisionOf(q, k, i); setup(q, d.k, d.ids, rng); }); });
    w.around = out;
}

/* ---------- armado ---------- */
const mix = <T,>(l: T[], rng: Rng): T[] => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const byLevel = (c: Cup) => (a: string, b: string) => sharp(c, b) - sharp(c, a) || a.localeCompare(b);
/** Bombos por nivel: uno de cada bombo por grupo. */
function draw(c: Cup, ids: string[], n: number, rng: Rng): string[][] {
    const l = ids.slice().sort(byLevel(c)), out: string[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < l.length; i += n) mix(l.slice(i, i + n), rng).forEach((id, g) => out[g].push(id));
    return out;
}
function setup(c: Cup, k: Comp, ids: string[], rng: Rng) {
    c.comp = k.id; c.title = k.name; c.legs = k.legs; c.cross = !!k.cross; c.advance = k.advance; c.thirds = k.thirds ?? 0;
    c.groups = k.cross ? [ids.slice(0, ids.length / 2), ids.slice(ids.length / 2)] : !k.groups ? [] : c.cupos ? drawLands(ids, k.groups, (id) => sharp(c, id), rng, (id) => landIn(c, id)) : draw(c, ids, k.groups, rng);
    // El orden adentro del grupo es el calendario: se sortea en cada edición.
    c.groups = c.groups.map((g) => mix(g, rng));
    c.results = []; c.ko = []; c.champion = null; c.live = false;
}
/** Lo mismo para un torneo que se juega suelto. Si no tiene grupos, arranca con los cruces: la mejor contra la más floja. */
function llave(c: Cup, k: Comp, ids: string[], rng: Rng) { setup(c, k, ids, rng); if (!k.groups) c.ko = [{ pairs: seeded(ids.slice().sort(byLevel(c))), results: [] }]; }
function field(c: Cup, k: Comp): string[] {
    if (k.teams.length) {
        const ids = k.teams.map((q) => idOf(c.sport, c.gender, q));
        // A un Mundial que se juega suelto puede ir cualquiera: entra en lugar de la más floja.
        if (!ids.includes(c.me)) { ids.sort(byLevel(c)); ids[ids.length - 1] = c.me; }
        return ids;
    }
    const all = nations(c.sport, c.gender).map((q) => q.id), mine = cupLevel(c, c.me), far = (id: string) => Math.abs(cupLevel(c, id) - mine);
    all.sort(k.id === 'ascenso' ? (a, b) => far(a) - far(b) || a.localeCompare(b) : byLevel(c));
    const ids = all.slice(0, k.size);
    if (!ids.includes(c.me)) ids[ids.length - 1] = c.me;
    return ids;
}
const ELITE = ['r-championship', 'r-seis', 'r-pacifico', 'rf-seis', 'rf-cuatro'];
const elite = (sport: Sport, gender: Gender) => compsFor(sport, gender).filter((k) => ELITE.includes(k.id));
/** El torneo entre continentes de los años pares: el de las doce grandes o el de las doce que siguen. */
const evenYear = (c: Cup) => (tiered(c) ? ['r-naciones', 'r-copa'].find((id) => COMPS.find((k) => k.id === id)!.teams.includes(codeOf(c.me))) : undefined);
/** Una división del rugby masculino: tabla única si son pocas; si no, grupos o zonas y después un cuadro. */
function division(c: Cup, region: Region, div: number): { k: Comp; ids: string[] } {
    const ids = c.world!.ladders[region]![div], n = ids.length;
    const [groups, advance] = n < 8 ? [1, 0] : n < 10 ? [2, 2] : n < 24 ? [4, 1] : [8, 1];
    return { k: { id: 'regional', name: divName(c.sport, c.gender, region, div), hint: '', sport: c.sport, gender: c.gender, teams: [], size: n, groups, legs: n <= 4 && region !== 'Asia' ? 2 : 1, advance }, ids };
}
/** Una división de cualquier rama. Las que no tienen clasificación propia juegan siempre todas contra todas. */
function divisionOf(c: Cup, region: Region, div: number): { k: Comp; ids: string[] } {
    if (tiered(c)) return division(c, region, div);
    const ids = c.world!.ladders[region]![div];
    return { k: { id: 'regional', name: divName(c.sport, c.gender, region, div), hint: '', sport: c.sport, gender: c.gender, teams: [], size: ids.length, groups: 1, legs: ids.length <= 4 ? 2 : 1, advance: 0 }, ids };
}
/** El torneo de una etapa, con sus equipos. */
function stage(c: Cup, id: string): { k: Comp; ids: string[] } {
    const make = (name: string, ids: string[], groups = 1, advance = 0): { k: Comp; ids: string[] } => ({ k: { id, name, hint: '', sport: c.sport, gender: c.gender, teams: [], size: ids.length, groups, legs: ids.length <= 4 && groups === 1 ? 2 : 1, advance }, ids });
    if (id === 'regional') {
        const own = elite(c.sport, c.gender).find((k) => k.teams.includes(codeOf(c.me)));
        if (own) return { k: own, ids: field(c, own) };
        const p = placeOf(c.world!.ladders, c.me)!;
        return divisionOf(c, p.region, p.div);
    }
    if (id === 'mundial') return { k: mundialOf(c.sport, c.gender), ids: c.world!.slots };
    if (id === 'continental') {
        const where = regionOf(c.me), l = ranking(c).filter((q) => regionOf(q) === where).slice(0, 8);
        if (!l.includes(c.me)) l[l.length - 1] = c.me;
        return make(`Copa de ${where}`, l, 2, 2);
    }
    const k = compOf(id, c.sport, c.gender);
    return { k, ids: field(c, k) };
}
function enter(c: Cup, id: string, rng: Rng) {
    if (id === 'clasif') { startQual(c, rng); return; }
    if (id === 'regional' && roadDue(c)) { beginRoad(c); const r = myRegion(c); if (r) { region(c, r, rng); startAround(c, rng); return; } }
    const { k, ids } = stage(c, id); setup(c, k, ids, rng);
    if (id === 'regional') startAround(c, rng);
}
/** Lo que se juega este año: el torneo propio y, según el año, la clasificación, el Mundial o una copa. */
function planYear(c: Cup): string[] {
    const w = c.world!, mod = CYCLE[c.sport][c.gender].mod, y = c.year % 4;
    if (c.mode === 'camino') return y === mod && w.slots.includes(c.me) ? ['mundial', 'regional'] : y === (mod + 3) % 4 && !tiered(c) && !w.direct.includes(c.me) ? ['regional', 'clasif'] : ['regional'];
    const second = y === mod ? (w.slots.includes(c.me) ? 'mundial' : 'ascenso') : y === (mod + 3) % 4 && !tiered(c) && !w.direct.includes(c.me) ? 'clasif'
        : c.year % 2 ? (evenYear(c) === 'r-naciones' ? 'ascenso' : 'continental') : evenYear(c) ?? 'ascenso';
    return ['regional', second];
}
const PLAN_NAME: Record<string, string> = { clasif: 'Clasificación al Mundial', mundial: 'Mundial', ascenso: 'Copa Desafío', continental: 'Copa continental' };
const planName = (c: Cup, id: string) => (id === 'regional' ? stage(c, id).k.name : PLAN_NAME[id] ?? compOf(id, c.sport, c.gender).name);
export const agenda = (c: Cup) => (c.world?.plan ?? []).map((id) => planName(c, id));
function startWorld(c: Cup) {
    const l = nations(c.sport, c.gender), ids = l.map((q) => q.id), id = (q: string) => idOf(c.sport, c.gender, q);
    const fixed = new Set(elite(c.sport, c.gender).flatMap((k) => k.teams.map(id)));
    const first: Partial<Record<Continent, string[]>> = c.sport === 'rugby' && c.gender === 'm' ? Object.fromEntries(([['Europa', 'r-europa'], ['África', 'r-africa'], ['Asia', 'r-asia'], ['América', 'r-sudamerica']] as [Continent, string][]).map(([k, q]) => [k, COMPS.find((x) => x.id === q)!.teams.map(id)])) : {};
    // Las segundas de Europa y de Asia, como quedaron de verdad.
    const low = tiered(c) ? ['r-trophy', 'r-asia1'].flatMap((q) => COMPS.find((x) => x.id === q)!.teams.map(id)) : [], ids2 = [...ids.filter((q) => low.includes(q)), ...ids.filter((q) => !low.includes(q))];
    c.world = {
        power: Object.fromEntries(l.map((q) => [q.id, q.level])), ladders: buildLadders(c.sport, ids2, fixed, first, tiered(c)), mine: [], direct: direct0(c.sport, c.gender),
        slots: c.sport === 'rugby' && c.gender === 'm' ? WC24.map(id) : [], qual: null, plan: [], note: '', news: [], best: rankOf(c, c.me), focus: null, grown: 0,
    };
}

/** Los que juegan una copa de clubes si no se mete nadie. `off`: uno que no cuenta. */
function clasificados(comp: string, off?: string): string[] { const side = sideOf(comp); return side ? copaField(openCupos(), side, '', undefined, off) : clubCup(comp)!.teams.slice(); }
/** Quiénes están clasificados, los más flojos primero, y en lugar de cuál entraría `me`. Null: ya está adentro. */
export function cupEntry(o: Omit<CupOptions, 'out' | 'next'> & { comp: string }): { ids: string[]; sale: string | null } {
    const c = newCup(o), van = clasificados(o.comp), ids = (van.includes(c.me) ? van : clasificados(o.comp, c.me)).sort(byLevel(c)).reverse();
    const on = new Set([...c.groups.flat(), ...(c.rev ? [...c.rev.pairs.flat(), ...c.rev.fijos] : []), ...c.ko.flatMap((k) => k.pairs.flat())]);
    return { ids, sale: van.includes(c.me) ? null : ids.find((id) => !on.has(id)) ?? ids[0] };
}
export interface CupOptions { mode: CupMode; sport: Sport; gender: Gender; me: Club; comp?: string; difficulty: Difficulty; seconds: number; seed: number; /** Otro año de las copas de América: los lugares como quedaron, y de qué partida viene. */ next?: { cupos: Cupos; id: string; year: number }; /** En lugar de quién entra el que no está clasificado. Sin elegir, del más flojo. */ out?: string }
export function newCup(o: CupOptions): Cup {
    const rng = createRng(o.seed), { sport, gender } = o;
    const c: Cup = {
        v: CUP_VERSION, id: `copa-${o.seed.toString(36)}`, mode: o.mode, sport, gender, me: o.me.id, own: o.me.group === 'propio' ? o.me : null, difficulty: o.difficulty, seconds: o.seconds,
        comp: '', title: '', year: o.mode === 'torneo' && o.comp?.endsWith('mundial') ? wcYear(sport, gender, 2027) : 2027, rng: 0, groups: [], legs: 1, cross: false, advance: 0, thirds: 0, results: [], ko: [], champion: null, rank: {}, was: {}, abroad: [], world: null, history: [], road: null, live: false,
    };
    const joven = o.mode === 'torneo' && isYouth(o.comp ?? '') ? compsFor(sport, gender).find((q) => q.id === o.comp) : undefined;
    if (joven) for (const q of joven.teams) { const id = idOf(sport, gender, q); c.rank[id] = levelInYouth(joven.id, sport, id, cupClub(c, id).level); }
    else if (o.mode !== 'relampago' && o.mode !== 'siete') for (const n of nations(sport, gender)) c.rank[n.id] = n.level;
    c.was = { ...c.rank };
    const k = o.mode === 'relampago' && o.comp ? clubCup(o.comp) : undefined;
    if (k) {
        // Entra cualquiera: el que no está clasificado juega en lugar del más flojo.
        const side = sideOf(k.id); if (side) c.cupos = o.next?.cupos ?? openCupos();
        const ids = (side ? copaField(c.cupos!, side, o.next ? `${o.next.id}:${o.next.year}` : '', { id: c.me, land: landIn(c, c.me), side }) : k.teams.slice()).sort(byLevel(c)); if (!ids.includes(o.me.id)) ids[ids.length - 1] = o.me.id;
        // Con uno elegido, los demás quedan como estaban y sale ese.
        const de = o.out && !o.next ? clasificados(k.id, c.me) : null, i = de && !clasificados(k.id).includes(c.me) ? de.indexOf(o.out!) : -1;
        if (de && i >= 0) { de[i] = c.me; ids.splice(0, ids.length, ...de.sort(byLevel(c))); c.sale = o.out; }
        setup(c, { ...k, zone: undefined, size: ids.length, legs: k.legs ?? 1 }, ids, rng);
        const sale = k.teams.find((id) => !ids.includes(id)), queda = (id: string) => (id === sale ? c.me : id);
        if (k.zonas) c.groups = k.zonas.map((g) => g.map(queda));
        if (k.rev) { const pairs = k.rev.map((p) => p.map(queda) as [string, string]), van = pairs.flat(); c.rev = { pairs, results: [], fijos: ids.filter((id) => !van.includes(id)) }; c.groups = []; }
        if (!k.groups) c.ko = [{ pairs: seeded(ids.sort(byLevel(c))), results: [] }];
    } else if (o.mode === 'relampago') {
        const pool = CLUBS[sport].filter((q) => q.gender === gender && q.id !== o.me.id && (o.me.group === 'propio' ? q.group !== 'sel' : q.group === o.me.group));
        const near = pool.sort((a, b) => Math.abs(a.level - o.me.level) - Math.abs(b.level - o.me.level) || a.id.localeCompare(b.id)).slice(0, 14);
        const ids = [o.me.id, ...mix(near.map((q) => q.id), rng).slice(0, 7)].sort(byLevel(c));
        c.comp = 'relampago'; c.title = 'Copa relámpago'; c.ko = [{ pairs: seeded(ids), results: [] }];
    } else if (o.mode === 'siete') {
        const one = sevenCup(o.comp, gender);
        if (one) { c.year = one.from; const k = sevenComp(one); setup(c, k, field(c, k), rng); } else { c.tour = { stop: 0, points: {}, ...openLevels(c) }; startStop(c, rng); }
    }
    else if (o.mode === 'camino') {
        c.year = roadYear(sport, gender); startWorld(c);
        if (!tiered(c) || real(sport, gender, c.me)) c.world!.slots = [];
        c.world!.plan = [tiered(c) ? 'regional' : 'clasif']; enter(c, c.world!.plan[0], rng);
    }
    else if (o.mode === 'carrera') { startWorld(c); c.world!.plan = planYear(c); enter(c, c.world!.plan[0], rng); }
    else {
        const k = compOf(o.comp ?? '', sport, gender);
        llave(c, k, field(c, k), rng);
    }
    c.rng = rng.state;
    return toMine(c);
}

/* ---------- partidos ---------- */
/** El fixture del Interior A 2027, por lugar en la zona. Es el mismo en las dos. */
const TDI_FIXTURE = ['07 16 25 34', '74 53 62 01', '17 20 36 45', '75 64 03 12', '27 31 40 56', '76 05 14 23', '37 42 51 60'].map((r) => r.split(' ').map((p) => [Number(p[0]), Number(p[1])]));
export function cupRounds(c: Cup): [string, string][][] {
    if (!c.groups.length) return [];
    if (c.cross) {
        const [a, b] = c.groups;
        return a.map((_, r) => a.map((id, i): [string, string] => { const o = b[(i + r) % b.length]; return (i + r) % 2 ? [o, id] : [id, o]; }));
    }
    // Las copas guardadas de antes tenían grupos de cuatro: siguen con el suyo.
    if (c.comp === 'c-tdi-a' && c.groups.every((g) => g.length === 8)) return TDI_FIXTURE.map((r) => c.groups.flatMap((g) => r.map(([h, a]): [string, string] => [g[h], g[a]])));
    const each = c.groups.map((g) => fixture(g, c.legs === 2));
    return Array.from({ length: Math.max(...each.map((f) => f.length)) }, (_, r) => each.flatMap((f) => f[r] ?? []));
}
/** En los Mundiales de rugby, entre dos empatados manda el partido entre ellos. */
export const cupTables = (c: Cup): Row[][] => c.groups.map((g) => table(c.sport, g, c.results, c.sport === 'rugby' && (c.comp.endsWith('mundial') || isYouth(c.comp))));
/** Todavía se está jugando la reválida. */
export const enRev = (c: Cup) => !!c.rev && c.rev.results.length < c.rev.pairs.length;
export interface CupGame { h: string; a: string; label: string; knockout: boolean }
export function cupGame(c: Cup): CupGame | null {
    if (c.champion) return null;
    if (enRev(c)) { const [h, a] = c.rev!.pairs[c.rev!.results.length]; return { h, a, label: 'Reválida', knockout: true }; }
    const R = cupRounds(c), total = R.reduce((n, r) => n + r.length, 0);
    if (c.results.length < total) {
        let n = c.results.length, r = 0; while (n >= R[r].length) n -= R[r++].length;
        const [h, a] = R[r][n];
        return { h, a, label: `Fecha ${r + 1} de ${R.length}`, knockout: false };
    }
    const k = c.ko[c.ko.length - 1], [h, a] = k.pairs[k.results.length];
    return { h, a, label: c.comp === 'repechaje' ? 'Partido único' : roundName(k.pairs.length * 2), knockout: true };
}

/** Las que pasan: primeras, segundas y las mejores terceras, sin repetir en la primera ronda un cruce de grupo. */
function qualify(c: Cup): [string, string][] {
    const T = cupTables(c), score = (a: Row, b: Row) => b.pts - a.pts || (b.pf - b.pc) - (a.pf - a.pc) || a.id.localeCompare(b.id);
    const l: Row[] = [];
    for (let p = 0; p < c.advance; p++) l.push(...T.map((t) => t[p]).sort(score));
    if (c.thirds) l.push(...T.map((t) => t[c.advance]).sort(score).slice(0, c.thirds));
    const pairs = seeded(l.map((r) => r.id)), g = (id: string) => c.groups.findIndex((q) => q.includes(id));
    if (c.groups.length > 1) for (let i = 0; i < pairs.length; i++) {
        if (g(pairs[i][0]) !== g(pairs[i][1])) continue;
        const j = pairs.findIndex((q, x) => x !== i && g(q[1]) !== g(pairs[i][0]) && g(pairs[i][1]) !== g(q[0]));
        if (j >= 0) [pairs[i][1], pairs[j][1]] = [pairs[j][1], pairs[i][1]];
    }
    return pairs;
}
/** Anota el partido que sigue. Modifica `c`: la usan solo las funciones de abajo, sobre una copia. */
function put(c: Cup, rng: Rng, result?: Result) {
    const g = cupGame(c)!, [lh, la] = versus(c, g.h, g.a, fieldLevel);
    // En un clásico, el que juega contra el usuario llega con algo más.
    const plus = (g.h === c.me || g.a === c.me) && esClasico(c.sport, g.h, g.a) ? CLASICO_PLUS / (isAmateur(c.sport, g.h) && isAmateur(c.sport, g.a) ? LOCAL_STEP : 1) : 0;
    const r = result ?? quick(c.sport, g.h, g.a, lh + (g.a === c.me ? plus : 0), la + (g.h === c.me ? plus : 0), rng, g.knockout);
    exchange(c, r);
    if (enRev(c)) {
        const v = c.rev!; v.results.push(r);
        if (!enRev(c)) c.groups = draw(c, [...v.fijos, ...v.results.map(winnerOf)], 4, rng).map((q) => mix(q, rng));
        return;
    }
    if (g.knockout) {
        const k = c.ko[c.ko.length - 1];
        k.results.push(r);
        if (k.results.length < k.pairs.length) return;
        const w = k.results.map(winnerOf);
        if (w.length === 1) { c.champion = w[0]; return; }
        const pairs: [string, string][] = [];
        for (let i = 0; i < w.length; i += 2) pairs.push([w[i], w[i + 1]]);
        c.ko.push({ pairs, results: [] });
        return;
    }
    c.results.push(r);
    if (c.results.length < cupRounds(c).reduce((n, q) => n + q.length, 0)) return;
    if (c.advance) c.ko.push({ pairs: qualify(c), results: [] }); else c.champion = order(c)[0];
}
const clone = (c: Cup): Cup => JSON.parse(JSON.stringify(c));
/** Resuelve lo ajeno hasta el próximo partido propio, o hasta el final si ya no queda ninguno. */
function toMine(prev: Cup): Cup {
    const c = clone(prev), rng = rngFromState(c.rng);
    for (let g = cupGame(c); g && g.h !== c.me && g.a !== c.me; g = cupGame(c)) put(c, rng);
    c.rng = rng.state;
    return c;
}
/** Juega la fecha propia: con el resultado de la cancha, o simulada si no viene. */
/** `hurt`: lesionados y suspendidos del partido jugado a mano. */
export function playCup(prev: Cup, result?: Result, hurt?: { injured: string[]; bans: Record<string, number> }): Cup {
    if (!cupGame(prev)) return prev;
    const c = clone(prev), rng = rngFromState(c.rng);
    c.live = false; c.was = { ...c.rank };
    const called = canCall(c) ? callSquad(c) : null;
    put(c, rng, result);
    if (called) c.call = afterGame(c.call ?? NEW_CALL(), called, `${c.id}:${c.year}:${c.comp}:${myGames(c)}`, hurt ?? (result ? { injured: [], bans: {} } : undefined));
    if (c.mode !== 'relampago' && !c.world?.around) abroad(c, rng);
    c.rng = rng.state;
    const n = toMine(c); keepUp(n);
    if (n.world) n.world.best = Math.min(n.world.best, rankOf(n, n.me));
    return n;
}
/** Elegir cómo se prepara el año. Una sola vez. */
export const prepare = (c: Cup, focus: Focus): Cup => (c.mode === 'carrera' && c.world && !c.world.focus && !c.live ? { ...c, world: { ...c.world, focus } } : c);
/** Pone al día una copa guardada. Null si no se puede. */
export function migrateCup(c: Cup): Cup | null {
    if (c?.v === CUP_VERSION) return c;
    if (c?.v !== 2 && c?.v !== 3) return null;
    const q: Cup = { ...c, v: CUP_VERSION, abroad: [], world: c.world && (c.v === 2 ? { ...c.world, focus: null, grown: 0 } : { ...c.world }) };
    if (q.mode !== 'camino') return q;
    // El camino de antes se cortaba al quedar afuera: ahora sigue, así que necesita el mundo entero.
    if (!q.world) {
        startWorld(q); const over = q.road?.stage === 'mundial';
        q.world!.slots = over ? q.road!.slots : []; q.world!.plan = [over ? 'mundial' : 'regional'];
        if (over) q.road = null;
    } else q.world.plan = [q.comp.endsWith('mundial') ? 'mundial' : 'clasif'];
    return q;
}
export const beginCup = (c: Cup): Cup => (cupGame(c) ? { ...c, live: true } : c);
/** Dejar un partido empezado es perderlo. */
export function forfeitCup(c: Cup): Cup {
    const g = cupGame(c);
    if (!g || !c.live) return { ...c, live: false };
    const n = FORFEIT[c.sport], home = g.h === c.me, t = c.sport === 'rugby' ? 4 : 0;
    const r: Result = { h: g.h, a: g.a, hs: home ? 0 : n, as: home ? n : 0, ht: home ? 0 : t, at: home ? t : 0 };
    if (g.knockout) r.w = home ? 1 : 0;
    return playCup(c, r);
}

/* ---------- cierre ---------- */
/** El orden final: el cuadro manda, después el puesto en el grupo y los puntos. */
export function order(c: Cup): string[] {
    const out: string[] = c.champion ? [c.champion] : [];
    for (const k of c.ko.slice().reverse()) for (const r of k.results) { const l = winnerOf(r) === r.h ? r.a : r.h; if (!out.includes(l)) out.push(l); }
    const rows = cupTables(c).flatMap((t) => t.map((r, p) => ({ r, p })));
    // Con grupos de distinto tamaño, lo que se compara es el promedio por partido.
    const per = (r: Row, v: number) => v / Math.max(1, r.pj);
    rows.sort((a, b) => a.p - b.p || per(b.r, b.r.pts) - per(a.r, a.r.pts) || per(b.r, b.r.pf - b.r.pc) - per(a.r, a.r.pf - a.r.pc) || a.r.id.localeCompare(b.r.id));
    for (const { r } of rows) if (!out.includes(r.id)) out.push(r.id);
    for (const r of c.rev?.results ?? []) for (const id of [r.h, r.a]) if (!out.includes(id)) out.push(id);
    return out;
}
/** Cómo terminó tu equipo, en palabras. */
export function finish(c: Cup): string {
    if (!c.champion) return '';
    if (titled(c) === c.me) return c.comp === 'repechaje' ? 'Ganado' : 'Campeón';
    if (c.rev?.results.some((r) => (r.h === c.me || r.a === c.me) && winnerOf(r) !== c.me)) return 'Perdiste la reválida';
    const lost = c.ko.find((k) => k.results.some((r) => (r.h === c.me || r.a === c.me) && winnerOf(r) !== c.me));
    if (lost) return c.comp === 'repechaje' ? 'Perdido' : lost.pairs.length === 1 ? 'Finalista' : `Hasta ${roundName(lost.pairs.length * 2).toLowerCase()}`;
    const t = cupTables(c).find((q) => q.some((r) => r.id === c.me)), p = t ? t.findIndex((r) => r.id === c.me) + 1 : 0;
    return p ? `${p}.º ${c.groups.length > 1 ? 'en el grupo' : 'puesto'}` : 'No participó';
}

const quali = (c: Cup) => c.year % 4 === (CYCLE[c.sport][c.gender].mod + 3) % 4;
/** Si este año el torneo del continente reparte los lugares del Mundial. */
const roadDue = (c: Cup) => tiered(c) && !!c.world && !c.world.slots.length && (quali(c) || c.year === 2027);
function beginRoad(c: Cup) {
    const w = c.world!, big = ['r-seis', 'r-championship'].flatMap((k) => COMPS.find((q) => q.id === k)!.teams).map((q) => idOf('rugby', 'm', q));
    // Una grande que quedó afuera de las doce directas juega el clasificatorio final.
    c.road = { slots: w.direct.slice(), repAA: [], repPS: [], fqt: big.filter((id) => !w.direct.includes(id)), stage: 'regional', region: myRegion(c)?.id ?? '' };
}
function region(c: Cup, r: RoadRegion, rng: Rng) {
    const k = COMPS.find((q) => q.id === r.comp), ids = topOf(c, r);
    setup(c, { id: 'regional', name: k?.name ?? divName('rugby', 'm', r.ladder!, 0), hint: '', sport: 'rugby', gender: 'm', teams: [], size: ids.length, groups: r.groups, legs: 1, advance: r.advance }, ids, rng);
}
/** Reparte los lugares de un continente. Las que ya estaban en el Mundial no ocupan ninguno. */
function settle(road: Road, r: RoadRegion, o: string[], direct: string[]) {
    const to: Record<Dest, string[]> = { wc: road.slots, aa: road.repAA, ps: road.repPS, fqt: road.fqt }, l = o.filter((id) => !direct.includes(id)), places = r.places.slice();
    // Son doce lugares para doce: si una grande quedó afuera, el que libera otra pasa al clasificatorio final.
    let over = o.length - l.length - (r.id === 'Pacífico' ? 2 : 0);
    for (; over > 0 && places.includes('wc'); over--) places.splice(places.indexOf('wc'), 1);
    for (; over < 0; over++) places.unshift('wc');
    l.forEach((id, i) => { const d = places[i]; if (d) to[d].push(id); });
}
/** Un torneo entero resuelto sin vos, con el mismo ranking y el mismo azar. No cambia nada del tuyo. */
function solve(c: Cup, rng: Rng, build: (q: Cup) => void): Cup {
    const q = clone({ ...c, log: undefined, ...(c.world ? { world: { ...c.world, around: undefined } } : {}) }); build(q);
    while (cupGame(q)) put(q, rng);
    return q;
}
/** Lo mismo, pero ya pasó: mueve el ranking y queda anotado. */
function aside(c: Cup, rng: Rng, build: (q: Cup) => void, zone?: string): Cup {
    const q = solve(c, rng, build);
    c.rank = q.rank; note(c, pack(c, q, zone));
    return q;
}
/** Un repechaje: a partido único, ida y vuelta o todos contra todos. */
function playoff(q: Cup, title: string, ids: string[], how: 'unico' | 'ida' | 'liga') {
    Object.assign(q, { comp: 'repechaje', title, legs: how === 'ida' ? 2 : 1, cross: false, advance: 0, thirds: 0, results: [], champion: null, live: false });
    q.groups = how === 'unico' ? [] : [ids.slice()];
    q.ko = how === 'unico' ? [{ pairs: [[ids[0], ids[1]]], results: [] }] : [];
}

const WC_SIZE = 24;
/** Con qué nombre queda anotado el orden de un continente. */
const roadKey = (r: RoadRegion) => (r.ladder ? `${r.ladder}/0` : r.comp);
/** Cómo queda el camino con lo que se acaba de jugar. */
function roadSpot(c: Cup): Road {
    const road: Road = JSON.parse(JSON.stringify(c.road)), o = order(c), mine = REGIONS.concat(ISLANDS).find((r) => r.id === road.region);
    if (road.stage === 'regional') { if (mine) settle(road, mine, o, c.world!.direct); }
    else if (road.stage === 'repechaje') { if (road.repAA.includes(c.me)) road.fqt.push(o[0]); else { road.slots.push(o[0]); road.fqt.push(o[1]); } }
    else if (road.stage === 'final') road.slots.push(...o.slice(0, WC_SIZE - road.slots.length));
    return road;
}
/** Lo que te toca después de esta etapa: otra chance, el Mundial, o nada. */
function roadNext(c: Cup): 'repechaje' | 'final' | 'mundial' | null {
    if (!c.road || !c.champion || c.world?.duel) return null;
    const r = roadSpot(c), me = c.me;
    if (r.slots.includes(me)) return 'mundial';
    if (c.road.stage === 'regional' && [...r.repAA, ...r.repPS].includes(me)) return 'repechaje';
    return c.road.stage !== 'final' && r.fqt.includes(me) ? 'final' : null;
}
/** Cómo quedaste en la etapa de la clasificación que acabás de jugar. */
export function qualEnd(c: Cup): 'adentro' | 'sigue' | 'afuera' | null {
    const q = c.world?.qual;
    if (!q || !c.champion) return null;
    if (c.comp === 'previa') return cupTables(c).some((t) => t[0].id === c.me) ? 'sigue' : 'afuera';
    if (c.comp === 'repesca') return c.champion === c.me ? 'adentro' : 'afuera';
    return order(c).indexOf(c.me) < q.places ? 'adentro' : repField(c, order(c)).includes(c.me) ? 'sigue' : 'afuera';
}
/** Quiénes están hoy en puestos de clasificación, para pintar la tabla. */
export function inPlaces(c: Cup): Map<string, 'mundial' | 'repechaje'> {
    const out = new Map<string, 'mundial' | 'repechaje'>();
    if (c.comp === 'clasif' && c.world?.qual) for (const id of order({ ...c, champion: null }).slice(0, c.world.qual.places)) out.set(id, 'mundial');
    // En el clasificatorio final a veces queda más de un lugar.
    if (c.comp === 'repechaje' && !c.world?.duel && c.road?.stage === 'final') for (const id of order({ ...c, champion: null }).slice(0, WC_SIZE - c.road.slots.length)) out.set(id, 'mundial');
    if (c.road?.stage === 'regional' && c.road.region && !c.advance) {
        const r = roadSpot({ ...c, champion: null }), old = c.world!.direct;
        for (const id of c.groups.flat()) if (r.slots.includes(id)) { if (!old.includes(id)) out.set(id, 'mundial'); } else if ([...r.repAA, ...r.repPS, ...r.fqt].includes(id)) out.set(id, 'repechaje');
    }
    return out;
}
export const qualHint = (c: Cup) => { const q = c.world?.qual; return !q ? '' : c.comp === 'previa' ? 'Pasa la primera de cada grupo.' : c.comp === 'repesca' ? 'La primera se queda con el último lugar en el Mundial.' : `${q.places === 1 ? 'Clasifica la mejor' : `Clasifican las ${q.places} mejores`} de ${regionOf(c.me)}, primero por puesto y después por puntos por partido. La siguiente puede ir al repechaje.`; };
export const roadIn = (c: Cup) => (c.road ? roadNext(c) === 'mundial' : qualEnd(c) === 'adentro');
/** Quedaste afuera de este Mundial. El proceso sigue para el próximo. */
export const roadOut = (c: Cup) => (c.road ? !!c.champion && !c.world?.duel && (!!c.road.region || c.road.stage !== 'regional') && roadNext(c) === null : qualEnd(c) === 'afuera');
/** Pasa a la etapa que sigue de la clasificación real. Devuelve false si ya no te queda ninguna: el Mundial queda completo. */
function nextRoad(c: Cup, rng: Rng): boolean {
    const w = c.world!, was = c.road!.stage, road = roadSpot(c);
    const africaAsia = () => { if (road.repAA.length === 2) road.fqt.push(order(aside(c, rng, (q) => playoff(q, 'Repechaje África-Asia', road.repAA, 'unico')))[0]); };
    const pacificSouth = () => { if (road.repPS.length === 2) { const o = order(aside(c, rng, (q) => playoff(q, 'Repechaje Pacífico-Sudamérica', road.repPS, 'ida'))); road.slots.push(o[0]); road.fqt.push(o[1]); } };
    if (was === 'regional') {
        const done = (w.done ??= {});
        for (const r of regionsOf(c.year)) {
            const key = roadKey(r);
            if (r.id === road.region) { done[key] = order(c); continue; }
            settle(road, r, done[key] ??= order(aside(c, rng, (q) => region(q, r, rng), r.id)), w.direct);
        }
        // Si del otro lado no hay nadie, no hay repechaje.
        if (road.repAA.length < 2) road.fqt.push(...road.repAA.splice(0));
        if (road.repPS.length < 2) road.slots.push(...road.repPS.splice(0));
        if (road.repAA.includes(c.me)) { pacificSouth(); road.stage = 'repechaje'; c.road = road; playoff(c, 'Repechaje África-Asia', road.repAA, 'unico'); return true; }
        if (road.repPS.includes(c.me)) { africaAsia(); road.stage = 'repechaje'; c.road = road; playoff(c, 'Repechaje Pacífico-Sudamérica', road.repPS, 'ida'); return true; }
        africaAsia(); pacificSouth();
    }
    if (was !== 'final') {
        // Por lo menos cuatro, y siempre una más que los lugares: si faltan, entran las mejores del ranking.
        const open = WC_SIZE - road.slots.length, field = [...new Set(road.fqt)].filter((id) => !road.slots.includes(id));
        for (const id of ranking(c)) { if (field.length >= Math.max(4, open + 1)) break; if (id !== c.me && !field.includes(id) && !road.slots.includes(id)) field.push(id); }
        if (field.includes(c.me)) { road.stage = 'final'; c.road = road; playoff(c, 'Clasificatorio final', field, 'liga'); return true; }
        road.slots.push(...order(aside(c, rng, (q) => playoff(q, 'Clasificatorio final', field, 'liga'))).slice(0, open));
    }
    w.slots = road.slots; c.road = null;
    return false;
}

/* ---------- partido por el ascenso ---------- */
/** En Asia la campeona de la División 1 no sube sola: le tiene que ganar a la última del Campeonato. */
function duelDue(c: Cup): 'arriba' | 'abajo' | null {
    const w = c.world, p = w && tiered(c) && w.plan[0] === 'regional' && !w.duel && c.champion ? placeOf(w.ladders, c.me) : null;
    if (!p || p.region !== 'Asia' || p.div > 1 || c.comp === 'repechaje') return null;
    const o = order(c);
    return p.div ? (o[0] === c.me ? 'abajo' : null) : o[o.length - 1] === c.me ? 'arriba' : null;
}
function startDuel(c: Cup, rng: Rng, side: 'arriba' | 'abajo') {
    const w = c.world!, div = side === 'arriba' ? 1 : 0, key = `Asia/${div}`;
    w.done ??= {}; const o = (w.done[key] ??= orderOf(c, 'Asia', div, rng));
    w.duel = side === 'arriba' ? [c.me, o[0]] : [o[o.length - 1], c.me];
    playoff(c, 'Ascenso al Campeonato de Asia', w.duel, 'unico');
}

/* ---------- clasificación general ---------- */
const best = (c: Cup) => (a: string, b: string) => c.rank[b] - c.rank[a] || a.localeCompare(b);
const league = (id: string, name: string, c: Cup, groups: number): Comp => ({ id, name, hint: '', sport: c.sport, gender: c.gender, teams: [], size: 0, groups, legs: 1, advance: 0 });
const setPrevia = (q: Cup, where: string, ids: string[], groups: number, rng: Rng) => setup(q, league('previa', `Previa de ${where}`, q, groups), ids, rng);
const setClasif = (q: Cup, where: string, ids: string[], rng: Rng) => setup(q, league('clasif', `Clasificación de ${where}`, q, ids.length > 6 ? Math.round(ids.length / 4) : 1), ids, rng);
const setRepesca = (q: Cup, ids: string[], rng: Rng) => setup(q, league('repesca', 'Repechaje mundial', q, 1), ids, rng);
const winners = (q: Cup) => cupTables(q).map((t) => t[0].id);
/** El repechaje: las cuatro mejores entre las que quedaron a un paso. */
const repField = (c: Cup, o: string[]) => { const q = c.world!.qual!; return [...q.next, ...o.slice(q.places, q.places + 1)].sort(best(c)).slice(0, 4); };
function contest(c: Cup, where: Continent, l: string[], places: number, rng: Rng): string[] {
    if (l.length < 2) return l;
    const pre = previa(l.length, places);
    const ids = pre ? [...l.slice(0, pre.seeds), ...winners(aside(c, rng, (q) => setPrevia(q, where, l.slice(pre.seeds), pre.groups, rng)))] : l;
    return order(aside(c, rng, (q) => setClasif(q, where, ids, rng)));
}
/** Reparte los lugares, resuelve los otros continentes y deja armado el tuyo. Si ya estás adentro, lo resuelve todo. */
function startQual(c: Cup, rng: Rng) {
    const w = c.world!, cands = ranking(c).filter((id) => !w.direct.includes(id)), spots = allot(cands, mundialOf(c.sport, c.gender).size - w.direct.length - 1);
    const q: Qual = w.qual = { places: 0, slots: w.direct.slice(), next: [], seeds: [] }, home = w.direct.includes(c.me) ? null : regionOf(c.me);
    for (const k of CONTINENTS) {
        const l = cands.filter((id) => regionOf(id) === k), p = spots[k] ?? 0;
        if (k === home || !l.length) continue;
        const o = contest(c, k, l, p, rng); q.slots.push(...o.slice(0, p)); q.next.push(...o.slice(p, p + 1));
    }
    if (!home) { q.slots.push(order(aside(c, rng, (x) => setRepesca(x, repField(c, []), rng)))[0]); w.slots = q.slots; w.qual = null; return; }
    const l = cands.filter((id) => regionOf(id) === home), pre = (q.places = spots[home] ?? 0, previa(l.length, q.places));
    if (!pre) { setClasif(c, home, l, rng); return; }
    q.seeds = l.slice(0, pre.seeds);
    if (!q.seeds.includes(c.me)) { setPrevia(c, home, l.slice(pre.seeds), pre.groups, rng); return; }
    setClasif(c, home, [...q.seeds, ...winners(aside(c, rng, (x) => setPrevia(x, home, l.slice(pre.seeds), pre.groups, rng)))], rng);
}
/** Pasa a la etapa que sigue. Devuelve false si para vos se terminó: el cuadro del Mundial queda completo. */
function nextQual(c: Cup, rng: Rng): boolean {
    const w = c.world!, q = w.qual!, home = regionOf(c.me);
    let o: string[] = [];
    if (c.comp === 'previa') {
        const ids = [...q.seeds, ...winners(c)];
        if (ids.includes(c.me)) { setClasif(c, home, ids, rng); return true; }
        o = order(aside(c, rng, (x) => setClasif(x, home, ids, rng)));
    } else if (c.comp === 'clasif') o = order(c);
    if (c.comp === 'repesca') q.slots.push(c.champion!);
    else {
        const rep = repField(c, o); q.slots.push(...o.slice(0, q.places));
        if (rep.includes(c.me)) { setRepesca(c, rep, rng); return true; }
        q.slots.push(order(aside(c, rng, (x) => setRepesca(x, rep, rng)))[0]);
    }
    w.slots = q.slots; w.qual = null;
    return false;
}

/* ---------- cómo se clasifica, en palabras ---------- */
export interface RoadPlan { year: number; steps: { when: string; text: string; on: boolean }[]; why: string }
const say = (c: Cup, ids: string[]) => { const l = ids.map((id) => cupClub(c, id).name); return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0] ?? 'nadie'; };
const avg = (r: Row) => (r.pts / Math.max(1, r.pj)).toFixed(1).replace('.', ',');
/** Por qué quedaste afuera (o adentro), con nombre de quiénes sí pasaron. */
function why(c: Cup): string {
    if (!c.champion) return '';
    const o = order(c), at = o.indexOf(c.me) + 1;
    if (c.road && (c.road.region || c.road.stage !== 'regional')) {
        const r = roadSpot(c);
        if (c.road.stage === 'regional') {
            const old = c.world!.direct, wc = o.filter((id) => r.slots.includes(id) && !old.includes(id)), rep = o.filter((id) => [...r.repAA, ...r.repPS, ...r.fqt].includes(id));
            if (old.includes(c.me)) return '';
            return `Terminaste ${at}.º. ${wc.length ? `Al Mundial: ${say(c, wc)}. ` : ''}Con otra chance: ${say(c, rep)}.`;
        }
        if (c.road.stage === 'final') return `Terminaste ${at}.º. Los lugares que quedaban fueron para ${say(c, o.filter((id) => r.slots.includes(id)))}.`;
        return c.champion === c.me ? '' : `El repechaje lo ganó ${say(c, [c.champion])}.`;
    }
    const q = c.world?.qual;
    if (!q) return '';
    if (c.comp === 'previa') return qualEnd(c) === 'afuera' ? 'Pasaba solo la primera de cada grupo.' : '';
    if (c.comp === 'repesca') return c.champion === c.me ? '' : `El último lugar fue para ${say(c, [c.champion])}.`;
    const T = cupTables(c), row = (id: string) => T.flat().find((r) => r.id === id)!, i = T.findIndex((t) => t.some((r) => r.id === c.me)), p = i < 0 ? 0 : T[i].findIndex((r) => r.id === c.me) + 1;
    if (!p) return '';
    return `${p}.º ${T.length > 1 ? `en el grupo ${'ABCDEFGH'[i]}` : 'en la tabla'}, con ${avg(row(c.me))} puntos por partido. ${q.places === 1 ? 'Había un lugar' : `Había ${q.places} lugares`}: ${o.slice(0, q.places).map((id) => `${cupClub(c, id).name} (${avg(row(id))})`).join(', ')}.`;
}
/** Los pasos que te faltan hasta el Mundial, desde donde estás hoy. Null en lo que no lleva a un Mundial. */
export function roadPlan(c: Cup): RoadPlan | null {
    const w = c.world;
    if (!w || c.mode !== 'camino' && c.mode !== 'carrera') return null;
    const mod = CYCLE[c.sport][c.gender].mod, now = w.plan[0], played = c.year % 4 === mod && !c.road && !w.slots.includes(c.me);
    const steps: RoadPlan['steps'] = [], add = (when: number | string, text: string, on = false) => { steps.push({ when: String(when), text, on }); };
    let year = wcYear(c.sport, c.gender, played ? c.year + 1 : c.year);
    if (now === 'mundial') return { year: c.year, steps: [{ when: String(c.year), text: 'Lo estás jugando.', on: true }], why: '' };
    if (w.slots.includes(c.me) || w.direct.includes(c.me) && !played) return { year, steps: [{ when: String(year), text: 'Ya tenés tu lugar.', on: false }], why: '' };
    // Con los lugares ya repartidos y sin el tuyo, se habla del que viene.
    if (w.slots.length && year - 1 <= c.year) year += 4;
    const inRep = c.comp === 'repechaje' && !w.duel;
    if (!tiered(c)) {
        const on = c.comp === 'clasif' || c.comp === 'previa' || c.comp === 'repesca', q = w.qual, home = regionOf(c.me), n = q ? (q.places === 1 ? 'Va al Mundial la mejor' : `Van al Mundial las ${q.places} mejores`) : 'Van al Mundial las mejores';
        if (!on && year - 1 > c.year) add(c.year, `${stage(c, 'regional').k.name}: sumá en el ranking. Las mejores se saltean la previa.`, now === 'regional');
        if (!on || c.comp === 'previa') add(year - 1, `Previa de ${home}, si no estás entre las mejores del ranking. Pasa la primera de cada grupo.`, c.comp === 'previa');
        if (c.comp !== 'repesca') add(year - 1, `Clasificación de ${home}. ${n}: se ordenan todas juntas, primero por puesto en el grupo y después por puntos por partido.`, c.comp === 'clasif');
        add(year - 1, 'Repechaje mundial: cuatro que quedaron a un paso, un lugar.', c.comp === 'repesca');
        return { year, steps, why: why(c) };
    }
    // En 2027 la clasificación y el Mundial son el mismo año; después, la clasificación es el año anterior.
    const qy = () => (year === 2027 ? 2027 : year - 1);
    const p = placeOf(w.ladders, c.me), over = !!c.champion && !w.duel || now !== 'regional', from = over && !inRep ? c.year + 1 : c.year;
    if (inRep || p && p.div === 0 || !p) {
        const r = regionsOf(qy()).find((q) => topOf(c, q).includes(c.me));
        if (!inRep && r) {
            const top = r.ladder ? divName(c.sport, c.gender, r.ladder, 0) : COMPS.find((q) => q.id === r.comp)!.name;
            if (from < qy()) add(from === qy() - 1 ? from : `${from} a ${qy() - 1}`, r.ladder === 'Asia' ? `${top}: no salgas último, o jugás para no bajar.` : r.ladder ? `${top}: no salgas último, que baja.` : `${top}: preparate para la clasificación.`, now === 'regional' && !c.road && !over);
            add(qy(), `${top}: es la clasificación. ${r.hint}`, !!c.road && !over);
        }
        const via = r?.places.includes('aa') ? 'África-Asia, a un partido' : r?.places.includes('ps') ? 'Pacífico-Sudamérica, ida y vuelta' : '', last = c.road?.stage === 'final';
        if (via && !last) add(qy(), `Repechaje ${via}. ${r!.places.includes('aa') ? 'El que gana pasa al clasificatorio final.' : 'El que gana va al Mundial. El otro, al clasificatorio final.'}`, inRep && c.road?.stage === 'repechaje');
        const left = last ? WC_SIZE - c.road!.slots.length : 1;
        add(qy(), left > 1 ? `Clasificatorio final. Van al Mundial las ${left} mejores.` : FINAL_HINT, inRep && last);
        return { year, steps, why: why(c) };
    }
    // De abajo se sube de a una por año: si no llegás a este Mundial, la cuenta es para el siguiente.
    while (from + p.div > qy()) year += 4;
    for (let d = p.div; d > 0; d--) add(from + p.div - d, `${divName(c.sport, c.gender, p.region, d)}: salí campeón y ${p.region === 'Asia' && d === 1 ? 'ganale al último del Campeonato de Asia' : 'subís'}.`, d === p.div && !over);
    const r = regionsOf(qy()).find((q) => q.ladder === p.region);
    add(qy(), `${divName(c.sport, c.gender, p.region, 0)}: es la clasificación. ${r?.hint ?? ''}`);
    return { year, steps, why: '' };
}

/* ---------- fin de año ---------- */
/** Cómo terminó una división en la que no estás. */
function orderOf(c: Cup, k: Region, div: number, rng: Rng): string[] {
    return order(aside(c, rng, (q) => { const d = divisionOf(q, k, div); setup(q, d.k, d.ids, rng); }));
}
const afterMundial = (c: Cup, o: string[]) => { c.world!.direct = o.slice(0, CYCLE[c.sport][c.gender].direct); c.world!.slots = []; };
/** Se juega todo lo que falta en el mundo, suben y bajan las divisiones, y cada selección crece o se cae un poco. */
function closeYear(c: Cup, rng: Rng) {
    const w = c.world!, y = c.year % 4, mod = CYCLE[c.sport][c.gender].mod, code = codeOf(c.me), was = placeOf(w.ladders, c.me);
    w.news = [];
    for (const k of elite(c.sport, c.gender)) if (!k.teams.includes(code)) w.news.push({ title: k.name, champion: w.done?.[k.id]?.[0] ?? aside(c, rng, (q) => setup(q, k, k.teams.map((t) => idOf(c.sport, c.gender, t)), rng)).champion! });
    const ord: Ladders = {};
    for (const k of (Object.keys(w.ladders) as (keyof Ladders)[]).sort()) ord[k] = w.ladders[k]!.map((d, i) => {
        const own = was?.region === k && was.div === i && w.mine.length === d.length && w.mine.every((id) => d.includes(id));
        const o = own ? w.mine : w.done?.[`${k}/${i}`] ?? orderOf(c, k, i, rng);
        if (!i && o !== w.mine) w.news.push({ title: divName(c.sport, c.gender, k, 0), champion: o[0] });
        return o;
    });
    const asia = tiered(c) ? ord.Asia : undefined;
    if (asia && asia.length > 1) {
        const last = asia[0].length - 1, up = asia[1][0], down = asia[0][last];
        const hold = w.duel ? !!w.hold : aside(c, rng, (q) => playoff(q, 'Ascenso al Campeonato de Asia', [down, up], 'unico')).champion === down;
        // Si se salvó la de arriba, cambian de lugar acá y el ascenso las deja donde estaban.
        if (hold) { asia[0] = [...asia[0].slice(0, last), up]; asia[1] = [down, ...asia[1].slice(1)]; }
    }
    if (y === (mod + 3) % 4 && !w.slots.length) { if (tiered(c)) { const q = clone(c); beginRoad(q); q.me = ''; q.champion = null; q.road!.region = ''; nextRoad(q, rng); w.slots = q.world!.slots; c.rank = q.rank; c.log = q.log; } else startQual(c, rng); }
    if (y === mod && w.slots.length) {
        const q = aside(c, rng, (x) => { const k = mundialOf(c.sport, c.gender); setup(x, k, w.slots, rng); });
        w.news.unshift({ title: `Mundial ${c.year}`, champion: q.champion! }); afterMundial(c, order(q));
    }
    w.ladders = promote(ord, best(c)); if (tiered(c)) w.ladders = retier(w.ladders);
    w.mine = []; delete w.done; delete w.duel; delete w.hold;
    const now = placeOf(w.ladders, c.me), rung = (p: typeof now) => (p ? (p.region === 'Mundo' ? 0 : 10) + p.div : 0);
    w.note = !was || !now || rung(was) === rung(now) ? '' : `${rung(now) < rung(was) ? 'Ascendiste' : 'Descendiste'}: jugás ${divName(c.sport, c.gender, now.region, now.div)}.`;
    if (w.focus === 'juveniles' || w.focus === 'gira') {
        const ok = w.focus === 'juveniles' || rng.chance(0.6), up = Math.min(w.focus === 'gira' ? 1.5 : 0.6, MAX_GROWN - w.grown);
        if (ok) { w.grown = round2(w.grown + up); w.power[c.me] = round2(clamp(w.power[c.me] + up, 25, 97)); } else w.power[c.me] = round2(clamp(w.power[c.me] - 1, 25, 97));
        w.note = [w.note, w.focus === 'juveniles' ? 'Los juveniles ya están en la mayor.' : ok ? 'La gira sirvió: el equipo volvió mejor.' : 'La gira salió mal: volvieron golpeados.'].filter(Boolean).join(' ');
    }
    w.focus = null;
    for (const id of Object.keys(c.rank).sort()) {
        // La que gana seguido se consolida; el resto va y viene alrededor de su historia.
        const base = cupClub(c, id).level + (id === c.me ? w.grown : 0), aim = base + clamp((c.rank[id] - base) * 0.5, -12, 12);
        w.power[id] = round2(clamp(w.power[id] + (aim - w.power[id]) * 0.2 + rng.normal(0, 1.4, -3, 3), 25, 97));
        c.rank[id] = round2(c.rank[id] + (w.power[id] - c.rank[id]) * 0.12);
    }
}

/* ---------- la Libertadores y la Sudamericana ---------- */
export interface CopasEnd { cupos: Cupos; /** Qué te toca el año que viene, y por qué. */ side: Side; why: string }
const ENDED = new WeakMap<Cup, CopasEnd>();
/** Cuánto crece tu club según hasta dónde llegó: grupos, octavos, cuartos, semifinal, final y campeón. */
const UP: Record<Side, number[]> = { lib: [-0.5, 0.5, 1, 1.5, 2, 3], sud: [-0.5, 0, 0.5, 1, 1.5, 2] };
/** Terminó el año: se juega la otra copa, se mueven los lugares y se sabe a dónde vas. Null si todavía no terminó. */
export function copasEnd(c: Cup): CopasEnd | null {
    const side = sideOf(c.comp); if (!c.cupos || !c.champion || !side) return null;
    const had = ENDED.get(c); if (had) return had;
    const key = c.history.length ? `${c.id}:${c.year}` : '', land = landIn(c, c.me), other: Side = side === 'lib' ? 'sud' : 'lib', last = c.ko[c.ko.length - 1].results[0];
    const mine = { results: [...c.results, ...c.ko.flatMap((k) => k.results)], champion: c.champion, runner: last.h === c.champion ? last.a : last.h };
    const rest = playCopa(c.sale ? copaField(c.cupos, other, key, undefined, c.me) : copaField(c.cupos, other, key, { id: c.me, land, side }), copaLevel(c), createRng(hashSeed(`${c.id}:${c.year}:otra`)));
    // Cuántas rondas del cuadro jugó, y una más si salió campeón.
    const far = c.ko.filter((k) => k.pairs.flat().includes(c.me)).length + Number(c.champion === c.me), won = c.champion === c.me;
    let to: Side = side === 'lib' ? (far ? 'lib' : 'sud') : far >= 4 ? 'lib' : 'sud';
    const cupos = closeCopas(c.cupos, { year: c.year, seed: c.id, lib: side === 'lib' ? mine : rest, sud: side === 'sud' ? mine : rest, me: { id: c.me, land, side: to, up: UP[side][far] }, level: (id) => { const q = cupClub(c, id); return !q ? 50 : isAmateur('rugby', id) ? rawFor('rugby', q) : toLocal(q.level); }, land: (id) => landIn(c, id), name: (id) => cupClub(c, id)?.name ?? id });
    const shut = to === 'lib' && !won && !!land && !cupos.now.lib[land]; if (shut) to = 'sud';
    const why = shut ? 'Tu país se quedó sin lugares en la Libertadores: vas a la Sudamericana.' : won ? 'El campeón tiene su lugar en la Libertadores.' : side === 'lib' ? (far ? 'Pasaste el grupo: seguís en la Libertadores.' : 'No pasaste el grupo: vas a la Sudamericana.') : far >= 4 ? 'Los finalistas van a la Libertadores.' : 'Seguís en la Sudamericana. A la Libertadores van los dos finalistas.';
    const out = { cupos, side: to, why }; ENDED.set(c, out); return out;
}
/** Qué viene después, o null si se terminó: el camino se corta si quedaste afuera. */
export function nextCup(c: Cup): { label: string; year: number } | null {
    if (!c.champion) return null;
    if (c.tour) return !tourOver(c) ? { label: `Ir a ${tourStages(c)[c.tour.stop + 1]}`, year: c.year } : toWorld7(c) ? { label: `Ir al ${WORLD_SEVEN}`, year: c.year } : { label: `Empezar el circuito ${c.year + 1}`, year: c.year + 1 };
    if (c.mode === 'siete') return { label: 'Jugar otra edición', year: c.year + (sevenCup(c.comp, c.gender)?.every ?? 1) };
    if (c.mode === 'torneo' || c.mode === 'relampago') return c.cupos ? { label: `Jugar la ${SIDE_NAME[copasEnd(c)!.side]} ${c.year + 1}`, year: c.year + 1 } : { label: 'Jugar otra edición', year: c.year + (c.comp.endsWith('mundial') ? 4 : 1) };
    const w = c.world!;
    if (qualEnd(c) === 'sigue') return { label: 'Seguir la clasificación', year: c.year };
    const r = roadNext(c), wc = c.year % 4 === CYCLE[c.sport][c.gender].mod;
    if (r && r !== 'mundial') return { label: r === 'final' ? 'Jugar el clasificatorio final' : 'Jugar el repechaje', year: c.year };
    const d = duelDue(c);
    if (d) return { label: d === 'abajo' ? 'Jugar por el ascenso' : 'Jugar para no bajar', year: c.year };
    if (r === 'mundial' && wc) return { label: 'Ir al Mundial', year: c.year };
    const then = w.plan[1];
    if (then) return { label: then === 'mundial' ? 'Ir al Mundial' : `Jugar: ${planName(c, then)}`, year: c.year };
    if (c.mode === 'camino' && quali(c) && (w.slots.includes(c.me) || roadIn(c))) return { label: 'Ir al Mundial', year: c.year + 1 };
    return { label: `${roadOut(c) ? 'Seguir en' : 'Empezar'} ${c.year + 1}`, year: c.year + 1 };
}
/** Lo que sigue: otra edición, el próximo torneo del año o la próxima etapa del camino. */
export function advanceCup(prev: Cup): Cup {
    const n = nextCup(prev);
    if (!n) return prev;
    const c = clone(prev), rng = rngFromState(c.rng);
    c.history = [{ year: c.year, title: c.title, finish: finish(c), champion: cupClub(c, c.champion!).name, ...(c.mode === 'relampago' || c.tour ? {} : { pos: rankOf(c, c.me) }) }, ...c.history].slice(0, 60);
    c.was = { ...c.rank }; c.abroad = [];
    if (c.mode !== 'relampago') { keepUp(c); note(c, { ...pack(c, c, c.road?.stage === 'regional' && c.road.region || undefined), me: 1 }); }
    // Torneo nuevo, lista abierta: quedan los mismos hasta que alguien la cambie.
    if (c.call) c.call = { ...NEW_CALL(), list: c.call.list };
    if (c.mode === 'relampago' && c.cupos) {
        const e = copasEnd(prev)!, q = newCup({ mode: 'relampago', comp: SIDE_CUP[e.side], sport: c.sport, gender: c.gender, me: cupClub(c, c.me), difficulty: c.difficulty, seconds: c.seconds, seed: rng.int(1, 2 ** 31 - 1), next: { cupos: e.cupos, id: c.id, year: n.year } });
        return { ...q, id: c.id, history: c.history, year: n.year };
    }
    if (c.mode === 'relampago') {
        const again = newCup({ mode: 'relampago', out: c.sale, comp: clubCup(c.comp)?.id, sport: c.sport, gender: c.gender, me: cupClub(c, c.me), difficulty: c.difficulty, seconds: c.seconds, seed: rng.int(1, 2 ** 31 - 1) });
        return { ...again, id: c.id, history: c.history, year: n.year };
    }
    if (c.tour) {
        const t = tourTable(c);
        if (tourOver(c)) {
            const at = t.findIndex((q) => q.id === c.me) + 1;
            c.history.unshift({ year: c.year, title: tourName(c), finish: at === 1 ? 'Campeón' : `${at}.º puesto`, champion: cupClub(c, t[0].id).name });
            turnTour(c, t.map((q) => q.id), rng);
        } else c.tour = { ...c.tour, stop: c.tour.stop + 1, points: Object.fromEntries(t.map((q) => [q.id, q.points])) };
        startStop(c, rng);
        c.rng = rng.state;
        return toMine(c);
    }
    const w = c.world;
    if (w) {
        w.note = '';
        const duel = duelDue(c), before = w.plan[0];
        if (before === 'regional' && c.comp !== 'repechaje') w.mine = order(c);
        if (w.duel && c.comp === 'repechaje') w.hold = c.champion === w.duel[0];
        const more = w.qual ? nextQual(c, rng) : c.road && !w.duel ? nextRoad(c, rng) : false;
        if (!more && duel) startDuel(c, rng, duel);
        else if (!more) {
            if (before === 'mundial') afterMundial(c, order(c));
            w.plan.shift();
            if (before === 'regional' && c.year === 2027 && c.mode === 'camino' && w.slots.includes(c.me)) w.plan = ['mundial'];
            if (!w.plan.length) { closeYear(c, rng); c.year++; w.plan = planYear(c); }
            enter(c, w.plan[0], rng);
        }
    } else {
        // Entre ediciones el ranking se asienta: nadie vive para siempre de una racha.
        for (const id of Object.keys(c.rank).sort()) c.rank[id] = round2(c.rank[id] + ((isYouth(c.comp) ? levelInYouth(c.comp, c.sport, id, cupClub(c, id).level) : cupClub(c, id).level) - c.rank[id]) * 0.12);
        c.year = n.year;
        const one = c.mode === 'siete' ? sevenCup(c.comp, c.gender) : undefined, k = one ? sevenComp(one) : compOf(c.comp, c.sport, c.gender); llave(c, k, field(c, k), rng);
    }
    c.rng = rng.state;
    return toMine(c);
}
